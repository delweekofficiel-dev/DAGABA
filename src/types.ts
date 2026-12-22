export type Language = 'fr' | 'bm';

export type UserRole = 'buyer' | 'seller' | 'admin';

/** Phase 1 active categories (per launch plan in PDF page 3) */
export type AnimalCategory = 'chevre' | 'mouton' | 'boeuf' | 'poulet' | 'lapin';

export type SexOption = 'male' | 'femelle' | 'mixte';

export type SaleMode = 'unite' | 'lot';

export type ListingStatus = 'active' | 'vendu' | 'retire';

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
  phone: string; // 8 digits without +223 prefix
  city: string;
  neighborhood?: string;
  verified: boolean;
  verificationPending?: boolean;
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
  city: string;
  sex: SexOption | 'all';
  breed: string;
  age: string;
  minPrice: string;
  maxPrice: string;
  vaccinatedOnly: boolean;
  sort: SortOption;
}

export const MALI_CITIES: string[] = [
  'Bamako',
  'Kati',
  'Kolokani',
  'Ségou',
  'Sikasso',
  'Koulikoro',
  'Kayes',
  'Mopti',
  'Koutiala',
  'San',
];

export const PHASE1_CATEGORIES: AnimalCategory[] = [
  'chevre',
  'mouton',
  'boeuf',
  'poulet',
  'lapin',
];

export const HERO_IMAGE = '/src/assets/images/mali_livestock_hero_1797953213220.jpg';

export const CATEGORY_IMAGES: Record<AnimalCategory, string> = {
  chevre: '/src/assets/images/goat_sahel_mali_1797953215851.jpg',
  mouton: '/src/assets/images/sheep_ladoum_mali_1797953214328.jpg',
  boeuf: '/src/assets/images/cattle_zebu_mali_1797953215128.jpg',
  poulet: '/src/assets/images/chicken_broiler_mali_1797953213675.jpg',
  lapin: '/src/assets/images/rabbit_farm_mali_1797953215310.jpg',
};
