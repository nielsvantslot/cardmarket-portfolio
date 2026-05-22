import { QuantityStepper } from '@/components/ui/QuantityStepper';
import type {
  NormalizedCard,
  PortfolioEntry,
} from '@/lib/types';

interface PortfolioPositionsSectionProps {
  cardId: string;
  card: NormalizedCard | null;
  lots: PortfolioEntry[];
  highlightKey: string;
  manualDrafts: Record<string, string>;
  onAddRaw: () => void;
  onQuantityChange: (gradingKey: string, quantity: number) => void;
  onRemove: (gradingKey: string) => void;
  onManualDraftChange: (gradingKey: string, value: string) => void;
  onManualOverrideSave: (gradingKey: string, manualPriceOverride: number | null) => void;
  onManualOverrideClear: (gradingKey: string) => void;
  parseManualPrice: (value: string) => number | null;
}

export function PortfolioPositionsSection({
  cardId,
  card,
  lots,
  highlightKey,
  manualDrafts,
  onAddRaw,
  onQuantityChange,
  onRemove,
  onManualDraftChange,
  onManualOverrideSave,
  onManualOverrideClear,
  parseManualPrice,
}: PortfolioPositionsSectionProps) {
  return (
    <section style={{ border: '1px solid var(--border)', borderRadius: 12, background: 'var(--bg-2)', padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
        <h2 style={{ margin: 0, fontSize: '1rem' }}>Portfolio Positions</h2>
        <button
          onClick={onAddRaw}
          style={{
            border: '1px solid var(--accent)',
            background: 'var(--accent)',
            color: '#fff',
            borderRadius: 8,
            fontSize: '0.75rem',
            padding: '0.35rem 0.6rem',
            cursor: 'pointer',
            fontWeight: 700,
          }}
        >
          + Add raw copy
        </button>
      </div>

      {lots.length === 0 ? (
        <div style={{ color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
          No positions yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          {lots.map((lot) => {
            const manualDraft = manualDrafts[lot.gradingKey] ?? '';
            const parsedDraft = parseManualPrice(manualDraft);
            const manualInvalid = manualDraft.trim().length > 0 && parsedDraft == null;
            const isHighlighted = lot.gradingKey === highlightKey;
            const label = lot.gradingKey ? `${lot.gradingCompany} ${lot.gradingGrade}` : 'Raw';
            const unitPrice = lot.gradingKey ? lot.manualPriceOverride : card?.price ?? null;

            return (
              <div
                key={lot.gradingKey || 'raw'}
                style={{
                  border: isHighlighted ? '1px solid rgba(255, 214, 0, 0.8)' : '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '0.7rem',
                  background: isHighlighted ? 'rgba(255, 214, 0, 0.07)' : 'var(--bg-3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: lot.gradingKey ? '#e5bf00' : 'var(--text)' }}>{label}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-2)' }}>
                    unit: {unitPrice == null ? 'n/a' : `${card?.currency === 'USD' ? '$' : '€'}${unitPrice.toFixed(2)}`}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                  <QuantityStepper
                    value={lot.quantity}
                    min={0}
                    gap="0.35rem"
                    buttonSize={26}
                    buttonRadius={6}
                    valueMinWidth={34}
                    valueFontSize="0.78rem"
                    onChange={(quantity) => onQuantityChange(lot.gradingKey, quantity)}
                  />
                  <button
                    onClick={() => onRemove(lot.gradingKey)}
                    style={{ border: '1px solid var(--border)', background: 'var(--bg-2)', color: 'var(--red)', borderRadius: 6, padding: '0.32rem 0.48rem', fontSize: '0.7rem', cursor: 'pointer', marginLeft: '0.2rem' }}
                  >
                    remove
                  </button>
                </div>

                {lot.gradingKey && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <input
                      value={manualDraft}
                      onChange={(event) => onManualDraftChange(lot.gradingKey, event.target.value)}
                      inputMode="decimal"
                      placeholder="Manual price override"
                      style={{
                        background: 'var(--bg-2)',
                        border: '1px solid var(--border)',
                        borderRadius: 7,
                        color: 'var(--text)',
                        padding: '0.35rem 0.45rem',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72rem',
                        width: 170,
                      }}
                    />
                    <button
                      onClick={() => onManualOverrideSave(lot.gradingKey, parsedDraft)}
                      disabled={manualInvalid}
                      style={{
                        border: '1px solid rgba(255, 214, 0, 0.75)',
                        background: 'rgba(255, 214, 0, 0.13)',
                        color: '#e5bf00',
                        borderRadius: 7,
                        padding: '0.35rem 0.55rem',
                        fontSize: '0.68rem',
                        cursor: manualInvalid ? 'not-allowed' : 'pointer',
                        opacity: manualInvalid ? 0.7 : 1,
                      }}
                    >
                      save override
                    </button>
                    <button
                      onClick={() => onManualOverrideClear(lot.gradingKey)}
                      style={{ border: '1px solid var(--border)', background: 'var(--bg-2)', color: 'var(--text-2)', borderRadius: 7, padding: '0.35rem 0.55rem', fontSize: '0.68rem', cursor: 'pointer' }}
                    >
                      clear
                    </button>
                    {manualInvalid && (
                      <div style={{ color: 'var(--red)', fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}>
                        invalid price
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
