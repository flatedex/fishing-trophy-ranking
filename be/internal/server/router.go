package server

import (
	"database/sql"
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/config"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/handlers"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/middleware"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/repository"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/services/aiagent"
)

// NewRouter wires HTTP handlers to the repositories and services.
func NewRouter(cfg *config.Config, db *sql.DB, aiAgent aiagent.Agent) *gin.Engine {
	userRepo := repository.NewUserRepository(db)
	catchRepo := repository.NewCatchRepository(db)

	authHandler := handlers.NewAuthHandler(userRepo, cfg)
	catchHandler := handlers.NewCatchHandler(catchRepo, aiAgent)
	leaderboardHandler := handlers.NewLeaderboardHandler(catchRepo)

	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	r.GET("/healthz", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	auth := r.Group("/api/auth")
	{
		auth.POST("/register", authHandler.Register)
		auth.POST("/login", authHandler.Login)
	}

	protected := r.Group("/api")
	protected.Use(middleware.AuthRequired(cfg))
	{
		protected.GET("/auth/me", authHandler.Me)
		protected.POST("/catches", catchHandler.UploadCatch)
		protected.GET("/catches", catchHandler.GetMyCatches)
		protected.GET("/catches/:id/photo", catchHandler.GetPhoto)
	}

	r.GET("/api/leaderboard", leaderboardHandler.GetLeaderboard)

	return r
}
