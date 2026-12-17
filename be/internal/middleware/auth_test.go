package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/config"
)

func signedToken(t *testing.T, method jwt.SigningMethod, secret string, claims jwt.MapClaims) string {
	t.Helper()
	value, err := jwt.NewWithClaims(method, claims).SignedString([]byte(secret))
	if err != nil {
		t.Fatalf("sign token: %v", err)
	}
	return value
}

func TestAuthRequired(t *testing.T) {
	gin.SetMode(gin.TestMode)
	cfg := &config.Config{JWTSecret: "middleware-test-secret"}
	userID := uuid.NewString()

	router := gin.New()
	router.Use(AuthRequired(cfg))
	router.GET("/private", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"user_id": c.GetString("user_id")})
	})

	validClaims := func() jwt.MapClaims {
		return jwt.MapClaims{"user_id": userID, "exp": time.Now().Add(time.Hour).Unix()}
	}
	requests := []struct {
		name       string
		header     string
		wantStatus int
	}{
		{name: "missing", wantStatus: http.StatusUnauthorized},
		{name: "wrong scheme", header: "Basic abc", wantStatus: http.StatusUnauthorized},
		{name: "malformed", header: "Bearer not-a-jwt", wantStatus: http.StatusUnauthorized},
		{name: "wrong secret", header: "Bearer " + signedToken(t, jwt.SigningMethodHS256, "wrong", validClaims()), wantStatus: http.StatusUnauthorized},
		{name: "expired", header: "Bearer " + signedToken(t, jwt.SigningMethodHS256, cfg.JWTSecret, jwt.MapClaims{"user_id": userID, "exp": time.Now().Add(-time.Hour).Unix()}), wantStatus: http.StatusUnauthorized},
		{name: "wrong algorithm", header: "Bearer " + signedToken(t, jwt.SigningMethodHS384, cfg.JWTSecret, validClaims()), wantStatus: http.StatusUnauthorized},
		{name: "missing user", header: "Bearer " + signedToken(t, jwt.SigningMethodHS256, cfg.JWTSecret, jwt.MapClaims{"exp": time.Now().Add(time.Hour).Unix()}), wantStatus: http.StatusUnauthorized},
		{name: "invalid user", header: "Bearer " + signedToken(t, jwt.SigningMethodHS256, cfg.JWTSecret, jwt.MapClaims{"user_id": "nope", "exp": time.Now().Add(time.Hour).Unix()}), wantStatus: http.StatusUnauthorized},
		{name: "valid", header: "Bearer " + signedToken(t, jwt.SigningMethodHS256, cfg.JWTSecret, validClaims()), wantStatus: http.StatusOK},
	}

	for _, tc := range requests {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/private", nil)
			if tc.header != "" {
				req.Header.Set("Authorization", tc.header)
			}
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, req)
			if rec.Code != tc.wantStatus {
				t.Fatalf("want %d, got %d: %s", tc.wantStatus, rec.Code, rec.Body.String())
			}
		})
	}
}
