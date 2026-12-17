package integration_test

import (
	"context"
	"encoding/json"
	"math"
	"net/http"
	"strings"
	"testing"

	db "github.com/flatedex/fishing-trophy-ranking/be/internal/database"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/models"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/repository"
)

type leaderboardEntry struct {
	Rank        int     `json:"rank"`
	UserID      string  `json:"user_id"`
	Nickname    string  `json:"nickname"`
	TotalWeight float64 `json:"total_weight"`
	CatchCount  int     `json:"catch_count"`
}

func TestFreshDatabaseStartsEmptyAndMigrationsAreIdempotent(t *testing.T) {
	env := newTestEnvironment(t)

	if err := db.Migrate(context.Background(), env.db); err != nil {
		t.Fatalf("second migration run must be a no-op: %v", err)
	}
	if got := env.countRows(t, "users"); got != 0 {
		t.Fatalf("fresh migration must not seed users, got %d", got)
	}
	if got := env.countRows(t, "catches"); got != 0 {
		t.Fatalf("fresh migration must not seed catches, got %d", got)
	}

	rec := env.request(t, http.MethodGet, "/healthz", nil, "")
	if rec.Code != http.StatusOK {
		t.Fatalf("healthz: status %d, body %s", rec.Code, rec.Body.String())
	}

	rec = env.request(t, http.MethodGet, "/api/leaderboard", nil, "")
	if rec.Code != http.StatusOK || strings.TrimSpace(rec.Body.String()) != "[]" {
		t.Fatalf("clean leaderboard must be an empty array, got %d %s", rec.Code, rec.Body.String())
	}
}

func TestRegisterLoginAndSessionContract(t *testing.T) {
	env := newTestEnvironment(t)
	alice := credentials{Nickname: "  Alice  ", Email: "Alice@Example.com", Password: "correct-horse-42"}

	rec := env.request(t, http.MethodPost, "/api/auth/register", alice, "")
	if rec.Code != http.StatusCreated {
		t.Fatalf("register: status %d, body %s", rec.Code, rec.Body.String())
	}
	var user models.User
	decodeJSON(t, rec, &user)
	if user.ID.String() == "" || user.Nickname != "Alice" || user.Email != "alice@example.com" {
		t.Fatalf("unexpected registered user: %+v", user)
	}
	if strings.Contains(rec.Body.String(), "password") {
		t.Fatalf("registration response must not expose password data: %s", rec.Body.String())
	}

	rec = env.request(t, http.MethodPost, "/api/auth/register", credentials{
		Nickname: "Another Alice", Email: "ALICE@example.com", Password: "correct-horse-42",
	}, "")
	if rec.Code != http.StatusConflict {
		t.Fatalf("duplicate email: want 409, got %d %s", rec.Code, rec.Body.String())
	}
	rec = env.request(t, http.MethodPost, "/api/auth/register", credentials{
		Nickname: "Alice", Email: "second@example.com", Password: "correct-horse-42",
	}, "")
	if rec.Code != http.StatusConflict {
		t.Fatalf("duplicate nickname: want 409, got %d %s", rec.Code, rec.Body.String())
	}
	rec = env.request(t, http.MethodPost, "/api/auth/register", credentials{
		Nickname: "Short", Email: "short@example.com", Password: "12345",
	}, "")
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("short password: want 400, got %d %s", rec.Code, rec.Body.String())
	}

	rec = env.request(t, http.MethodPost, "/api/auth/login", credentials{
		Email: "alice@example.com", Password: "wrong-password",
	}, "")
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("wrong password: want 401, got %d %s", rec.Code, rec.Body.String())
	}

	rec = env.request(t, http.MethodPost, "/api/auth/login", credentials{
		Email: "ALICE@example.com", Password: alice.Password,
	}, "")
	if rec.Code != http.StatusOK {
		t.Fatalf("login: status %d, body %s", rec.Code, rec.Body.String())
	}
	var login loginResponse
	decodeJSON(t, rec, &login)
	if login.Token == "" || login.User.ID != user.ID || strings.Contains(rec.Body.String(), "password") {
		t.Fatalf("unexpected login response ownership or fields: %s", rec.Body.String())
	}

	rec = env.request(t, http.MethodGet, "/api/auth/me", nil, login.Token)
	if rec.Code != http.StatusOK {
		t.Fatalf("me: status %d, body %s", rec.Code, rec.Body.String())
	}
	decodeJSON(t, rec, &user)
	if user.Email != "alice@example.com" {
		t.Fatalf("me returned the wrong user: %+v", user)
	}
	if rec := env.request(t, http.MethodGet, "/api/auth/me", nil, ""); rec.Code != http.StatusUnauthorized {
		t.Fatalf("me without token: want 401, got %d", rec.Code)
	}
}

func TestCatchUploadLeaderboardAndPhotoAccess(t *testing.T) {
	env := newTestEnvironment(t)
	alice, aliceToken := env.registerAndLogin(t, "Alice", "alice@example.com")

	rec := env.request(t, http.MethodGet, "/api/catches", nil, aliceToken)
	if rec.Code != http.StatusOK || strings.TrimSpace(rec.Body.String()) != "[]" {
		t.Fatalf("new angler must have an empty catch list, got %d %s", rec.Code, rec.Body.String())
	}
	rec = env.upload(t, aliceToken, "Test Lake", "catch.png", onePixelPNG)
	if rec.Code != http.StatusCreated {
		t.Fatalf("upload: status %d, body %s", rec.Code, rec.Body.String())
	}
	var created models.Catch
	decodeJSON(t, rec, &created)
	if created.ID.String() == "" || created.Species != "Mock Bass" || created.WeightKg != 3.5 ||
		created.LengthCm == nil || *created.LengthCm != 45 || created.Location != "Test Lake" {
		t.Fatalf("unexpected created catch: %+v", created)
	}
	if strings.Contains(rec.Body.String(), "photo_data") || strings.Contains(rec.Body.String(), "ai_response") {
		t.Fatalf("catch JSON must not include binary photo or raw AI data: %s", rec.Body.String())
	}

	rec = env.request(t, http.MethodGet, "/api/catches", nil, aliceToken)
	var catches []models.Catch
	decodeJSON(t, rec, &catches)
	if rec.Code != http.StatusOK || len(catches) != 1 || catches[0].ID != created.ID {
		t.Fatalf("catch list: want the upload, got %d %s", rec.Code, rec.Body.String())
	}

	rec = env.request(t, http.MethodGet, "/api/leaderboard", nil, "")
	var board []leaderboardEntry
	decodeJSON(t, rec, &board)
	if rec.Code != http.StatusOK || len(board) != 1 {
		t.Fatalf("leaderboard after upload: %d %s", rec.Code, rec.Body.String())
	}
	if board[0].UserID != alice.ID.String() || board[0].Nickname != "Alice" || board[0].CatchCount != 1 ||
		math.Abs(board[0].TotalWeight-3.5) > 0.000001 || board[0].Rank != 1 {
		t.Fatalf("leaderboard must reflect the persisted catch: %+v", board[0])
	}

	rec = env.request(t, http.MethodGet, "/api/catches/"+created.ID.String()+"/photo", nil, aliceToken)
	if rec.Code != http.StatusOK || rec.Header().Get("Content-Type") != "image/png" || string(rec.Body.Bytes()) != string(onePixelPNG) {
		t.Fatalf("owner photo: status %d, content-type %q, bytes %d", rec.Code, rec.Header().Get("Content-Type"), rec.Body.Len())
	}

	_, bobToken := env.registerAndLogin(t, "Bob", "bob@example.com")
	rec = env.request(t, http.MethodGet, "/api/catches/"+created.ID.String()+"/photo", nil, bobToken)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("another user must not read Alice's photo: want 403, got %d", rec.Code)
	}
	rec = env.request(t, http.MethodGet, "/api/catches/"+created.ID.String()+"/photo", nil, "")
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("anonymous photo access: want 401, got %d", rec.Code)
	}
	rec = env.request(t, http.MethodGet, "/api/catches/"+alice.ID.String()+"/photo", nil, aliceToken)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("missing catch photo: want 404, got %d", rec.Code)
	}

	var storedPhoto []byte
	var storedAI []byte
	if err := env.db.QueryRow(`SELECT photo_data, ai_response FROM catches WHERE id = $1`, created.ID).Scan(&storedPhoto, &storedAI); err != nil {
		t.Fatalf("read stored catch: %v", err)
	}
	if string(storedPhoto) != string(onePixelPNG) {
		t.Fatal("photo bytes were not persisted unchanged")
	}
	var aiStored map[string]any
	if err := json.Unmarshal(storedAI, &aiStored); err != nil || aiStored["species"] != "Mock Bass" {
		t.Fatalf("AI response was not stored as JSONB: %s (%v)", storedAI, err)
	}
}

func TestUploadValidationAndAIErrorHandling(t *testing.T) {
	env := newTestEnvironment(t)
	_, token := env.registerAndLogin(t, "Alice", "alice@example.com")

	cases := []struct {
		name     string
		token    string
		location string
		filename string
		photo    []byte
		want     int
	}{
		{name: "anonymous", location: "Lake", filename: "catch.png", photo: onePixelPNG, want: http.StatusUnauthorized},
		{name: "missing photo", token: token, location: "Lake", want: http.StatusBadRequest},
		{name: "missing location", token: token, filename: "catch.png", photo: onePixelPNG, want: http.StatusBadRequest},
		{name: "blank location", token: token, location: "   ", filename: "catch.png", photo: onePixelPNG, want: http.StatusBadRequest},
		{name: "not an image", token: token, location: "Lake", filename: "fake.png", photo: []byte("not an image"), want: http.StatusUnsupportedMediaType},
		{name: "empty photo", token: token, location: "Lake", filename: "empty.png", photo: []byte{}, want: http.StatusUnsupportedMediaType},
		{name: "AI failure", token: token, location: "Lake", filename: "error.png", photo: onePixelPNG, want: http.StatusBadGateway},
		{name: "invalid AI result", token: token, location: "Lake", filename: "invalid.png", photo: onePixelPNG, want: http.StatusBadGateway},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			rec := env.upload(t, tc.token, tc.location, tc.filename, tc.photo)
			if rec.Code != tc.want {
				t.Fatalf("want %d, got %d: %s", tc.want, rec.Code, rec.Body.String())
			}
		})
	}
	if got := env.countRows(t, "catches"); got != 0 {
		t.Fatalf("rejected uploads must not create rows, found %d", got)
	}

	oversized := make([]byte, 20<<20+1)
	rec := env.upload(t, token, "Lake", "huge.png", oversized)
	if rec.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("oversized upload: want 413, got %d: %s", rec.Code, rec.Body.String())
	}
	if got := env.countRows(t, "catches"); got != 0 {
		t.Fatalf("oversized upload must not create rows, found %d", got)
	}
}

func TestLeaderboardAggregatesAndOrdersRealCatches(t *testing.T) {
	env := newTestEnvironment(t)
	alice, aliceToken := env.registerAndLogin(t, "Alice", "alice@example.com")
	bob, bobToken := env.registerAndLogin(t, "Bob", "bob@example.com")
	carol, _ := env.registerAndLogin(t, "Carol", "carol@example.com")

	for _, filename := range []string{"light.png", "heavy.png"} {
		if rec := env.upload(t, aliceToken, "Lake One", filename, onePixelPNG); rec.Code != http.StatusCreated {
			t.Fatalf("Alice upload %s: %d %s", filename, rec.Code, rec.Body.String())
		}
	}
	if rec := env.upload(t, bobToken, "Lake Two", "catch.png", onePixelPNG); rec.Code != http.StatusCreated {
		t.Fatalf("Bob upload: %d %s", rec.Code, rec.Body.String())
	}

	rec := env.request(t, http.MethodGet, "/api/leaderboard", nil, "")
	var board []leaderboardEntry
	decodeJSON(t, rec, &board)
	if rec.Code != http.StatusOK || len(board) != 3 {
		t.Fatalf("leaderboard: %d %s", rec.Code, rec.Body.String())
	}
	wantOrder := []struct {
		id     string
		name   string
		weight float64
		count  int
		rank   int
	}{
		{alice.ID.String(), "Alice", 9.75, 2, 1},
		{bob.ID.String(), "Bob", 3.5, 1, 2},
		{carol.ID.String(), "Carol", 0, 0, 3},
	}
	for i, want := range wantOrder {
		got := board[i]
		if got.UserID != want.id || got.Nickname != want.name || got.CatchCount != want.count ||
			got.Rank != want.rank || math.Abs(got.TotalWeight-want.weight) > 0.000001 {
			t.Fatalf("rank %d: want %+v, got %+v", i+1, want, got)
		}
	}

	rec = env.request(t, http.MethodGet, "/api/catches", nil, aliceToken)
	var catches []models.Catch
	decodeJSON(t, rec, &catches)
	if rec.Code != http.StatusOK || len(catches) != 2 || catches[0].UserID != alice.ID {
		t.Fatalf("Alice must see only her two catches: %d %s", rec.Code, rec.Body.String())
	}
	for _, c := range catches {
		if c.UserID != alice.ID {
			t.Fatalf("another user's catch leaked into the list: %+v", c)
		}
	}
}

func TestRepositoryConflictIsMappedWithoutDriverLeak(t *testing.T) {
	env := newTestEnvironment(t)
	users := repository.NewUserRepository(env.db)
	first := &models.User{ID: mustUUID(t), Nickname: "One", Email: "same@example.com", PasswordHash: "hash"}
	if err := users.Create(context.Background(), first); err != nil {
		t.Fatalf("create first user: %v", err)
	}
	second := &models.User{ID: mustUUID(t), Nickname: "Two", Email: "same@example.com", PasswordHash: "hash"}
	if err := users.Create(context.Background(), second); err != repository.ErrConflict {
		t.Fatalf("duplicate email must return ErrConflict, got %v", err)
	}
}
