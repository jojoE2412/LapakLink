export type DominantColorKey =
  | 'midnight-blue'
  | 'burgundy-rose'
  | 'emerald-forest'
  | 'lavender-night'
  | 'mocha-cream'
  | 'sunset-orange'
  | 'monochrome';

export interface ColorSpec {
  canvasBg: string;
  surfaceBg: string;
  surfaceAlt: string;
  borderColor: string;
  textMain: string;
  textMuted: string;
  accentBg: string;
  accentText: string;
}

export const THEME_PALETTE: Record<DominantColorKey, ColorSpec> = {
  'midnight-blue': {
    canvasBg: '#0F172A',
    surfaceBg: '#1E293B',
    surfaceAlt: '#172554',
    borderColor: '#334155',
    textMain: '#F8FAFC',
    textMuted: '#CBD5E1',
    accentBg: '#38BDF8',
    accentText: '#0F172A',
  },
  'burgundy-rose': {
    canvasBg: '#FFF1F2',
    surfaceBg: '#FFFFFF',
    surfaceAlt: '#FFE4E6',
    borderColor: '#FDA4AF',
    textMain: '#4C0519',
    textMuted: '#881337',
    accentBg: '#881337',
    accentText: '#FFF1F2',
  },
  'emerald-forest': {
    canvasBg: '#F0FDF4',
    surfaceBg: '#FFFFFF',
    surfaceAlt: '#DCFCE7',
    borderColor: '#86EFAC',
    textMain: '#052E16',
    textMuted: '#065F46',
    accentBg: '#047857',
    accentText: '#F0FDF4',
  },
  'lavender-night': {
    canvasBg: '#FFFFFF',
    surfaceBg: '#FAF5FF',
    surfaceAlt: '#F3E8FF',
    borderColor: '#D8B4FE',
    textMain: '#2E1065',
    textMuted: '#581C87',
    accentBg: '#3B0764',
    accentText: '#FFFFFF',
  },
  'mocha-cream': {
    canvasBg: '#FEF3C7',
    surfaceBg: '#FFFBEB',
    surfaceAlt: '#FDE68A',
    borderColor: '#F59E0B',
    textMain: '#271512',
    textMuted: '#78350F',
    accentBg: '#78350F',
    accentText: '#FEF3C7',
  },
  'sunset-orange': {
    canvasBg: '#431407',
    surfaceBg: '#7C2D12',
    surfaceAlt: '#9A3412',
    borderColor: '#FB923C',
    textMain: '#FFF7ED',
    textMuted: '#FED7AA',
    accentBg: '#EA580C',
    accentText: '#0F172A',
  },
  monochrome: {
    canvasBg: '#FFFFFF',
    surfaceBg: '#F4F4F5',
    surfaceAlt: '#E4E4E7',
    borderColor: '#D4D4D8',
    textMain: '#09090B',
    textMuted: '#3F3F46',
    accentBg: '#09090B',
    accentText: '#FFFFFF',
  },
};

export const DOMINANT_COLOR_LABELS: Record<DominantColorKey, string> = {
  'midnight-blue': 'Midnight Blue',
  'burgundy-rose': 'Burgundy Rose',
  'emerald-forest': 'Emerald Forest',
  'lavender-night': 'Lavender Night',
  'mocha-cream': 'Mocha Cream',
  'sunset-orange': 'Sunset Orange',
  monochrome: 'Monochrome',
};
