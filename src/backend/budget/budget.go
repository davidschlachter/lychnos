package budget

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/davidschlachter/lychnos/src/backend/httperror"
)

const dateFormat = "2006-01-02 15:04:05"

type Budget struct {
	ID                int       `json:"id"`
	Start             time.Time `json:"start"`
	End               time.Time `json:"end"`
	ReportingInterval int       `json:"reporting_interval"`
}

// Contains includes both endpoints at the database's one-second precision.
func (b Budget) Contains(t time.Time) bool {
	t = t.Truncate(time.Second)
	return !t.Before(b.Start) && !t.After(b.End)
}

type Budgets struct {
	db *sql.DB
}

func New(db *sql.DB) *Budgets {
	return &Budgets{db: db}
}

func (b *Budgets) Handle(w http.ResponseWriter, req *http.Request) {
	log.Printf("%s %s", req.Method, req.RequestURI)
	switch req.Method {
	case "GET":
		hasID := regexp.MustCompile(`/[0-9]+$`)
		if hasID.MatchString(req.URL.Path) {
			b.fetch(w, req)
		} else {
			b.list(w, req)
		}
	case "POST":
		b.upsert(w, req)
	case "DELETE":
		b.delete(w, req)
	default:
		w.WriteHeader(http.StatusNotImplemented)
		fmt.Fprintf(w, "Unsupported method %s", req.Method)
	}
}

func (b *Budgets) fetch(w http.ResponseWriter, req *http.Request) {
	id := req.URL.Path[strings.LastIndex(req.URL.Path, "/")+1:]
	if _, err := strconv.Atoi(id); err != nil {
		httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Could not parse budget ID: %s\n", id))
		return
	}

	budgets, err := b.Fetch(id)
	if err != nil {
		httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Could not fetch budget: %s", err))
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(budgets)
}

func (b *Budgets) Fetch(id string) ([]Budget, error) {
	const q = "SELECT id, start, end, reporting_interval FROM budgets WHERE id = ?;"

	row := b.db.QueryRow(q, id)
	if err := row.Err(); err != nil {
		return nil, err
	}

	var budgets []Budget

	var bgt Budget
	row.Scan(&bgt.ID, &bgt.Start, &bgt.End, &bgt.ReportingInterval)
	budgets = append(budgets, bgt)

	return budgets, nil
}

func (b *Budgets) list(w http.ResponseWriter, req *http.Request) {
	budgets, err := b.List()
	if err != nil {
		httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Could not list budgets: %s", err))
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(budgets)
}

func (b *Budgets) List() ([]Budget, error) {
	const q = "SELECT id, start, end, reporting_interval FROM budgets;"
	rows, err := b.db.Query(q)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var budgets []Budget

	for rows.Next() {
		var bgt Budget
		if err := rows.Scan(&bgt.ID, &bgt.Start, &bgt.End, &bgt.ReportingInterval); err != nil {
			return nil, err
		}
		budgets = append(budgets, bgt)
	}

	return budgets, rows.Err()
}

func (b *Budgets) upsert(w http.ResponseWriter, req *http.Request) {
	var (
		err      error
		interval int
		id       int
	)

	err = req.ParseForm()
	if err != nil {
		httperror.Send(w, req, http.StatusInternalServerError, "Could not parse POST data")
		return
	}

	// Get parameters
	idStr := req.Form.Get("id")
	if len(idStr) == 0 {
		id = 0
	} else {
		id, err = strconv.Atoi(idStr)
		if err != nil || id < 0 {
			httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Could not parse ID: %s", idStr))
			return
		}
	}
	startString := req.Form.Get("start")
	endString := req.Form.Get("end")
	if len(startString) == 0 || len(endString) == 0 {
		httperror.Send(w, req, http.StatusBadRequest, "Must provide start and end datetimes")
		return
	}
	intervalString := req.Form.Get("interval")
	if len(intervalString) == 0 {
		interval = 0
	} else {
		interval, err = strconv.Atoi(intervalString)
		if err != nil {
			httperror.Send(w, req, http.StatusBadRequest, "Interval must be an integer")
			return
		}
	}

	// Form dates use the same local clock as automatically created budgets.
	start, err := time.ParseInLocation(dateFormat, startString, time.Local)
	if err != nil {
		httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Could not parse start time: %s", err))
		return
	}
	end, err := time.ParseInLocation(dateFormat, endString, time.Local)
	if err != nil {
		httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Could not parse end time: %s", err))
		return
	}
	_, err = b.Upsert(id, start, end, interval)
	switch {
	case errors.Is(err, ErrInvalidRange):
		httperror.Send(w, req, http.StatusBadRequest, err.Error())
	case errors.Is(err, ErrBudgetOverlap):
		httperror.Send(w, req, http.StatusConflict, err.Error())
	case errors.Is(err, sql.ErrNoRows):
		httperror.Send(w, req, http.StatusNotFound, "Budget not found")
	case err != nil:
		log.Printf("Saving budget: %v", err)
		httperror.Send(w, req, http.StatusInternalServerError, "Could not save budget")
	default:
		w.WriteHeader(http.StatusCreated)
	}
}

var (
	ErrInvalidRange  = errors.New("start must be before end")
	ErrBudgetOverlap = errors.New("budget overlaps an existing budget")
)

// Upsert creates a budget for ID zero or updates an existing ID.
func (b *Budgets) Upsert(id int, start, end time.Time, interval int) (int, error) {
	start = start.UTC().Truncate(time.Second)
	end = end.UTC().Truncate(time.Second)
	if !start.Before(end) {
		return 0, ErrInvalidRange
	}

	tx, err := b.db.Begin()
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()

	from, to := start.Format(dateFormat), end.Format(dateFormat)
	if id != 0 {
		// MySQL can report zero affected rows for an unchanged budget.
		if err := tx.QueryRow("SELECT id FROM budgets WHERE id = ?", id).Scan(&id); err != nil {
			return 0, err
		}
	}
	const conflict = `SELECT EXISTS (
        SELECT 1 FROM budgets
        WHERE start <= ? AND end >= ? AND (? = 0 OR id <> ?)
    )`
	var overlaps bool
	if err := tx.QueryRow(conflict, to, from, id, id).Scan(&overlaps); err != nil {
		return 0, err
	}
	if overlaps {
		return 0, ErrBudgetOverlap
	}

	if id == 0 {
		result, err := tx.Exec("INSERT INTO budgets (start, end, reporting_interval) VALUES (?, ?, ?)", from, to, interval)
		if err != nil {
			return 0, err
		}
		generated, err := result.LastInsertId()
		if err != nil {
			return 0, err
		}
		id = int(generated)
	} else {
		if _, err := tx.Exec("UPDATE budgets SET start = ?, end = ?, reporting_interval = ? WHERE id = ?", from, to, interval, id); err != nil {
			return 0, err
		}
	}
	if err := tx.Commit(); err != nil {
		return 0, err
	}
	return id, nil
}

func (b *Budgets) delete(w http.ResponseWriter, req *http.Request) {
	const q = "DELETE FROM budgets WHERE id = ?;"

	var (
		id  int
		err error
	)

	idStr := req.URL.Path[strings.LastIndex(req.URL.Path, "/")+1:]
	id, err = strconv.Atoi(idStr)
	if err != nil || id < 1 {
		httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Could not parse ID: %s", idStr))
		return
	}

	_, err = b.db.Exec(q, id)
	if err != nil {
		httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Could not delete budget: %s", err))
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
