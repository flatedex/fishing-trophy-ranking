package aiagent

import "context"

// MockAgent is a deterministic local stub that does not inspect the image.
type MockAgent struct{}

func (m *MockAgent) AnalyzeCatch(ctx context.Context, imageData []byte, filename string) (*CatchAnalysis, error) {
	return &CatchAnalysis{
		Species:  "Mock Bass",
		WeightKg: 3.5,
		LengthCm: 45,
	}, nil
}
