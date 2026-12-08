import type { ReactNode } from 'react';
import type { ColorSpec } from '@/lib/theme-palette';

export interface ThemeShellProps {
  palette: ColorSpec;
  brand: ReactNode;
  navigation: ReactNode;
  actions: ReactNode;
  hero: ReactNode;
  category: ReactNode;
  information: ReactNode;
  promises: ReactNode;
  gallery: ReactNode;
  video: ReactNode;
  contact: ReactNode;
  footer: ReactNode;
}
