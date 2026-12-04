// Private progress photos, stored in the member's own folder of the 'progress-photos' bucket
// (supabase/migrations/20261204000000_progress_photos.sql): only they can see, add or delete them.
// File names carry the details, so no extra table is needed: <user id>/<YYYY-MM-DD>_<pose>_<random>.jpg
import { supabase } from './supabase.js';

export const BUCKET = 'progress-photos';
export const POSES = [
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
];
const MAX_SIDE = 1080; // pixels on the longest side: sharp on a phone, ~100–200 KB as a JPEG

const NAME = /^(\d{4}-\d{2}-\d{2})_(front|side|back)_([a-z0-9]+)\.jpg$/;

// "2026-12-04_front_k3x9.jpg" → { date: '2026-12-04', pose: 'front' }, or null for anything else.
export function parsePhotoName(name) {
  const m = NAME.exec(name);
  return m ? { date: m[1], pose: m[2] } : null;
}

export const photoName = (date, pose, rand = Math.random().toString(36).slice(2, 8)) => `${date}_${pose}_${rand}.jpg`;

// First and latest photo of the same pose, for "then vs now". null until there are two.
export function compareFor(photos, pose) {
  const same = photos.filter((p) => p.pose === pose).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  if (same.length < 2) return null;
  const then = same[0];
  const now = same.at(-1);
  const days = Math.round((Date.parse(now.date) - Date.parse(then.date)) / 86_400_000);
  return { then, now, days };
}

// Shrinks a phone photo to MAX_SIDE and re-saves it as a JPEG. This also drops the photo's hidden
// details (EXIF: location, phone model), so nothing but the picture is stored.
export async function shrink(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read that photo.'))), 'image/jpeg', 0.82));
}

async function call(path, init) {
  const res = await supabase.storage.request(path, init);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message ?? json.error ?? `Photo storage error ${res.status}`);
  return json;
}

// All of a member's photos (newest first), each with a link that works for an hour.
export async function listPhotos(userId) {
  const files = await call(`object/list/${BUCKET}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix: `${userId}/`, limit: 1000, offset: 0, sortBy: { column: 'name', order: 'desc' } }),
  });
  const photos = files
    .map((f) => ({ name: f.name, path: `${userId}/${f.name}`, ...parsePhotoName(f.name) }))
    .filter((p) => p.date);
  if (!photos.length) return [];
  const signed = await call(`object/sign/${BUCKET}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn: 3600, paths: photos.map((p) => p.path) }),
  });
  const urls = Object.fromEntries(signed.filter((s) => s.signedURL).map((s) => [s.path, supabase.storage.absolute(s.signedURL)]));
  return photos.map((p) => ({ ...p, url: urls[p.path] })).filter((p) => p.url).sort((a, b) => b.date.localeCompare(a.date) || b.name.localeCompare(a.name));
}

export async function uploadPhoto(userId, file, pose, date) {
  const blob = await shrink(file);
  const path = `${userId}/${photoName(date, pose)}`;
  await call(`object/${BUCKET}/${path}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }, body: blob });
  return path;
}

export const deletePhotos = (paths) =>
  paths.length
    ? call(`object/${BUCKET}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: paths }) })
    : Promise.resolve([]);

// Every photo of a member (used when they delete their plan data or their account).
export async function deleteAllPhotos(userId) {
  const files = await call(`object/list/${BUCKET}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix: `${userId}/`, limit: 1000, offset: 0 }),
  }).catch(() => []);
  return deletePhotos(files.map((f) => `${userId}/${f.name}`));
}
