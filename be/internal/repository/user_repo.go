package repository

import (
	"context"
	"database/sql"

	"github.com/Masterminds/squirrel"
	"github.com/google/uuid"

	"github.com/flatedex/fishing-trophy-ranking/be/internal/models"
)

type UserRepository struct {
	db *sql.DB
	sq squirrel.StatementBuilderType
}

func NewUserRepository(db *sql.DB) *UserRepository {
	return &UserRepository{
		db: db,
		sq: squirrel.StatementBuilder.PlaceholderFormat(squirrel.Dollar),
	}
}

func (r *UserRepository) Create(ctx context.Context, user *models.User) error {
	query := r.sq.Insert("users").
		Columns("id", "nickname", "email", "password_hash").
		Values(user.ID, user.Nickname, user.Email, user.PasswordHash).
		Suffix("RETURNING id, created_at, updated_at")

	sqlStr, args, err := query.ToSql()
	if err != nil {
		return err
	}
	err = r.db.QueryRowContext(ctx, sqlStr, args...).Scan(&user.ID, &user.CreatedAt, &user.UpdatedAt)
	return mapWriteError(err)
}

func (r *UserRepository) GetByEmail(ctx context.Context, email string) (*models.User, error) {
	query := r.sq.Select("*").From("users").Where(squirrel.Eq{"email": email})
	sqlStr, args, err := query.ToSql()
	if err != nil {
		return nil, err
	}
	var user models.User
	err = r.db.QueryRowContext(ctx, sqlStr, args...).Scan(
		&user.ID, &user.Nickname, &user.Email, &user.PasswordHash,
		&user.CreatedAt, &user.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	return &user, err
}

func (r *UserRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.User, error) {
	query := r.sq.Select("*").From("users").Where(squirrel.Eq{"id": id})
	sqlStr, args, err := query.ToSql()
	if err != nil {
		return nil, err
	}
	var user models.User
	err = r.db.QueryRowContext(ctx, sqlStr, args...).Scan(
		&user.ID, &user.Nickname, &user.Email, &user.PasswordHash,
		&user.CreatedAt, &user.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	return &user, err
}
