package repository

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"

	"github.com/Masterminds/squirrel"
	"github.com/google/uuid"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/models"
)

type CatchRepository struct {
	db *sql.DB
	sq squirrel.StatementBuilderType
}

func NewCatchRepository(db *sql.DB) *CatchRepository {
	return &CatchRepository{
		db: db,
		sq: squirrel.StatementBuilder.PlaceholderFormat(squirrel.Dollar),
	}
}

func (r *CatchRepository) Create(ctx context.Context, catch *models.Catch) error {
	aiResponse, err := json.Marshal(catch.AIResponse)
	if err != nil {
		return err
	}

	query := r.sq.Insert("catches").
		Columns(
			"id",
			"user_id",
			"species",
			"weight_kg",
			"length_cm",
			"location",
			"photo_data",
			"ai_response",
		).
		Values(
			catch.ID,
			catch.UserID,
			catch.Species,
			catch.WeightKg,
			catch.LengthCm,
			catch.Location,
			catch.PhotoData,
			string(aiResponse),
		).
		Suffix("RETURNING created_at, updated_at")

	sqlStr, args, err := query.ToSql()
	if err != nil {
		return err
	}

	return r.db.QueryRowContext(ctx, sqlStr, args...).Scan(&catch.CreatedAt, &catch.UpdatedAt)
}

func (r *CatchRepository) GetByUser(ctx context.Context, userID uuid.UUID) ([]models.Catch, error) {
	query := r.sq.Select("*").
		From("catches").
		Where(
			squirrel.Eq{
				"user_id": userID,
			},
		).
		OrderBy("created_at DESC")

	sqlStr, args, err := query.ToSql()
	if err != nil {
		return nil, err
	}

	rows, err := r.db.QueryContext(ctx, sqlStr, args...)
	if err != nil {
		return nil, err
	}

	defer rows.Close()

	catches := make([]models.Catch, 0)
	for rows.Next() {
		var c models.Catch
		err := rows.Scan(&c.ID, &c.UserID, &c.Species, &c.WeightKg, &c.LengthCm, &c.Location, &c.PhotoData, &c.AIResponse, &c.CreatedAt, &c.UpdatedAt)
		if err != nil {
			return nil, err
		}
		catches = append(catches, c)
	}

	return catches, rows.Err()
}

func (r *CatchRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Catch, error) {
	query := r.sq.Select("*").
		From("catches").
		Where(
			squirrel.Eq{
				"id": id,
			},
		)

	sqlStr, args, err := query.ToSql()
	if err != nil {
		return nil, err
	}

	var c models.Catch
	err = r.db.QueryRowContext(ctx, sqlStr, args...).Scan(
		&c.ID, &c.UserID, &c.Species, &c.WeightKg, &c.LengthCm, &c.Location, &c.PhotoData, &c.AIResponse, &c.CreatedAt, &c.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}

		return nil, err
	}

	return &c, err
}

// LeaderboardEntry – структура для рейтинга
type LeaderboardEntry struct {
	Rank        int     `json:"rank"`
	UserID      string  `json:"user_id"`
	Nickname    string  `json:"nickname"`
	TotalWeight float64 `json:"total_weight"`
	CatchCount  int     `json:"catch_count"`
}

func (r *CatchRepository) GetLeaderboard(ctx context.Context) ([]LeaderboardEntry, error) {
	query := r.sq.Select(
		"ROW_NUMBER() OVER (ORDER BY COALESCE(SUM(c.weight_kg), 0) DESC, u.id ASC) AS rank",
		"u.id AS user_id",
		"u.nickname",
		"COALESCE(SUM(c.weight_kg), 0) AS total_weight",
		"COUNT(c.id) AS catch_count",
	).
		From("users u").
		LeftJoin("catches c ON u.id = c.user_id").
		GroupBy("u.id", "u.nickname").
		OrderBy("total_weight DESC", "u.id ASC")

	sqlStr, args, err := query.ToSql()
	if err != nil {
		return nil, err
	}

	rows, err := r.db.QueryContext(ctx, sqlStr, args...)
	if err != nil {
		return nil, err
	}

	defer rows.Close()

	entries := make([]LeaderboardEntry, 0)
	for rows.Next() {
		var e LeaderboardEntry
		err := rows.Scan(&e.Rank, &e.UserID, &e.Nickname, &e.TotalWeight, &e.CatchCount)
		if err != nil {
			return nil, err
		}
		entries = append(entries, e)
	}

	return entries, rows.Err()
}
