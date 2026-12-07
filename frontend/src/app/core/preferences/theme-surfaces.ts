import type { ThemeMode } from './preferences';

/** Remap a light oklch paper tint to a dark-mode surface (keep hue). */
export function darkenPaper(oklch: string): string {
  const m = oklch.match(/oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*[\d.%]+)?\s*\)/i);
  if (!m) return 'oklch(18% 0.02 260)';
  const c = Math.min(Number(m[2]) * 1.15, 0.07);
  const h = Number(m[3]);
  return `oklch(20% ${c} ${h})`;
}

/** Remap a dark motif ink to a readable stroke on dark paper. */
export function lightenInk(oklch: string): string {
  const m = oklch.match(/oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*[\d.%]+)?\s*\)/i);
  if (!m) return 'oklch(86% 0.03 95)';
  const c = Math.min(Number(m[2]), 0.1);
  const h = Number(m[3]);
  return `oklch(84% ${c} ${h})`;
}

export function surfaceForTheme(
  paper: string,
  ink: string,
  theme: ThemeMode,
): { paper: string; ink: string } {
  if (theme !== 'dark') {
    return { paper, ink };
  }
  return { paper: darkenPaper(paper), ink: lightenInk(ink) };
}
