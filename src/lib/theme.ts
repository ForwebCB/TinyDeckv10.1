/**
 * Per-profile hex theme engine + display modes.
 *
 * Takes the user's hex color, extracts its hue (and blends its saturation)
 * in HSL space, and regenerates the app's brand ramp as CSS custom
 * properties. Semantic status colors (gold/green/orange/red) are untouched —
 * they never read from these variables.
 *
 * Display modes (light / dark / medium / custom) work by remapping the app's
 * surface roles (page background, card background, text, borders) onto CSS
 * variables. Every surface in the app is driven by these, so switching a
 * mode re-skins the whole UI with one `data-display-mode` attribute.
 */
import type { Settings } from './types';

export const DEFAULT_THEME_HEX = '#4F46E5';

/** The 4 display modes, shown in Settings as pills. */
export type DisplayMode = 'light' | 'dark' | 'medium' | 'custom';

export const DISPLAY_MODES: { id: DisplayMode; label: string; hint: string }[] = [
  { id: 'light', label: 'Light', hint: 'Bright surfaces, dark text' },
  { id: 'medium', label: 'Medium', hint: 'Mid-tone surfaces, dark text' },
  { id: 'dark', label: 'Dark', hint: 'Deep surfaces, light text' },
  { id: 'custom', label: 'Custom', hint: 'Pick 1 of 4 hue-matched shades' },
];

export function isDisplayMode(v: unknown): v is DisplayMode {
  return v === 'light' || v === 'dark' || v === 'medium' || v === 'custom';
}

const HEX_RE = /^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

export function isValidHex(value: string): boolean {
  return HEX_RE.test(value.trim());
}

export function normalizeHex(value: string): string {
  const trimmed = value.trim().replace(/^#/, '');
  const full =
    trimmed.length === 3
      ? trimmed
          .split('')
          .map((c) => c + c)
          .join('')
      : trimmed;
  return '#' + full.toUpperCase();
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = normalizeHex(hex).slice(1);
  return {
    r: parseInt(n.slice(0, 2), 16),
    g: parseInt(n.slice(2, 4), 16),
    b: parseInt(n.slice(4, 6), 16),
  };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return { h: h * 360, s: s * 100, l: l * 100 };
}

/**
 * Resolved theme ramp. Shades preserve the original ramp's lightness curve so
 * surfaces and contrast stay exactly where the design put them.
 */
export interface ThemeShades {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
}

export function buildThemeShades(hex: string): ThemeShades {
  const { r, g, b } = hexToRgb(hex);
  const { h, s } = rgbToHsl(r, g, b);
  // Blend the user's saturation across the ramp, then scale per step the way
  // the original brand ramp does (bolder mid tones, softer edges).
  const baseSat = Math.max(18, Math.min(92, s));
  const satFor: Record<keyof ThemeShades, number> = {
    50: baseSat * 0.55,
    100: baseSat * 0.58,
    200: baseSat * 0.66,
    300: baseSat * 0.74,
    400: baseSat * 0.86,
    500: Math.max(40, baseSat * 0.94),
    600: Math.max(42, baseSat * 0.96),
    700: Math.max(44, baseSat),
    800: baseSat * 0.94,
    900: baseSat * 0.82,
  };
  const lightness: Record<keyof ThemeShades, number> = {
    50: 96,
    100: 91.5,
    200: 83,
    300: 74,
    400: 64,
    500: 48,
    600: 41,
    700: 34,
    800: 30,
    900: 24,
  };
  const out = {} as ThemeShades;
  for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const) {
    out[step] = `hsl(${h.toFixed(1)} ${satFor[step].toFixed(1)}% ${lightness[step].toFixed(1)}%)`;
  }
  return out;
}

/**
 * The 4 custom swatches for a hue, arranged lightest → darkest. Each tier is
 * a full surface scheme (background + surface + text colors) so picking one
 * re-skins the app at that lightness with automatic contrast text.
 */
export interface CustomSwatch {
  tier: 1 | 2 | 3 | 4;
  /** Representative chip color for the popup gradient. */
  chip: string;
  label: string;
  page: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  /** Brand-500 stand-in that stays readable on this tier's surfaces. */
  accent: string;
  onAccent: string;
  headerFrom: string;
  headerTo: string;
  headerText: string;
}

const CUSTOM_TIERS: { tier: 1 | 2 | 3 | 4; label: string; sat: number }[] = [
  { tier: 1, label: 'Feather', sat: 0.5 },
  { tier: 2, label: 'Cloud', sat: 0.62 },
  { tier: 3, label: 'Dusk', sat: 0.55 },
  { tier: 4, label: 'Deep', sat: 0.48 },
];

export function buildCustomSwatches(hex: string): CustomSwatch[] {
  const { h, s } = (() => {
    const { r, g, b } = hexToRgb(hex);
    const v = rgbToHsl(r, g, b);
    return { h: v.h, s: v.s };
  })();
  const sat = Math.max(24, Math.min(88, s));

  return CUSTOM_TIERS.map(({ tier, label, sat: satScale }) => {
    const S = Math.max(20, Math.min(92, sat * satScale + (tier >= 3 ? 6 : 0)));
    const c = (l: number, sOverride?: number) => `hsl(${h.toFixed(1)} ${(sOverride ?? S).toFixed(1)}% ${l}%)`;
    if (tier === 1) {
      return {
        tier,
        label,
        chip: c(90),
        page: c(97),
        surface: c(100),
        surfaceAlt: c(94),
        text: c(22, Math.min(S, 60)),
        textMuted: c(42, Math.min(S, 45)),
        border: c(86),
        accent: c(48),
        onAccent: '#ffffff',
        headerFrom: c(42),
        headerTo: c(52),
        headerText: '#ffffff',
      };
    }
    if (tier === 2) {
      return {
        tier,
        label,
        chip: c(76),
        page: c(93),
        surface: c(99),
        surfaceAlt: c(88),
        text: c(20, Math.min(S, 62)),
        textMuted: c(40, Math.min(S, 46)),
        border: c(80),
        accent: c(44),
        onAccent: '#ffffff',
        headerFrom: c(38),
        headerTo: c(48),
        headerText: '#ffffff',
      };
    }
    if (tier === 3) {
      return {
        tier,
        label,
        chip: c(52),
        page: c(38),
        surface: c(46),
        surfaceAlt: c(42),
        text: c(95, Math.min(S, 40)),
        textMuted: c(80, Math.min(S, 30)),
        border: 'rgba(255,255,255,0.14)',
        accent: c(72),
        onAccent: c(16, Math.min(S, 60)),
        headerFrom: c(30),
        headerTo: c(38),
        headerText: c(96),
      };
    }
    return {
      tier: 4,
      label,
      chip: c(24),
      page: c(13),
      surface: c(19),
      surfaceAlt: c(16),
      text: c(95, Math.min(S, 35)),
      textMuted: c(72, Math.min(S, 25)),
      border: 'rgba(255,255,255,0.12)',
      accent: c(64),
      onAccent: c(12, Math.min(S, 60)),
      headerFrom: c(24),
      headerTo: c(31),
      headerText: c(96),
    };
  });
}

export function applyTheme(
  hex: string | undefined,
  displayMode: DisplayMode = 'light',
  customTier: 1 | 2 | 3 | 4 = 1
): void {
  const root = document.documentElement;
  const valid = hex && isValidHex(hex) ? normalizeHex(hex) : DEFAULT_THEME_HEX;
  const shades = buildThemeShades(valid);
  for (const [step, color] of Object.entries(shades)) {
    root.style.setProperty(`--brand-${step}`, color);
  }
  root.style.setProperty('--theme-hex', valid);

  // Display mode: remap the surface roles. Light/medium keep the original
  // hard-coded look; dark and custom tiers reroute them through variables.
  root.setAttribute('data-display-mode', displayMode);
  root.setAttribute('data-custom-tier', String(customTier));

  const { h, s: baseSat } = (() => {
    const { r, g, b } = hexToRgb(valid);
    return rgbToHsl(r, g, b);
  })();
  const hsl = (l: number, s: number) => `hsl(${h.toFixed(1)} ${s.toFixed(1)}% ${l}%)`;
  // Neutral ramp: heavily desaturated so slate stays gray, just hue-tinted.
  const setSlate = (lightness: number[], s: number) => {
    const steps = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'];
    lightness.forEach((l, i) => root.style.setProperty(`--slate-${steps[i]}`, hsl(l, s)));
  };
  const setBrandPale = (mode: 'light' | 'dark', l: number, s: number) => {
    const alpha = mode === 'dark'
      ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.13)', 'rgba(255,255,255,0.18)']
      : [hsl(l, s), hsl(l + 4, Math.min(100, s * 1.1)), hsl(l + 8, Math.min(100, s * 1.2))];
    (['--brand-50', '--brand-100', '--brand-200'] as const).forEach((v, i) => root.style.setProperty(v, alpha[i]));
  };
  // Accent TEXT roles (read on cards), separate from bg-brand-* which stays a
  // vivid mid tone with white text in every mode.
  const setAccent = (strong: string, accent: string, soft: string) => {
    root.style.setProperty('--accent-strong', strong);
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-soft', soft);
  };

  if (displayMode === 'dark') {
    const S = Math.max(14, Math.min(40, baseSat * 0.6));
    const c = (l: number, s = S) => hsl(l, s);
    root.style.setProperty('--surface-page', c(11));
    root.style.setProperty('--surface-surface', c(17));
    root.style.setProperty('--surface-surface-alt', c(13));
    root.style.setProperty('--surface-surface-inset', c(23));
    root.style.setProperty('--surface-text', c(95, 30));
    root.style.setProperty('--surface-text-strong', c(97, 25));
    root.style.setProperty('--surface-text-muted', c(72, 20));
    root.style.setProperty('--surface-text-faint', c(55, 15));
    root.style.setProperty('--surface-border-soft', 'rgba(255,255,255,0.1)');
    root.style.setProperty('--surface-header-from', c(22));
    root.style.setProperty('--surface-header-to', c(28));
    root.style.setProperty('--surface-header-text', c(97, 25));
    setSlate([14, 18, 24, 45, 62, 72, 80, 87, 93, 97], 18);
    setBrandPale('dark', 0, 0);
    setAccent(hsl(82, 65), hsl(74, 68), hsl(66, 70));
  } else if (displayMode === 'medium') {
    // True mid-tone in the theme's hue: distinctly richer than Light, softer
    // than Dark, with crisp dark text on every surface.
    const MS = Math.max(16, Math.min(46, baseSat * 0.55));
    const m = (l: number, s = MS) => hsl(l, s);
    root.style.setProperty('--surface-page', m(74));
    root.style.setProperty('--surface-surface', m(87));
    root.style.setProperty('--surface-surface-alt', m(79));
    root.style.setProperty('--surface-surface-inset', m(92));
    root.style.setProperty('--surface-text', m(16, Math.max(24, MS)));
    root.style.setProperty('--surface-text-strong', m(9, Math.max(24, MS)));
    root.style.setProperty('--surface-text-muted', m(28, Math.max(20, MS)));
    root.style.setProperty('--surface-text-faint', m(40, Math.max(16, MS)));
    root.style.setProperty('--surface-border-soft', m(62));
    const HS = Math.max(30, Math.min(80, baseSat * 0.8));
    root.style.setProperty('--surface-header-from', hsl(24, HS));
    root.style.setProperty('--surface-header-to', hsl(34, HS));
    root.style.setProperty('--surface-header-text', hsl(96, 30));
    setSlate([86, 81, 73, 60, 48, 38, 30, 22, 15, 9], 14);
    setBrandPale('light', 90, 50);
    setAccent(shades[800], shades[700], shades[600]);
  } else if (displayMode === 'custom') {
    const sw = buildCustomSwatches(valid)[customTier - 1];
    root.style.setProperty('--surface-page', sw.page);
    root.style.setProperty('--surface-surface', sw.surface);
    root.style.setProperty('--surface-surface-alt', sw.surfaceAlt);
    root.style.setProperty('--surface-surface-inset', sw.surfaceAlt);
    root.style.setProperty('--surface-text', sw.text);
    root.style.setProperty('--surface-text-strong', sw.text);
    root.style.setProperty('--surface-text-muted', sw.textMuted);
    root.style.setProperty('--surface-text-faint', sw.textMuted);
    root.style.setProperty('--surface-border-soft', sw.border);
    root.style.setProperty('--surface-header-from', sw.headerFrom);
    root.style.setProperty('--surface-header-to', sw.headerTo);
    root.style.setProperty('--surface-header-text', sw.headerText);
    if (customTier >= 3) {
      setSlate([16, 20, 26, 45, 62, 72, 80, 87, 93, 97], 16);
      setBrandPale('dark', 0, 0);
      setAccent(hsl(84, 60), hsl(76, 62), hsl(68, 64));
    } else {
      setSlate([93, 88, 80, 66, 52, 42, 33, 25, 17, 10], 14);
      setBrandPale('light', 88, 45);
      setAccent(shades[800], shades[700], shades[600]);
    }
  } else {
    // Light: explicit defaults so the mode is fully deterministic.
    root.style.setProperty('--surface-page', '#f1f5f9');
    root.style.setProperty('--surface-surface', '#ffffff');
    root.style.setProperty('--surface-surface-alt', '#f1f5f9');
    root.style.setProperty('--surface-surface-inset', '#f8fafc');
    root.style.setProperty('--surface-text', '#1e293b');
    root.style.setProperty('--surface-text-strong', '#0f172a');
    root.style.setProperty('--surface-text-muted', '#475569');
    root.style.setProperty('--surface-text-faint', '#94a3b8');
    root.style.setProperty('--surface-border-soft', '#e2e8f0');
    root.style.setProperty('--surface-header-from', shades[600]);
    root.style.setProperty('--surface-header-to', shades[500]);
    root.style.setProperty('--surface-header-text', '#ffffff');
    setSlate([98, 95, 89, 79, 61, 45, 38, 27, 17, 9], 12);
    setBrandPale('light', 95, 55);
    setAccent(shades[700], shades[600], shades[500]);
  }
}

export function settingsThemeHex(settings: Pick<Settings, 'themeHex'> | undefined | null): string | undefined {
  const v = settings?.themeHex?.trim();
  return v && isValidHex(v) ? normalizeHex(v) : undefined;
}
