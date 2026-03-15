/**
 * Generates Ticketify web assets (favicon, apple-touch-icon, og-image).
 * Usage: node frontend/scripts/generate-web-assets.mjs
 */
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const path = require("path");

const BRAND = "#534AB7";
const BRAND_DARK = "#3C3489";
const BRAND_LIGHT = "#7F77DD";
const BRAND_MUTED = "#AFA9EC";
const BG_PRIMARY = "#EEEDFE";
const WHITE = "#ffffff";
const PUBLIC = path.join(import.meta.dirname, "..", "public");

function iconSvg(size) {
  const s = size;
  const cx = s / 2;
  const cy = s / 2;
  const tw = s * 0.62;
  const th = s * 0.34;
  const tx = (s - tw) / 2;
  const ty = (s - th) / 2 + s * 0.01;
  const r = s * 0.035;
  const notchR = s * 0.04;
  const notchTopCx = tx + tw * 0.68;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${BRAND}"/>
      <stop offset="100%" stop-color="${BRAND_DARK}"/>
    </linearGradient>
    <linearGradient id="tf" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="${WHITE}"/>
      <stop offset="100%" stop-color="${BG_PRIMARY}"/>
    </linearGradient>
  </defs>
  <rect width="${s}" height="${s}" rx="${s * 0.22}" fill="url(#bg)"/>
  <circle cx="${cx}" cy="${cy}" r="${s * 0.45}" fill="${BRAND_LIGHT}" opacity="0.1"/>
  <g transform="rotate(-6, ${cx}, ${cy})">
    <rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="${r}" fill="url(#tf)" opacity="0.95"/>
    <circle cx="${notchTopCx}" cy="${ty}" r="${notchR}" fill="url(#bg)"/>
    <circle cx="${notchTopCx}" cy="${ty + th}" r="${notchR}" fill="url(#bg)"/>
    <line x1="${notchTopCx}" y1="${ty + notchR + s*0.01}" x2="${notchTopCx}" y2="${ty + th - notchR - s*0.01}"
          stroke="${BRAND_MUTED}" stroke-width="${s * 0.004}" stroke-dasharray="${s * 0.015} ${s * 0.01}" opacity="0.5"/>
    <text x="${tx + tw * 0.30}" y="${ty + th * 0.72}"
          font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="800" font-size="${s * 0.18}"
          fill="${BRAND}" text-anchor="middle" letter-spacing="${s * -0.005}">Tk</text>
    ${Array.from({length: 8}, (_, i) => {
      const bx = notchTopCx + s * 0.035 + i * s * 0.02;
      const bh = s * (0.05 + (i % 3) * 0.02);
      return `<rect x="${bx}" y="${cy - bh/2 + s*0.005}" width="${s * 0.007}" height="${bh}" fill="${BRAND}" opacity="0.2" rx="1"/>`;
    }).join("\n    ")}
  </g>
</svg>`;
}

function ogImageSvg() {
  const w = 1200;
  const h = 630;
  const cx = w / 2;
  const cy = h / 2 - 20;
  const iconS = 140;
  const tw = iconS * 0.8;
  const th = iconS * 0.44;
  const ttx = cx - tw / 2;
  const tty = cy - th / 2 - 30;
  const r = 6;
  const notchR = 8;
  const notchCx = ttx + tw * 0.68;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${BRAND}"/>
      <stop offset="100%" stop-color="${BRAND_DARK}"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <circle cx="${cx}" cy="${cy}" r="280" fill="${BRAND_LIGHT}" opacity="0.08"/>
  <g transform="rotate(-6, ${cx}, ${cy - 30})">
    <rect x="${ttx}" y="${tty}" width="${tw}" height="${th}" rx="${r}" fill="${WHITE}" opacity="0.95"/>
    <circle cx="${notchCx}" cy="${tty}" r="${notchR}" fill="url(#bg)"/>
    <circle cx="${notchCx}" cy="${tty + th}" r="${notchR}" fill="url(#bg)"/>
    <text x="${ttx + tw * 0.30}" y="${tty + th * 0.72}"
          font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="800" font-size="32"
          fill="${BRAND}" text-anchor="middle">Tk</text>
  </g>
  <text x="${cx}" y="${cy + 70}"
        font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="700" font-size="48"
        fill="${WHITE}" text-anchor="middle" letter-spacing="3">TICKETIFY</text>
  <text x="${cx}" y="${cy + 105}"
        font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="400" font-size="20"
        fill="${WHITE}" text-anchor="middle" opacity="0.7">Sua plataforma de ingressos</text>
</svg>`;
}

async function generate(name, svg, w, h) {
  await sharp(Buffer.from(svg)).resize(w, h || w).png().toFile(path.join(PUBLIC, name));
  console.log(`  ✓ ${name} (${w}x${h || w})`);
}

async function generateIco(name, svg) {
  // Generate as 32x32 PNG (browsers accept PNG favicons)
  await sharp(Buffer.from(svg)).resize(32, 32).png().toFile(path.join(PUBLIC, name));
  console.log(`  ✓ ${name} (32x32)`);
}

async function main() {
  console.log("Generating web assets...\n");

  await generateIco("favicon.png", iconSvg(256));
  await generate("icon-192.png", iconSvg(512), 192);
  await generate("icon-512.png", iconSvg(512), 512);
  await generate("apple-touch-icon.png", iconSvg(512), 180);
  await generate("og-image.png", ogImageSvg(), 1200, 630);

  console.log("\nDone!");
}

main().catch(console.error);
