const FEATURED_CARD_IDS_STORAGE_KEY = 'featured-card-ids:v2';
const LEGACY_FEATURED_CARD_IDS_SESSION_STORAGE_KEY = 'featured-card-ids:v1';
const FEATURED_CARD_IDS_TTL_MS = 6 * 60 * 60 * 1000;

export const FEATURED_CARD_IDS_FETCH_ERROR = "Failed to fetch featured card IDs";

interface PersistedFeaturedCardIds {
  ids: string[];
  savedAt: number;
}

function getLegacySessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function getPreferredStorage(): Storage | null {
  if (typeof window === 'undefined') return null;

  try {
    return window.localStorage;
  } catch {
    // Some browsers may deny localStorage in restricted modes.
  }

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function takeUniqueIds(ids: string[], limit: number): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const id of ids) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    unique.push(id);
    if (unique.length >= limit) {
      return unique;
    }
  }

  return unique;
}

export function mergeUniqueIds(existingIds: string[], incomingIds: string[], limit: number): string[] {
  return takeUniqueIds([...existingIds, ...incomingIds], limit);
}

export function loadPersistedFeaturedCardIds(): string[] {
  const storage = getPreferredStorage();
  if (!storage) return [];
  const legacySessionStorage = getLegacySessionStorage();

  try {
    let raw = storage.getItem(FEATURED_CARD_IDS_STORAGE_KEY);

    if (!raw && legacySessionStorage) {
      // One-time migration path from older session-only storage key.
      const legacyRaw = legacySessionStorage.getItem(LEGACY_FEATURED_CARD_IDS_SESSION_STORAGE_KEY);
      if (legacyRaw) {
        raw = legacyRaw;
        storage.setItem(FEATURED_CARD_IDS_STORAGE_KEY, legacyRaw);
        legacySessionStorage.removeItem(LEGACY_FEATURED_CARD_IDS_SESSION_STORAGE_KEY);
      }
    }

    if (!raw) return [];

    const parsed = JSON.parse(raw) as Partial<PersistedFeaturedCardIds>;
    if (!Array.isArray(parsed.ids) || typeof parsed.savedAt !== 'number') {
      return [];
    }

    const isExpired = Date.now() - parsed.savedAt > FEATURED_CARD_IDS_TTL_MS;
    if (isExpired) {
      storage.removeItem(FEATURED_CARD_IDS_STORAGE_KEY);
      return [];
    }

    return parsed.ids;
  } catch {
    return [];
  }
}

export function persistFeaturedCardIds(ids: string[]) {
  const storage = getPreferredStorage();
  if (!storage) return;

  try {
    const payload: PersistedFeaturedCardIds = {
      ids,
      savedAt: Date.now(),
    };
    storage.setItem(FEATURED_CARD_IDS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage failures should not block rendering featured cards.
  }
}
