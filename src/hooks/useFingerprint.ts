import { useEffect, useState } from 'react';
import { getFingerprint } from '@/lib/fingerprint';

export function useFingerprint() {
  const [fingerprint, setFingerprint] = useState<string>('');

  useEffect(() => {
    getFingerprint().then(setFingerprint);
  }, []);

  return fingerprint;
}
