'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { configureDefaultCurrency, getDefaultCurrency } from './currency';

interface CurrencyContextValue {
  currency: string;
  setCurrency: (code: string) => void;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(
  undefined,
);

export function CurrencyProvider({
  currency: initialCurrency = 'NGN',
  children,
}: {
  currency?: string;
  children: ReactNode;
}) {
  const [currency, setCurrencyState] = useState(initialCurrency);

  useEffect(() => {
    setCurrencyState(initialCurrency);
    configureDefaultCurrency(initialCurrency);
  }, [initialCurrency]);

  const setCurrency = (code: string) => {
    setCurrencyState(code);
    configureDefaultCurrency(code);
  };

  const value = useMemo(
    () => ({ currency, setCurrency }),
    [currency],
  );

  return (
    <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
  );
}

export function usePlatformCurrency() {
  return useContext(CurrencyContext)?.currency ?? getDefaultCurrency();
}
