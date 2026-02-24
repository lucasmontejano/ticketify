import FingerprintJS from '@fingerprintjs/fingerprintjs';

let cachedFingerprint: string | null = null;

export async function getFingerprint(): Promise<string> {
  if (cachedFingerprint) return cachedFingerprint;

  // Check sessionStorage
  if (typeof window !== 'undefined') {
    const stored = sessionStorage.getItem('device_fp');
    if (stored) {
      cachedFingerprint = stored;
      return stored;
    }
  }

  try {
    const fp = await FingerprintJS.load();
    const result = await fp.get();
    cachedFingerprint = result.visitorId;

    if (typeof window !== 'undefined') {
      sessionStorage.setItem('device_fp', cachedFingerprint);
    }

    return cachedFingerprint;
  } catch {
    return '';
  }
}
