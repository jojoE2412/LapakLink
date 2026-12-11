export interface ProfileHeroProps {
  businessName: string;
  tagline: string;
  description: string;
  location: string;
  priceRange: string;
  operatingHours: string;
  themeLabel: string;
  isProduct: boolean;
  photoUrl?: string;
  phone?: string;
  mapsUrl?: string | null;
  waLink?: string | null;
  onPhotoClick: (url: string) => void;
}
