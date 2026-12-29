"use client";

import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import { loadCards } from './api';
import {
  type CardLoaderState,
  createCardLoader,
} from './cardLoader';
import type { PortfolioEntry } from './types';

/** Card details for the portfolio's lots, retrying the ones that fail to load. */
export function usePortfolioCards(entries: PortfolioEntry[]): CardLoaderState {
  const [state, setState] = useState<CardLoaderState>({ cards: new Map(), failedIds: [], loading: false });
  const loader = useMemo(() => createCardLoader({ load: loadCards, onChange: setState }), []);

  useEffect(() => {
    loader.request(entries.map((entry) => entry.cardId));
  }, [entries, loader]);

  useEffect(() => () => loader.stop(), [loader]);

  return state;
}
