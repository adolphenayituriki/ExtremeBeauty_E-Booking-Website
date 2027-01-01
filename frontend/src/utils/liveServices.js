import { useEffect, useState } from 'react';
import API_URL from './apiConfig';
import { resolveAssetUrl } from './adminApi';
import { slugify } from './seoData';
import { services as baseServices } from '../data/services';

/* Connects the admin's Services & Prices page to the public site. data/services.js holds the full
   catalogue (Google names, videos...); prices, descriptions, photos, hidden and new services come
   from the database. If the API cannot be reached, the catalogue is shown as it is. */

// Same treatment, different name in the database.
const DB_NAMES = { 'Microshading Eyebrows': 'Ombré, microshading', 'Lip Blush': 'Lipbrush' };

// Photos the database was first filled with. The site has better ones, so only other photos
// (chosen later in the admin) replace the catalogue's.
const ORIGINAL_DB_IMAGES = new Set([
  "/images/IMG-20260826-WA0023.jpg",
  "/images/IMG-20260826-WA0024.jpg",
  "/images/IMG-20260826-WA0027.jpg",
  "/images/Lipbrush.png",
  "/images/IMG-20260826-WA0048.jpg",
  "/images/Lash-Lift.jpg",
  "/images/IMG-20260826-WA0008.jpg",
  "/images/IMG-20260826-WA0009.jpg",
  "/images/IMG-20260826-WA0010.jpg",
  "/images/IMG-20260826-WA0012.jpg",
  "/images/IMG-20260826-WA0013.jpg",
  "/images/IMG-20260826-WA0015.jpg",
  "/images/IMG-20260826-WA0016.jpg",
]);

const rwf = (n) => `RWF ${Number(n).toLocaleString('en-US')}`;

/* The admin has a price and a separate price text, and it is easy to change only the first. */
function priceText(db, base) {
  const text = db.priceFormatted || '';
  const amounts = (text.match(/\d[\d,. ]*\d|\d/g) || []).map((n) => Number(n.replace(/\D/g, '')));
  const outdated = amounts.length === 1 && amounts[0] !== db.price && db.price !== base?.price;
  return text && !outdated ? text : rwf(db.price);
}

function fromDb(db, base) {
  const image = db.image && !ORIGINAL_DB_IMAGES.has(db.image) ? resolveAssetUrl(db.image) : '';
  const changes = {};
  if (db.price !== base?.price || db.priceFormatted !== base?.priceFormatted) {
    changes.price = db.price;
    changes.priceFormatted = priceText(db, base);
  }
  if (db.description && db.description !== base?.description) changes.description = db.description;
  if (image) Object.assign(changes, { image, video: db.video || undefined });
  return changes;
}

export function mergeServices(dbServices) {
  const byName = new Map(dbServices.map((s) => [DB_NAMES[s.name] || s.name, s]));
  const known = baseServices
    .filter((s) => byName.get(s.name)?.active !== false)
    .map((s) => {
      const db = byName.get(s.name);
      const changes = db ? fromDb(db, s) : {};
      return { ...s, ...changes, changes };
    });
  const baseNames = new Set(baseServices.map((s) => s.name));
  const added = dbServices
    .filter((s) => s.active !== false && !baseNames.has(DB_NAMES[s.name] || s.name))
    .map((s) => ({
      name: s.name,
      slug: slugify(s.name),
      seoName: s.name,
      alsoKnownAs: '',
      category: s.category,
      description: s.description || '',
      price: s.price,
      priceFormatted: priceText(s),
      image: resolveAssetUrl(s.image) || '/images/Hero-bg-Image-1.jpg',
      video: s.video || undefined,
      isNew: true,
      changes: {},
    }));
  return [...known, ...added];
}

const initial = baseServices.map((s) => ({ ...s, changes: {} }));
let latest = null; // kept while moving between pages, refreshed by each one
let pending = null;

const load = () => {
  if (!pending) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    pending = fetch(`${API_URL}/api/services`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Services unavailable'))))
      .then((json) => { latest = mergeServices(json.data); return latest; })
      .catch(() => latest || initial)
      .finally(() => { clearTimeout(timer); pending = null; });
  }
  return pending;
};

/* `loaded` turns true once the database has answered (or could not be reached). */
export function useServices() {
  const [state, setState] = useState(() => ({ services: latest || initial, loaded: Boolean(latest) }));
  useEffect(() => {
    let mounted = true;
    load().then((services) => { if (mounted) setState({ services, loaded: true }); });
    return () => { mounted = false; };
  }, []);
  return state;
}
