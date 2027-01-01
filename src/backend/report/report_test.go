package report

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/davidschlachter/lychnos/src/backend/budget"
)

func TestCategorySummariesWithoutCurrentBudget(t *testing.T) {
	for _, name := range []string{"no budgets", "past budget only"} {
		t.Run(name, func(t *testing.T) {
			db, mock, err := sqlmock.New()
			if err != nil {
				t.Fatal(err)
			}
			defer db.Close()

			rows := sqlmock.NewRows([]string{"id", "start", "end", "reporting_interval"})
			if name == "past budget only" {
				now := time.Now()
				rows.AddRow(1, now.AddDate(-2, 0, 0), now.AddDate(-1, 0, 0), 1)
			}
			mock.ExpectQuery("SELECT .* FROM budgets").WillReturnRows(rows)

			reports := Reports{b: budget.New(db)}
			w := httptest.NewRecorder()
			reports.Handle(w, httptest.NewRequest(http.MethodGet, "/api/reports/categorysummary/", nil))
			if w.Code != http.StatusOK || strings.TrimSpace(w.Body.String()) != "[]" {
				t.Fatalf("expected 200 with [], got %d %s", w.Code, w.Body.String())
			}
			if err := mock.ExpectationsWereMet(); err != nil {
				t.Fatal(err)
			}
		})
	}
}
