const keyFor = (code: string) => `bum-resume:${code.trim().toUpperCase()}`;

/** Opaque per-room resume token from the API (sessionStorage). */
export function getResumeToken(code: string): string | null {
  try {
    const value = sessionStorage.getItem(keyFor(code));
    if (value && /^[a-f0-9]{64}$/.test(value)) return value;
  } catch {
    /* private mode / blocked */
  }
  return null;
}

export function setResumeToken(code: string, token: string): void {
  if (!/^[a-f0-9]{64}$/.test(token)) return;
  try {
    sessionStorage.setItem(keyFor(code), token);
  } catch {
    /* ignore */
  }
}

export function clearResumeToken(code: string): void {
  try {
    sessionStorage.removeItem(keyFor(code));
  } catch {
    /* ignore */
  }
}
