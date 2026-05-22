"use client";

import { FeaturedCardItem } from '@/components/search/FeaturedCardItem';
import { SkeletonCard } from '@/components/SkeletonCard';
import { useAuth } from '@/lib/authContext';

interface FeaturedGridProps {
  cardIds: string[];
  isLoading: boolean;
  visibleCount: number;
}

export function FeaturedGrid({ cardIds, isLoading, visibleCount }: FeaturedGridProps) {
  const { user } = useAuth();
  const visibleIds = cardIds.slice(0, visibleCount);

  // Show skeletons while waiting for initial ID list to load
  if (isLoading && visibleIds.length === 0) {
    return (
      <div className="card-grid">
        {Array.from({ length: visibleCount }).map((_, index) => (
          <SkeletonCard key={`featured-skeleton-${index}`} isAuthenticated={!!user} />
        ))}
      </div>
    );
  }

  if (visibleIds.length === 0) {
    return null;
  }

  return (
    <div className="card-grid">
      {visibleIds.map((cardId) => (
        <FeaturedCardItem
          key={cardId}
          cardId={cardId}
          mode="search"
        />
      ))}
    </div>
  );
}
