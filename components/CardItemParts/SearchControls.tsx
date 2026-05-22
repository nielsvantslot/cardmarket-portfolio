"use client";

interface SearchControlsProps {
  searchQty: number;
  onDecrement: () => void;
  onIncrement: () => void;
  onAdd: () => void;
}

export function SearchControls({ searchQty, onDecrement, onIncrement, onAdd }: SearchControlsProps) {
  return (
    <div style={{ paddingTop: "0.5rem" }}>
      {searchQty > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.5rem",
            }}
          >
            <button
              onClick={onDecrement}
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                border: "1px solid var(--border)",
                background: "var(--bg-3)",
                color: "var(--text)",
                cursor: "pointer",
                fontSize: "1rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              -
            </button>

            <span
              style={{
                flex: 1,
                textAlign: "center",
                fontFamily: "var(--font-mono)",
                fontSize: "0.78rem",
                color: "var(--text-2)",
              }}
            >
              {searchQty}
            </span>

            <button
              onClick={onIncrement}
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                border: "1px solid var(--accent)",
                background: "var(--accent)",
                color: "#fff",
                cursor: "pointer",
                fontSize: "1rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              +
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "0.35rem" }}>
          <button
            onClick={onAdd}
            style={{
              width: "100%",
              padding: "0.4rem",
              borderRadius: 7,
              border: "1px solid var(--accent)",
              fontSize: "0.78rem",
              fontWeight: 600,
              fontFamily: "var(--font-display)",
              cursor: "pointer",
              transition: "all 0.15s ease",
              background: "var(--accent)",
              color: "#fff",
            }}
          >
            + Add Raw
          </button>
        </div>
      )}
    </div>
  );
}
