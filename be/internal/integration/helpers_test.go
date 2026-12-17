package integration_test

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/config"
	db "github.com/flatedex/fishing-trophy-ranking/be/internal/database"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/models"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/server"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/services/aiagent"
)

const testJWTSecret = "integration-test-secret"

var onePixelPNG = mustDecodeBase64(
	"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
)

type testEnvironment struct {
	router *gin.Engine
	db     *sql.DB
	admin  *sql.DB
	schema string
}

// newTestEnvironment migrates a brand-new PostgreSQL schema per test.
// Docker tests provide TEST_DATABASE_URL; plain unit-only runs skip these tests.
func newTestEnvironment(t *testing.T) *testEnvironment {
	t.Helper()
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL is not set; skipping PostgreSQL integration test")
	}

	admin, err := sql.Open("postgres", dsn)
	if err != nil {
		t.Fatalf("open test database: %v", err)
	}
	if err := admin.Ping(); err != nil {
		admin.Close()
		t.Fatalf("ping test database: %v", err)
	}

	schema := "test_" + strings.ReplaceAll(uuid.NewString(), "-", "")
	if _, err := admin.Exec(`CREATE SCHEMA "` + schema + `"`); err != nil {
		admin.Close()
		t.Fatalf("create test schema: %v", err)
	}

	dsnURL, err := url.Parse(dsn)
	if err != nil {
		t.Fatalf("parse TEST_DATABASE_URL: %v", err)
	}
	query := dsnURL.Query()
	query.Set("search_path", schema)
	dsnURL.RawQuery = query.Encode()

	appDB, err := sql.Open("postgres", dsnURL.String())
	if err != nil {
		t.Fatalf("open app database: %v", err)
	}
	if err := appDB.Ping(); err != nil {
		t.Fatalf("ping app database: %v", err)
	}
	t.Cleanup(func() {
		appDB.Close()
		_, _ = admin.Exec(`DROP SCHEMA IF EXISTS "` + schema + `" CASCADE`)
		admin.Close()
	})

	if err := db.Migrate(context.Background(), appDB); err != nil {
		t.Fatalf("apply migrations: %v", err)
	}

	gin.SetMode(gin.TestMode)
	cfg := &config.Config{JWTSecret: testJWTSecret, AIProvider: "mock"}
	return &testEnvironment{
		router: server.NewRouter(cfg, appDB, testAgent{}),
		db:     appDB,
		admin:  admin,
		schema: schema,
	}
}

type testAgent struct{}

func (testAgent) AnalyzeCatch(_ context.Context, _ []byte, filename string) (*aiagent.CatchAnalysis, error) {
	switch filename {
	case "heavy.png":
		return &aiagent.CatchAnalysis{Species: "Northern Pike", WeightKg: 8.5, LengthCm: 112}, nil
	case "light.png":
		return &aiagent.CatchAnalysis{Species: "Yellow Perch", WeightKg: 1.25, LengthCm: 24}, nil
	case "invalid.png":
		return &aiagent.CatchAnalysis{Species: "", WeightKg: 0, LengthCm: 0}, nil
	case "error.png":
		return nil, errors.New("AI agent is unavailable")
	default:
		return &aiagent.CatchAnalysis{Species: "Mock Bass", WeightKg: 3.5, LengthCm: 45}, nil
	}
}

type credentials struct {
	Nickname string `json:"nickname"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type loginResponse struct {
	Token string      `json:"token"`
	User  models.User `json:"user"`
}

func (e *testEnvironment) request(t *testing.T, method, path string, body any, token string) *httptest.ResponseRecorder {
	t.Helper()
	var reader io.Reader
	if body != nil {
		payload, err := json.Marshal(body)
		if err != nil {
			t.Fatalf("marshal request: %v", err)
		}
		reader = bytes.NewReader(payload)
	}
	req := httptest.NewRequest(method, path, reader)
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	recorder := httptest.NewRecorder()
	e.router.ServeHTTP(recorder, req)
	return recorder
}

func (e *testEnvironment) registerAndLogin(t *testing.T, nickname, email string) (models.User, string) {
	t.Helper()
	payload := credentials{Nickname: nickname, Email: email, Password: "correct-horse-42"}
	rec := e.request(t, http.MethodPost, "/api/auth/register", payload, "")
	if rec.Code != http.StatusCreated {
		t.Fatalf("register %s: status %d, body %s", email, rec.Code, rec.Body.String())
	}
	rec = e.request(t, http.MethodPost, "/api/auth/login", payload, "")
	if rec.Code != http.StatusOK {
		t.Fatalf("login %s: status %d, body %s", email, rec.Code, rec.Body.String())
	}
	var login loginResponse
	decodeJSON(t, rec, &login)
	if login.Token == "" {
		t.Fatalf("login %s returned an empty token", email)
	}
	return login.User, login.Token
}

func (e *testEnvironment) upload(t *testing.T, token, location, filename string, photo []byte) *httptest.ResponseRecorder {
	t.Helper()
	var body bytes.Buffer
	writer := multipart.NewWriter(&body)
	if location != "" {
		if err := writer.WriteField("location", location); err != nil {
			t.Fatalf("write location: %v", err)
		}
	}
	if photo != nil {
		part, err := writer.CreateFormFile("photo", filename)
		if err != nil {
			t.Fatalf("create photo part: %v", err)
		}
		if _, err := part.Write(photo); err != nil {
			t.Fatalf("write photo: %v", err)
		}
	}
	if err := writer.Close(); err != nil {
		t.Fatalf("close multipart writer: %v", err)
	}

	req := httptest.NewRequest(http.MethodPost, "/api/catches", &body)
	req.Header.Set("Content-Type", writer.FormDataContentType())
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	e.router.ServeHTTP(rec, req)
	return rec
}

func decodeJSON(t *testing.T, rec *httptest.ResponseRecorder, target any) {
	t.Helper()
	if err := json.Unmarshal(rec.Body.Bytes(), target); err != nil {
		t.Fatalf("decode JSON response (status %d): %v; body: %s", rec.Code, err, rec.Body.String())
	}
}

func (e *testEnvironment) countRows(t *testing.T, table string) int {
	t.Helper()
	var count int
	if err := e.db.QueryRow(`SELECT COUNT(*) FROM "` + table + `"`).Scan(&count); err != nil {
		t.Fatalf("count %s: %v", table, err)
	}
	return count
}

func mustDecodeBase64(value string) []byte {
	decoded, err := base64.StdEncoding.DecodeString(value)
	if err != nil {
		panic(err)
	}
	return decoded
}

func mustUUID(t *testing.T) uuid.UUID {
	t.Helper()
	return uuid.New()
}
