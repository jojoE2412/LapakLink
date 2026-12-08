import type { ReactNode, RefObject } from 'react';
import type { ColorSpec } from '@/lib/theme-palette';

export interface ProfileFact {
  label: string;
  value: string;
  detail: string;
  href?: string;
  icon: string;
}

export interface ProfileTemplateData {
  businessName: string;
  description: string;
  informationSummary: string;
  photoCaptions: string[];
  videoSummary: string;
  address: string;
  operatingHours: string;
  priceRange: string;
  mapsUrl: string | null;
  isProduct: boolean;
  photos: string[];
  videoUrl: string | null;
  videoEmbed: string | null;
  waLink: string | null;
  isOpen: boolean | null;
}

export interface ThemeShellProps {
  palette: ColorSpec;
  brand: ReactNode;
  navigation: ReactNode;
  actions: ReactNode;
  hero: ReactNode;
  content: ProfileTemplateData;
  onPhotoClick: (photo: string) => void;
  onNavigate: (section: string) => void;
  onGalleryScroll: (direction: -1 | 1) => void;
  galleryRailRef: RefObject<HTMLDivElement | null>;
  revealMotion: {
    distance: number;
    duration: number;
    ease: [number, number, number, number];
  };
}
