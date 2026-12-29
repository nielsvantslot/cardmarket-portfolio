"use client";

import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import Link from 'next/link';

import { CardItem } from '@/components/CardItem';
import { PortfolioHistoryChart } from '@/components/PortfolioHistoryChart';
import { SearchField } from '@/components/ui/SearchField';
import { StatCard } from '@/components/ui/StatCard';
import {
  getCards,
  normalizeCard,
} from '@/lib/api';
import { usePortfolioContext } from '@/lib/portfolioContext';
import { portfolioService } from '@/lib/services/portfolioService';
import type {
  NormalizedCard,
  PortfolioSnapshotPoint,
} from '@/lib/types';
import { useUsdToEur } from '@/lib/useUsdToEur';
import {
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
    submitSnapshot,
    portfolioMutationVersion,
  } = usePortfolioContext();
  const { usdToEur, loading: rateLoading } = useUsdToEur();
  const [cards, setCards] = useState<Map<string, NormalizedCard>>(new Map());
  const [history, setHistory] = useState<PortfolioSnapshotPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [dayBucket, setDayBucket] = useState(() => Math.floor(Date.now() / ONE_DAY_MS));

  useEffect(() => {
    const interval = window.setInterval(() => {
      setDayBucket(Math.floor(Date.now() / ONE_DAY_MS));
    }, ONE_HOUR_MS);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    portfolioService.getPortfolioHistory()
      .then((data) => {
        setHistory(data.snapshots ?? []);
      })
      .catch(() => setHistory([]));
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || entries.length === 0) {
      setCards(new Map());
      return;
    }

    const missing = Array.from(new Set(entries
      .map((e) => e.cardId)
      .filter((id) => !cards.has(id))));

    if (missing.length === 0) return;

    setLoading(true);
    getCards(missing).then((fetched) => {
      setCards((prev) => {
        const next = new Map(prev);
        fetched.forEach((card, id) => {
          next.set(id, normalizeCard(card));
        });
        return next;
      });
      setLoading(false);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, hydrated]);

  const lotRows = useMemo(() => {
    return entries
      .map((entry) => ({
        entry,
        card: cards.get(entry.cardId),
      }))
      .filter((row): row is { entry: typeof entries[number]; card: NormalizedCard } => Boolean(row.card));
  }, [cards, entries]);

  const totalCards = entries.reduce((sum, e) => sum + e.quantity, 0);
  const uniqueCards = entries.length;

  const { totalValue, pricedLots, unconvertedLots } = summarizeValue(entries, cards, usdToEur);

  const allCardsLoaded = entries.length === 0 || entries.every((entry) => cards.has(entry.cardId));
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
    if (!hydrated || entries.length === 0 || portfolioMutationVersion === 0 || !totalIsComplete) return;

    void submitSnapshot({
      totalValue,
      totalCards,
      uniqueCards,
      reason: "portfolio-change",
    });
  }, [
    totalIsComplete,
    entries.length,
    hydrated,
    portfolioMutationVersion,
    submitSnapshot,
    totalCards,
    totalValue,
    uniqueCards,
  ]);

  useEffect(() => {
    if (!hydrated || entries.length === 0 || !totalIsComplete) return;

    void submitSnapshot({
      totalValue,
      totalCards,
      uniqueCards,
      reason: "daily",
    });
  }, [totalIsComplete, dayBucket, entries.length, hydrated, submitSnapshot, totalCards, totalValue, uniqueCards]);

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
          label="Portfolio Value €"
          value={pricedLots > 0 ? `~${totalValue.toFixed(2)}` : "—"}
          accent
        />
        <StatCard
          label="Avg. Card Value €"
          value={pricedLots > 0 ? `~${(totalValue / pricedLots).toFixed(2)}` : "—"}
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
