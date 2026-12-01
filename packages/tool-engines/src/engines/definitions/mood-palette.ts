/**
 * Mood palette generator. A base colour and a mood give five roles (primary, secondary, accent, background, text).
 * The mood sets how strong and how deep the colours are, and how far apart the partner colours sit on the colour
 * wheel. The text is always darkened until it reads well on the background (WCAG AA, 4.5:1 or more). The same input
 * always gives the same palette.
 */
import { defineTool } from '../../core/define-tool';

const DEFAULT_BASE = '#0F62FE';
const AA = 4.5;

/** Saturation and lightness pairs are [saturation %, lightness %]. Offsets are degrees around the colour wheel. */
export interface MoodProfile {
  value: string;
  label: string;
  description: string;
  secondaryOffset: number;
  accentOffset: number;
  primary: [number, number];
  secondary: [number, number];
  accent: [number, number];
  background: [number, number];
  text: [number, number];
}

export const MOODS: MoodProfile[] = [
  { value: 'comic', label: 'Comic', description: 'Loud and playful: bright colours that pop, like a comic panel.',
    secondaryOffset: 120, accentOffset: 240, primary: [95, 50], secondary: [90, 55], accent: [95, 48], background: [100, 97], text: [20, 15] },
  { value: 'corporate', label: 'Corporate', description: 'Trustworthy and clear: a blue-led scheme for business sites.',
    secondaryOffset: 30, accentOffset: -30, primary: [60, 38], secondary: [45, 55], accent: [70, 45], background: [15, 98], text: [20, 15] },
  { value: 'professional', label: 'Professional', description: 'Serious and refined: one hue in several depths.',
    secondaryOffset: 0, accentOffset: 0, primary: [45, 28], secondary: [35, 45], accent: [45, 60], background: [8, 97], text: [15, 12] },
  { value: 'minimal', label: 'Minimal', description: 'Almost no colour: near-black, near-white and one quiet accent.',
    secondaryOffset: 0, accentOffset: 0, primary: [12, 20], secondary: [6, 45], accent: [35, 50], background: [4, 99], text: [4, 10] },
  { value: 'playful', label: 'Playful', description: 'Friendly and energetic: cheerful, soft-bright colours.',
    secondaryOffset: 150, accentOffset: 210, primary: [85, 58], secondary: [80, 62], accent: [90, 50], background: [60, 97], text: [30, 15] },
  { value: 'elegant', label: 'Elegant', description: 'Quiet luxury: deep tones on warm paper.',
    secondaryOffset: 30, accentOffset: -30, primary: [30, 28], secondary: [25, 40], accent: [45, 58], background: [25, 96], text: [30, 14] },
  { value: 'calm', label: 'Calm', description: 'Soft and relaxed: light, low-energy colours.',
    secondaryOffset: 30, accentOffset: -30, primary: [35, 62], secondary: [30, 74], accent: [40, 52], background: [20, 97], text: [25, 18] },
  { value: 'bold', label: 'Bold', description: 'High energy and high contrast: a strong pair of opposites.',
    secondaryOffset: 180, accentOffset: 30, primary: [100, 45], secondary: [100, 50], accent: [90, 55], background: [0, 100], text: [0, 5] }
];

/** A 3 or 6 digit hex colour as "#RRGGBB" in capitals, or null when the text is not one. */
export function parseHex(input: unknown): string | null {
  let s = String(input ?? '').trim();
  if (!s.startsWith('#')) s = '#' + s;
  if (/^#[0-9a-f]{3}$/i.test(s)) s = '#' + s.slice(1).split('').map((c) => c + c).join('');
  return /^#[0-9a-f]{6}$/i.test(s) ? s.toUpperCase() : null;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: Math.round((h / 6) * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToHex(hue: number, sat: number, light: number): string {
  const h = ((hue % 360) + 360) % 360;
  const s = Math.min(100, Math.max(0, sat)) / 100;
  const l = Math.min(100, Math.max(0, light)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** WCAG relative luminance of a hex colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours, rounded to two decimals. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/** A colour for this hue that reads on the given background: darkened step by step until it reaches the ratio. */
function readableOn(bg: string, hue: number, sat: number, light: number, minRatio: number): string {
  let l = light;
  let hex = hslToHex(hue, sat, l);
  // a small margin: the ratio is shown rounded, so aim just above the minimum
  while (contrastRatio(hex, bg) < minRatio + 0.05 && l > 0) {
    l -= 1;
    hex = hslToHex(hue, sat, l);
  }
  return hex;
}

const ROLE_NOTES: Record<string, string> = {
  primary: 'Main colour: buttons, headings, logo',
  secondary: 'Supporting colour: panels, icons, secondary buttons',
  accent: 'Highlight: badges, links and calls to action',
  background: 'Page background',
  text: 'Body text'
};

export const moodPaletteTool = defineTool({
  id: 'mood-palette-generator',
  slug: 'mood-palette-generator',
  title: 'Mood Color Palette Generator',
  summary: 'Pick a base colour and a mood (comic, corporate, minimal, ...) to get a complete palette with readable text.',
  category: 'Image & Design',
  categoryId: 'image-design',
  status: 'ready',
  inputs: [
    { id: 'base', label: 'Base colour', type: 'color', defaultValue: DEFAULT_BASE, required: true },
    {
      id: 'mood',
      label: 'Mood',
      type: 'select',
      defaultValue: 'corporate',
      options: MOODS.map((m) => ({ label: `${m.label}: ${m.description}`, value: m.value }))
    }
  ],
  examples: [
    { label: 'Comic (loud, playful)', values: { base: '#F59E0B', mood: 'comic' } },
    { label: 'Corporate (trusted blue)', values: { base: '#0F62FE', mood: 'corporate' } },
    { label: 'Minimal (almost no colour)', values: { base: '#0F62FE', mood: 'minimal' } }
  ],
  run(inputs) {
    const base = parseHex(inputs.base) ?? DEFAULT_BASE;
    const profile = MOODS.find((m) => m.value === inputs.mood) ?? MOODS.find((m) => m.value === 'corporate')!;
    const { h } = hexToHsl(base);

    // the main colour carries buttons with white text, so it is darkened until that text is readable (3:1)
    const primary = readableOn('#FFFFFF', h, profile.primary[0], profile.primary[1], 3);
    const secondary = hslToHex(h + profile.secondaryOffset, profile.secondary[0], profile.secondary[1]);
    const accent = hslToHex(h + profile.accentOffset, profile.accent[0], profile.accent[1]);
    const background = hslToHex(h, profile.background[0], profile.background[1]);
    const text = readableOn(background, h, profile.text[0], profile.text[1], AA);

    const pick = (role: string, hex: string) => ({ role, label: role[0].toUpperCase() + role.slice(1), hex, note: ROLE_NOTES[role] });
    return {
      base,
      mood: profile.value,
      moodLabel: profile.label,
      description: profile.description,
      roles: [
        pick('primary', primary),
        pick('secondary', secondary),
        pick('accent', accent),
        pick('background', background),
        pick('text', text)
      ],
      contrast: {
        text: contrastRatio(text, background),
        primary: contrastRatio(primary, background)
      }
    };
  },
  present(output) {
    const css = output.roles.map((r: { role: string; hex: string }) => `--${r.role}: ${r.hex};`).join('\n');
    return {
      headline: `${output.moodLabel} palette from ${output.base}`,
      subheadline: output.description,
      badge: output.mood.toUpperCase(),
      customViewer: 'mood-palette',
      customData: {
        base: output.base,
        mood: output.mood,
        moodLabel: output.moodLabel,
        description: output.description,
        roles: output.roles,
        contrast: output.contrast
      },
      copyText: css,
      textResult: css
    };
  }
});
