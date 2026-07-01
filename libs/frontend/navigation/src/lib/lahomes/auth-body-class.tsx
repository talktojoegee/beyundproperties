'use client';

import { useEffect } from 'react';

export function AuthBodyClass() {
  useEffect(() => {
    document.body.classList.add('auth-page');
    return () => {
      document.body.classList.remove('auth-page');
    };
  }, []);

  return null;
}
