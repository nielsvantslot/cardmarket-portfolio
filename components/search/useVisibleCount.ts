"use client";

import type { MutableRefObject } from 'react';
import {
  useEffect,
  useRef,
  useState,
} from 'react';

interface UseVisibleCountOptions {
  initialCount: number;
  chunkSize: number;
  totalCount: number;
  resetKey: string;
}

interface UseVisibleCountResult {
  visibleCount: number;
  hasMoreToShow: boolean;
  sentinelRef: MutableRefObject<HTMLDivElement | null>;
}
export function useVisibleCount({
  initialCount,
  chunkSize,
  totalCount,
  resetKey,
}: UseVisibleCountOptions): UseVisibleCountResult {
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const [hasUserScrolled, setHasUserScrolled] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(initialCount);
    setHasUserScrolled(false);
  }, [initialCount, resetKey]);

  const hasMoreToShow = visibleCount < totalCount;

  useEffect(() => {
    const onScroll = () => {
      setHasUserScrolled((prev) => prev || window.scrollY > 0);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, [resetKey]);

  useEffect(() => {
    if (!hasMoreToShow || !sentinelRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => {
            // Avoid eager preloading on mount when the sentinel starts in view.
            // A page too short to scroll has to load more by itself, though.
            const canScroll = document.documentElement.scrollHeight > window.innerHeight;
            if (canScroll && !hasUserScrolled && prev <= initialCount) {
              return prev;
            }

            return Math.min(prev + chunkSize, totalCount);
          });
        }
      },
      { rootMargin: '600px 0px' },
    );

    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
    // visibleCount: observe again after each chunk, in case the sentinel is still in view.
  }, [chunkSize, hasMoreToShow, hasUserScrolled, initialCount, totalCount, visibleCount]);

  return {
    visibleCount,
    hasMoreToShow,
    sentinelRef,
  };
}
