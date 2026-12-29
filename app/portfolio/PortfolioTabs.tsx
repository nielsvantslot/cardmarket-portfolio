"use client";

import { useState } from 'react';

import { PortfolioList } from '@/components/PortfolioList';
import { SealedList } from '@/components/SealedList';

const TABS = [
  { id: "cards", label: "Cards" },
  { id: "sealed", label: "Sealed" },
] as const;

export function PortfolioTabs() {
  const [tab, setTab] = useState<typeof TABS[number]["id"]>("cards");

  return (
    <>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            style={{
              padding: "0.5rem 1.1rem",
              borderRadius: 8,
              border: `1px solid ${tab === id ? "var(--accent)" : "var(--border)"}`,
              background: tab === id ? "var(--accent)" : "var(--bg-2)",
              color: tab === id ? "#fff" : "var(--text-2)",
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "cards" ? <PortfolioList /> : <SealedList />}
    </>
  );
}
