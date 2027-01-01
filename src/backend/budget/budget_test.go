package budget_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/davidschlachter/lychnos/src/backend/budget"
)

func TestHandle(t *testing.T) {

	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("Unexpected error opening mock database connection: %s\n", err)
	}
	defer db.Close()

	start2021 := time.Date(2021, 1, 1, 0, 0, 0, 0, time.Local)
	end2021 := start2021.AddDate(1, 0, 0).Add(-time.Second)
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT EXISTS").WillReturnRows(sqlmock.NewRows([]string{"overlap"}).AddRow(false))
	mock.ExpectExec("INSERT INTO budgets").
		WithArgs(start2021.UTC().Format(time.DateTime), end2021.UTC().Format(time.DateTime), 0).
		WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectCommit()
	mock.ExpectQuery(`SELECT id, start, end, reporting_interval FROM budgets;`).
		WillReturnRows(sqlmock.NewRows([]string{"id", "start", "end", "reporting_interval"}).
			AddRow(1, start2021, end2021, 0))
	mock.ExpectQuery(`SELECT id, start, end, reporting_interval FROM budgets WHERE id = \?;`).
		WithArgs("1").WillReturnRows(sqlmock.NewRows([]string{"id", "start", "end", "reporting_interval"}).
		AddRow(1, start2021, end2021, 0))
	start2022 := time.Date(2022, 1, 1, 0, 0, 0, 0, time.Local)
	end2022 := start2022.AddDate(1, 0, 0).Add(-time.Second)
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT id FROM budgets").WithArgs(1).WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow(1))
	mock.ExpectQuery("SELECT EXISTS").WillReturnRows(sqlmock.NewRows([]string{"overlap"}).AddRow(false))
	mock.ExpectExec("UPDATE budgets").
		WithArgs(start2022.UTC().Format(time.DateTime), end2022.UTC().Format(time.DateTime), 0, 1).
		WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectCommit()
	mock.ExpectExec(`DELETE FROM budgets WHERE id`).WithArgs(1).
		WillReturnResult(sqlmock.NewResult(1, 1))

	b := budget.New(db)

	// Create
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/api/budgets/", strings.NewReader("start=2021-01-01%2000%3A00%3A00&end=2021-12-31%2023%3A59%3A59"))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	b.Handle(w, req)
	if w.Result().StatusCode != http.StatusCreated {
		t.Fatalf("Status code = %d, want %d\n", w.Result().StatusCode, http.StatusCreated)
	}

	// Find
	w = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodGet, "/api/budgets/", nil)
	b.Handle(w, req)
	if w.Result().StatusCode != http.StatusOK {
		t.Fatalf("Status code = %d, want %d\n", w.Result().StatusCode, http.StatusOK)
	}
	var results []budget.Budget
	json.NewDecoder(w.Body).Decode(&results)
	if len(results) != 1 {
		t.Fatalf("No budgets found, want 1")
	}

	// Fetch
	w = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodGet, "/api/budgets/1", nil)
	b.Handle(w, req)
	if w.Result().StatusCode != http.StatusOK {
		t.Fatalf("Status code = %d, want %d\n", w.Result().StatusCode, http.StatusOK)
	}
	json.NewDecoder(w.Body).Decode(&results)
	if len(results) != 1 {
		t.Fatalf("No budgets found, want 1")
	}

	// Update
	w = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/budgets/", strings.NewReader("id=1&start=2022-01-01%2000%3A00%3A00&end=2022-12-31%2023%3A59%3A59"))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	b.Handle(w, req)
	if w.Result().StatusCode != http.StatusCreated {
		t.Fatalf("Status code = %d, want %d\n", w.Result().StatusCode, http.StatusCreated)
	}

	// Delete
	w = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodDelete, "/api/budgets/1", nil)
	b.Handle(w, req)
	if w.Result().StatusCode != http.StatusNoContent {
		t.Fatalf("Status code = %d, want %d\n", w.Result().StatusCode, http.StatusNoContent)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("there were unfulfilled expectations: %s", err)
	}
}
