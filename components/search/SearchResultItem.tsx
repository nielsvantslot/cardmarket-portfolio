"use client";

import { CardItem } from '@/components/CardItem';
import type { NormalizedCard } from '@/lib/types';

import { useCardData } from './useCardData';

/** Shows a result right away; its set, rarity and price follow once loaded. */
export function SearchResultItem({ result }: { result: NormalizedCard }) {
  const { card } = useCardData(result.id);
  return <CardItem card={card ?? result} mode="search" animateIn={false} />;
}
