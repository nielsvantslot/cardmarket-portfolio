interface QuantityStepperProps {
  value: number;
  onChange: (nextValue: number) => void;
  min?: number;
  gap?: string;
  buttonSize?: number;
  buttonRadius?: number;
  buttonFontSize?: string;
  valueMinWidth?: number;
  valueFontSize?: string;
}

export function QuantityStepper({
  value,
  onChange,
  min = 0,
  gap = "0.2rem",
  buttonSize = 22,
  buttonRadius = 5,
  buttonFontSize = "0.9rem",
  valueMinWidth = 26,
  valueFontSize = "0.82rem",
}: QuantityStepperProps) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap }}>
      <button
        onClick={() => onChange(Math.max(min, value - 1))}
        style={{
          width: buttonSize,
          height: buttonSize,
          borderRadius: buttonRadius,
          border: "1px solid var(--border)",
          background: "var(--bg-3)",
          color: "var(--text)",
          cursor: "pointer",
          fontSize: buttonFontSize,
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
          minWidth: valueMinWidth,
          textAlign: "center",
          fontFamily: "var(--font-mono)",
          fontSize: valueFontSize,
          fontWeight: 500,
        }}
      >
        {value}
      </span>
      <button
        onClick={() => onChange(value + 1)}
        style={{
          width: buttonSize,
          height: buttonSize,
          borderRadius: buttonRadius,
          border: "1px solid var(--border)",
          background: "var(--bg-3)",
          color: "var(--text)",
          cursor: "pointer",
          fontSize: buttonFontSize,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        +
      </button>
    </div>
  );
}
