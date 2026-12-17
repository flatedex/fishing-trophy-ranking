package ai

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

type DeepSeekService struct {
	apiURL string
	apiKey string
	client *http.Client
}

func NewDeepSeekService(apiURL, apiKey string) *DeepSeekService {
	return &DeepSeekService{
		apiURL: apiURL,
		apiKey: apiKey,
		client: &http.Client{Timeout: 30 * time.Second},
	}
}

func (s *DeepSeekService) RecognizeFish(ctx context.Context, imageData []byte, filename string) (*RecognitionResult, error) {
	base64Str := base64.StdEncoding.EncodeToString(imageData)
	imageType := http.DetectContentType(imageData)

	prompt := `Analyze this fish photo and return a JSON with fields: species (string), weight_kg (float), length_cm (int). Only valid JSON.`

	payload := map[string]interface{}{
		"model": "deepseek-vl", // или "deepseek-chat" с мультимодальностью
		"messages": []interface{}{
			map[string]interface{}{
				"role": "user",
				"content": []interface{}{
					map[string]interface{}{"type": "text", "text": prompt},
					map[string]interface{}{"type": "image_url", "image_url": map[string]string{"url": "data:" + imageType + ";base64," + base64Str}},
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
	req, err := http.NewRequestWithContext(ctx, "POST", s.apiURL, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+s.apiKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("deepseek API error: %s", resp.Status)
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
		return nil, fmt.Errorf("no choices from deepseek")
	}

	var rec RecognitionResult
	if err := json.Unmarshal([]byte(result.Choices[0].Message.Content), &rec); err != nil {
		return nil, fmt.Errorf("failed to parse AI response: %v", err)
	}
	return &rec, nil
}
