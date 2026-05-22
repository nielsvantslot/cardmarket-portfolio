"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
} from 'react';

export interface CardDetailViewState {
  returnTo: string;
  intent?: "" | "add-graded";
  highlightKey?: string;
}

interface AppNavigationContextValue {
  setCardDetailState: (cardId: string, state: CardDetailViewState) => void;
  consumeCardDetailState: (cardId: string) => CardDetailViewState | null;
}

const AppNavigationContext = createContext<AppNavigationContextValue | null>(null);

export function AppNavigationProvider({ children }: { children: ReactNode }) {
  const cardDetailStatesRef = useRef<Record<string, CardDetailViewState>>({});

  const setCardDetailState = useCallback((cardId: string, state: CardDetailViewState) => {
    cardDetailStatesRef.current[cardId] = state;
  }, []);

  const consumeCardDetailState = useCallback((cardId: string) => {
    const nextState = cardDetailStatesRef.current[cardId] ?? null;
    delete cardDetailStatesRef.current[cardId];
    return nextState;
  }, []);

  const value = useMemo<AppNavigationContextValue>(
    () => ({
      setCardDetailState,
      consumeCardDetailState,
    }),
    [consumeCardDetailState, setCardDetailState]
  );

  return <AppNavigationContext.Provider value={value}>{children}</AppNavigationContext.Provider>;
}

export function useAppNavigation() {
  const context = useContext(AppNavigationContext);
  if (!context) {
    throw new Error("useAppNavigation must be used within AppNavigationProvider");
  }
  return context;
}
