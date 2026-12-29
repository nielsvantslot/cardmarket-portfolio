import { REPLACEMENT_IMAGES } from './cardImageData';

/** Images TCGdex lists but doesn't have. */
const BROKEN_IMAGES = new Set(['dc1-1', '30th-B', '30th-G', '30th-R']);

const replacements = new Map<string, string>();
for (const [setId, sources] of Object.entries(REPLACEMENT_IMAGES)) {
  for (const [url, numbers] of Object.entries(sources)) {
    for (const entry of numbers.split(' ')) {
      const [ours, theirs = ours] = entry.split('=');
      replacements.set(`${setId}-${ours}`, url.replace('*', theirs));
    }
  }
}

/** The image to show for a TCGdex card, or undefined if no source has one. */
export function cardImageUrl(card: { id: string; image?: string }): string | undefined {
  if (card.image && !BROKEN_IMAGES.has(card.id)) return `${card.image}/low.webp`;
  return replacements.get(card.id);
}
