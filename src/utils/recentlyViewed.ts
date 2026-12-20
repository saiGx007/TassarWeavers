const RECENTLY_VIEWED_KEY = 'tw_recently_viewed';
const MAX_RECENT_ITEMS = 8;

export function getRecentlyViewedIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(productId: string): string[] {
  const cleanId = productId.trim();
  if (!cleanId) return getRecentlyViewedIds();

  const existing = getRecentlyViewedIds().filter((id) => id !== cleanId);
  const next = [cleanId, ...existing].slice(0, MAX_RECENT_ITEMS);
  try {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return next;
}
