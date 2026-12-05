const STORAGE_KEY = 'bum-device-id';

/**
 * Stable per-browser id so room claims survive Socket.IO reconnects and
 * mobile tab discards. localStorage (not session) — sessionStorage often
 * resets on iOS/Android when the tab is evicted, which left guests without
 * yourSecrets / visible characters mid-round.
 */
export function getDeviceId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
  } catch {
    /* private mode / blocked */
  }

  // Migrate older sessionStorage ids so mid-session upgrades keep claims.
  try {
    const legacy = sessionStorage.getItem(STORAGE_KEY);
    if (legacy && /^[a-zA-Z0-9_-]{8,64}$/.test(legacy)) {
      try {
        localStorage.setItem(STORAGE_KEY, legacy);
      } catch {
        /* ignore */
      }
      return legacy;
    }
  } catch {
    /* ignore */
  }

  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '')
      : `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
  return id;
}
