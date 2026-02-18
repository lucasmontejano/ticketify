package payment

import (
	"context"
	"fmt"

	mp "github.com/mercadopago/sdk-go/pkg/config"
	mppref "github.com/mercadopago/sdk-go/pkg/preference"
)

type MercadoPagoClient struct {
	prefClient mppref.Client
	cfg        *mp.Config
}

func NewMercadoPagoClient(accessToken string) *MercadoPagoClient {
	cfg, _ := mp.New(accessToken)
	prefClient := mppref.NewClient(cfg)

	return &MercadoPagoClient{
		prefClient: prefClient,
		cfg:        cfg,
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
		BackURLs: &mppref.BackURLsRequest{
			Success: req.BackURLs.Success,
			Failure: req.BackURLs.Failure,
			Pending: req.BackURLs.Pending,
		},
		ExternalReference: req.OrderID,
		AutoReturn:        "approved",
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
