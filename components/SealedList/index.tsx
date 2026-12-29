"use client";

import { useState } from 'react';

import styles from '@/components/forms/forms.module.css';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { StatCard } from '@/components/ui/StatCard';
import { usePortfolioContext } from '@/lib/portfolioContext';
import {
  formatPrice,
  formatTotalPaid,
  SEALED_TYPES,
} from '@/lib/sealedProduct';
import type { SealedProduct } from '@/lib/types';

import { SealedForm } from './SealedForm';

function SealedCard({ item, onEdit }: { item: SealedProduct; onEdit: () => void }) {
  const { removeSealedItem, updateSealedItem } = usePortfolioContext();
  const type = SEALED_TYPES.find((option) => option.value === item.type);

  return (
    <div
      className="card-hover animate-fade-up"
      style={{
        background: "var(--bg-2)",
        border: "1px solid var(--border)",
        borderRadius: 12,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Color stripe by condition */}
      <div style={{
        height: 3,
        background: item.condition === "sealed"
          ? "linear-gradient(90deg, var(--accent), var(--green))"
          : "var(--border-light)",
      }} />

      <div style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "0.5rem", flex: 1 }}>
        {/* Type badge + condition */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{
            fontSize: "0.65rem",
            fontFamily: "var(--font-mono)",
            color: "var(--text-3)",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}>
            {type?.emoji} {type?.label ?? item.type}
          </span>
          <span style={{
            fontSize: "0.62rem",
            fontFamily: "var(--font-mono)",
            padding: "2px 7px",
            whiteSpace: "nowrap",
            borderRadius: 10,
            fontWeight: 600,
            background: item.condition === "sealed" ? "rgba(124,108,255,0.15)" : "var(--bg-3)",
            color: item.condition === "sealed" ? "var(--accent)" : "var(--text-3)",
            border: `1px solid ${item.condition === "sealed" ? "var(--accent)" : "var(--border)"}`,
          }}>
            {item.condition === "sealed" ? "🔒 Sealed" : "📖 Opened"}
          </span>
        </div>

        {/* Name */}
        <div style={{
          fontWeight: 700,
          fontSize: "0.92rem",
          letterSpacing: "-0.02em",
          lineHeight: 1.25,
          color: "var(--text)",
          overflowWrap: "anywhere",
        }}>
          {item.name}
        </div>

        {/* Set */}
        {item.setName && (
          <div style={{
            fontSize: "0.72rem",
            fontFamily: "var(--font-mono)",
            color: "var(--text-3)",
          }}>
            {item.setName}
          </div>
        )}

        {/* Notes */}
        {item.notes && (
          <div style={{
            fontSize: "0.7rem",
            fontFamily: "var(--font-mono)",
            color: "var(--text-3)",
            fontStyle: "italic",
            overflowWrap: "anywhere",
          }}>
            {item.notes}
          </div>
        )}

        {/* Price */}
        {item.purchasePrice != null ? (
          <span style={{
            marginTop: "auto",
            overflowWrap: "anywhere",
            fontFamily: "var(--font-mono)",
            fontSize: "0.78rem",
            color: "var(--green)",
          }}>
            {formatPrice(item.purchasePrice * item.quantity, item.currency)}
          </span>
        ) : (
          <span style={{ marginTop: "auto", fontFamily: "var(--font-mono)", fontSize: "0.72rem", color: "var(--text-3)" }}>
            no price
          </span>
        )}

        {/* Bottom row: quantity, edit and remove */}
        <div style={{
          paddingTop: "0.6rem",
          borderTop: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
        }}>
          {/* Qty control */}
          <QuantityStepper
            value={item.quantity}
            min={1}
            onChange={(nextQuantity) => updateSealedItem(item.id, { quantity: nextQuantity })}
            gap="0.25rem"
            buttonFontSize="0.85rem"
            valueMinWidth={24}
          />

          <div style={{ display: "flex", gap: "0.4rem" }}>
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${item.name}`}
              title="Edit"
              style={{
                background: "none", border: "1px solid var(--border)",
                borderRadius: 6, padding: "3px 7px",
                cursor: "pointer", color: "var(--text-2)", fontSize: "0.75rem",
              }}
            >
              ✎
            </button>
            <button
              onClick={() => removeSealedItem(item.id)}
              aria-label={`Remove ${item.name}`}
              title="Remove"
              style={{
                background: "none", border: "1px solid var(--border)",
                borderRadius: 6, padding: "3px 7px",
                cursor: "pointer", color: "var(--red)", fontSize: "0.75rem",
              }}
            >
              ✕
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SealedList() {
  const { sealedItems, hydrated, addSealedItem, updateSealedItem } = usePortfolioContext();
  // The id of the product being edited, "new" while adding one.
  const [openForm, setOpenForm] = useState<string | null>(null);
  const closeForm = () => setOpenForm(null);

  if (!hydrated) {
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem" }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 180, borderRadius: 12 }} />
        ))}
      </div>
    );
  }

  return (
    <div className="portfolio-shell">
      {sealedItems.length > 0 && (
        <div className="portfolio-stats-grid">
          <StatCard label="Sealed Items" value={String(sealedItems.reduce((sum, item) => sum + item.quantity, 0))} />
          <StatCard label="Total Paid" value={formatTotalPaid(sealedItems) ?? "—"} accent />
        </div>
      )}

      {openForm === "new" ? (
        <SealedForm onSave={addSealedItem} onClose={closeForm} />
      ) : (
        <button type="button" onClick={() => setOpenForm("new")} className={styles.btnPrimary} style={{ alignSelf: "flex-start" }}>
          + Add sealed product
        </button>
      )}

      {sealedItems.length === 0 && openForm !== "new" && (
        <div style={{
          textAlign: "center", padding: "4rem 2rem",
          border: "1px dashed var(--border)", borderRadius: 16,
        }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>📦</div>
          <div style={{ fontWeight: 700, fontSize: "1.05rem", marginBottom: "0.4rem" }}>
            No sealed products yet
          </div>
          <div style={{ color: "var(--text-3)", fontSize: "0.85rem" }}>
            Track booster boxes, ETBs, tins, and more
          </div>
        </div>
      )}

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
        gap: "1rem",
      }}>
        {sealedItems.map((item) => (openForm === item.id ? (
          <div key={item.id} style={{ gridColumn: "1 / -1" }}>
            <SealedForm item={item} onSave={(input) => updateSealedItem(item.id, input)} onClose={closeForm} />
          </div>
        ) : (
          <SealedCard key={item.id} item={item} onEdit={() => setOpenForm(item.id)} />
        )))}
      </div>
    </div>
  );
}
