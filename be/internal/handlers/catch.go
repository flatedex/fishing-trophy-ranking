package handlers

import (
	"errors"
	"io"
	"log"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/models"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/repository"
	"github.com/flatedex/fishing-trophy-ranking/be/internal/services/aiagent"
)

const (
	maxPhotoBytes       = 20 << 20
	maxMultipartBytes   = maxPhotoBytes + (1 << 20)
	allowedImageTypes   = "image/jpeg, image/png, image/webp"
	photoRequiredErrMsg = "photo is required"
)

var allowedPhotoTypes = map[string]struct{}{
	"image/jpeg": {},
	"image/png":  {},
	"image/webp": {},
}

type CatchHandler struct {
	catchRepo *repository.CatchRepository
	aiAgent   aiagent.Agent
}

func NewCatchHandler(catchRepo *repository.CatchRepository, aiAgent aiagent.Agent) *CatchHandler {
	return &CatchHandler{catchRepo: catchRepo, aiAgent: aiAgent}
}

func (h *CatchHandler) UploadCatch(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		return
	}

	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxMultipartBytes)
	file, header, err := c.Request.FormFile("photo")
	if err != nil {
		var maxBytesErr *http.MaxBytesError
		if errors.As(err, &maxBytesErr) {
			c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "photo must be 20 MB or smaller"})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": photoRequiredErrMsg})
		return
	}
	defer file.Close()

	if header.Size > maxPhotoBytes {
		c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "photo must be 20 MB or smaller"})
		return
	}

	location := strings.TrimSpace(c.PostForm("location"))
	if location == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "location is required"})
		return
	}

	photoBytes, err := io.ReadAll(io.LimitReader(file, maxPhotoBytes+1))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to read photo"})
		return
	}
	if len(photoBytes) > maxPhotoBytes {
		c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "photo must be 20 MB or smaller"})
		return
	}

	contentType := http.DetectContentType(photoBytes)
	if _, allowed := allowedPhotoTypes[contentType]; !allowed {
		c.JSON(http.StatusUnsupportedMediaType, gin.H{"error": "photo must be one of: " + allowedImageTypes})
		return
	}

	analysis, err := h.aiAgent.AnalyzeCatch(c.Request.Context(), photoBytes, header.Filename)
	if err != nil {
		log.Printf("AI agent analysis failed: %v", err)
		c.JSON(http.StatusBadGateway, gin.H{"error": "catch analysis failed"})
		return
	}
	if analysis == nil || strings.TrimSpace(analysis.Species) == "" || analysis.WeightKg <= 0 || analysis.LengthCm <= 0 {
		c.JSON(http.StatusBadGateway, gin.H{"error": "AI agent returned an invalid catch analysis"})
		return
	}
	analysis.Species = strings.TrimSpace(analysis.Species)

	catch := &models.Catch{
		ID:         uuid.New(),
		UserID:     userID,
		Species:    analysis.Species,
		WeightKg:   analysis.WeightKg,
		LengthCm:   &analysis.LengthCm,
		Location:   location,
		PhotoData:  photoBytes,
		AIResponse: analysis,
	}

	if err := h.catchRepo.Create(c.Request.Context(), catch); err != nil {
		log.Printf("failed to save catch: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to save catch"})
		return
	}

	c.JSON(http.StatusCreated, catch)
}

// GetPhoto returns a catch photo to its owner.
func (h *CatchHandler) GetPhoto(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		return
	}

	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	catch, err := h.catchRepo.GetByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "database error"})
		return
	}
	if catch == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "catch not found"})
		return
	}
	if catch.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "you cannot view this photo"})
		return
	}

	contentType := http.DetectContentType(catch.PhotoData)
	if _, allowed := allowedPhotoTypes[contentType]; !allowed {
		contentType = "application/octet-stream"
	}
	c.Header("Cache-Control", "private, max-age=300")
	c.Data(http.StatusOK, contentType, catch.PhotoData)
}

// GetMyCatches lists catches belonging to the authenticated user.
func (h *CatchHandler) GetMyCatches(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		return
	}

	catches, err := h.catchRepo.GetByUser(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "database error"})
		return
	}
	c.JSON(http.StatusOK, catches)
}
