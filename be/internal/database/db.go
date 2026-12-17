package db

import (
	"database/sql"
	"net"
	"net/url"

	_ "github.com/lib/pq"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/config"
)

func Connect(cfg *config.Config) (*sql.DB, error) {
	connURL := &url.URL{
		Scheme:   "postgres",
		User:     url.UserPassword(cfg.DBUser, cfg.DBPassword),
		Host:     net.JoinHostPort(cfg.DBHost, cfg.DBPort),
		Path:     cfg.DBName,
		RawQuery: "sslmode=disable",
	}
	connStr := connURL.String()
	db, err := sql.Open("postgres", connStr)
	if err != nil {
		return nil, err
	}
	if err = db.Ping(); err != nil {
		db.Close()
		return nil, err
	}
	return db, nil
}
