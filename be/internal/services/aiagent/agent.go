package aiagent

import "context"

// CatchAnalysis is the structured estimate produced by an AI agent for an uploaded photo.
type CatchAnalysis struct {
	Species  string  `json:"species"`
	WeightKg float64 `json:"weight_kg"`
	LengthCm int     `json:"length_cm"`
}

// Agent analyzes a catch photo and returns its estimated measurements.
type Agent interface {
	AnalyzeCatch(ctx context.Context, imageData []byte, filename string) (*CatchAnalysis, error)
}
