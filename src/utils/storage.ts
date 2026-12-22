import { SEED_LISTINGS, SEED_SELLERS } from '../data/seedData';
import {
  AnimalListing,
  Conversation,
  Language,
  ListingReport,
  SellerProfile,
} from '../types';

const KEYS = {
  listings: 'dagaba_listings_v1',
  sellers: 'dagaba_sellers_v1',
  currentUserId: 'dagaba_current_user_id_v1',
  favorites: 'dagaba_favorites_v1',
  conversations: 'dagaba_conversations_v1',
  reports: 'dagaba_reports_v1',
  lang: 'dagaba_lang_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota exceeded on older devices; fail gracefully without crashing UI
  }
}

export function loadListings(): AnimalListing[] {
  const stored = readJson<AnimalListing[] | null>(KEYS.listings, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return SEED_LISTINGS;
  }
  return stored;
}

export function saveListings(listings: AnimalListing[]): void {
  writeJson(KEYS.listings, listings);
}

export function loadSellers(): SellerProfile[] {
  const stored = readJson<SellerProfile[] | null>(KEYS.sellers, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return SEED_SELLERS;
  }
  return stored;
}

export function saveSellers(sellers: SellerProfile[]): void {
  writeJson(KEYS.sellers, sellers);
}

export function loadCurrentUserId(): string | null {
  try {
    return localStorage.getItem(KEYS.currentUserId);
  } catch {
    return null;
  }
}

export function saveCurrentUserId(id: string | null): void {
  try {
    if (id) localStorage.setItem(KEYS.currentUserId, id);
    else localStorage.removeItem(KEYS.currentUserId);
  } catch {
    // ignore
  }
}

export function loadFavorites(): string[] {
  return readJson<string[]>(KEYS.favorites, []);
}

export function saveFavorites(ids: string[]): void {
  writeJson(KEYS.favorites, ids);
}

export function loadConversations(): Conversation[] {
  return readJson<Conversation[]>(KEYS.conversations, []);
}

export function saveConversations(conversations: Conversation[]): void {
  writeJson(KEYS.conversations, conversations);
}

export function loadReports(): ListingReport[] {
  return readJson<ListingReport[]>(KEYS.reports, []);
}

export function saveReports(reports: ListingReport[]): void {
  writeJson(KEYS.reports, reports);
}

export function loadLanguage(): Language {
  try {
    const val = localStorage.getItem(KEYS.lang);
    return val === 'bm' ? 'bm' : 'fr';
  } catch {
    return 'fr';
  }
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(KEYS.lang, lang);
  } catch {
    // ignore
  }
}
