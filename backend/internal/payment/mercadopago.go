package payment

import (
	"context"
	"fmt"
	"strings"

	mp "github.com/mercadopago/sdk-go/pkg/config"
	mppayment "github.com/mercadopago/sdk-go/pkg/payment"
	mppref "github.com/mercadopago/sdk-go/pkg/preference"
)

type MercadoPagoClient struct {
	prefClient    mppref.Client
	paymentClient mppayment.Client
	cfg           *mp.Config
}

func NewMercadoPagoClient(accessToken string) *MercadoPagoClient {
	cfg, _ := mp.New(accessToken)
	prefClient := mppref.NewClient(cfg)
	paymentClient := mppayment.NewClient(cfg)

	return &MercadoPagoClient{
		prefClient:    prefClient,
		paymentClient: paymentClient,
		cfg:           cfg,
	}
}

type PreferenceRequest struct {
	OrderID     string
	Title       string
	Description string
	Quantity    int
	UnitPrice   float64
	BuyerEmail  string
	BackURLs    BackURLs
}

type BackURLs struct {
	Success string
	Failure string
	Pending string
}

type PreferenceResponse struct {
	ID        string
	InitPoint string
}

type BundleItem struct {
	Title       string
	Description string
	Quantity    int
	UnitPrice   float64
}

type BundlePreferenceRequest struct {
	ExternalRef string
	Items       []BundleItem
	BuyerEmail  string
	BackURLs    BackURLs
}

type PaymentInfo struct {
	ID                int64
	Status            string
	ExternalReference string
}

func (c *MercadoPagoClient) CreatePreference(ctx context.Context, req *PreferenceRequest) (*PreferenceResponse, error) {
	body := mppref.Request{
		Items: []mppref.ItemRequest{
			{
				Title:       req.Title,
				Description: req.Description,
				Quantity:    req.Quantity,
				UnitPrice:   req.UnitPrice,
				CurrencyID:  "BRL",
			},
		},
		Payer: &mppref.PayerRequest{
			Email: req.BuyerEmail,
		},
		ExternalReference: req.OrderID,
	}

	if req.BackURLs.Success != "" {
		body.BackURLs = &mppref.BackURLsRequest{
			Success: req.BackURLs.Success,
			Failure: req.BackURLs.Failure,
			Pending: req.BackURLs.Pending,
		}
		// auto_return only works with non-localhost URLs
		if !strings.Contains(req.BackURLs.Success, "localhost") {
			body.AutoReturn = "approved"
		}
	}

	pref, err := c.prefClient.Create(ctx, body)
	if err != nil {
		return nil, fmt.Errorf("erro ao criar preferência: %w", err)
	}

	return &PreferenceResponse{
		ID:        pref.ID,
		InitPoint: pref.InitPoint,
	}, nil
}

func (c *MercadoPagoClient) CreateBundlePreference(ctx context.Context, req *BundlePreferenceRequest) (*PreferenceResponse, error) {
	items := make([]mppref.ItemRequest, 0, len(req.Items))
	for _, item := range req.Items {
		items = append(items, mppref.ItemRequest{
			Title:       item.Title,
			Description: item.Description,
			Quantity:    item.Quantity,
			UnitPrice:   item.UnitPrice,
			CurrencyID:  "BRL",
		})
	}

	body := mppref.Request{
		Items: items,
		Payer: &mppref.PayerRequest{
			Email: req.BuyerEmail,
		},
		ExternalReference: req.ExternalRef,
	}

	if req.BackURLs.Success != "" {
		body.BackURLs = &mppref.BackURLsRequest{
			Success: req.BackURLs.Success,
			Failure: req.BackURLs.Failure,
			Pending: req.BackURLs.Pending,
		}
		if !strings.Contains(req.BackURLs.Success, "localhost") {
			body.AutoReturn = "approved"
		}
	}

	pref, err := c.prefClient.Create(ctx, body)
	if err != nil {
		return nil, fmt.Errorf("erro ao criar preferência: %w", err)
	}

	return &PreferenceResponse{
		ID:        pref.ID,
		InitPoint: pref.InitPoint,
	}, nil
}

// SearchPaymentByReference searches for payments using the order ID (external_reference).
// This is the key method for localhost dev where webhooks can't reach and redirect doesn't work.
func (c *MercadoPagoClient) SearchPaymentByReference(ctx context.Context, orderID string) (*PaymentInfo, error) {
	result, err := c.paymentClient.Search(ctx, mppayment.SearchRequest{
		Limit: 1,
		Filters: map[string]string{
			"external_reference": orderID,
			"sort":               "date_created",
			"criteria":           "desc",
		},
	})
	if err != nil {
		return nil, fmt.Errorf("erro ao buscar pagamento: %w", err)
	}

	if result.Paging.Total == 0 || len(result.Results) == 0 {
		return nil, fmt.Errorf("nenhum pagamento encontrado para pedido %s", orderID)
	}

	p := result.Results[0]
	return &PaymentInfo{
		ID:                int64(p.ID),
		Status:            p.Status,
		ExternalReference: p.ExternalReference,
	}, nil
}

// SearchRecentPaymentsContaining searches recent payments and returns the first one whose
// external_reference contains the given substring. This is a fallback for bundle references
// with pipe characters that the exact-match search may not handle correctly.
func (c *MercadoPagoClient) SearchRecentPaymentsContaining(ctx context.Context, substring string) (*PaymentInfo, error) {
	result, err := c.paymentClient.Search(ctx, mppayment.SearchRequest{
		Limit: 30,
		Filters: map[string]string{
			"sort":     "date_created",
			"criteria": "desc",
		},
	})
	if err != nil {
		return nil, fmt.Errorf("erro ao buscar pagamentos recentes: %w", err)
	}

	for _, p := range result.Results {
		if strings.Contains(p.ExternalReference, substring) {
			return &PaymentInfo{
				ID:                int64(p.ID),
				Status:            p.Status,
				ExternalReference: p.ExternalReference,
			}, nil
		}
	}

	return nil, fmt.Errorf("nenhum pagamento recente contendo %s", substring)
}

func (c *MercadoPagoClient) GetPayment(ctx context.Context, paymentID string) (*PaymentInfo, error) {
	// Parse payment ID as int
	var id int
	if _, err := fmt.Sscanf(paymentID, "%d", &id); err != nil {
		return nil, fmt.Errorf("ID de pagamento inválido: %s", paymentID)
	}

	p, err := c.paymentClient.Get(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("erro ao consultar pagamento: %w", err)
	}

	return &PaymentInfo{
		ID:                int64(p.ID),
		Status:            p.Status,
		ExternalReference: p.ExternalReference,
	}, nil
}
