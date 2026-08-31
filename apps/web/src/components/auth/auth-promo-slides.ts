import { ReactNode } from 'react';

export type AuthPromoVariant = 'login' | 'register';

export type AuthPromoSlide = {
  id: string;
  title: string;
  description: string;
  preview: ReactNode;
};

export const AUTH_PROMO_INTERVAL_MS = 5500;
