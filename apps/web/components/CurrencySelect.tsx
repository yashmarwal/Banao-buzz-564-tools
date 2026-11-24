'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CURRENCIES, DEFAULT_CURRENCY, normalizeCurrency } from '@banao/tool-engines';

export const CURRENCY_STORAGE_KEY = 'banao_currency_v1';
export const CURRENCY_EVENT = 'banao:currency';

export function getPreferredCurrency(): string {
  if (typeof window === 'undefined') return DEFAULT_CURRENCY;
  try {
    return normalizeCurrency(window.localStorage.getItem(CURRENCY_STORAGE_KEY));
  } catch {
    return DEFAULT_CURRENCY;
  }
}

interface CurrencySelectProps {
  className?: string;
}

/**
 * Compact global currency picker. Every money tool reads this preference;
 * rupees are the default.
 */
export function CurrencySelect({ className = '' }: CurrencySelectProps) {
  const [code, setCode] = useState(DEFAULT_CURRENCY);

  useEffect(() => {
    setCode(getPreferredCurrency());
  }, []);

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const next = normalizeCurrency(event.target.value);
    setCode(next);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      /* private mode — keep the in-memory choice */
    }
    window.dispatchEvent(new CustomEvent(CURRENCY_EVENT, { detail: next }));
  };

  const symbol = CURRENCIES.find((c) => c.code === code)?.symbol ?? '₹';

  return (
    <label
      className={`relative flex h-10 items-center rounded-xl border-2 border-pop-ink bg-surface pl-2.5 pr-1 text-text-primary shadow-toon-sm dark:border-black ${className}`}
      title="Currency used by money tools"
    >
      <span className="sr-only">Display currency</span>
      <span aria-hidden="true" className="pointer-events-none font-display text-[13px] font-extrabold">
        {symbol}
      </span>
      <select
        value={code}
        onChange={handleChange}
        aria-label="Display currency"
        className="h-full cursor-pointer appearance-none bg-transparent py-0 pl-1 pr-6 font-display text-[12px] font-extrabold text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {CURRENCIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-text-muted" />
    </label>
  );
}
