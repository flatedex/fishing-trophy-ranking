package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/config"
	db "github.com/flatedex/fishing-trophy-ranking/be/internal/database"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/server"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/services/aiagent"
)

func main() {
	cfg := config.Load()

	database, err := db.Connect(cfg)
	if err != nil {
		log.Fatal("Failed to connect to database: ", err)
	}
	defer database.Close()

	var aiAgent aiagent.Agent = &aiagent.MockAgent{}
	switch cfg.AIProvider {
	case "mock":
		// Local deterministic stub; no external requests are made.
	case "http":
		if cfg.AIAgentURL == "" || cfg.AIAgentModel == "" {
			log.Fatal("AI_AGENT_URL and AI_AGENT_MODEL are required when AI_PROVIDER=http")
		}
		aiAgent = aiagent.NewHTTPAgent(cfg.AIAgentURL, cfg.AIAgentAPIKey, cfg.AIAgentModel)
	default:
		log.Fatalf("Unsupported AI_PROVIDER %q: use mock or http", cfg.AIProvider)
	}

	srv := &http.Server{
		Addr:              ":" + cfg.ServerPort,
		Handler:           server.NewRouter(cfg, database, aiAgent),
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		log.Printf("Server starting on :%s", cfg.ServerPort)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatal("Failed to start server: ", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Fatal("Failed to stop server gracefully: ", err)
	}
}
