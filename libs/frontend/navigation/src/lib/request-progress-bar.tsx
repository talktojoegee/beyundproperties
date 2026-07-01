'use client';

import { subscribeRequestProgress } from '@saas/api-client';
import { useEffect, useState } from 'react';

export function RequestProgressBar() {
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    return subscribeRequestProgress((isActive) => {
      setActive(isActive);
      if (isActive) {
        setVisible(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!active && visible) {
      const timer = window.setTimeout(() => setVisible(false), 250);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [active, visible]);

  if (!visible) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-1 overflow-hidden transition-opacity duration-300 ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="request-progress-track h-full w-full bg-brand-500/15">
        <div
          className={`request-progress-bar h-full bg-gradient-to-r from-brand-400 via-brand-600 to-brand-400 ${
            active ? 'is-active' : ''
          }`}
        />
      </div>
    </div>
  );
}
