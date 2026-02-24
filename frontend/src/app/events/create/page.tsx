'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CreateEventPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/events?create=true');
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="animate-pulse text-gray-500 dark:text-gray-400">Redirecionando...</div>
    </div>
  );
}
