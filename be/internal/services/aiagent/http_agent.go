package aiagent

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

// HTTPAgent sends the photo to a configurable chat-completions endpoint.
type HTTPAgent struct {
	endpoint string
	apiKey   string
	model    string
	client   *http.Client
}

func NewHTTPAgent(endpoint, apiKey, model string) *HTTPAgent {
	return &HTTPAgent{
		endpoint: endpoint,
		apiKey:   apiKey,
		model:    model,
		client:   &http.Client{Timeout: 30 * time.Second},
	}
}

func (a *HTTPAgent) AnalyzeCatch(ctx context.Context, imageData []byte, filename string) (*CatchAnalysis, error) {
	base64Str := base64.StdEncoding.EncodeToString(imageData)
	imageType := http.DetectContentType(imageData)

	prompt := `Analyze this fish photo and return a JSON with fields: species (string), weight_kg (float), length_cm (int). Only valid JSON.`

	payload := map[string]interface{}{
		"model": a.model,
		"messages": []interface{}{
			map[string]interface{}{
				"role": "user",
				"content": []interface{}{
					map[string]interface{}{"type": "text", "text": prompt},
					map[string]interface{}{
						"type":      "image_url",
						"image_url": map[string]string{"url": "data:" + imageType + ";base64," + base64Str},
					},
				},
			},
		},
		"temperature":     0.2,
		"max_tokens":      200,
		"response_format": map[string]string{"type": "json_object"},
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, a.endpoint, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	if a.apiKey != "" {
		req.Header.Set("Authorization", "Bearer "+a.apiKey)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := a.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("AI agent request failed: %s", resp.Status)
	}

	var result struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}
	if len(result.Choices) == 0 {
		return nil, fmt.Errorf("AI agent returned no choices")
	}

	var analysis CatchAnalysis
	if err := json.Unmarshal([]byte(result.Choices[0].Message.Content), &analysis); err != nil {
		return nil, fmt.Errorf("failed to parse AI agent response: %v", err)
	}
	return &analysis, nil
}
