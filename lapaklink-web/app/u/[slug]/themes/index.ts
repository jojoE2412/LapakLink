import ceriaBeraniTheme from './ceria-berani';
import fashionEditorialTheme from './fashion-editorial';
import kulinerHangatTheme from './kuliner-hangat';
import minimalModernTheme from './minimal-modern';
import naturalOrganikTheme from './natural-organik';
import nusantaraTheme from './nusantara';
import premiumEleganTheme from './premium-elegan';

export const THEMES = {
  'minimal-modern': minimalModernTheme,
  'kuliner-hangat': kulinerHangatTheme,
  'natural-organik': naturalOrganikTheme,
  nusantara: nusantaraTheme,
  'fashion-editorial': fashionEditorialTheme,
  'ceria-berani': ceriaBeraniTheme,
  'premium-elegan': premiumEleganTheme,
};

export type ThemeKey = keyof typeof THEMES;

export function resolveTheme(rawTheme: string | null | undefined): ThemeKey {
  const normalized = String(rawTheme || '').trim().toLowerCase();
  if (Object.hasOwn(THEMES, normalized)) {
    return normalized as ThemeKey;
  }

  if (normalized === 'editorial' || normalized === 'classic' || normalized === 'elegant') {
    return 'premium-elegan';
  }
  if (normalized === 'vibrant' || normalized === 'colorful' || normalized === 'warm') {
    return 'ceria-berani';
  }
  if (normalized === 'modern' || normalized === 'clean' || normalized === 'tech') {
    return 'minimal-modern';
  }
  if (normalized === 'nature' || normalized === 'natural' || normalized === 'fresh') {
    return 'natural-organik';
  }

  return 'premium-elegan';
}
