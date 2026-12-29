"use client";

import {
  useEffect,
  useState,
} from 'react';

import { requestJson } from './services/httpClient';

/** Dollar to euro rate; null while loading or when unavailable. */
export function useUsdToEur(): { usdToEur: number | null; loading: boolean } {
  const [state, setState] = useState<{ usdToEur: number | null; loading: boolean }>({ usdToEur: null, loading: true });

  useEffect(() => {
    let active = true;
    requestJson<{ usdToEur: number }>("/api/exchange-rate")
      .then((data) => {
        if (active) setState({ usdToEur: data.usdToEur, loading: false });
      })
      .catch(() => {
        if (active) setState({ usdToEur: null, loading: false });
      });
    return () => { active = false; };
  }, []);

  return state;
}
