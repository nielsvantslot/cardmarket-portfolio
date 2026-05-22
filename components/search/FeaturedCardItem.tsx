"use client";

import { CardItem } from '@/components/CardItem';
import { useCardData } from '@/components/search/useCardData';
import { SkeletonCard } from '@/components/SkeletonCard';
import { useAuth } from '@/lib/authContext';

interface FeaturedCardItemProps {
  cardId: string;
  mode?: "search" | "portfolio" | "public";
}

export function FeaturedCardItem({ cardId, mode = "search" }: FeaturedCardItemProps) {
  const { user } = useAuth();
  const { card, isLoading } = useCardData(cardId);

  if (!card && isLoading) {
    return <SkeletonCard isAuthenticated={!!user} />;
  }

  if (!card) {
    return <SkeletonCard isAuthenticated={!!user} />;
  }

  return (
    <CardItem
      card={card}
      mode={mode}
      animateIn={false}
    />
  );
}
