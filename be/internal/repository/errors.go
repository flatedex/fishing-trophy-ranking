package repository

import (
	"errors"

	"github.com/lib/pq"
)

// ErrConflict reports a unique-constraint violation without leaking driver details.
var ErrConflict = errors.New("record conflicts with existing data")

func mapWriteError(err error) error {
	var pqErr *pq.Error
	if errors.As(err, &pqErr) && pqErr.Code == "23505" {
		return ErrConflict
	}
	return err
}
