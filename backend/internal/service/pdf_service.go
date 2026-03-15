package service

import (
	"bytes"
	"fmt"
	"time"

	"github.com/go-pdf/fpdf"
	"github.com/skip2/go-qrcode"
)

type PDFService struct{}

func NewPDFService() *PDFService {
	return &PDFService{}
}

type TicketPDFData struct {
	EventName      string
	EventDate      time.Time
	Venue          string
	City           string
	State          string
	TicketTypeName string
	HolderName     string
	TicketID       string
	TicketCode     string
	IsTransferred  bool
}

func (s *PDFService) GenerateTicketPDF(data TicketPDFData) ([]byte, error) {
	pdf := fpdf.New("P", "mm", "A4", "")
	pdf.SetAutoPageBreak(true, 20)
	pdf.AddPage()

	// Header
	pdf.SetFillColor(109, 40, 217) // violet-600
	pdf.Rect(0, 0, 210, 40, "F")
	pdf.SetTextColor(255, 255, 255)
	pdf.SetFont("Helvetica", "B", 24)
	pdf.SetXY(20, 12)
	pdf.Cell(170, 12, "TICKETIFY")
	pdf.SetFont("Helvetica", "", 10)
	pdf.SetXY(20, 26)
	pdf.Cell(170, 8, "Seu ingresso digital")

	// Divider
	pdf.SetDrawColor(109, 40, 217)
	pdf.SetLineWidth(0.5)
	pdf.Line(20, 50, 190, 50)

	// Event name
	pdf.SetTextColor(30, 30, 30)
	pdf.SetFont("Helvetica", "B", 20)
	pdf.SetXY(20, 55)
	pdf.MultiCell(170, 10, data.EventName, "", "L", false)

	y := pdf.GetY() + 5

	// Event details
	pdf.SetFont("Helvetica", "", 12)
	pdf.SetTextColor(80, 80, 80)

	pdf.SetXY(20, y)
	pdf.Cell(170, 7, fmt.Sprintf("Data: %s", data.EventDate.Format("02/01/2006 15:04")))
	y += 8

	pdf.SetXY(20, y)
	pdf.Cell(170, 7, fmt.Sprintf("Local: %s", data.Venue))
	y += 8

	if data.City != "" {
		pdf.SetXY(20, y)
		location := data.City
		if data.State != "" {
			location += " - " + data.State
		}
		pdf.Cell(170, 7, fmt.Sprintf("Cidade: %s", location))
		y += 8
	}

	if data.TicketTypeName != "" {
		pdf.SetXY(20, y)
		pdf.SetFont("Helvetica", "B", 12)
		pdf.Cell(170, 7, fmt.Sprintf("Tipo: %s", data.TicketTypeName))
		pdf.SetFont("Helvetica", "", 12)
		y += 8
	}

	y += 5

	// Divider
	pdf.Line(20, y, 190, y)
	y += 8

	// Holder info
	pdf.SetFont("Helvetica", "B", 14)
	pdf.SetTextColor(30, 30, 30)
	pdf.SetXY(20, y)
	pdf.Cell(170, 8, fmt.Sprintf("Portador: %s", data.HolderName))
	y += 12

	if data.IsTransferred {
		pdf.SetFont("Helvetica", "I", 10)
		pdf.SetTextColor(255, 140, 0)
		pdf.SetXY(20, y)
		pdf.Cell(170, 6, "* Ingresso transferido")
		y += 10
	}

	// Ticket code
	pdf.SetFont("Courier", "B", 16)
	pdf.SetTextColor(109, 40, 217)
	pdf.SetXY(20, y)
	pdf.Cell(170, 10, fmt.Sprintf("Codigo: %s", data.TicketCode))
	y += 15

	// QR Code
	qrContent := data.TicketCode
	if data.TicketID != "" {
		qrContent = fmt.Sprintf("TICKETIFY:%s:%s", data.TicketID, data.TicketCode)
	}
	qrBytes, err := qrcode.Encode(qrContent, qrcode.Medium, 150)
	if err == nil {
		opt := fpdf.ImageOptions{ImageType: "PNG"}
		pdf.RegisterImageOptionsReader("qr", opt, bytes.NewReader(qrBytes))
		pdf.ImageOptions("qr", 55, y, 100, 100, false, opt, 0, "")
		y += 105
	}

	// Footer instructions
	pdf.SetFont("Helvetica", "", 9)
	pdf.SetTextColor(120, 120, 120)
	pdf.SetXY(20, y)
	pdf.MultiCell(170, 5, "Apresente este ingresso (impresso ou digital) na entrada do evento.\nO QR Code sera escaneado para validacao. Cada ingresso e valido para uma unica entrada.", "", "C", false)

	// Write to buffer
	var buf bytes.Buffer
	if err := pdf.Output(&buf); err != nil {
		return nil, fmt.Errorf("erro ao gerar PDF: %w", err)
	}

	return buf.Bytes(), nil
}
