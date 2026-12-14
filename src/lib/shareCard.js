// Share images for workouts and runs, drawn in the browser (Canvas API), Strava "sticker" style.
//   card:    1080 × 1920 story image, dark background, logo + stats
//   sticker: 1080 × 1080 transparent PNG (logo + stats only) to place on your own photo
//   photo:   1080 × 1920 JPEG of the member's own photo with the logo on top and stats along the bottom
//            (drawn on the phone; the photo is never uploaded)
import { formatPace, formatTime } from './runs.js';

// The .webp logo is saved on the phone by the service worker, so posts also work offline.
const LOGOS = ['/brand/gymnazzium-metal.webp', '/brand/gymnazzium-metal.png'];
const RED = '#F21F33';
const TEXT = '#ECEFEC';
const DIM = '#9AA39F';

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

// The logo as an image; if no copy can be loaded, a text wordmark drawn on a canvas instead,
// so a post can always be made.
async function loadLogo() {
  for (const src of LOGOS) {
    try {
      return await loadImage(src);
    } catch {
      // try the next one
    }
  }
  const c = document.createElement('canvas');
  c.width = 1000;
  c.height = 200;
  const ctx = c.getContext('2d');
  ctx.fillStyle = TEXT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '150px Anton, Impact, sans-serif';
  ctx.fillText('GYMNAZZIUM', 500, 105, 980);
  return c;
}

// The lines of big text and small labels for a post.
export function shareStats(kind, data) {
  if (kind === 'run') {
    const pace = data.sec / data.km;
    return { headline: `${Number(data.km).toFixed(data.km % 1 ? 1 : 0)} KM`, sub: 'RUN', stats: [[formatTime(data.sec), 'TIME'], [formatPace(pace).replace(' /km', ''), 'PACE /KM']] };
  }
  const stats = [];
  if (data.sets > 0) stats.push([String(data.sets), 'SETS']);
  stats.push([String(data.exercises), 'EXERCISES']);
  if (data.prs > 0) stats.push([String(data.prs), data.prs === 1 ? 'NEW PR' : 'NEW PRS']);
  else if (data.minutes) stats.push([`~${data.minutes}`, 'MINUTES']);
  return { headline: String(data.title).toUpperCase(), sub: 'WORKOUT DONE', stats };
}

// Shrinks a font size until the text fits the width.
function fit(ctx, text, maxWidth, size, font) {
  let s = size;
  do {
    ctx.font = `${s}px ${font}`;
    s -= 4;
  } while (ctx.measureText(text).width > maxWidth && s > 24);
  return s + 4;
}

// Draws an image so it fills the box, cropping the overflow (CSS object-fit: cover).
function drawCover(ctx, img, w, h, focusY = 0.4) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) * focusY, dw, dh);
}

async function makePhotoImage({ kind, data, photo, logo }) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const { headline, sub, stats } = shareStats(kind, data);

  ctx.fillStyle = '#050506';
  ctx.fillRect(0, 0, W, H);
  drawCover(ctx, photo, W, H);
  // Dark fades at the top (logo) and bottom (stats) keep the text readable on any photo.
  const top = ctx.createLinearGradient(0, 0, 0, 420);
  top.addColorStop(0, 'rgba(5,5,6,0.6)');
  top.addColorStop(1, 'rgba(5,5,6,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, 420);
  const bottom = ctx.createLinearGradient(0, H - 900, 0, H);
  bottom.addColorStop(0, 'rgba(5,5,6,0)');
  bottom.addColorStop(0.45, 'rgba(5,5,6,0.62)');
  bottom.addColorStop(1, 'rgba(5,5,6,0.92)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, H - 900, W, 900);

  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 16;
  const logoW = 520;
  const logoH = (logo.height / logo.width) * logoW;
  ctx.drawImage(logo, (W - logoW) / 2, 90, logoW, logoH);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const size = fit(ctx, headline, W - 120, kind === 'run' ? 200 : 130, 'Anton, sans-serif');
  // Laid out upwards from the bottom edge: stats, headline, label.
  let y = H - 150 - 116 - 36;
  const statsY = y - 60;
  const headY = statsY - 50 - size * 1.15;
  const subY = headY - 76;

  ctx.fillStyle = RED;
  ctx.font = '600 40px "Work Sans", sans-serif';
  ctx.letterSpacing = '8px';
  ctx.fillText(sub, W / 2, subY);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = TEXT;
  ctx.font = `${size}px Anton, sans-serif`;
  ctx.fillText(headline, W / 2, headY);

  const colW = (W - 120) / stats.length;
  stats.forEach(([value, label], i) => {
    const x = 60 + colW * i + colW / 2;
    ctx.fillStyle = TEXT;
    ctx.font = '96px Anton, sans-serif';
    ctx.fillText(value, x, statsY);
    ctx.fillStyle = '#C9CFCB';
    ctx.font = '600 30px "Work Sans", sans-serif';
    ctx.fillText(label, x, statsY + 116);
  });
  y = H - 70;
  ctx.fillStyle = DIM;
  ctx.font = '600 26px "Work Sans", sans-serif';
  ctx.fillText('gymnazzium.vercel.app', W / 2, y - 26);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
}

export async function makeShareImage({ kind, data, style = 'card', photo = null }) {
  await Promise.all([document.fonts.load('100px Anton'), document.fonts.load('600 40px "Work Sans"')]).catch(() => {});
  const logo = await loadLogo();
  if (style === 'photo') return photo ? makePhotoImage({ kind, data, photo, logo }) : null;
  const sticker = style === 'sticker';
  const W = 1080;
  const H = sticker ? 1080 : 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const { headline, sub, stats } = shareStats(kind, data);

  if (!sticker) {
    ctx.fillStyle = '#050506';
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, 640, 40, W / 2, 640, 900);
    glow.addColorStop(0, 'rgba(242,31,51,0.30)');
    glow.addColorStop(1, 'rgba(242,31,51,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }
  // On a sticker, a soft shadow keeps white text readable on any photo.
  const shadow = (on) => {
    ctx.shadowColor = on && sticker ? 'rgba(0,0,0,0.65)' : 'transparent';
    ctx.shadowBlur = on && sticker ? 18 : 0;
  };

  // Logo
  const logoW = sticker ? 640 : 860;
  const logoH = (logo.height / logo.width) * logoW;
  let y = sticker ? 40 : 400; // card: roughly centres logo + stats in the 1920-tall story
  shadow(true);
  ctx.drawImage(logo, (W - logoW) / 2, y, logoW, logoH);
  y += logoH + (sticker ? 40 : 110);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  // Small label (WORKOUT DONE / RUN)
  ctx.fillStyle = RED;
  ctx.font = `600 ${sticker ? 34 : 40}px "Work Sans", sans-serif`;
  ctx.letterSpacing = '8px';
  ctx.fillText(sub, W / 2, y);
  ctx.letterSpacing = '0px';
  y += sticker ? 56 : 80;

  // Headline (workout name or distance)
  const size = fit(ctx, headline, W - 120, kind === 'run' ? (sticker ? 170 : 220) : sticker ? 110 : 140, 'Anton, sans-serif');
  ctx.fillStyle = TEXT;
  ctx.font = `${size}px Anton, sans-serif`;
  ctx.fillText(headline, W / 2, y);
  y += size * 1.15 + (sticker ? 20 : 60);

  // Stats row
  const colW = (W - 120) / stats.length;
  stats.forEach(([value, label], i) => {
    const x = 60 + colW * i + colW / 2;
    ctx.fillStyle = TEXT;
    ctx.font = `${sticker ? 76 : 96}px Anton, sans-serif`;
    ctx.fillText(value, x, y);
    ctx.fillStyle = DIM;
    ctx.font = `600 ${sticker ? 26 : 30}px "Work Sans", sans-serif`;
    ctx.fillText(label, x, y + (sticker ? 92 : 116));
  });
  shadow(false);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
