package aiagent

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestHTTPAgentAnalyzeCatch(t *testing.T) {
	var received struct {
		Model    string `json:"model"`
		Messages []struct {
			Role    string `json:"role"`
			Content []struct {
				Type     string `json:"type"`
				ImageURL struct {
					URL string `json:"url"`
				} `json:"image_url"`
			} `json:"content"`
		} `json:"messages"`
	}
	var authorization string

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authorization = r.Header.Get("Authorization")
		if err := json.NewDecoder(r.Body).Decode(&received); err != nil {
			t.Errorf("decode request: %v", err)
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(w, `{"choices":[{"message":{"content":"{\"species\":\"Northern Pike\",\"weight_kg\":8.5,\"length_cm\":112}"}}]}`)
	}))
	defer server.Close()

	agent := NewHTTPAgent(server.URL, "test-key", "test-vision-model")
	analysis, err := agent.AnalyzeCatch(context.Background(), []byte("\x89PNG\r\n\x1a\npayload"), "pike.png")
	if err != nil {
		t.Fatalf("AnalyzeCatch: %v", err)
	}
	if analysis.Species != "Northern Pike" || analysis.WeightKg != 8.5 || analysis.LengthCm != 112 {
		t.Fatalf("unexpected analysis: %+v", analysis)
	}
	if authorization != "Bearer test-key" {
		t.Fatalf("unexpected authorization header: %q", authorization)
	}
	if received.Model != "test-vision-model" {
		t.Fatalf("unexpected model: %q", received.Model)
	}
	if len(received.Messages) != 1 || len(received.Messages[0].Content) != 2 {
		t.Fatalf("unexpected messages payload: %+v", received.Messages)
	}
	imageURL := received.Messages[0].Content[1].ImageURL.URL
	if !strings.HasPrefix(imageURL, "data:image/png;base64,") {
		t.Fatalf("unexpected image data URL: %q", imageURL)
	}
}

func TestHTTPAgentDoesNotSendEmptyAuthorization(t *testing.T) {
	var authorization string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authorization = r.Header.Get("Authorization")
		_, _ = io.WriteString(w, `{"choices":[{"message":{"content":"{\"species\":\"Perch\",\"weight_kg\":0.4,\"length_cm\":22}"}}]}`)
	}))
	defer server.Close()

	agent := NewHTTPAgent(server.URL, "", "test-vision-model")
	if _, err := agent.AnalyzeCatch(context.Background(), []byte("image"), "perch.png"); err != nil {
		t.Fatalf("AnalyzeCatch: %v", err)
	}
	if authorization != "" {
		t.Fatalf("empty key must omit Authorization, got %q", authorization)
	}
}

func TestHTTPAgentErrors(t *testing.T) {
	tests := []struct {
		name    string
		status  int
		body    string
		wantErr string
	}{
		{name: "upstream status", status: http.StatusServiceUnavailable, wantErr: "AI agent request failed"},
		{name: "no choices", status: http.StatusOK, body: `{"choices":[]}`, wantErr: "returned no choices"},
		{name: "invalid content JSON", status: http.StatusOK, body: `{"choices":[{"message":{"content":"not-json"}}]}`, wantErr: "failed to parse AI agent response"},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				w.WriteHeader(tc.status)
				_, _ = io.WriteString(w, tc.body)
			}))
			defer server.Close()

			agent := NewHTTPAgent(server.URL, "", "test-vision-model")
			_, err := agent.AnalyzeCatch(context.Background(), []byte("image"), "fish.png")
			if err == nil || !strings.Contains(err.Error(), tc.wantErr) {
				t.Fatalf("want error containing %q, got %v", tc.wantErr, err)
			}
		})
	}
}
