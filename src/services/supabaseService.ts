import { getPasswordResetRedirectUrl, supabase } from '../lib/supabase';
import {
  AnimalCategory,
  AnimalListing,
  ChatMessage,
  Conversation,
  Language,
  ListingReport,
  ListingStatus,
  MigrationResult,
  ReportReason,
  SaleMode,
  SellerProfile,
  SexOption,
  UserRole,
} from '../types';
import { cleanMaliPhone } from '../utils/format';

const PHOTO_BUCKET = 'listing-photos';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase non configuré. Définissez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

/* ---------- Row Mappers ---------- */

interface DbProfile {
  id: string;
  role: UserRole;
  name: string;
  farm_name: string | null;
  phone: string;
  city: string;
  neighborhood: string | null;
  verified: boolean;
  verification_pending: boolean;
  created_at: string;
}

interface DbListing {
  id: string;
  seller_id: string;
  category: AnimalCategory;
  title: string;
  breed: string;
  age: string;
  sex: SexOption;
  weight_kg: number | null;
  sale_mode: SaleMode;
  quantity: number;
  price_fcfa: number;
  city: string;
  neighborhood: string | null;
  description: string;
  photos: string[] | null;
  video_url: string | null;
  vaccinated: boolean;
  vet_certificate: boolean;
  status: ListingStatus;
  views: number;
  created_at: string;
  updated_at: string;
}

interface DbConversation {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  unread_by_buyer: boolean;
  unread_by_seller: boolean;
  updated_at: string;
  listing?: { title: string } | null;
  buyer?: { name: string; farm_name: string | null } | null;
  seller?: { name: string; farm_name: string | null } | null;
  messages?: DbMessage[] | null;
}

interface DbMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

interface DbReport {
  id: string;
  listing_id: string;
  reason: ReportReason;
  details: string;
  resolved: boolean;
  created_at: string;
  listing?: { title: string } | null;
  reporter?: { name: string } | null;
}

function mapProfile(row: DbProfile): SellerProfile {
  return {
    id: row.id,
    role: row.role,
    name: row.name,
    farmName: row.farm_name ?? undefined,
    phone: row.phone,
    city: row.city,
    neighborhood: row.neighborhood ?? undefined,
    verified: row.verified,
    verificationPending: row.verification_pending,
    memberSince: row.created_at,
  };
}

function mapListing(row: DbListing): AnimalListing {
  return {
    id: row.id,
    sellerId: row.seller_id,
    category: row.category,
    title: row.title,
    breed: row.breed,
    age: row.age,
    sex: row.sex,
    weightKg: row.weight_kg !== null ? Number(row.weight_kg) : undefined,
    saleMode: row.sale_mode,
    quantity: row.quantity,
    priceFcfa: row.price_fcfa,
    city: row.city,
    neighborhood: row.neighborhood ?? undefined,
    description: row.description,
    photos: row.photos ?? [],
    videoUrl: row.video_url ?? undefined,
    vaccinated: row.vaccinated,
    vetCertificate: row.vet_certificate,
    status: row.status,
    views: row.views,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapMessage(row: DbMessage): ChatMessage {
  return {
    id: row.id,
    senderId: row.sender_id,
    text: row.body,
    createdAt: row.created_at,
  };
}

/* ---------- Auth & Profiles ---------- */

export interface SignUpInput {
  email: string;
  password: string;
  name?: string;
  farmName?: string;
  phone?: string;
  city?: string;
  role?: 'buyer' | 'seller';
}

export function translateAuthError(rawMessage: string, lang: Language): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('email not confirmed')) {
    return lang === 'bm'
      ? '« Confirm email » bɛ sen na Supabase kɔnɔ. A datugu Authentication → Providers → Email la.'
      : 'L’option « Confirm email » est encore activée dans votre projet Supabase. Désactivez-la dans Authentication → Providers → Email pour activer la connexion immédiate.';
  }
  if (lower.includes('invalid login credentials')) {
    return lang === 'bm'
      ? 'Imɛli walima dɔnkunfɛn bɛnnen tɛ.'
      : 'Adresse e-mail ou mot de passe incorrect.';
  }
  if (lower.includes('user already registered')) {
    return lang === 'bm'
      ? 'Imɛli in bɛ yen kaban. Don i ka kɔnti la.'
      : 'Un compte existe déjà avec cette adresse e-mail. Essayez de vous connecter.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return lang === 'bm'
      ? 'Kɔnɔ dɔɔnin sani i ka a lajɛ kokura.'
      : 'Trop de tentatives récentes. Patientez quelques minutes avant de réessayer.';
  }
  if (lower.includes('password should be at least')) {
    return lang === 'bm'
      ? 'Dɔnkunfɛn ka kan ka kɛ sigininw 8 ye.'
      : 'Le mot de passe doit contenir au moins 8 caractères.';
  }
  return rawMessage;
}

export async function signUpWithSupabase(input: SignUpInput): Promise<{
  userId: string | null;
  hasSession: boolean;
}> {
  const client = requireClient();
  const cleanEmail = input.email.trim();
  const defaultName = cleanEmail.split('@')[0] || 'Membre';
  const safePhone = input.phone ? cleanMaliPhone(input.phone) : '';
  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password: input.password,
    options: {
      data: {
        role: input.role === 'buyer' ? 'buyer' : 'seller',
        name: input.name?.trim() || defaultName,
        farm_name: input.farmName?.trim() ?? '',
        phone: safePhone,
        city: input.city?.trim() || 'Bamako',
      },
    },
  });
  if (error) throw error;
  return {
    userId: data.user?.id ?? null,
    hasSession: Boolean(data.session),
  };
}

export async function requestPasswordReset(email: string): Promise<void> {
  const client = requireClient();
  const redirectTo = getPasswordResetRedirectUrl();
  const { error } = await client.auth.resetPasswordForEmail(
    email.trim(),
    redirectTo ? { redirectTo } : undefined
  );
  if (error) throw error;
}

export async function updatePassword(newPassword: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function signInWithSupabase(email: string, password: string): Promise<string> {
  const client = requireClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  if (!data.user) throw new Error('Session introuvable après connexion.');
  return data.user.id;
}

export async function signOutSupabase(): Promise<void> {
  const client = requireClient();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function fetchProfileById(userId: string): Promise<SellerProfile | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapProfile(data as DbProfile) : null;
}

interface DbPublicSellerProfile {
  id: string;
  name: string;
  farm_name: string | null;
  phone: string;
  city: string;
  neighborhood: string | null;
  verified: boolean;
  created_at: string;
}

function mapPublicSellerProfile(row: DbPublicSellerProfile): SellerProfile {
  return {
    id: row.id,
    role: 'seller',
    name: row.name,
    farmName: row.farm_name ?? undefined,
    phone: row.phone,
    city: row.city,
    neighborhood: row.neighborhood ?? undefined,
    verified: row.verified,
    verificationPending: false,
    memberSince: row.created_at,
  };
}

let warnedMissingSellerView = false;

function isMissingSellerViewError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === 'PGRST205' || error.code === '42P01') return true;
  const msg = (error.message ?? '').toLowerCase();
  return msg.includes('public_seller_profiles') && (msg.includes('schema cache') || msg.includes('does not exist'));
}

/** Public storefront seller cards only (excludes buyer phones, roles, and pending flags). */
export async function fetchAllProfiles(sellerIds?: string[]): Promise<SellerProfile[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('public_seller_profiles')
    .select('id, name, farm_name, phone, city, neighborhood, verified, created_at')
    .order('created_at', { ascending: false });

  if (!error) {
    return (data as DbPublicSellerProfile[]).map(mapPublicSellerProfile);
  }

  // Temporary compatibility until supabase/migrations/002_dagaba_security_fixes.sql is executed.
  if (isMissingSellerViewError(error)) {
    if (!warnedMissingSellerView) {
      warnedMissingSellerView = true;
      console.warn(
        'Dagaba: vue public.public_seller_profiles absente. Exécutez supabase/migrations/002_dagaba_security_fixes.sql dans Supabase SQL Editor.'
      );
    }
    if (sellerIds && sellerIds.length === 0) {
      return [];
    }
    let query = client
      .from('profiles')
      .select('id, name, farm_name, phone, city, neighborhood, verified, created_at')
      .order('created_at', { ascending: false });
    if (sellerIds && sellerIds.length > 0) {
      query = query.in('id', sellerIds);
    }
    const fallback = await query;
    if (fallback.error) throw fallback.error;
    return (fallback.data as DbPublicSellerProfile[]).map(mapPublicSellerProfile);
  }

  throw error;
}

/** Admin-only query backed by RLS (public.is_admin()) to review pending verifications. */
export async function fetchAdminProfiles(): Promise<SellerProfile[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('profiles')
    .select('id, role, name, farm_name, phone, city, neighborhood, verified, verification_pending, created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as DbProfile[]).map(mapProfile);
}

export async function requestSellerVerification(userId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('profiles')
    .update({ verification_pending: true })
    .eq('id', userId);
  if (error) throw error;
}

export async function adminApproveSeller(sellerId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('profiles')
    .update({ verified: true, verification_pending: false })
    .eq('id', sellerId);
  if (error) throw error;
}

export async function updateOwnProfile(
  userId: string,
  patch: { name?: string; farmName?: string; phone?: string; city?: string; neighborhood?: string }
): Promise<SellerProfile> {
  const client = requireClient();
  const payload: Record<string, string | null> = {};
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.farmName !== undefined) payload.farm_name = patch.farmName.trim() || null;
  if (patch.phone !== undefined) payload.phone = cleanMaliPhone(patch.phone);
  if (patch.city !== undefined) payload.city = patch.city;
  if (patch.neighborhood !== undefined) payload.neighborhood = patch.neighborhood.trim() || null;

  const { data, error } = await client
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return mapProfile(data as DbProfile);
}

/* ---------- Storage (Photos) ---------- */

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } {
  const match = dataUrl.match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
  if (!match) {
    throw new Error('Format de photo non valide pour le téléversement.');
  }
  const mime = match[1];
  const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
  const binary = atob(match[3]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mime }), ext };
}

export async function uploadListingPhoto(userId: string, source: Blob | string): Promise<string> {
  const client = requireClient();
  let blob: Blob;
  let ext = 'jpg';

  if (typeof source === 'string') {
    if (source.startsWith('http://') || source.startsWith('https://')) {
      return source;
    }
    const parsed = dataUrlToBlob(source);
    blob = parsed.blob;
    ext = parsed.ext;
  } else {
    blob = source;
    if (!ALLOWED_IMAGE_TYPES.includes(blob.type)) {
      throw new Error('Seuls les fichiers JPG, PNG et WebP sont autorisés.');
    }
    ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
  }

  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Chaque photo doit faire moins de 5 Mo.');
  }

  const filename = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await client.storage.from(PHOTO_BUCKET).upload(filename, blob, {
    contentType: blob.type || 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) throw error;

  const { data } = client.storage.from(PHOTO_BUCKET).getPublicUrl(filename);
  return data.publicUrl;
}

/** Ensures any data: URLs in photos[] are uploaded to Supabase Storage before saving */
export async function resolveListingPhotos(userId: string, photos: string[]): Promise<string[]> {
  const results: string[] = [];
  for (const photo of photos.slice(0, 4)) {
    if (photo.startsWith('data:image/')) {
      results.push(await uploadListingPhoto(userId, photo));
    } else if (photo.startsWith('https://') || photo.startsWith('http://') || photo.startsWith('/src/assets/')) {
      results.push(photo);
    }
  }
  return results;
}

/* ---------- Listings ---------- */

export async function fetchListings(): Promise<AnimalListing[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('listings')
    .select('*')
    .neq('status', 'retire')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as DbListing[]).map(mapListing);
}

export type ListingWriteInput = Omit<
  AnimalListing,
  'id' | 'views' | 'createdAt' | 'updatedAt' | 'status' | 'sellerId'
>;

export async function createListingInSupabase(
  sellerId: string,
  input: ListingWriteInput
): Promise<AnimalListing> {
  const client = requireClient();
  const uploadedPhotos = await resolveListingPhotos(sellerId, input.photos);

  const { data, error } = await client
    .from('listings')
    .insert({
      seller_id: sellerId,
      category: input.category,
      title: input.title,
      breed: input.breed,
      age: input.age,
      sex: input.sex,
      weight_kg: input.weightKg ?? null,
      sale_mode: input.saleMode,
      quantity: input.quantity,
      price_fcfa: input.priceFcfa,
      city: input.city,
      neighborhood: input.neighborhood ?? null,
      description: input.description,
      photos: uploadedPhotos,
      video_url: input.videoUrl ?? null,
      vaccinated: input.vaccinated,
      vet_certificate: input.vetCertificate,
      legal_confirmed: true,
      status: 'active',
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapListing(data as DbListing);
}

export async function updateListingInSupabase(
  listingId: string,
  ownerId: string,
  input: ListingWriteInput
): Promise<AnimalListing> {
  const client = requireClient();
  const uploadedPhotos = await resolveListingPhotos(ownerId, input.photos);

  const { data, error } = await client
    .from('listings')
    .update({
      category: input.category,
      title: input.title,
      breed: input.breed,
      age: input.age,
      sex: input.sex,
      weight_kg: input.weightKg ?? null,
      sale_mode: input.saleMode,
      quantity: input.quantity,
      price_fcfa: input.priceFcfa,
      city: input.city,
      neighborhood: input.neighborhood ?? null,
      description: input.description,
      photos: uploadedPhotos,
      video_url: input.videoUrl ?? null,
      vaccinated: input.vaccinated,
      vet_certificate: input.vetCertificate,
    })
    .eq('id', listingId)
    .select('*')
    .single();
  if (error) throw error;
  return mapListing(data as DbListing);
}

export async function updateListingStatus(listingId: string, status: ListingStatus): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('listings')
    .update({ status })
    .eq('id', listingId);
  if (error) throw error;
}

export async function deleteListingInSupabase(listingId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('listings').delete().eq('id', listingId);
  if (error) throw error;
}

export async function incrementListingViews(listingId: string): Promise<void> {
  const client = requireClient();
  await client.rpc('increment_listing_views', { p_listing_id: listingId });
}

/* ---------- Favorites ---------- */

export async function fetchFavorites(userId: string): Promise<string[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('favorites')
    .select('listing_id')
    .eq('user_id', userId);
  if (error) throw error;
  return (data as { listing_id: string }[]).map((row) => row.listing_id);
}

export async function toggleFavoriteInSupabase(
  userId: string,
  listingId: string,
  currentlyFavorite: boolean
): Promise<void> {
  const client = requireClient();
  if (currentlyFavorite) {
    const { error } = await client
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('listing_id', listingId);
    if (error) throw error;
  } else {
    const { error } = await client
      .from('favorites')
      .insert({ user_id: userId, listing_id: listingId });
    if (error) throw error;
  }
}

/* ---------- Conversations & Messages (Realtime) ---------- */

export async function fetchConversations(): Promise<Conversation[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('conversations')
    .select(`
      id,
      listing_id,
      buyer_id,
      seller_id,
      unread_by_buyer,
      unread_by_seller,
      updated_at,
      listing:listings(title),
      buyer:profiles!conversations_buyer_id_fkey(name, farm_name),
      seller:profiles!conversations_seller_id_fkey(name, farm_name),
      messages(id, conversation_id, sender_id, body, created_at)
    `)
    .order('updated_at', { ascending: false });
  if (error) throw error;

  return (data as unknown as DbConversation[]).map((row) => {
    const msgs = (row.messages ?? [])
      .slice()
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map(mapMessage);

    return {
      id: row.id,
      listingId: row.listing_id,
      listingTitle: row.listing?.title ?? 'Annonce',
      buyerId: row.buyer_id,
      buyerName: row.buyer?.farm_name || row.buyer?.name || 'Acheteur',
      sellerId: row.seller_id,
      sellerName: row.seller?.farm_name || row.seller?.name || 'Vendeur',
      messages: msgs,
      updatedAt: row.updated_at,
      unreadByBuyer: row.unread_by_buyer,
      unreadBySeller: row.unread_by_seller,
    };
  });
}

export async function createOrOpenConversation(
  listing: AnimalListing,
  buyerId: string,
  initialMessage: string
): Promise<string> {
  const client = requireClient();

  const { data: existing } = await client
    .from('conversations')
    .select('id')
    .eq('listing_id', listing.id)
    .eq('buyer_id', buyerId)
    .maybeSingle();

  if (existing?.id) {
    return existing.id as string;
  }

  const { data: created, error } = await client
    .from('conversations')
    .insert({
      listing_id: listing.id,
      buyer_id: buyerId,
      seller_id: listing.sellerId,
      unread_by_seller: true,
      unread_by_buyer: false,
    })
    .select('id')
    .single();
  if (error) throw error;

  const convId = created.id as string;
  const { error: msgError } = await client.from('messages').insert({
    conversation_id: convId,
    sender_id: buyerId,
    body: initialMessage,
  });
  if (msgError) throw msgError;
  return convId;
}

export async function sendMessageInSupabase(
  conversationId: string,
  senderId: string,
  text: string,
  isSenderBuyer: boolean
): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('messages').insert({
    conversation_id: conversationId,
    sender_id: senderId,
    body: text.trim(),
  });
  if (error) throw error;

  await client
    .from('conversations')
    .update({
      unread_by_seller: isSenderBuyer,
      unread_by_buyer: !isSenderBuyer,
      updated_at: new Date().toISOString(),
    })
    .eq('id', conversationId);
}

export async function markConversationRead(
  conversationId: string,
  isBuyer: boolean
): Promise<void> {
  const client = requireClient();
  await client
    .from('conversations')
    .update(isBuyer ? { unread_by_buyer: false } : { unread_by_seller: false })
    .eq('id', conversationId);
}

export function subscribeToMessages(onInsert: () => void): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel('dagaba-messages-live')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages' },
      () => onInsert()
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

/* ---------- Reports & Admin Moderation ---------- */

export async function submitReportInSupabase(
  listingId: string,
  reporterId: string,
  reason: ReportReason,
  details: string
): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('reports').insert({
    listing_id: listingId,
    reporter_id: reporterId,
    reason,
    details,
  });
  if (error) throw error;
}

export async function fetchReports(): Promise<ListingReport[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('reports')
    .select(`
      id,
      listing_id,
      reason,
      details,
      resolved,
      created_at,
      listing:listings(title),
      reporter:profiles!reports_reporter_id_fkey(name)
    `)
    .order('created_at', { ascending: false });
  if (error) throw error;

  return (data as unknown as DbReport[]).map((row) => ({
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing?.title ?? 'Annonce supprimée',
    reason: row.reason,
    details: row.details,
    reporterName: row.reporter?.name ?? 'Utilisateur',
    createdAt: row.created_at,
    resolved: row.resolved,
  }));
}

export async function resolveReportInSupabase(reportId: string, adminId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('reports')
    .update({
      resolved: true,
      resolved_by: adminId,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', reportId);
  if (error) throw error;
}

/* ---------- Safe Non-Destructive LocalStorage Migration ---------- */

export interface LocalDataSummary {
  listings: AnimalListing[];
  favorites: string[];
  hasData: boolean;
}

export function inspectLocalMigrationData(): LocalDataSummary {
  try {
    const rawListings = localStorage.getItem('dagaba_listings_v1');
    const rawFavorites = localStorage.getItem('dagaba_favorites_v1');
    const parsedListings = rawListings ? (JSON.parse(rawListings) as AnimalListing[]) : [];
    const parsedFavorites = rawFavorites ? (JSON.parse(rawFavorites) as string[]) : [];
    const activeListings = Array.isArray(parsedListings)
      ? parsedListings.filter((l) => l && l.status !== 'retire')
      : [];
    const favs = Array.isArray(parsedFavorites) ? parsedFavorites : [];
    return {
      listings: activeListings,
      favorites: favs,
      hasData: activeListings.length > 0 || favs.length > 0,
    };
  } catch {
    return { listings: [], favorites: [], hasData: false };
  }
}

/**
 * Migrates localStorage listings & favorites into Supabase WITHOUT deleting localStorage.
 * Uses `legacy_local_id` for idempotency so running it twice will not create duplicates.
 */
export async function migrateLocalDataToSupabase(currentUser: SellerProfile): Promise<MigrationResult> {
  const client = requireClient();
  const result: MigrationResult = {
    listingsMigrated: 0,
    listingsSkipped: 0,
    photosUploaded: 0,
    favoritesMigrated: 0,
    errors: [],
  };

  if (currentUser.role === 'buyer') {
    result.errors.push(
      'Votre compte a le rôle Acheteur : passez en compte Vendeur ou Administrateur pour migrer des annonces.'
    );
    return result;
  }

  const local = inspectLocalMigrationData();
  const localToRemoteId = new Map<string, string>();

  for (const item of local.listings) {
    try {
      const { data: existing } = await client
        .from('listings')
        .select('id')
        .eq('legacy_local_id', item.id)
        .maybeSingle();

      if (existing?.id) {
        localToRemoteId.set(item.id, existing.id as string);
        result.listingsSkipped += 1;
        continue;
      }

      const uploadedPhotos: string[] = [];
      for (const p of (item.photos ?? []).slice(0, 4)) {
        if (p.startsWith('data:image/')) {
          const publicUrl = await uploadListingPhoto(currentUser.id, p);
          uploadedPhotos.push(publicUrl);
          result.photosUploaded += 1;
        } else {
          uploadedPhotos.push(p);
        }
      }

      const { data: inserted, error } = await client
        .from('listings')
        .insert({
          seller_id: currentUser.id,
          category: item.category,
          title: item.title,
          breed: item.breed,
          age: item.age,
          sex: item.sex,
          weight_kg: item.weightKg ?? null,
          sale_mode: item.saleMode,
          quantity: item.quantity,
          price_fcfa: item.priceFcfa,
          city: item.city,
          neighborhood: item.neighborhood ?? null,
          description: item.description,
          photos: uploadedPhotos,
          video_url: item.videoUrl ?? null,
          vaccinated: item.vaccinated,
          vet_certificate: item.vetCertificate,
          status: item.status === 'vendu' ? 'vendu' : 'active',
          views: item.views ?? 0,
          legal_confirmed: true,
          legacy_local_id: item.id,
        })
        .select('id')
        .single();

      if (error) throw error;
      if (inserted?.id) {
        localToRemoteId.set(item.id, inserted.id as string);
      }
      result.listingsMigrated += 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      result.errors.push(`Annonce "${item.title}": ${msg}`);
    }
  }

  for (const favLocalId of local.favorites) {
    const remoteId = localToRemoteId.get(favLocalId);
    if (!remoteId) continue;
    try {
      const { error } = await client
        .from('favorites')
        .upsert({ user_id: currentUser.id, listing_id: remoteId }, { onConflict: 'user_id,listing_id' });
      if (!error) result.favoritesMigrated += 1;
    } catch {
      // ignore duplicate favorite errors
    }
  }

  if (result.errors.length === 0) {
    try {
      localStorage.setItem('dagaba_migration_confirmed_v1', new Date().toISOString());
    } catch {
      // ignore
    }
  }

  return result;
}

export function clearLegacyLocalStorage(): void {
  try {
    localStorage.removeItem('dagaba_listings_v1');
    localStorage.removeItem('dagaba_sellers_v1');
    localStorage.removeItem('dagaba_current_user_id_v1');
    localStorage.removeItem('dagaba_favorites_v1');
    localStorage.removeItem('dagaba_conversations_v1');
    localStorage.removeItem('dagaba_reports_v1');
  } catch {
    // ignore
  }
}
