'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { api, type Ticket, APIError } from '@/lib/api-client';

type ScanResult =
  | { status: 'success'; ticket: Ticket; message: string }
  | { status: 'already_used'; ticket: Ticket; message: string }
  | { status: 'not_found'; message: string }
  | { status: 'error'; message: string };

export default function ScannerPage() {
  const [scanning, setScanning] = useState(true);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {
        // already stopped
      }
    }
  }, []);

  const startScanner = useCallback(async () => {
    setResult(null);
    setScanning(true);

    await stopScanner();

    const scanner = new Html5Qrcode('qr-reader');
    scannerRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          if (loading) return;
          setLoading(true);
          setScanning(false);

          try {
            await scanner.stop();
          } catch {
            // already stopped
          }

          try {
            const data = await api.tickets.validateByCode(decodedText);
            if (data.valid) {
              setResult({ status: 'success', ticket: data.ticket, message: data.message });
            } else {
              setResult({ status: 'already_used', ticket: data.ticket, message: data.message });
            }
          } catch (err) {
            if (err instanceof APIError && err.status === 404) {
              setResult({ status: 'not_found', message: 'Ingresso não encontrado.' });
            } else {
              setResult({ status: 'error', message: err instanceof APIError ? err.message : 'Erro ao validar ingresso.' });
            }
          } finally {
            setLoading(false);
          }
        },
        () => {
          // ignore scan errors (no QR found in frame)
        }
      );
    } catch {
      setScanning(false);
      setResult({ status: 'error', message: 'Não foi possível acessar a câmera. Verifique as permissões.' });
    }
  }, [loading, stopScanner]);

  useEffect(() => {
    startScanner();
    return () => {
      stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReset = () => {
    startScanner();
  };

  const statusConfig = {
    success: {
      bg: 'bg-green-50 dark:bg-green-900/20',
      border: 'border-green-200 dark:border-green-800',
      icon: '✓',
      iconBg: 'bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400',
      title: 'text-green-800 dark:text-green-300',
    },
    already_used: {
      bg: 'bg-amber-50 dark:bg-amber-900/20',
      border: 'border-amber-200 dark:border-amber-800',
      icon: '⚠',
      iconBg: 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400',
      title: 'text-amber-800 dark:text-amber-300',
    },
    not_found: {
      bg: 'bg-red-50 dark:bg-red-900/20',
      border: 'border-red-200 dark:border-red-800',
      icon: '✕',
      iconBg: 'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400',
      title: 'text-red-800 dark:text-red-300',
    },
    error: {
      bg: 'bg-red-50 dark:bg-red-900/20',
      border: 'border-red-200 dark:border-red-800',
      icon: '✕',
      iconBg: 'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400',
      title: 'text-red-800 dark:text-red-300',
    },
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Validar Ingressos</h1>

      {scanning && (
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md dark:shadow-gray-950/40 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Aponte a câmera para o QR code do ingresso.
          </p>
          <div
            id="qr-reader"
            ref={containerRef}
            className="mx-auto max-w-md rounded-lg overflow-hidden"
          />
        </div>
      )}

      {loading && (
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md dark:shadow-gray-950/40 p-8 text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Validando ingresso...</p>
        </div>
      )}

      {result && !loading && (
        <div className={`rounded-lg border-2 p-6 ${statusConfig[result.status].bg} ${statusConfig[result.status].border}`}>
          <div className="text-center mb-4">
            <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full text-3xl ${statusConfig[result.status].iconBg}`}>
              {statusConfig[result.status].icon}
            </div>
            <p className={`mt-3 text-xl font-bold ${statusConfig[result.status].title}`}>
              {result.message}
            </p>
          </div>

          {('ticket' in result) && result.ticket && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mt-4 space-y-2 text-sm">
              {result.ticket.event?.name && (
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Evento: </span>
                  <span className="font-medium text-gray-900 dark:text-white">{result.ticket.event.name}</span>
                </div>
              )}
              {result.ticket.ticket_type_name && (
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Tipo: </span>
                  <span className="font-medium text-gray-900 dark:text-white">{result.ticket.ticket_type_name}</span>
                </div>
              )}
              <div>
                <span className="text-gray-500 dark:text-gray-400">Código: </span>
                <span className="font-mono text-gray-900 dark:text-white">{result.ticket.code.slice(0, 16)}...</span>
              </div>
              {result.ticket.is_used && result.ticket.used_at && (
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Utilizado em: </span>
                  <span className="text-gray-900 dark:text-white">
                    {new Date(result.ticket.used_at).toLocaleString('pt-BR')}
                  </span>
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleReset}
            className="mt-6 w-full bg-violet-600 hover:bg-violet-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
          >
            Escanear Novamente
          </button>
        </div>
      )}
    </div>
  );
}
