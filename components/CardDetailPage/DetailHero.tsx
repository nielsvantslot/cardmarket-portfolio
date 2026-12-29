import { CardImage } from '@/components/CardImage';
import type { NormalizedCard } from '@/lib/types';

interface DetailHeroProps {
  card: NormalizedCard | null;
  cardId: string;
  loadingCard: boolean;
}

export function DetailHero({ card, cardId, loadingCard }: DetailHeroProps) {
  return (
    <div
      style={{
        border: '1px solid var(--border)',
        background: 'var(--bg-2)',
        borderRadius: 14,
        padding: '0.9rem',
        display: 'grid',
        gridTemplateColumns: '120px 1fr',
        gap: '0.9rem',
      }}
    >
      <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', background: 'var(--bg-3)', aspectRatio: '2.5/3.5' }}>
        <CardImage
          src={card?.image}
          alt={card?.name ?? cardId}
          style={{ objectFit: 'contain', padding: '0.35rem' }}
          fallback={
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-3)', fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}>
              NO IMAGE
            </div>
          }
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }}>
        <h1 style={{ margin: 0, fontSize: '1.25rem', lineHeight: 1.1 }}>{card?.name ?? cardId}</h1>
        <div style={{ color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
          {loadingCard ? 'Loading card info...' : (card?.setName ?? 'Unknown set')} {card?.localId ? `#${card.localId}` : ''}
        </div>
        <div style={{ color: 'var(--text-2)', fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
          Market price: {card?.price != null ? `${card.currency === 'USD' ? '$' : '€'}${card.price.toFixed(2)}` : 'unknown'}
        </div>
      </div>
    </div>
  );
}
