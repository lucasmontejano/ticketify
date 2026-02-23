package service

import (
	"fmt"
	"io"
	"mime/multipart"
	"os"
	"path/filepath"
	"strings"

	"github.com/google/uuid"
)

const maxUploadSize = 5 * 1024 * 1024 // 5MB

var allowedImageTypes = map[string]bool{
	"image/jpeg": true,
	"image/png":  true,
	"image/webp": true,
	"image/gif":  true,
}

var extensionFromType = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
	"image/gif":  ".gif",
}

type UploadService struct {
	provider  string
	localPath string
	baseURL   string
}

func NewUploadService(provider, localPath, baseURL string) *UploadService {
	if provider == "local" {
		os.MkdirAll(localPath, 0755)
	}
	return &UploadService{provider: provider, localPath: localPath, baseURL: baseURL}
}

func (s *UploadService) Upload(file multipart.File, header *multipart.FileHeader) (string, error) {
	if header.Size > maxUploadSize {
		return "", fmt.Errorf("arquivo excede o limite de 5MB")
	}

	contentType := header.Header.Get("Content-Type")
	if !allowedImageTypes[contentType] {
		return "", fmt.Errorf("tipo de arquivo não permitido: %s", contentType)
	}

	ext := extensionFromType[contentType]
	if ext == "" {
		ext = filepath.Ext(header.Filename)
	}

	filename := uuid.New().String() + ext

	switch s.provider {
	case "local":
		return s.uploadLocal(file, filename)
	default:
		return s.uploadLocal(file, filename)
	}
}

func (s *UploadService) uploadLocal(file multipart.File, filename string) (string, error) {
	dst, err := os.Create(filepath.Join(s.localPath, filename))
	if err != nil {
		return "", fmt.Errorf("erro ao criar arquivo: %w", err)
	}
	defer dst.Close()

	if _, err := io.Copy(dst, file); err != nil {
		return "", fmt.Errorf("erro ao salvar arquivo: %w", err)
	}

	url := strings.TrimSuffix(s.baseURL, "/") + "/uploads/" + filename
	return url, nil
}
