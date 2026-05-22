"use client";

import { QuantityStepper } from '@/components/ui/QuantityStepper';

interface PortfolioControlsProps {
  quantity: number;
  totalValue: number | null;
  currency: string | null;
  onQuantityChange?: (qty: number) => void;
  onRemove?: () => void;
}

export function PortfolioControls({
  quantity,
  totalValue,
  currency,
  onQuantityChange,
  onRemove,
}: PortfolioControlsProps) {
  return (
    <div style={{ paddingTop: "0.5rem", borderTop: "1px solid var(--border)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.4rem" }}>
        <QuantityStepper value={quantity} onChange={(q) => onQuantityChange?.(q)} />
        <button
          onClick={onRemove}
          title="Remove from portfolio"
          style={{
            background: "none",
            border: "1px solid var(--border)",
            borderRadius: 6,
            padding: "3px 7px",
            cursor: "pointer",
            color: "var(--red)",
            fontSize: "0.75rem",
            transition: "all 0.15s",
            flexShrink: 0,
          }}
        >
          ✕
        </button>
      </div>

      {totalValue != null ? (
        <div
          style={{
            marginTop: "0.35rem",
            textAlign: "right",
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
            color: "var(--green)",
          }}
        >
          total: {currency === "USD" ? "$" : "€"}
          {totalValue.toFixed(2)}
        </div>
      ) : (
        <div
          style={{
            marginTop: "0.35rem",
            textAlign: "right",
            fontFamily: "var(--font-mono)",
            fontSize: "0.68rem",
            color: "var(--text-3)",
          }}
        >
          no price data
        </div>
      )}
    </div>
  );
}
