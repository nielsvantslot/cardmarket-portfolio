import {
  PortfolioControls,
  SearchControls,
} from '@/components/CardItemParts';

interface CardItemFooterProps {
  mode: 'search' | 'portfolio' | 'public';
  quantity?: number;
  totalValue: number | null;
  currency: string | null;
  userPresent: boolean;
  searchQty: number;
  onQuantityChange?: (qty: number) => void;
  onRemove?: () => void;
  onSearchDecrement: () => void;
  onSearchIncrement: () => void;
  onSearchAdd: () => void;
}

export function CardItemFooter({
  mode,
  quantity,
  totalValue,
  currency,
  userPresent,
  searchQty,
  onQuantityChange,
  onRemove,
  onSearchDecrement,
  onSearchIncrement,
  onSearchAdd,
}: CardItemFooterProps) {
  return (
    <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      {mode === 'portfolio' && quantity !== undefined && (
        <PortfolioControls
          quantity={quantity}
          totalValue={totalValue}
          currency={currency}
          onQuantityChange={onQuantityChange}
          onRemove={onRemove}
        />
      )}

      {mode === 'public' && quantity !== undefined && (
        <div
          style={{
            paddingTop: '0.5rem',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.4rem',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
          }}
        >
          <span style={{ color: 'var(--text-2)' }}>qty: {quantity}</span>
          <span style={{ color: totalValue != null ? 'var(--green)' : 'var(--text-3)' }}>
            {totalValue != null ? `total ${currency === 'USD' ? '$' : '€'}${totalValue.toFixed(2)}` : 'no price'}
          </span>
        </div>
      )}

      {mode === 'search' && userPresent && (
        <SearchControls
          searchQty={searchQty}
          onDecrement={onSearchDecrement}
          onIncrement={onSearchIncrement}
          onAdd={onSearchAdd}
        />
      )}
    </div>
  );
}
