// Private progress photos, stored in the member's own folder of the 'progress-photos' bucket
// (supabase/migrations/20261204000000_progress_photos.sql): only they can see, add or delete them.
// File names carry the details, so no extra table is needed: <user id>/<YYYY-MM-DD>_<pose>_<random>.jpg
// Short progress videos sit in the same folder: <user id>/<YYYY-MM-DD>_video_<random>.mp4 (or .mov/.webm).
// Adding photos and videos is a Premium feature (the database checks it); members can always see
// and delete what they already saved.
import { supabase } from './supabase.js';

export const BUCKET = 'progress-photos';
export const POSES = [
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
];
const MAX_SIDE = 1080; // pixels on the longest side: sharp on a phone, ~100–200 KB as a JPEG

const NAME = /^(\d{4}-\d{2}-\d{2})_(?:(front|side|back)_[a-z0-9]+\.jpg|(video)_[a-z0-9]+\.(?:mp4|mov|webm))$/;

// "2026-12-04_front_k3x9.jpg" → { date: '2026-12-04', pose: 'front', video: false }
// "2026-12-04_video_k3x9.mp4" → { date: '2026-12-04', pose: 'video', video: true }; null for anything else.
export function parsePhotoName(name) {
  const m = NAME.exec(name);
  if (!m) return null;
  return m[3] ? { date: m[1], pose: 'video', video: true } : { date: m[1], pose: m[2], video: false };
}

const rand6 = () => Math.random().toString(36).slice(2, 8);
export const photoName = (date, pose, rand = rand6()) => `${date}_${pose}_${rand}.jpg`;

// ---------- Videos ----------
// Videos can't be made smaller in the browser, so they're kept short instead.
export const VIDEO_MAX_SECONDS = 15;
export const VIDEO_MAX_MB = 40;
const VIDEO_TYPES = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };

export const videoName = (date, type, rand = rand6()) => `${date}_video_${rand}.${VIDEO_TYPES[type] ?? 'mp4'}`;

// Why a video can't be saved, or '' if it's fine.
export function videoProblem({ type, size, seconds }) {
  if (!VIDEO_TYPES[type]) return 'Use an MP4 or MOV video (the normal kind phones record).';
  if (size > VIDEO_MAX_MB * 1024 * 1024) return `That video is too big. Keep it under ${VIDEO_MAX_MB} MB (about ${VIDEO_MAX_SECONDS} seconds).`;
  if (seconds > VIDEO_MAX_SECONDS + 0.5) return `Keep videos to ${VIDEO_MAX_SECONDS} seconds or less: a slow turn on the spot is enough.`;
  return '';
}

// How long a video file is, read by the browser (no upload needed).
export function videoSeconds(file) {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    const url = URL.createObjectURL(file);
    const done = (s) => { URL.revokeObjectURL(url); resolve(s); };
    v.preload = 'metadata';
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : 0);
    v.onerror = () => done(0);
    v.src = url;
  });
}

// ---------- Monthly reminder ----------
// Starting photos any time; after that, new ones every 4 weeks so "then vs now" shows real change.
export const PHOTO_EVERY_DAYS = 28;

// { kind: 'first' } = no photos yet; { kind: 'again', days } = last ones are 4+ weeks old
// and the member has trained at least a month; null = nothing to ask.
export function photosDue(profile, lastPhoto, today = new Date()) {
  const day = (iso) => Date.parse(`${iso}T12:00:00`);
  const now = Date.parse(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}T12:00:00`);
  if (!lastPhoto) return { kind: 'first' };
  const days = Math.round((now - day(lastPhoto)) / 86_400_000);
  const trained = profile?.startDate ? Math.round((now - day(profile.startDate)) / 86_400_000) : 0;
  return days >= PHOTO_EVERY_DAYS && trained >= PHOTO_EVERY_DAYS ? { kind: 'again', days } : null;
}

// How long ago a photo was taken, in plain words: "today", "yesterday", "12 days ago", "2 months ago".
export function agoText(iso, today = new Date()) {
  const now = Date.parse(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}T12:00:00`);
  const days = Math.round((now - Date.parse(`${iso}T12:00:00`)) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 45) return `${days} days ago`;
  const months = Math.round(days / 30.4);
  if (months < 12) return `${months} months ago`;
  const years = Math.round(days / 365);
  return years <= 1 ? 'a year ago' : `${years} years ago`;
}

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

// ---------- Sending photos to the AI ----------
const SIDE = 1024; // pixels on the longest side sent to the AI: enough detail, fewer tokens

// A JPEG (base64, no prefix) of an image or a video frame, made smaller.
export function toBase64(source, width, height) {
  const scale = Math.min(1, SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
}

export async function photoToBase64(src) {
  const blob = typeof src === 'string' ? await (await fetch(src)).blob() : src;
  const bitmap = await createImageBitmap(blob);
  const out = toBase64(bitmap, bitmap.width, bitmap.height);
  bitmap.close?.();
  return out;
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

export async function uploadVideo(userId, file, date) {
  const problem = videoProblem({ type: file.type, size: file.size, seconds: await videoSeconds(file) });
  if (problem) throw new Error(problem);
  const path = `${userId}/${videoName(date, file.type)}`;
  await call(`object/${BUCKET}/${path}`, { method: 'POST', headers: { 'Content-Type': file.type, 'x-upsert': 'false' }, body: file });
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
