package handlers

import (
	"github.com/gin-gonic/gin"
	"net/http"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/repository"
)

type LeaderboardHandler struct {
	catchRepo *repository.CatchRepository
}

func NewLeaderboardHandler(catchRepo *repository.CatchRepository) *LeaderboardHandler {
	return &LeaderboardHandler{catchRepo: catchRepo}
}

func (h *LeaderboardHandler) GetLeaderboard(c *gin.Context) {
	entries, err := h.catchRepo.GetLeaderboard(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to get leaderboard"})
		return
	}
	c.JSON(http.StatusOK, entries)
}
