/**
 * Système de thèmes d'ADULTUS : palettes, modes Clair / Sombre / Suivi des couleurs,
 * intensité lumineuse et opacité des cartes. Tout est calculé localement (aucun service externe).
 */
import type { Appearance, PaletteId } from '../types';

export interface Palette { id: PaletteId; name: string; accent: string; secondary: string; deep: string; edge?: string; copper?: string }

export const PALETTES: Palette[] = [
  { id: 'emeraude', name: 'Émeraude', accent: '#087F5B', secondary: '#064E3B', deep: '#071F1A' },
  { id: 'bleu-diamant', name: 'Bleu diamant', accent: '#168AAD', secondary: '#075985', deep: '#071D32' },
  { id: 'bleu-nuit', name: 'Bleu nuit', accent: '#4169A1', secondary: '#243B64', deep: '#111B30' },
  { id: 'rouge-rubis', name: 'Rouge rubis', accent: '#C52B48', secondary: '#781D35', deep: '#290E1B' },
  { id: 'rouge-sang', name: 'Rouge sang', accent: '#A71930', secondary: '#650D20', deep: '#240A12' },
  { id: 'or-royal', name: 'Or royal', accent: '#C6A04A', secondary: '#856522', deep: '#302510' },
  { id: 'argent', name: 'Argent', accent: '#AEBBC9', secondary: '#667788', deep: '#202832' },
  { id: 'rose-lotus', name: 'Rose lotus', accent: '#C77D9B', secondary: '#854B70', deep: '#301B2A' },
  { id: 'rose-fraise', name: 'Rose fraise', accent: '#D94D78', secondary: '#96304F', deep: '#321523' },
  // Orange flamme : halos chaleureux, bordures cuivrées, reflets de braise.
  { id: 'orange-flamme', name: 'Orange flamme', accent: '#FF7A24', secondary: '#D95716', deep: '#32170D', copper: '#87330F', edge: '#E0743A' }
];

export const DEFAULT_APPEARANCE: Appearance = {
  palette: 'emeraude', custom: '#2F9E8F', mode: 'dark', glow: 60, cardOpacity: 78,
  bg: { mode: 'full', x: 50, y: 50, zoom: 100, brightness: 100, veil: 45, veilTint: 'dark', blur: false }
};

/* ---------- Outils de couleur ---------- */
type RGB = [number, number, number];
export const hexToRgb = (h: string): RGB => {
  const x = h.replace('#', '');
  const v = x.length === 3 ? x.split('').map((c) => c + c).join('') : x.padEnd(6, '0');
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) || 0) as RGB;
};
const toHex = (c: RGB) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number): string => {
  const A = hexToRgb(a), B = hexToRgb(b);
  return toHex([0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * t) as RGB);
};
const rgbStr = (h: string) => hexToRgb(h).join(', ');
const lum = (h: string) => {
  const [r, g, b] = hexToRgb(h).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/** Palette effective (personnalisée : secondaire et fond dérivés de la couleur choisie). */
export function paletteOf(a: Appearance): Palette {
  if (a.palette === 'custom') {
    const c = /^#[0-9a-f]{6}$/i.test(a.custom) ? a.custom : DEFAULT_APPEARANCE.custom;
    return { id: 'custom', name: 'Personnalisée', accent: c, secondary: mix(c, '#000000', 0.45), deep: mix(c, '#05070a', 0.85) };
  }
  return PALETTES.find((p) => p.id === a.palette) ?? PALETTES[0];
}

export interface ThemeResult { vars: Record<string, string>; light: boolean; bar: string }

/** Calcule toutes les variables CSS du thème. */
export function computeTheme(a: Appearance): ThemeResult {
  const p = paletteOf(a);
  const light = a.mode === 'light';
  const follow = a.mode === 'follow';
  const ivory = '#F2EBDD', ink = '#1B1F1E';
  const neon = light ? mix(p.accent, '#000000', 0.12) : mix(p.accent, '#ffffff', 0.32);
  const edge = p.edge ?? neon;
  const ca = Math.max(0.35, Math.min(1, a.cardOpacity / 100));
  const gk = Math.max(0, Math.min(1.6, a.glow / 60));

  let bg: string, bg2: string, surface: string, surface2: string, text: string, muted: string, label: string, shadow: string, hi: string, input: string;
  if (light) {
    bg = mix('#EEE8DC', p.accent, 0.04); bg2 = mix('#E4DCCB', p.accent, 0.07);
    surface = mix('#FBF8F1', p.accent, 0.02); surface2 = mix('#E9E2D3', p.accent, 0.05);
    text = ink; muted = '#5F5D55'; label = mix('#46524D', p.accent, 0.35); shadow = 'rgba(70, 55, 30, .22)'; hi = 'rgba(255, 255, 255, .95)'; input = '#FFFDF8';
  } else if (follow) {
    bg = p.deep; bg2 = mix(p.deep, '#000000', 0.45);
    surface = mix(p.deep, p.secondary, p.id === 'or-royal' ? 0.18 : 0.32); surface2 = mix(p.deep, p.secondary, 0.55);
    if (p.id === 'or-royal') { surface = mix('#2A2622', p.deep, 0.4); surface2 = mix('#3A342C', p.secondary, 0.2); }
    text = ivory; muted = mix('#B9B1A0', p.accent, 0.18); label = mix('#B7C2BD', p.accent, 0.45); shadow = 'rgba(0, 0, 0, .55)'; hi = 'rgba(255, 255, 255, .07)'; input = mix(p.deep, '#000000', 0.25);
  } else {
    bg = mix('#101413', p.deep, 0.18); bg2 = '#0A0D0C';
    surface = mix('#1C2120', p.secondary, 0.08); surface2 = mix('#25282A', p.secondary, 0.1);
    text = ivory; muted = '#A39D8C'; label = mix('#9FB3A9', p.accent, 0.35); shadow = 'rgba(0, 0, 0, .55)'; hi = 'rgba(255, 255, 255, .06)'; input = '#0E1211';
  }
  // Texte sur les boutons : ivoire ou noir, selon le meilleur contraste (argent, or, orange…).
  const onAccent = contrast(p.accent, '#101413') > contrast(p.accent, ivory) ? '#101413' : ivory;
  const btnTop = mix(p.accent, '#ffffff', light ? 0.08 : 0.14);
  const btnBottom = p.copper ? mix(p.secondary, p.copper, 0.3) : mix(p.accent, p.secondary, 0.55);
  const vars: Record<string, string> = {
    '--bg': bg, '--bg-2': bg2,
    '--surface-rgb': rgbStr(surface), '--surface': `rgba(${rgbStr(surface)}, ${ca})`, '--surface-solid': surface,
    '--surface-2': surface2, '--input': input,
    '--text': text, '--muted': muted, '--label': label,
    '--accent': p.accent, '--accent-2': p.secondary, '--deep': p.deep, '--deep-rgb': rgbStr(p.deep), '--on-accent': onAccent,
    '--accent-rgb': rgbStr(p.accent), '--neon': neon, '--neon-rgb': rgbStr(neon), '--edge-rgb': rgbStr(edge),
    '--btn-grad': `linear-gradient(180deg, ${btnTop}, ${p.accent} 55%, ${btnBottom})`,
    '--border': light ? `rgba(${rgbStr(mix('#25282A', p.accent, 0.3))}, .14)` : `rgba(${rgbStr(edge)}, ${follow ? 0.2 : 0.13})`,
    '--track': light ? '#DED6C4' : mix(surface2, '#000000', 0.15),
    '--shadow': shadow, '--hi': hi, '--gk': String(gk), '--card-a': String(ca),
    '--ok': light ? '#046B50' : '#4fbf95', '--bad': light ? '#A8332A' : '#E2735F',
    '--gold-t': light ? '#8F6F22' : '#D6B76C',
    '--violet': light ? '#7C5CE0' : '#A78BFA', '--violet-rgb': light ? '124, 92, 224' : '167, 139, 250'
  };
  return { vars, light, bar: bg };
}

/** Applique le thème au document, sans rechargement. */
export function applyTheme(a: Appearance): ThemeResult {
  const t = computeTheme(a);
  const root = document.documentElement;
  root.dataset.theme = t.light ? 'light' : 'dark';
  root.dataset.mode = a.mode;
  for (const [k, v] of Object.entries(t.vars)) root.style.setProperty(k, v);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bar);
  return t;
}
