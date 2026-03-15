'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const prevPath = useRef(pathname + searchParams.toString());

  const start = useCallback(() => {
    setProgress(0);
    setVisible(true);
    // Quick ramp to ~30%, then slow crawl
    requestAnimationFrame(() => setProgress(30));
    timerRef.current = setTimeout(() => setProgress(60), 300);
  }, []);

  const done = useCallback(() => {
    clearTimeout(timerRef.current);
    setProgress(100);
    setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 200);
  }, []);

  useEffect(() => {
    const current = pathname + searchParams.toString();
    if (current !== prevPath.current) {
      // Route changed — complete the bar
      done();
      prevPath.current = current;
    }
  }, [pathname, searchParams, done]);

  // Intercept link clicks to start the bar before navigation
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement).closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:')) return;
      if (anchor.target === '_blank') return;
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;

      const current = pathname + searchParams.toString();
      // Only trigger if navigating to a different page
      if (href !== current && href !== pathname) {
        start();
      }
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [pathname, searchParams, start]);

  if (!visible && progress === 0) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[100] h-[3px] pointer-events-none"
      style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.2s' }}
    >
      <div
        className="h-full bg-gradient-to-r from-violet-500 to-violet-400 shadow-[0_0_8px_rgba(139,92,246,0.4)]"
        style={{
          width: `${progress}%`,
          transition: progress === 0
            ? 'none'
            : progress === 100
              ? 'width 0.15s ease-out'
              : 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />
    </div>
  );
}
