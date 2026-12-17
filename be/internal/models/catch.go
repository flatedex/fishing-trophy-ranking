package models

import (
	"time"

	"github.com/google/uuid"
)

type Catch struct {
	ID         uuid.UUID   `db:"id" json:"id"`
	UserID     uuid.UUID   `db:"user_id" json:"user_id"`
	Species    string      `db:"species" json:"species"`
	WeightKg   float64     `db:"weight_kg" json:"weight_kg"`
	LengthCm   *int        `db:"length_cm" json:"length_cm,omitempty"`
	Location   string      `db:"location" json:"location"`
	PhotoData  []byte      `db:"photo_data" json:"-"`
	AIResponse interface{} `db:"ai_response" json:"-"`
	CreatedAt  time.Time   `db:"created_at" json:"created_at"`
	UpdatedAt  time.Time   `db:"updated_at" json:"updated_at"`
}
