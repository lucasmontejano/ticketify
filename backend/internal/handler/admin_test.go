package handler

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

// ginContext creates a *gin.Context with the given query parameters.
func ginContext(queryParams map[string]string) *gin.Context {
	gin.SetMode(gin.TestMode)
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)

	req, _ := http.NewRequest(http.MethodGet, "/", nil)
	q := req.URL.Query()
	for k, v := range queryParams {
		q.Set(k, v)
	}
	req.URL.RawQuery = q.Encode()
	c.Request = req

	return c
}

func TestParsePagination_Defaults(t *testing.T) {
	c := ginContext(map[string]string{})

	page, perPage, offset := parsePagination(c)

	if page != 1 {
		t.Errorf("expected page=1, got %d", page)
	}
	if perPage != 20 {
		t.Errorf("expected perPage=20, got %d", perPage)
	}
	if offset != 0 {
		t.Errorf("expected offset=0, got %d", offset)
	}
}

func TestParsePagination_CustomValues(t *testing.T) {
	c := ginContext(map[string]string{
		"page":     "3",
		"per_page": "10",
	})

	page, perPage, offset := parsePagination(c)

	if page != 3 {
		t.Errorf("expected page=3, got %d", page)
	}
	if perPage != 10 {
		t.Errorf("expected perPage=10, got %d", perPage)
	}
	if offset != 20 {
		t.Errorf("expected offset=20, got %d", offset)
	}
}

func TestParsePagination_NegativePage(t *testing.T) {
	c := ginContext(map[string]string{
		"page": "-5",
	})

	page, perPage, offset := parsePagination(c)

	if page != 1 {
		t.Errorf("expected page=1 for negative input, got %d", page)
	}
	if perPage != 20 {
		t.Errorf("expected perPage=20, got %d", perPage)
	}
	if offset != 0 {
		t.Errorf("expected offset=0, got %d", offset)
	}
}

func TestParsePagination_TooLargePerPage(t *testing.T) {
	c := ginContext(map[string]string{
		"page":     "2",
		"per_page": "500",
	})

	page, perPage, offset := parsePagination(c)

	if page != 2 {
		t.Errorf("expected page=2, got %d", page)
	}
	if perPage != 20 {
		t.Errorf("expected perPage=20 (clamped from 500), got %d", perPage)
	}
	// offset = (2-1) * 20 = 20
	if offset != 20 {
		t.Errorf("expected offset=20, got %d", offset)
	}
}

func TestParsePagination_ZeroPerPage(t *testing.T) {
	c := ginContext(map[string]string{
		"per_page": "0",
	})

	page, perPage, offset := parsePagination(c)

	if page != 1 {
		t.Errorf("expected page=1, got %d", page)
	}
	if perPage != 20 {
		t.Errorf("expected perPage=20 for zero input, got %d", perPage)
	}
	if offset != 0 {
		t.Errorf("expected offset=0, got %d", offset)
	}
}

func TestParsePagination_NonNumericValues(t *testing.T) {
	c := ginContext(map[string]string{
		"page":     "abc",
		"per_page": "xyz",
	})

	page, perPage, offset := parsePagination(c)

	// strconv.Atoi returns 0 for non-numeric, then the guards kick in
	if page != 1 {
		t.Errorf("expected page=1 for non-numeric input, got %d", page)
	}
	if perPage != 20 {
		t.Errorf("expected perPage=20 for non-numeric input, got %d", perPage)
	}
	if offset != 0 {
		t.Errorf("expected offset=0, got %d", offset)
	}
}
