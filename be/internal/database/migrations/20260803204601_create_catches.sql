-- +goose Up
-- +goose StatementBegin

CREATE TABLE catches (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    species         VARCHAR(255) NOT NULL,
    weight_kg       DECIMAL(10,2) NOT NULL CHECK (weight_kg > 0),
    length_cm       INTEGER CHECK (length_cm IS NULL OR length_cm > 0),
    location        TEXT NOT NULL,
    photo_data      BYTEA NOT NULL,
    ai_response     JSONB NOT NULL,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_catches_user_id ON catches(user_id);
CREATE INDEX idx_catches_created_at ON catches(created_at);

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

DROP TABLE catches;

-- +goose StatementEnd
