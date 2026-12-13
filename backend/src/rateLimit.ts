/** Simple in-memory sliding-window rate limiter (no external deps). */

const WINDOW_MS = 60_000;
/** Tight in production; looser locally so multi-tab QA does not stall. */
const MAX_EVENTS = process.env.NODE_ENV === 'production' ? 20 : 200;

const buckets = new Map<string, number[]>();

/**
 * Returns true if the key is allowed; false if rate-limited.
 * Counts create+join style events per key (typically client IP).
 */
export function allowRoomEntry(key: string, now = Date.now()): boolean {
  const id = key.trim() || 'unknown';
  const cutoff = now - WINDOW_MS;
  const prev = buckets.get(id) ?? [];
  const recent = prev.filter((t) => t > cutoff);
  if (recent.length >= MAX_EVENTS) {
    buckets.set(id, recent);
    return false;
  }
  recent.push(now);
  buckets.set(id, recent);
  return true;
}

export const ROOM_ENTRY_LIMIT = MAX_EVENTS;
export const ROOM_ENTRY_WINDOW_MS = WINDOW_MS;
