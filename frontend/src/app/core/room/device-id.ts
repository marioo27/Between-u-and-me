const STORAGE_KEY = 'bum-device-id';

/**
 * Per-tab device id so multiple browser tabs can be different “devices”
 * (create/join several rooms in parallel on the same machine).
 *
 * Uses sessionStorage (not localStorage). Trade-off: on some mobile browsers,
 * an evicted background tab may lose sessionStorage and thus mid-round claims;
 * that is accepted so desktop multi-tab rooms work.
 */
export function getDeviceId(): string {
  try {
    const existing = sessionStorage.getItem(STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
  } catch {
    /* private mode / blocked */
  }

  // Drop legacy shared localStorage id so tabs never collide.
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }

  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '')
      : `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

  try {
    sessionStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
  return id;
}
