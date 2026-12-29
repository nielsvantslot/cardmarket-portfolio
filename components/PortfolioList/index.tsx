"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import Link from 'next/link';

import { CardItem } from '@/components/CardItem';
import { PortfolioHistoryChart } from '@/components/PortfolioHistoryChart';
import { SearchField } from '@/components/ui/SearchField';
import { StatCard } from '@/components/ui/StatCard';
import { usePortfolioContext } from '@/lib/portfolioContext';
import { portfolioService } from '@/lib/services/portfolioService';
import type {
  NormalizedCard,
  PortfolioSnapshotPoint,
} from '@/lib/types';
import { usePortfolioCards } from '@/lib/usePortfolioCards';
import { useUsdToEur } from '@/lib/useUsdToEur';
import {
  formatEur,
  lotValueEur,
  summarizeValue,
} from '@/lib/valuation';

const ONE_DAY_MS = 1000 * 60 * 60 * 24;
const ONE_HOUR_MS = 1000 * 60 * 60;

export function PortfolioList() {
  const {
    entries,
    hydrated,
    settled,
    removeCard,
    updateQuantity,
    recordSnapshot,
  } = usePortfolioContext();
  const { usdToEur, loading: rateLoading } = useUsdToEur();
  const { cards, failedIds, loading } = usePortfolioCards(entries);
  const [history, setHistory] = useState<PortfolioSnapshotPoint[]>([]);
  const latestHistoryRequestRef = useRef(0);
  const [query, setQuery] = useState("");
  const [dayBucket, setDayBucket] = useState(() => Math.floor(Date.now() / ONE_DAY_MS));

  useEffect(() => {
    const interval = window.setInterval(() => {
      setDayBucket(Math.floor(Date.now() / ONE_DAY_MS));
    }, ONE_HOUR_MS);

    return () => window.clearInterval(interval);
  }, []);

  const loadHistory = useCallback(async () => {
    const requestId = ++latestHistoryRequestRef.current;
    try {
      const data = await portfolioService.getPortfolioHistory();
      if (requestId === latestHistoryRequestRef.current) setHistory(data.snapshots ?? []);
    } catch {
      // Keep showing the history that was already loaded.
    }
  }, []);

  useEffect(() => {
    if (hydrated) void loadHistory();
  }, [hydrated, loadHistory]);

  const lotRows = useMemo(() => {
    return entries
      .map((entry) => ({
        entry,
        // Show cards that failed to load by id, so they can still be managed.
        card: cards.get(entry.cardId)
          ?? (failedIds.includes(entry.cardId)
            ? { id: entry.cardId, name: entry.cardId, price: null, currency: null }
            : undefined),
      }))
      .filter((row): row is { entry: typeof entries[number]; card: NormalizedCard } => Boolean(row.card));
  }, [cards, entries, failedIds]);

  const totalCards = entries.reduce((sum, e) => sum + e.quantity, 0);
  const uniqueCards = entries.length;

  const { totalValue, pricedCopies, unconvertedLots } = summarizeValue(entries, cards, usdToEur);

  const allCardsLoaded = entries.every((entry) => cards.has(entry.cardId));
  // Never record a total that is unsaved, or missing cards or unconverted dollar prices.
  const totalIsComplete = settled && allCardsLoaded && unconvertedLots === 0;

  const visibleRows = useMemo(() => {
    const trimmedQuery = query.trim().toLowerCase();
    const filtered = trimmedQuery
      ? lotRows.filter(({ entry, card }) => {
          const haystack = [
            card.name,
            card.setName,
            card.localId,
            entry.cardId,
            card.rarity,
            entry.gradingCompany,
            entry.gradingGrade,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return haystack.includes(trimmedQuery);
        })
      : lotRows;

    return filtered
      .sort((left, right) => {
        const rightWorth = lotValueEur(right.entry, right.card, usdToEur) ?? 0;
        const leftWorth = lotValueEur(left.entry, left.card, usdToEur) ?? 0;
        if (rightWorth !== leftWorth) return rightWorth - leftWorth;
        return left.card.name.localeCompare(right.card.name);
      });
  }, [lotRows, query, usdToEur]);

  useEffect(() => {
    if (!hydrated || !totalIsComplete) return;

    // The server decides whether these totals add a point. dayBucket rechecks when a new day starts.
    void recordSnapshot({ totalValue, totalCards, uniqueCards }).then((added) => {
      if (added) void loadHistory();
    });
  }, [dayBucket, hydrated, loadHistory, recordSnapshot, totalCards, totalIsComplete, totalValue, uniqueCards]);

  if (!hydrated) {
    return (
      <div className="portfolio-shell">
        <div className="portfolio-stats-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`stat-${i}`}
              style={{
                background: "var(--bg-2)",
                border: "1px solid var(--border)",
                borderRadius: 10,
                padding: "1.75rem 2rem",
              }}
            >
              <div className="skeleton" style={{ height: 10, width: "42%", borderRadius: 4, marginBottom: "0.9rem" }} />
              <div className="skeleton" style={{ height: 40, width: "68%", borderRadius: 6 }} />
            </div>
          ))}
        </div>

        <div
          style={{
            border: "1px solid var(--border)",
            borderRadius: 12,
            background: "var(--bg-2)",
            padding: "0.8rem 0.6rem 0.25rem",
          }}
        >
          <div className="skeleton" style={{ height: 10, width: 170, borderRadius: 4, margin: "0.1rem 0.35rem 0.7rem" }} />
          <div className="skeleton" style={{ height: 220, borderRadius: 10, margin: "0 0.25rem" }} />
        </div>

        <div className="skeleton" style={{ height: 44, borderRadius: 10 }} />

        <div className="card-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={`card-${i}`} className="skeleton" style={{ aspectRatio: "2.5/3.5", borderRadius: 12 }} />
          ))}
        </div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div style={{
        textAlign: "center",
        padding: "5rem 2rem",
        border: "1px dashed var(--border)",
        borderRadius: 16,
      }}>
        <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>🃏</div>
        <div style={{
          fontWeight: 700,
          fontSize: "1.1rem",
          color: "var(--text)",
          marginBottom: "0.5rem",
        }}>
          Your portfolio is empty
        </div>
        <div style={{ color: "var(--text-3)", fontSize: "0.85rem", marginBottom: "1.5rem" }}>
          Search for cards and add them to start tracking your collection
        </div>
        <Link
          href="/search"
          style={{
            display: "inline-block",
            padding: "0.6rem 1.25rem",
            background: "var(--accent)",
            color: "#fff",
            borderRadius: 8,
            textDecoration: "none",
            fontWeight: 600,
            fontSize: "0.9rem",
          }}
        >
          Search Cards
        </Link>
      </div>
    );
  }

  return (
    <div className="portfolio-shell">
      {/* Stats row */}
      <div className="portfolio-stats-grid">
        <StatCard label="Total Cards" value={String(totalCards)} />
        <StatCard label="Unique Cards" value={String(uniqueCards)} />
        <StatCard
          label="Portfolio Value"
          value={pricedCopies > 0 ? formatEur(totalValue) : "—"}
          accent
        />
        <StatCard
          label="Avg. Card Value"
          value={pricedCopies > 0 ? formatEur(totalValue / pricedCopies) : "—"}
        />
      </div>

      {!rateLoading && unconvertedLots > 0 && (
        <div style={{ color: "var(--text-3)", fontFamily: "var(--font-mono)", fontSize: "0.75rem" }}>
          {unconvertedLots} dollar-priced {unconvertedLots === 1 ? "position is" : "positions are"} not in the total: exchange rate unavailable.
        </div>
      )}

      {/* Loading overlay */}
      {loading && (
        <div style={{
          textAlign: "center",
          padding: "1rem",
          color: "var(--text-3)",
          fontFamily: "var(--font-mono)",
          fontSize: "0.8rem",
        }}>
          loading card details…
        </div>
      )}

      {failedIds.length > 0 && (
        <div role="status" style={{ color: "var(--text-3)", fontFamily: "var(--font-mono)", fontSize: "0.75rem" }}>
          {failedIds.length} {failedIds.length === 1 ? "card" : "cards"} couldn&apos;t be loaded. Retrying automatically; value history is paused until then.
        </div>
      )}

      <PortfolioHistoryChart snapshots={history} />

      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Search your portfolio"
        clearLabel="Clear portfolio search"
      />

      {visibleRows.length === 0 ? (
        <div style={{
          textAlign: "center",
          padding: "2.5rem 1rem",
          border: "1px dashed var(--border)",
          borderRadius: 12,
          color: "var(--text-3)",
          fontFamily: "var(--font-mono)",
          fontSize: "0.8rem",
        }}>
          {query.trim() ? `No cards found for "${query.trim()}"` : "Loading cards..."}
        </div>
      ) : (
        <div className="card-grid">
          {visibleRows.map(({ entry, card }, index) => (
            <CardItem
              key={`${entry.cardId}:${entry.gradingKey}`}
              card={card}
              mode="portfolio"
              quantity={entry.quantity}
              gradingKey={entry.gradingKey}
              grading={entry.gradingCompany && entry.gradingGrade
                ? { company: entry.gradingCompany, grade: entry.gradingGrade }
                : undefined}
              manualPriceOverride={entry.manualPriceOverride}
              onQuantityChange={(qty) => updateQuantity(entry.cardId, entry.gradingKey, qty)}
              onRemove={() => removeCard(entry.cardId, entry.gradingKey)}
              style={{ animationDelay: `${index * 30}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
