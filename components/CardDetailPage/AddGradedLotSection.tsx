interface AddGradedLotSectionProps {
  gradingCompanies: readonly string[];
  gradeOptions: readonly string[];
  intent: string;
  company: string;
  grade: string;
  addQty: number;
  manualPriceInput: string;
  addingGraded: boolean;
  hasInvalidNewManualPrice: boolean;
  onCompanyChange: (value: string) => void;
  onGradeChange: (value: string) => void;
  onQuantityChange: (value: number) => void;
  onManualPriceChange: (value: string) => void;
  onAddGraded: () => void;
}

export function AddGradedLotSection({
  gradingCompanies,
  gradeOptions,
  intent,
  company,
  grade,
  addQty,
  manualPriceInput,
  addingGraded,
  hasInvalidNewManualPrice,
  onCompanyChange,
  onGradeChange,
  onQuantityChange,
  onManualPriceChange,
  onAddGraded,
}: AddGradedLotSectionProps) {
  return (
    <section
      style={{
        border: intent === 'add-graded' ? '1px solid rgba(255, 214, 0, 0.8)' : '1px solid var(--border)',
        borderRadius: 12,
        background: 'var(--bg-2)',
        padding: '0.9rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}
    >
      <h2 style={{ margin: 0, fontSize: '1rem' }}>Add Graded Lot</h2>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 100px', gap: '0.45rem' }}>
        <select
          value={company}
          onChange={(event) => onCompanyChange(event.target.value)}
          style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '0.45rem', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
        >
          {gradingCompanies.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <select
          value={grade}
          onChange={(event) => onGradeChange(event.target.value)}
          style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '0.45rem', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
        >
          {gradeOptions.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          value={addQty}
          onChange={(event) => onQuantityChange(Math.max(1, Math.trunc(Number(event.target.value) || 1)))}
          style={{ background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '0.45rem', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          value={manualPriceInput}
          onChange={(event) => onManualPriceChange(event.target.value)}
          inputMode="decimal"
          placeholder="Optional manual unit price"
          style={{
            background: 'var(--bg-3)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            color: 'var(--text)',
            padding: '0.45rem',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            width: 220,
          }}
        />
        <button
          onClick={onAddGraded}
          disabled={addingGraded || hasInvalidNewManualPrice}
          style={{
            border: '1px solid rgba(255, 214, 0, 0.75)',
            background: 'rgba(255, 214, 0, 0.14)',
            color: '#e5bf00',
            borderRadius: 8,
            padding: '0.45rem 0.75rem',
            fontWeight: 700,
            fontSize: '0.73rem',
            cursor: addingGraded || hasInvalidNewManualPrice ? 'not-allowed' : 'pointer',
            opacity: addingGraded || hasInvalidNewManualPrice ? 0.7 : 1,
          }}
        >
          {addingGraded ? 'Adding...' : 'Add graded lot'}
        </button>
        {hasInvalidNewManualPrice && (
          <div style={{ color: 'var(--red)', fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}>
            invalid manual price
          </div>
        )}
      </div>
    </section>
  );
}
