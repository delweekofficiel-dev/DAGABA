import { Language } from '../types';

export function formatFcfa(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F')} FCFA`;
}

export function cleanMaliPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('223') && digits.length >= 11) {
    return digits.slice(3, 11);
  }
  return digits.slice(0, 8);
}

export function formatMaliPhone(phone: string): string {
  const p = cleanMaliPhone(phone);
  if (p.length !== 8) return `+223 ${p}`;
  return `+223 ${p.slice(0, 2)} ${p.slice(2, 4)} ${p.slice(4, 6)} ${p.slice(6, 8)}`;
}

export function buildWhatsAppUrl(phone: string, listingTitle: string, priceFcfa: number, lang: Language): string {
  const p = cleanMaliPhone(phone);
  const price = formatFcfa(priceFcfa);
  const message =
    lang === 'bm'
      ? `Aw ni ce! N ye i ka anɔnsi ye Dagaba kan: "${listingTitle}" (${price}). A bɛ yen fɔlɔ wa?`
      : `Bonjour ! Je vous contacte depuis Dagaba au sujet de votre annonce : "${listingTitle}" (${price}). Est-elle toujours disponible ?`;
  return `https://wa.me/223${p}?text=${encodeURIComponent(message)}`;
}

export function formatRelativeDate(iso: string, lang: Language): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60000));
  if (minutes < 60) {
    return lang === 'bm' ? `Miniti ${minutes}` : `Il y a ${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return lang === 'bm' ? `Lɛri ${hours}` : `Il y a ${hours} h`;
  }
  const days = Math.floor(hours / 24);
  if (days === 1) {
    return lang === 'bm' ? 'Kunu' : 'Hier';
  }
  if (days < 30) {
    return lang === 'bm' ? `Tile ${days}` : `Il y a ${days} j`;
  }
  return new Date(iso).toLocaleDateString(lang === 'bm' ? 'fr-FR' : 'fr-FR', {
    month: 'short',
    year: 'numeric',
  });
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Compresses an uploaded image client-side (max 900px wide, JPEG 0.72 quality)
 * so uploads stay fast on slow Mali 3G connections and fit safely inside localStorage.
 */
export function compressImageFile(file: File, maxDimension = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format image non pris en charge.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Compression impossible sur ce navigateur.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
