import type { NormalizedCard } from '@/lib/types';

const RARITY_COLORS: Record<string, string> = {
  common: '#9090aa',
  uncommon: '#3effa0',
  rare: '#ffd600',
  'rare holo': '#7c6cff',
  'rare ultra': '#ff8c42',
  'rare secret': '#ff4f6a',
  'amazing rare': '#00d4ff',
  v: '#7c6cff',
  vmax: '#ff8c42',
  ex: '#3effa0',
};

function rarityColor(rarity?: string) {
  if (!rarity) return 'var(--text-3)';
  const key = rarity.toLowerCase();
  for (const [match, color] of Object.entries(RARITY_COLORS)) {
    if (key.includes(match)) return color;
  }
  return 'var(--text-3)';
}

export function CardItemMeta({ card }: { card: NormalizedCard }) {
  return (
    <>
      <div
        style={{
          fontWeight: 700,
          fontSize: '0.88rem',
          color: 'var(--text)',
          letterSpacing: '-0.02em',
          lineHeight: 1.2,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {card.name}
      </div>

      {(card.setName || card.localId) && (
        <div
          style={{
            fontSize: '0.68rem',
            color: 'var(--text-3)',
            fontFamily: 'var(--font-mono)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {card.setName
            ? `${card.setName}${card.localId ? ` #${card.localId}` : ''}`
            : `#${card.localId}`}
        </div>
      )}

      {card.rarity && (
        <div
          style={{
            fontSize: '0.62rem',
            color: rarityColor(card.rarity),
            fontFamily: 'var(--font-mono)',
            fontWeight: 500,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {card.rarity}
        </div>
      )}
    </>
  );
}
