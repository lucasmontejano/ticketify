/**
 * Generates Ticketify app icons and splash screen assets.
 * Uses sharp (from Next.js) to render SVG → PNG.
 *
 * Usage: NODE_PATH=frontend/node_modules node mobile/scripts/generate-icons.mjs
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
const ASSETS_DIR = path.join(import.meta.dirname, "..", "assets");

// --- SVG builders ---

function mainIconSvg(size) {
  const s = size;
  const cx = s / 2;
  const cy = s / 2;

  // Ticket dimensions — wider, more horizontal
  const tw = s * 0.62;
  const th = s * 0.34;
  const tx = (s - tw) / 2;
  const ty = (s - th) / 2 + s * 0.01;
  const r = s * 0.035;

  // Notch settings
  const notchR = s * 0.04;
  const notchTopCx = tx + tw * 0.68;
  const notchTopCy = ty;
  const notchBotCx = notchTopCx;
  const notchBotCy = ty + th;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${BRAND}"/>
      <stop offset="100%" stop-color="${BRAND_DARK}"/>
    </linearGradient>
    <linearGradient id="ticketFill" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="${WHITE}"/>
      <stop offset="100%" stop-color="${BG_PRIMARY}"/>
    </linearGradient>
    <clipPath id="iconClip">
      <rect width="${s}" height="${s}" rx="${s * 0.22}"/>
    </clipPath>
  </defs>

  <g clip-path="url(#iconClip)">
    <!-- Background gradient -->
    <rect width="${s}" height="${s}" fill="url(#bg)"/>

    <!-- Subtle radial glow -->
    <circle cx="${cx}" cy="${cy}" r="${s * 0.45}" fill="${BRAND_LIGHT}" opacity="0.1"/>

    <!-- Ticket shape — slightly rotated -->
    <g transform="rotate(-6, ${cx}, ${cy})">
      <!-- Ticket body -->
      <rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="${r}" fill="url(#ticketFill)" opacity="0.95"/>

      <!-- Top and bottom notches (perforation style) -->
      <circle cx="${notchTopCx}" cy="${notchTopCy}" r="${notchR}" fill="url(#bg)"/>
      <circle cx="${notchBotCx}" cy="${notchBotCy}" r="${notchR}" fill="url(#bg)"/>

      <!-- Dashed perforation line (vertical, connecting notches) -->
      <line x1="${notchTopCx}" y1="${ty + notchR + s*0.01}" x2="${notchBotCx}" y2="${ty + th - notchR - s*0.01}"
            stroke="${BRAND_MUTED}" stroke-width="${s * 0.004}" stroke-dasharray="${s * 0.015} ${s * 0.01}" opacity="0.5"/>

      <!-- "Tk" text — bold and modern -->
      <text x="${tx + tw * 0.30}" y="${ty + th * 0.72}"
            font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="800" font-size="${s * 0.18}"
            fill="${BRAND}" text-anchor="middle" letter-spacing="${s * -0.005}">Tk</text>

      <!-- Mini barcode lines on the stub (right of perforation) -->
      ${Array.from({length: 8}, (_, i) => {
        const bx = notchTopCx + s * 0.035 + i * s * 0.02;
        const bh = s * (0.05 + (i % 3) * 0.02);
        return `<rect x="${bx}" y="${cy - bh/2 + s*0.005}" width="${s * 0.007}" height="${bh}" fill="${BRAND}" opacity="0.2" rx="1"/>`;
      }).join("\n      ")}
    </g>

    <!-- Subtle sparkle accents -->
    <circle cx="${s * 0.15}" cy="${s * 0.2}" r="${s * 0.012}" fill="${BRAND_MUTED}" opacity="0.5"/>
    <circle cx="${s * 0.85}" cy="${s * 0.15}" r="${s * 0.008}" fill="${BRAND_MUTED}" opacity="0.4"/>
    <circle cx="${s * 0.82}" cy="${s * 0.85}" r="${s * 0.01}" fill="${BRAND_MUTED}" opacity="0.35"/>
    <circle cx="${s * 0.15}" cy="${s * 0.82}" r="${s * 0.006}" fill="${BRAND_MUTED}" opacity="0.3"/>
    <circle cx="${s * 0.5}" cy="${s * 0.12}" r="${s * 0.005}" fill="${WHITE}" opacity="0.25"/>
  </g>
</svg>`;
}

function foregroundSvg(size) {
  const s = size;
  const cx = s / 2;
  const cy = s / 2;
  const tw = s * 0.48;
  const th = s * 0.27;
  const tx = (s - tw) / 2;
  const ty = (s - th) / 2;
  const r = s * 0.028;
  const notchR = s * 0.032;
  const notchTopCx = tx + tw * 0.68;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <defs>
    <linearGradient id="ticketFill" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="${WHITE}"/>
      <stop offset="100%" stop-color="${BG_PRIMARY}"/>
    </linearGradient>
  </defs>

  <g transform="rotate(-6, ${cx}, ${cy})">
    <rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="${r}" fill="url(#ticketFill)"/>
    <circle cx="${notchTopCx}" cy="${ty}" r="${notchR}" fill="${BRAND}"/>
    <circle cx="${notchTopCx}" cy="${ty + th}" r="${notchR}" fill="${BRAND}"/>
    <line x1="${notchTopCx}" y1="${ty + notchR + s*0.008}" x2="${notchTopCx}" y2="${ty + th - notchR - s*0.008}"
          stroke="${BRAND_MUTED}" stroke-width="${s * 0.003}" stroke-dasharray="${s * 0.012} ${s * 0.008}" opacity="0.5"/>
    <text x="${tx + tw * 0.30}" y="${ty + th * 0.72}"
          font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="800" font-size="${s * 0.14}"
          fill="${BRAND}" text-anchor="middle" letter-spacing="${s * -0.004}">Tk</text>
    ${Array.from({length: 8}, (_, i) => {
      const bx = notchTopCx + s * 0.028 + i * s * 0.016;
      const bh = s * (0.04 + (i % 3) * 0.015);
      return `<rect x="${bx}" y="${cy - bh/2}" width="${s * 0.005}" height="${bh}" fill="${BRAND}" opacity="0.2" rx="1"/>`;
    }).join("\n    ")}
  </g>
</svg>`;
}

function backgroundSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${BRAND}"/>
      <stop offset="100%" stop-color="${BRAND_DARK}"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#bg)"/>
</svg>`;
}

function splashSvg(size) {
  const s = size;
  const cx = s / 2;
  const cy = s / 2 - s * 0.06;
  const iconScale = s * 0.22;

  const tw = iconScale * 0.8;
  const th = iconScale * 0.44;
  const ttx = cx - tw / 2;
  const tty = cy - th / 2;
  const r = iconScale * 0.045;
  const notchR = iconScale * 0.05;
  const notchCx = ttx + tw * 0.68;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${BRAND}"/>
      <stop offset="100%" stop-color="${BRAND_DARK}"/>
    </linearGradient>
  </defs>

  <rect width="${s}" height="${s}" fill="url(#bg)"/>

  <!-- Subtle radial glow -->
  <circle cx="${cx}" cy="${cy}" r="${s * 0.35}" fill="${BRAND_LIGHT}" opacity="0.08"/>

  <!-- Ticket icon -->
  <g transform="rotate(-6, ${cx}, ${cy})">
    <rect x="${ttx}" y="${tty}" width="${tw}" height="${th}" rx="${r}" fill="${WHITE}" opacity="0.95"/>
    <circle cx="${notchCx}" cy="${tty}" r="${notchR}" fill="url(#bg)"/>
    <circle cx="${notchCx}" cy="${tty + th}" r="${notchR}" fill="url(#bg)"/>
    <line x1="${notchCx}" y1="${tty + notchR + 3}" x2="${notchCx}" y2="${tty + th - notchR - 3}"
          stroke="${BRAND_MUTED}" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.4"/>
    <text x="${ttx + tw * 0.30}" y="${tty + th * 0.72}"
          font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="800" font-size="${iconScale * 0.22}"
          fill="${BRAND}" text-anchor="middle">Tk</text>
  </g>

  <!-- Brand name -->
  <text x="${cx}" y="${cy + iconScale * 0.55}"
        font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="700" font-size="${s * 0.055}"
        fill="${WHITE}" text-anchor="middle" letter-spacing="${s * 0.004}">TICKETIFY</text>

  <!-- Tagline -->
  <text x="${cx}" y="${cy + iconScale * 0.75}"
        font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="400" font-size="${s * 0.022}"
        fill="${WHITE}" text-anchor="middle" opacity="0.6">Sua plataforma de ingressos</text>
</svg>`;
}

function monochromeIconSvg(size) {
  const s = size;
  const cx = s / 2;
  const cy = s / 2;
  const tw = s * 0.48;
  const th = s * 0.27;
  const tx = (s - tw) / 2;
  const ty = (s - th) / 2;
  const r = s * 0.028;
  const notchR = s * 0.032;
  const notchCx = tx + tw * 0.68;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <g transform="rotate(-6, ${cx}, ${cy})">
    <rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="${r}" fill="#ffffff"/>
    <circle cx="${notchCx}" cy="${ty}" r="${notchR}" fill="#000000"/>
    <circle cx="${notchCx}" cy="${ty + th}" r="${notchR}" fill="#000000"/>
    <text x="${tx + tw * 0.30}" y="${ty + th * 0.72}"
          font-family="'Segoe UI', Arial, Helvetica, sans-serif" font-weight="800" font-size="${s * 0.14}"
          fill="#000000" text-anchor="middle">Tk</text>
  </g>
</svg>`;
}

// --- Generate all assets ---

async function generate(name, svgString, width, height) {
  const outPath = path.join(ASSETS_DIR, name);
  await sharp(Buffer.from(svgString))
    .resize(width, height || width)
    .png()
    .toFile(outPath);
  console.log(`  ✓ ${name} (${width}x${height || width})`);
}

async function main() {
  console.log("Generating Ticketify icons (new palette)...\n");

  await generate("icon.png", mainIconSvg(1024), 1024);
  await generate("favicon.png", mainIconSvg(256), 48);
  await generate("android-icon-foreground.png", foregroundSvg(1024), 1024);
  await generate("android-icon-background.png", backgroundSvg(1024), 1024);
  await generate("android-icon-monochrome.png", monochromeIconSvg(1024), 1024);
  await generate("splash-icon.png", splashSvg(512), 512);

  console.log("\nDone! All icons generated in mobile/assets/");
}

main().catch(console.error);
