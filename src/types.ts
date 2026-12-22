export type Language = 'fr' | 'bm';

export type UserRole = 'buyer' | 'seller' | 'admin';

/** Active marketplace categories (including Autres animaux) */
export type AnimalCategory = 'chevre' | 'mouton' | 'boeuf' | 'poulet' | 'lapin' | 'autre';

export type SexOption = 'male' | 'femelle' | 'mixte';

export type SaleMode = 'unite' | 'lot';

export type ListingStatus = 'en_attente' | 'active' | 'vendu' | 'retire';

export type AppView =
  | 'explore'
  | 'favorites'
  | 'publish'
  | 'messages'
  | 'dashboard'
  | 'detail'
  | 'auth'
  | 'roadmap';

export interface SellerProfile {
  id: string;
  role: UserRole;
  name: string;
  farmName?: string;
  avatarUrl?: string;
  phone: string; // 8 digits without +223 prefix
  city: string;
  neighborhood?: string;
  verified: boolean;
  verificationPending?: boolean;
  suspended?: boolean;
  memberSince: string; // ISO date
}

export interface AnimalListing {
  id: string;
  sellerId: string;
  category: AnimalCategory;
  title: string;
  breed: string;
  age: string;
  sex: SexOption;
  weightKg?: number;
  saleMode: SaleMode;
  quantity: number;
  priceFcfa: number; // total price (unit price if unite, lot price if lot)
  region?: string;
  city: string;
  neighborhood?: string;
  description: string;
  photos: string[]; // Supabase Storage public URLs, asset URLs, or local compressed data URLs
  videoUrl?: string;
  vaccinated: boolean;
  vetCertificate: boolean;
  status: ListingStatus;
  views: number;
  createdAt: string; // ISO date
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  listingId: string;
  listingTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  messages: ChatMessage[];
  updatedAt: string;
  unreadBySeller?: boolean;
  unreadByBuyer?: boolean;
}

export type ReportReason = 'espece_protegee' | 'maltraitance' | 'fausse_annonce' | 'arnaque' | 'autre';

export interface ListingReport {
  id: string;
  listingId: string;
  listingTitle: string;
  reason: ReportReason;
  details: string;
  reporterName: string;
  createdAt: string;
  resolved: boolean;
}

export interface MigrationResult {
  listingsMigrated: number;
  listingsSkipped: number;
  photosUploaded: number;
  favoritesMigrated: number;
  errors: string[];
}

export type SortOption = 'recent' | 'price_asc' | 'price_desc';

export interface FilterState {
  query: string;
  category: AnimalCategory | 'all';
  region: string;
  city: string;
  sex: SexOption | 'all';
  breed: string;
  age: string;
  minPrice: string;
  maxPrice: string;
  vaccinatedOnly: boolean;
  sort: SortOption;
}

export const MALI_REGIONS: string[] = [
  'Bamako',
  'Koulikoro',
  'Kayes',
  'Sikasso',
  'Ségou',
  'Mopti',
  'Tombouctou',
  'Gao',
];

export const MALI_CITIES: string[] = [
  'Bamako',
  'Kati',
  'Kolokani',
  'Koulikoro',
  'Kayes',
  'Sikasso',
  'Koutiala',
  'Ségou',
  'San',
  'Mopti',
  'Tombouctou',
  'Gao',
];

export const CITY_TO_REGION: Record<string, string> = {
  Bamako: 'Bamako',
  Kati: 'Koulikoro',
  Kolokani: 'Koulikoro',
  Koulikoro: 'Koulikoro',
  Kayes: 'Kayes',
  Sikasso: 'Sikasso',
  Koutiala: 'Sikasso',
  Ségou: 'Ségou',
  San: 'Ségou',
  Mopti: 'Mopti',
  Tombouctou: 'Tombouctou',
  Gao: 'Gao',
};

export function inferRegionFromCity(city: string): string {
  return CITY_TO_REGION[city] ?? 'Bamako';
}

export const PHASE1_CATEGORIES: AnimalCategory[] = [
  'chevre',
  'mouton',
  'boeuf',
  'poulet',
  'lapin',
  'autre',
];

export const HERO_IMAGE = '/src/assets/images/mali_livestock_hero_1797953213220.jpg';

export const CATEGORY_IMAGES: Record<AnimalCategory, string> = {
  chevre: '/src/assets/images/goat_sahel_mali_1797953215851.jpg',
  mouton: '/src/assets/images/sheep_ladoum_mali_1797953214328.jpg',
  boeuf: '/src/assets/images/cattle_zebu_mali_1797953215128.jpg',
  poulet: '/src/assets/images/chicken_broiler_mali_1797953213675.jpg',
  lapin: '/src/assets/images/rabbit_farm_mali_1797953215310.jpg',
  autre: '/src/assets/images/mali_livestock_hero_1797953213220.jpg',
};
