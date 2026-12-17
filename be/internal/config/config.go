package config

import (
	"os"
)

type Config struct {
	ServerPort    string
	DBHost        string
	DBPort        string
	DBUser        string
	DBPassword    string
	DBName        string
	JWTSecret     string
	AIProvider    string
	AIAgentURL    string
	AIAgentModel  string
	AIAgentAPIKey string
}

func Load() *Config {
	return &Config{
		ServerPort:    getEnv("SERVER_PORT", "8080"),
		DBHost:        getEnv("DB_HOST", "localhost"),
		DBPort:        getEnv("DB_PORT", "5432"),
		DBUser:        getEnv("DB_USER", "postgres"),
		DBPassword:    getEnv("DB_PASSWORD", "postgres"),
		DBName:        getEnv("DB_NAME", "fishing_ranking"),
		JWTSecret:     getEnv("JWT_SECRET", "secret"),
		AIProvider:    getEnv("AI_PROVIDER", "mock"),
		AIAgentURL:    getEnv("AI_AGENT_URL", ""),
		AIAgentModel:  getEnv("AI_AGENT_MODEL", ""),
		AIAgentAPIKey: getEnv("AI_AGENT_API_KEY", ""),
	}
}

func getEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}
