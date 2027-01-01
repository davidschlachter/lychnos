package categorybudget

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/davidschlachter/lychnos/src/backend/budget"
	"github.com/davidschlachter/lychnos/src/backend/httperror"
	"github.com/shopspring/decimal"
)

type CategoryBudget struct {
	ID       int             `json:"id"`
	Budget   int             `json:"budget"`
	Category int             `json:"category"`
	Amount   decimal.Decimal `json:"amount"`
}

type CategoryBudgets struct {
	db *sql.DB
	b  *budget.Budgets
}

func New(db *sql.DB, b *budget.Budgets) *CategoryBudgets {
	return &CategoryBudgets{db: db, b: b}
}

func (c *CategoryBudgets) Handle(w http.ResponseWriter, req *http.Request) {
	log.Printf("%s %s", req.Method, req.RequestURI)
	switch req.Method {
	case "GET":
		hasID := regexp.MustCompile(`/[0-9]+$`)
		if hasID.MatchString(req.URL.Path) {
			c.fetch(w, req)
		} else {
			c.list(w, req)
		}
	case "POST":
		c.upsert(w, req)

	case "DELETE":
		c.delete(w, req)
	default:
		w.WriteHeader(http.StatusNotImplemented)
		fmt.Fprintf(w, "Unsupported method %s", req.Method)
	}
}

func (c *CategoryBudgets) fetch(w http.ResponseWriter, req *http.Request) {
	id := req.URL.Path[strings.LastIndex(req.URL.Path, "/")+1:]
	if _, err := strconv.Atoi(id); err != nil {
		httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Could not parse categorybudget ID: %s", id))
		return
	}

	categoryBudgets, err := c.Fetch(id)
	if err != nil {
		httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Could not fetch categorybudget: %s", err))
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(categoryBudgets)
}

func (c *CategoryBudgets) Fetch(id string) ([]CategoryBudget, error) {
	const q = "SELECT id, budget, category, amount FROM category_budgets WHERE id = ?;"

	row := c.db.QueryRow(q, id)
	if err := row.Err(); err != nil {
		return nil, err
	}

	var categoryBudgets []CategoryBudget

	var catBgt CategoryBudget
	row.Scan(&catBgt.ID, &catBgt.Budget, &catBgt.Category, &catBgt.Amount)
	categoryBudgets = append(categoryBudgets, catBgt)

	return categoryBudgets, nil
}

func (c *CategoryBudgets) list(w http.ResponseWriter, req *http.Request) {
	// If a budget ID was not provided, fetch the current one.
	var (
		budgetID int
		err      error
	)
	budgetStr, ok := req.URL.Query()["budget"]
	if !ok || len(budgetStr) == 0 {
		bgts, err := c.b.List()
		if err != nil {
			httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Could not fetch budgets to find latest budget for list of category budgets: %s\n", err))
			return
		}
		now := time.Now()
		for _, b := range bgts {
			if b.Contains(now) {
				budgetID = b.ID
				break
			}
		}
		// If no budget exists, create one for the current year.
		if budgetID == 0 {
			start := time.Date(now.Year(), time.January, 1, 0, 0, 0, 0, time.Local)
			end := start.AddDate(1, 0, 0).Add(-time.Second)
			budgetID, err = c.b.Upsert(0, start, end, 0)
			if errors.Is(err, budget.ErrBudgetOverlap) {
				httperror.Send(w, req, http.StatusConflict, err.Error())
				return
			}
			if err != nil {
				log.Printf("Creating annual budget: %v", err)
				httperror.Send(w, req, http.StatusInternalServerError, "Could not create annual budget")
				return
			}
		}
	} else if len(budgetStr) > 1 {
		httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Got %d budget IDs, wanted 0 or 1", len(budgetStr)))
		return
	} else {
		budgetID, err = strconv.Atoi(budgetStr[0])
		if err != nil {
			httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Could not parse budget ID: %s\n", budgetStr[0]))
			return
		}
	}

	categoryBudgets, err := c.List()
	if err != nil {
		httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Could not list categorybudget: %s", err))
		return
	}

	result := make([]CategoryBudget, 0)
	for _, cb := range categoryBudgets {
		if cb.Budget == budgetID {
			result = append(result, cb)
		}
	}

	log.Printf("Returning category budgets for budget ID = %d\n", budgetID)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

func (c *CategoryBudgets) List() ([]CategoryBudget, error) {
	const q = "SELECT id, budget, category, amount FROM category_budgets;"
	rows, err := c.db.Query(q)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	categoryBudgets := make([]CategoryBudget, 0)

	for rows.Next() {
		var catBgt CategoryBudget
		rows.Scan(&catBgt.ID, &catBgt.Budget, &catBgt.Category, &catBgt.Amount)
		categoryBudgets = append(categoryBudgets, catBgt)
	}

	return categoryBudgets, nil
}

func (c *CategoryBudgets) delete(w http.ResponseWriter, req *http.Request) {
	const q = "DELETE FROM category_budgets WHERE id = ?;"

	var (
		id  int
		err error
	)

	idStr := req.URL.Path[strings.LastIndex(req.URL.Path, "/")+1:]
	id, err = strconv.Atoi(idStr)
	if err != nil || id < 1 {
		httperror.Send(w, req, http.StatusBadRequest, fmt.Sprintf("Invalid ID: %s", idStr))
		return
	}

	_, err = c.db.Exec(q, id)
	if err != nil {
		httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Could not delete categorybudget: %s", err))
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

// A missing or null amount must never be interpreted as an explicit zero.
type replacementEntry struct {
	Budget   int              `json:"budget"`
	Category int              `json:"category"`
	Amount   *decimal.Decimal `json:"amount"`
}

func decodeReplacement(r io.Reader) ([]replacementEntry, error) {
	var entries []replacementEntry
	decoder := json.NewDecoder(r)
	if err := decoder.Decode(&entries); err != nil || decoder.Decode(new(any)) != io.EOF {
		return nil, errors.New("expected a single JSON array of category budgets with valid amounts")
	}
	if len(entries) == 0 {
		return nil, errors.New("at least one category budget is required")
	}
	seen := make(map[int]bool, len(entries))
	for _, entry := range entries {
		if entry.Budget < 0 || entry.Budget != entries[0].Budget {
			return nil, errors.New("all entries must refer to the same valid budget")
		}
		if entry.Category <= 0 || entry.Amount == nil {
			return nil, errors.New("each entry requires a positive category ID and an amount")
		}
		if seen[entry.Category] {
			return nil, fmt.Errorf("duplicate category ID %d", entry.Category)
		}
		seen[entry.Category] = true
	}
	return entries, nil
}

// upsert replaces all category allocations for one budget.
func (c *CategoryBudgets) upsert(w http.ResponseWriter, req *http.Request) {
	cbs, err := decodeReplacement(req.Body)
	if err != nil {
		httperror.Send(w, req, http.StatusBadRequest, err.Error())
		return
	}

	budget := cbs[0].Budget
	if budget == 0 {
		bgts, err := c.b.List()
		if err != nil {
			httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Could not list budgets: %s", err))
			return
		}
		now := time.Now()
		for _, b := range bgts {
			if b.Contains(now) {
				budget = b.ID
				break
			}
		}
		if budget == 0 {
			// TODO(davidschlachter): create a new budget if we cannot find an existing one for the current period
			httperror.Send(w, req, http.StatusInternalServerError, "Could not identify the current budget")
			return
		}
	}

	tx, err := c.db.Begin()
	if err != nil {
		httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Failed to begin database transaction: %s", err))
		return
	}
	defer tx.Rollback()

	if _, err := tx.Exec("DELETE FROM category_budgets WHERE budget = ?", budget); err != nil {
		httperror.Send(w, req, http.StatusInternalServerError, "Could not delete previous category budgets")
		return
	}

	const insert = "INSERT INTO category_budgets (budget, category, amount) VALUES(?, ?, ?)"
	// Insert the new category budgets for the budget
	for _, cb := range cbs {
		if cb.Amount.IsZero() {
			continue // skip empty category budgets
		}
		_, err = tx.Exec(insert, budget, cb.Category, *cb.Amount)
		if err != nil {
			log.Printf("failed to upsert CategoryBudget: %s", err)
			httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Could not upsert categorybudget: %s", err))
			return
		}
	}

	err = tx.Commit()
	if err != nil {
		httperror.Send(w, req, http.StatusInternalServerError, fmt.Sprintf("Could not commit changes to the database: %s", err))
		return
	}

	w.WriteHeader(http.StatusCreated)
}
