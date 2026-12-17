package ai

import (
	"context"
)

type RecognitionResult struct {
	Species  string  `json:"species"`
	WeightKg float64 `json:"weight_kg"`
	LengthCm int     `json:"length_cm"`
}

type AIService interface {
	RecognizeFish(ctx context.Context, imageData []byte, filename string) (*RecognitionResult, error)
}
