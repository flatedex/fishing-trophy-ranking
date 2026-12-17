package ai

import (
	"context"
)

type MockAIService struct{}

func (m *MockAIService) RecognizeFish(ctx context.Context, imageData []byte, filename string) (*RecognitionResult, error) {
	return &RecognitionResult{
		Species:  "Mock Bass",
		WeightKg: 3.5,
		LengthCm: 45,
	}, nil
}
