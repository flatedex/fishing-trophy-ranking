package main

import (
	"context"
	"log"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/config"
	db "github.com/flatedex/fishing-trophy-ranking/be/internal/database"
)

func main() {
	cfg := config.Load()

	database, err := db.Connect(cfg)
	if err != nil {
		log.Fatal("Failed to connect to database: ", err)
	}
	defer database.Close()

	if err := db.Migrate(context.Background(), database); err != nil {
		log.Fatal("Failed to apply migrations: ", err)
	}

	log.Println("Database migrations applied")
}
