import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { PNG } from "pngjs";
import jpeg from "jpeg-js";
import * as simpleIcons from "simple-icons";

const root = process.cwd();
const configPath = path.join(root, "profile", "config.json");
const dataPath = path.join(root, "profile", "data", "github.json");
const cardsDir = path.join(root, "profile", "cards");
const readmePath = path.join(root, "README.md");
const previewPath = path.join(root, "preview.html");

const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const liveData = fs.existsSync(dataPath)
  ? JSON.parse(fs.readFileSync(dataPath, "utf8"))
  : null;

const isSample = !liveData;
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shortHash(text) {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 7);
}

function getSimpleIcon(slug) {
  if (!slug) return null;
  const key = "si" + slug.charAt(0).toUpperCase() + slug.slice(1);
  if (simpleIcons[key]) return simpleIcons[key];
  const lower = slug.toLowerCase();
  for (const val of Object.values(simpleIcons)) {
    if (val && typeof val === "object" && val.slug === lower) return val;
  }
  return null;
}

// Custom vector crown (no emoji!)
function customCrownSvg(x, y, width = 38, height = 26, idSuffix = "c") {
  return `<g class="crown-bob" transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">
    <defs>
      <linearGradient id="cg-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFE680"/>
        <stop offset="50%" stop-color="#F5B700"/>
        <stop offset="100%" stop-color="#B87300"/>
      </linearGradient>
    </defs>
    <g transform="scale(${(width / 40).toFixed(4)}, ${(height / 28).toFixed(4)})">
      <path d="M3 22 L1.5 8 L11.5 14 L20 3 L28.5 14 L38.5 8 L37 22 Z" fill="url(#cg-${idSuffix})" stroke="#7A4B00" stroke-width="1.6" stroke-linejoin="round"/>
      <rect x="3" y="22.5" width="34" height="4.2" rx="1.6" fill="#C98A00" stroke="#7A4B00" stroke-width="1.4"/>
      <path d="M5 10.5 L12.5 15.5 L20 5.8 L20 21.5 L4.8 21.5 Z" fill="#FFF3B0" fill-opacity="0.28"/>
      <circle cx="20" cy="17.8" r="2.2" fill="#E1141A" stroke="#FFE680" stroke-width="0.9"/>
      <circle cx="11.5" cy="18.2" r="1.5" fill="#FF5A5E" stroke="#FFE680" stroke-width="0.7"/>
      <circle cx="28.5" cy="18.2" r="1.5" fill="#FF5A5E" stroke="#FFE680" stroke-width="0.7"/>
      <circle cx="1.6" cy="7.2" r="1.9" fill="#FFE680" stroke="#7A4B00" stroke-width="1"/>
      <circle cx="20" cy="2.6" r="2.2" fill="#FFE680" stroke="#7A4B00" stroke-width="1"/>
      <circle cx="38.4" cy="7.2" r="1.9" fill="#FFE680" stroke="#7A4B00" stroke-width="1"/>
    </g>
  </g>`;
}

function customVibeCodeIcon(color, accent = "#F5B700") {
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7.5 8.5 L3.2 12 L7.5 15.5" stroke="${color}" stroke-width="2.1"/>
    <path d="M16.5 8.5 L20.8 12 L16.5 15.5" stroke="${color}" stroke-width="2.1"/>
    <path d="M12 5.5 C12.4 9 13 10.2 15.5 12 C13 13.8 12.4 15 12 18.5 C11.6 15 11 13.8 8.5 12 C11 10.2 11.6 9 12 5.5 Z" fill="${accent}" stroke="${accent}" stroke-width="0.6"/>
  </g>`;
}

function customJavaIcon(color) {
  return `<g fill="none" stroke="${color}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5.5 11.2 H16.5 V15.2 A4.8 4.8 0 0 1 11.7 20 H10.3 A4.8 4.8 0 0 1 5.5 15.2 Z"/>
    <path d="M16.5 12.4 H18.2 A2.1 2.1 0 0 1 18.2 16.6 H16.4"/>
    <path d="M4.2 21 H17.8"/>
    <path d="M9.5 8.4 C8.8 7 10.6 6.2 9.8 4.6"/>
    <path d="M13 8.4 C12.3 7 14.1 6.2 13.3 4.6"/>
  </g>`;
}

function customLinkedInIcon(color) {
  return `<g fill="${color}">
    <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="${color}" stroke-width="1.9"/>
    <circle cx="8" cy="8.2" r="1.2"/>
    <rect x="6.9" y="10.4" width="2.2" height="6.8" rx="0.5"/>
    <path d="M11.3 10.4 h2.1 v1.1 c0.4 -0.7 1.2 -1.3 2.3 -1.3 c1.8 0 2.8 1.1 2.8 3.1 v3.9 h-2.2 v-3.4 c0 -1.1 -0.4 -1.7 -1.3 -1.7 c-0.9 0 -1.5 0.6 -1.5 1.7 v3.4 h-2.2 z"/>
  </g>`;
}

function renderIcon(item, size, color) {
  if (item.custom === "vibecode") {
    return `<svg x="-${size / 2}" y="-${size / 2}" width="${size}" height="${size}" viewBox="0 0 24 24">${customVibeCodeIcon(color)}</svg>`;
  }
  if (item.custom === "java") {
    return `<svg x="-${size / 2}" y="-${size / 2}" width="${size}" height="${size}" viewBox="0 0 24 24">${customJavaIcon(color)}</svg>`;
  }
  if (item.custom === "linkedin") {
    return `<svg x="-${size / 2}" y="-${size / 2}" width="${size}" height="${size}" viewBox="0 0 24 24">${customLinkedInIcon(color)}</svg>`;
  }
  const si = getSimpleIcon(item.icon);
  if (si) {
    return `<svg x="-${size / 2}" y="-${size / 2}" width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="${color}" d="${si.path}"/></svg>`;
  }
  return `<svg x="-${size / 2}" y="-${size / 2}" width="${size}" height="${size}" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="${color}" stroke-width="2"/><path d="M8 12h8" stroke="${color}" stroke-width="2"/></svg>`;
}

// 5x7 pixel font
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"]
};

function decodeAvatarGrid() {
  const avatarCfg = config.avatar || {};
  const filePath = path.join(root, avatarCfg.path || "profile/avatar.jpg");
  const grid = avatarCfg.grid || 36;
  const contrast = avatarCfg.contrast ?? 1.28;
  const bgThreshold = avatarCfg.bgThreshold ?? 0.90;

  if (!fs.existsSync(filePath)) return null;
  const buf = fs.readFileSync(filePath);
  let width, height, rgba;

  if (filePath.toLowerCase().endsWith(".png")) {
    const img = PNG.sync.read(buf);
    width = img.width;
    height = img.height;
    rgba = img.data;
  } else {
    const img = jpeg.decode(buf, { useTArray: true });
    width = img.width;
    height = img.height;
    rgba = img.data;
  }

  const side = Math.min(width, height);
  const startX = Math.floor((width - side) / 2);
  const startY = Math.floor((height - side) * 0.14);

  const cells = new Float32Array(grid * grid);
  for (let gy = 0; gy < grid; gy += 1) {
    const y0 = startY + (gy * side) / grid;
    const y1 = startY + ((gy + 1) * side) / grid;
    for (let gx = 0; gx < grid; gx += 1) {
      const x0 = startX + (gx * side) / grid;
      const x1 = startX + ((gx + 1) * side) / grid;
      let sum = 0;
      let count = 0;
      const iy0 = Math.max(0, Math.floor(y0));
      const iy1 = Math.min(height - 1, Math.ceil(y1));
      const ix0 = Math.max(0, Math.floor(x0));
      const ix1 = Math.min(width - 1, Math.ceil(x1));
      for (let y = iy0; y < iy1; y += 1) {
        for (let x = ix0; x < ix1; x += 1) {
          const i = (y * width + x) * 4;
          sum += (0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]) / 255;
          count += 1;
        }
      }
      cells[gy * grid + gx] = count > 0 ? sum / count : 1;
    }
  }
  return { grid, cells, contrast, bgThreshold };
}

const avatarData = decodeAvatarGrid();

// Quantize & RLE-merge horizontal same-color pixels into single <path> per color!
// Drastically cuts SVG DOM nodes for buttery 60fps mobile rendering.
function buildAvatarSvg(theme, mode, avatarX, avatarY, boxSize) {
  const avatarCfg = config.avatar || {};
  const filePath = path.join(root, avatarCfg.path || "profile/avatar.jpg");
  if (avatarCfg.mode === "photo" && fs.existsSync(filePath)) {
    const ext = filePath.toLowerCase().endsWith(".png") ? "png" : "jpeg";
    const b64 = fs.readFileSync(filePath).toString("base64");
    const clipId = `avClip-${mode}`;
    return `<defs>
    <clipPath id="${clipId}">
      <rect x="${avatarX}" y="${avatarY}" width="${boxSize}" height="${boxSize}" rx="15"/>
    </clipPath>
  </defs>
  <rect x="${avatarX - 5}" y="${avatarY - 5}" width="${boxSize + 10}" height="${boxSize + 10}" rx="18" fill="${theme.squares[0]}" fill-opacity="${mode === "dark" ? "0.45" : "0.6"}" stroke="#F5B700" stroke-opacity="0.7" stroke-width="1.6"/>
  <image class="fade-in" href="data:image/${ext};base64,${b64}" x="${avatarX}" y="${avatarY}" width="${boxSize}" height="${boxSize}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>`;
  }
  if (!avatarData) return "";
  const { grid, cells, contrast, bgThreshold } = avatarData;
  const autoLevels = Boolean(config.avatar?.autoLevels);
  let lowLum = 0.0;
  let highLum = 1.0;
  if (autoLevels) {
    const sorted = Array.from(cells).sort((a, b) => a - b);
    lowLum = sorted[Math.floor(sorted.length * 0.04)] ?? 0.0;
    highLum = sorted[Math.floor(sorted.length * 0.96)] ?? 1.0;
    if (highLum - lowLum < 0.15) {
      lowLum = 0.0;
      highLum = 1.0;
    }
  }
  const step = boxSize / grid;
  const ramp = theme.avatarRamp;
  const maxIdx = ramp.length - 1;
  const colorPaths = new Map();

  const getIdx = (l) => {
    let norm = l;
    if (autoLevels) {
      norm = Math.max(0, Math.min(1, (l - lowLum) / (highLum - lowLum)));
    }
    const d = Math.max(0, Math.min(1, (1 - norm - 0.03) * contrast));
    return Math.max(0, Math.min(maxIdx, Math.round(d * maxIdx)));
  };

  for (let gy = 0; gy < grid; gy += 1) {
    let gx = 0;
    while (gx < grid) {
      const lum = cells[gy * grid + gx];
      const normLum = autoLevels
        ? Math.max(0, Math.min(1, (lum - lowLum) / (highLum - lowLum)))
        : lum;
      if (normLum >= bgThreshold) {
        gx += 1;
        continue;
      }
      const idx = getIdx(lum);
      if (idx === 0 && !autoLevels) {
        gx += 1;
        continue;
      }
      const color = ramp[Math.max(1, idx)];
      let run = 1;
      while (gx + run < grid) {
        const nl = cells[gy * grid + gx + run];
        const nNorm = autoLevels
          ? Math.max(0, Math.min(1, (nl - lowLum) / (highLum - lowLum)))
          : nl;
        if (nNorm >= bgThreshold || getIdx(nl) !== idx) break;
        run += 1;
      }
      const x = (avatarX + gx * step).toFixed(1);
      const y = (avatarY + gy * step).toFixed(1);
      const w = (run * step - 0.45).toFixed(1);
      const h = (step - 0.45).toFixed(1);
      if (!colorPaths.has(color)) colorPaths.set(color, []);
      colorPaths.get(color).push(`M${x} ${y}h${w}v${h}h-${w}z`);
      gx += run;
    }
  }

  const layers = [...colorPaths.entries()].map(
    ([color, d]) => `<path fill="${color}" d="${d.join("")}"/>`
  );
  return `<rect x="${avatarX - 6}" y="${avatarY - 6}" width="${boxSize + 12}" height="${boxSize + 12}" rx="18" fill="${theme.squares[0]}" fill-opacity="${mode === "dark" ? "0.4" : "0.6"}" stroke="${theme.border}" stroke-width="1.2"/>
  <g class="fade-in">${layers.join("")}</g>`;
}

function cardShell(width, height, theme, title, extraCss, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    text { font-family: ${MONO}; }
    .muted { fill: ${theme.muted}; }
    .fg { fill: ${theme.text}; }
    .fade-in { animation: softIn 0.8s ease-out both; }
    @keyframes softIn { from { opacity: 0; } to { opacity: 1; } }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; opacity: 1 !important; transform: none !important; }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="18" fill="${theme.card}" stroke="${theme.border}" stroke-width="1.5"/>
  ${body}
</svg>`;
}

function sampleBadge(x, y, theme) {
  if (!isSample) return "";
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="90" height="22" rx="11" fill="${theme.squares[1]}" fill-opacity="0.32" stroke="${theme.border}" stroke-width="1"/>
    <text x="45" y="14.5" text-anchor="middle" font-size="10" font-weight="600" fill="${theme.muted}">Sample data</text>
  </g>`;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getStatsAndStreak() {
  if (liveData) return liveData;
  const rng = mulberry32(424242);
  const weeks = [];
  let total = 0;
  const longestStartIdx = 140;
  const longestLen = 28;
  let dayIdx = 0;
  for (let w = 0; w < 30; w += 1) {
    const contributionDays = [];
    for (let d = 0; d < 7; d += 1) {
      let count = 0;
      if (dayIdx >= longestStartIdx && dayIdx < longestStartIdx + longestLen) {
        count = 2 + Math.floor(rng() * 8);
      } else if (dayIdx >= 198) {
        count = 1 + Math.floor(rng() * 6);
      } else if (rng() > 0.34) {
        count = 1 + Math.floor(Math.pow(rng(), 1.8) * 10);
      }
      total += count;
      contributionDays.push({
        date: `day-${dayIdx}`,
        contributionCount: count,
        isLongest: dayIdx >= longestStartIdx && dayIdx < longestStartIdx + longestLen
      });
      dayIdx += 1;
    }
    weeks.push({ contributionDays });
  }
  return {
    stats: { commits: 842, prs: 47, issues: 31, stars: 194, repos: 26 },
    languages: config.sampleLanguages,
    streak: {
      total,
      current: 12,
      currentRange: "last 12 days",
      longest: longestLen,
      longestRange: "sample 28d run",
      weeks
    }
  };
}

const statsBundle = getStatsAndStreak();

// MOBILE-FIRST VERTICAL WIDTH: 600px (crisp, huge text, zero crowding on phones!)
const MW = 600;

function renderMobileHeader(theme, mode) {
  const H = 310;
  const box = 210;
  const avX = 28;
  const avY = 50;
  const avatarSvg = buildAvatarSvg(theme, mode, avX, avY, box);

  // Crisp 5x7 pixel name
  const name = (config.displayName || "DUCDUC").toUpperCase().slice(0, 8);
  const cols = Math.max(24, name.length * 6 - 1);
  const left = 264;
  const availW = MW - left - 26;
  const step = Math.min(8.6, availW / cols);
  const sz = step * 0.78;
  const startY = 108;

  const litPaths = [];
  const dimPaths = [];
  for (let i = 0; i < name.length; i += 1) {
    const ch = PIXEL_FONT[name[i]] || PIXEL_FONT[" "];
    const baseCol = i * 6;
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        const px = (left + (baseCol + c) * step).toFixed(1);
        const py = (startY + r * step).toFixed(1);
        const s = sz.toFixed(1);
        const seg = `M${px} ${py}h${s}v${s}h-${s}z`;
        if (ch[r][c] === "1") litPaths.push(seg);
        else dimPaths.push(seg);
      }
    }
  }

  const gold = "#F5B700";
  const css = `
    .nm-glow { animation: glowPulse 4.5s ease-in-out infinite; }
    @keyframes glowPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.82; } }
    .hdr-sweep { animation: sweepX 5.5s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
    @keyframes sweepX {
      0%, 28% { transform: translateX(-180px) skewX(-18deg); opacity: 0; }
      38% { opacity: 1; }
      62% { transform: translateX(760px) skewX(-18deg); opacity: 1; }
      68%, 100% { transform: translateX(760px) skewX(-18deg); opacity: 0; }
    }
  `;

  const body = `
    <defs>
      <clipPath id="hdrClip-${mode}">
        <rect x="2" y="2" width="${MW - 4}" height="${H - 4}" rx="17"/>
      </clipPath>
      <linearGradient id="sweepGrad-${mode}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#FFE680" stop-opacity="0"/>
        <stop offset="45%" stop-color="#FFFFFF" stop-opacity="${mode === "dark" ? "0.26" : "0.52"}"/>
        <stop offset="55%" stop-color="#FFE680" stop-opacity="${mode === "dark" ? "0.32" : "0.36"}"/>
        <stop offset="100%" stop-color="#FFE680" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <!-- Subtle inner hero frame inspired by banner reference -->
    <rect x="10" y="10" width="${MW - 20}" height="${H - 20}" rx="13" fill="none" stroke="${gold}" stroke-opacity="0.38" stroke-width="1.2"/>
    <path d="M18 28 V18 H28 M${MW - 28} 18 H${MW - 18} V28 M18 ${H - 28} V${H - 18} H28 M${MW - 28} ${H - 18} H${MW - 18} V${H - 28}" fill="none" stroke="${gold}" stroke-width="2" stroke-linecap="round"/>
    ${avatarSvg}
    <text x="${left}" y="72" font-size="11.5" font-weight="700" fill="${gold}" letter-spacing="1.6">✦ THE GRAND BUILD ✦</text>
    <text x="${left}" y="92" font-size="12.5" font-weight="600" class="muted">@${esc(config.githubUsername)}${config.avatar?.mode === "photo" ? "" : (avatarData ? ` · ${avatarData.grid}×${avatarData.grid} px` : "")}</text>
    <path fill="${theme.squares[0]}" fill-opacity="0.55" d="${dimPaths.join("")}"/>
    <path class="nm-glow" fill="${mode === "dark" ? "#FF5A5E" : "#E1141A"}" d="${litPaths.join("")}"/>
    <line x1="${left}" y1="184" x2="${MW - 26}" y2="184" stroke="${gold}" stroke-opacity="0.45" stroke-width="1.2"/>
    <rect x="${left}" y="196" width="214" height="22" rx="11" fill="${mode === "dark" ? "#2E1517" : "#F7E1DB"}" stroke="${gold}" stroke-opacity="0.55" stroke-width="1"/>
    <text x="${left + 107}" y="211" text-anchor="middle" font-size="10.5" font-weight="700" fill="${mode === "dark" ? "#FFE680" : "#7A4B00"}">VIBE CODING · ${esc(config.location).toUpperCase()}</text>
    <text x="${left}" y="246" font-size="13" font-weight="600" class="fg">${esc(config.role)}</text>
    <g clip-path="url(#hdrClip-${mode})" pointer-events="none">
      <rect class="hdr-sweep" x="0" y="0" width="110" height="${H}" fill="url(#sweepGrad-${mode})"/>
    </g>
  `;
  return cardShell(MW, H, theme, `${config.displayName} mobile header`, css, body);
}

// 01 / LOGBOOK card inspired by the reference dossier/WANTED card + compact git log
function renderMobileAbout(theme, mode) {
  const rows = config.about.slice(0, 3);
  const H = 304;
  const s = statsBundle.stats;
  const gold = "#F5B700";
  const bio = config.bio || "Mình viết code cùng AI, bắt đầu từ một ý tưởng nhỏ rồi đưa lên GitHub.";
  const bioLine1 = bio.slice(0, 44);
  const bioLine2 = bio.slice(44, 96);

  const statCols = [
    { val: statsBundle.streak.total, label: "ĐÓNG GÓP" },
    { val: s.repos, label: "REPO" },
    { val: s.stars, label: "SAO" },
    { val: liveData?.followers ?? 12, label: "THEO DÕI" }
  ];
  const statSvgs = statCols.map((it, i) => {
    const cx = 64 + i * 104;
    return `<g>
      <text x="${cx}" y="176" text-anchor="middle" font-size="22" font-weight="800" fill="${i === 0 ? (mode === "dark" ? "#FF5A5E" : "#B90E14") : theme.text}">${it.val}</text>
      <text x="${cx}" y="194" text-anchor="middle" font-size="9.5" font-weight="700" fill="${theme.muted}" letter-spacing="0.6">${it.label}</text>
      ${i < 3 ? `<circle cx="${cx + 52}" cy="172" r="2" fill="${gold}" fill-opacity="0.7"/>` : ""}
    </g>`;
  }).join("");

  const logStartY = 232;
  const rowGap = 24;
  const lineSvg = `<line x1="36" y1="${logStartY - 4}" x2="36" y2="${logStartY + (rows.length - 1) * rowGap - 4}" stroke="${theme.squares[3]}" stroke-width="2"/>`;
  const rowSvgs = rows.map((r, i) => {
    const y = logStartY + i * rowGap;
    const h = shortHash(r.message);
    return `<g>
      <circle cx="36" cy="${y - 4}" r="4.5" fill="${i === 0 ? gold : theme.squares[3]}"/>
      <text x="50" y="${y}" font-size="11.5">
        <tspan fill="${theme.squares[3]}" font-weight="700">${h}</tspan>
        ${i === 0 ? `<tspan fill="${gold}" font-weight="700"> (HEAD)</tspan>` : ""}
        <tspan fill="${theme.text}"> ${esc(r.message.slice(0, i === 0 ? 38 : 46))}</tspan>
      </text>
    </g>`;
  }).join("\n");

  const dossierBg = mode === "dark" ? "#1C130C" : "#FFFFFF";
  const dossierBorder = mode === "dark" ? "#5A3F16" : "#D6BD8D";

  const body = `
    <rect x="10" y="10" width="${MW - 20}" height="${H - 20}" rx="13" fill="${dossierBg}" stroke="${dossierBorder}" stroke-width="1.3"/>
    <text x="28" y="38" font-size="10.5" font-weight="700" fill="${mode === "dark" ? "#E8C670" : "#8A6220"}" letter-spacing="1.2">01 / CAPTAIN'S LOG</text>
    ${sampleBadge(MW - 118, 22, theme)}
    <text x="28" y="76" font-size="30" font-weight="800" fill="${theme.text}">DucDuc</text>
    <text x="${MW - 28}" y="72" text-anchor="end" font-size="12" font-weight="700" fill="${gold}">@${esc(config.githubUsername)}</text>
    <text x="28" y="98" font-size="11.5" font-weight="700" fill="${theme.muted}">${esc(config.location)}  ·  GITHUB / 2024</text>
    <text x="28" y="122" font-size="12.5" class="fg">${esc(bioLine1)}</text>
    <text x="28" y="140" font-size="12.5" class="fg">${esc(bioLine2)}</text>
    <line x1="28" y1="152" x2="${MW - 28}" y2="152" stroke="${dossierBorder}" stroke-width="1" stroke-dasharray="4 4"/>
    ${statSvgs}
    <line x1="28" y1="208" x2="${MW - 28}" y2="208" stroke="${dossierBorder}" stroke-width="1"/>
    ${lineSvg}
    ${rowSvgs}
  `;
  return cardShell(MW, H, theme, "Captain's Log and git log", "", body);
}

// MOBILE STACK: 2 rows x 3 columns = 6 BIG readable tiles (Vibe Code crowned!)
function renderMobileStack(theme, mode) {
  const items = config.stack.slice(0, 6);
  const cols = 3;
  const padX = 24;
  const gap = 14;
  const tileW = (MW - padX * 2 - gap * (cols - 1)) / cols;
  const tileH = 114;
  const startY = 82;
  const rows = Math.ceil(items.length / cols);
  const H = startY + rows * tileH + (rows - 1) * gap + 28;

  const tiles = items.map((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padX + col * (tileW + gap);
    const y = startY + row * (tileH + gap);
    const isCrowned = Boolean(item.crown);

    const tileFill = isCrowned
      ? (mode === "dark" ? "#261A07" : "#FFF6DA")
      : (mode === "dark" ? "#1E1011" : "#F6E7E1");
    const tileStroke = isCrowned ? "#F5B700" : theme.border;
    const iconColor = isCrowned ? (mode === "dark" ? "#FFE680" : "#5C3700") : theme.text;
    const labelColor = isCrowned ? (mode === "dark" ? "#FFD84D" : "#7A4B00") : theme.text;

    const crown = isCrowned
      ? customCrownSvg(x + tileW / 2 - 22, y - 16, 44, 30, `stk-${mode}-${i}`)
      : "";
    const badge = isCrowned
      ? `<rect x="${(x + tileW / 2 - 34).toFixed(1)}" y="${(y + tileH - 11).toFixed(1)}" width="68" height="17" rx="8.5" fill="#F5B700"/>
         <text x="${(x + tileW / 2).toFixed(1)}" y="${(y + tileH + 0.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#2B1600">MAIN</text>`
      : "";

    return `<g>
      <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tileW.toFixed(1)}" height="${tileH}" rx="14" fill="${tileFill}" stroke="${tileStroke}" stroke-width="${isCrowned ? "2.2" : "1.2"}"/>
      <g transform="translate(${(x + tileW / 2).toFixed(1)}, ${(y + 44).toFixed(1)})">
        ${renderIcon(item, 38, iconColor)}
      </g>
      <text x="${(x + tileW / 2).toFixed(1)}" y="${(y + 92).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="${isCrowned ? "800" : "600"}" fill="${labelColor}">${esc(item.name)}</text>
      ${badge}
      ${crown}
    </g>`;
  }).join("\n");

  const css = `
    .crown-bob { transform-box: fill-box; transform-origin: center; animation: bob 3.2s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-3.5px) rotate(3deg); } }
  `;

  const body = `
    <text x="26" y="42" font-size="16" font-weight="700" class="fg">STACK &amp; LANGUAGES</text>
    <text x="${MW - 26}" y="42" text-anchor="end" font-size="12" class="muted">6 core · mobile layout</text>
    ${tiles}
  `;
  return cardShell(MW, H, theme, "Stack and Languages", css, body);
}

function renderMobileStats(theme) {
  const H = 260;
  const s = statsBundle.stats;
  const entries = [
    { label: "Commits", value: s.commits },
    { label: "PRs", value: s.prs },
    { label: "Issues", value: s.issues },
    { label: "Stars", value: s.stars },
    { label: "Repos", value: s.repos }
  ];
  const maxLog = Math.max(...entries.map((e) => Math.log10(e.value + 1)), 1);
  const maxBlocks = 9;
  const colW = 90;
  const gap = 18;
  const startX = (MW - (entries.length * colW + (entries.length - 1) * gap)) / 2;
  const baseY = 214;
  const blockH = 11;
  const blockGap = 4;

  const cols = entries.map((e, i) => {
    const x = startX + i * (colW + gap);
    const count = Math.max(1, Math.round((Math.log10(e.value + 1) / maxLog) * maxBlocks));
    const blocks = [];
    for (let b = 0; b < count; b += 1) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, Math.max(1, Math.ceil(((b + 1) / count) * 4)));
      blocks.push(`<rect x="${(x + 14).toFixed(1)}" y="${y}" width="${colW - 28}" height="${blockH}" rx="3" fill="${theme.squares[shadeIdx]}"/>`);
    }
    const topY = baseY - count * (blockH + blockGap) - 8;
    return `<g>
      ${blocks.join("")}
      <text x="${(x + colW / 2).toFixed(1)}" y="${topY}" text-anchor="middle" font-size="14" font-weight="700" class="fg">${e.value}</text>
      <text x="${(x + colW / 2).toFixed(1)}" y="238" text-anchor="middle" font-size="12.5" class="muted">${esc(e.label)}</text>
    </g>`;
  }).join("\n");

  const body = `
    <text x="26" y="40" font-size="16" font-weight="700" class="fg">STATS</text>
    ${sampleBadge(MW - 114, 22, theme)}
    <line x1="26" y1="218" x2="${MW - 26}" y2="218" stroke="${theme.border}" stroke-width="1"/>
    ${cols}
  `;
  return cardShell(MW, H, theme, "GitHub Stats", "", body);
}

// MOBILE LANGUAGES: 10x10 grid with RLE-ish minimal rects + Vibe Code custom crown!
function renderMobileLanguages(theme, mode) {
  const H = 290;
  const raw = statsBundle.languages;
  const total = raw.reduce((sum, l) => sum + (l.percent ?? l.size ?? 0), 0) || 1;
  const normalized = raw.map((l) => ({
    ...l,
    pct: Math.round(((l.percent ?? l.size ?? 0) / total) * 100)
  }));
  const sumPct = normalized.reduce((s, l) => s + l.pct, 0);
  if (normalized.length > 0 && sumPct !== 100) normalized[0].pct += 100 - sumPct;

  const squareColors = [];
  for (const lang of normalized) {
    for (let k = 0; k < lang.pct && squareColors.length < 100; k += 1) {
      squareColors.push(lang.color);
    }
  }
  while (squareColors.length < 100) squareColors.push(theme.squares[0]);

  const gx0 = 30;
  const gy0 = 72;
  const step = 19;
  const sz = 15.8;
  const byColor = new Map();
  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx0 + c * step;
    const y = gy0 + r * step;
    const col = squareColors[i];
    if (!byColor.has(col)) byColor.set(col, []);
    byColor.get(col).push(`M${x} ${y}h${sz}v${sz}h-${sz}z`);
  }
  const gridPaths = [...byColor.entries()].map(
    ([col, d]) => `<path fill="${col}" d="${d.join("")}"/>`
  ).join("");

  const legX = 252;
  const legY = 86;
  const legGap = normalized.length > 4 ? 30 : 44;
  const legend = normalized.map((l, i) => {
    const y = legY + i * legGap;
    const isCrowned = Boolean(l.crown);
    const crownIcon = isCrowned
      ? customCrownSvg(legX + 128, y - 18, 28, 19, `lang-${mode}-${i}`)
      : "";
    return `<g>
      <rect x="${legX}" y="${y - 12}" width="14" height="14" rx="3" fill="${l.color}"/>
      <text x="${legX + 24}" y="${y}" font-size="${isCrowned ? "16" : "15"}" font-weight="${isCrowned ? "800" : "600"}" fill="${isCrowned ? (mode === "dark" ? "#FFE680" : "#8A5600") : theme.text}">${esc(l.name)}</text>
      ${crownIcon}
      <text x="${MW - 28}" y="${y}" text-anchor="end" font-size="15" font-weight="700" fill="${isCrowned ? "#F5B700" : theme.muted}">${l.pct}%</text>
    </g>`;
  }).join("\n");

  const css = `
    .crown-bob { transform-box: fill-box; transform-origin: center; animation: bob 3s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-2.5px) rotate(3deg); } }
  `;

  const body = `
    <text x="26" y="40" font-size="16" font-weight="700" class="fg">LANGUAGES (10×10)</text>
    ${sampleBadge(MW - 114, 22, theme)}
    ${gridPaths}
    ${legend}
  `;
  return cardShell(MW, H, theme, "Languages 10x10 grid", css, body);
}

// MOBILE STREAK: 30 compact weeks (grouped into 5 <path> layers = ultra fast!)
function renderMobileStreak(theme) {
  const H = 260;
  const st = statsBundle.streak;
  const weeks = st.weeks.slice(-30);
  const gx0 = 28;
  const gy0 = 70;
  const cell = 14.5;
  const gap = 3.5;

  const layers = new Map();
  for (let w = 0; w < weeks.length; w += 1) {
    const days = weeks[w].contributionDays || [];
    for (let d = 0; d < days.length; d += 1) {
      const day = days[d];
      const count = day.contributionCount || 0;
      const color = day.isLongest
        ? "#F5B700"
        : theme.squares[count > 0 ? (count >= 8 ? 4 : count >= 5 ? 3 : count >= 2 ? 2 : 1) : 0];
      const x = (gx0 + w * (cell + gap)).toFixed(1);
      const y = (gy0 + d * (cell + gap)).toFixed(1);
      if (!layers.has(color)) layers.set(color, []);
      layers.get(color).push(`M${x} ${y}h${cell}v${cell}h-${cell}z`);
    }
  }
  const graphPaths = [...layers.entries()].map(
    ([col, d]) => `<path fill="${col}" d="${d.join("")}"/>`
  ).join("");

  const body = `
    <text x="26" y="40" font-size="16" font-weight="700" class="fg">STREAK (MOBILE 30W)</text>
    ${sampleBadge(MW - 114, 22, theme)}
    ${graphPaths}
    <g transform="translate(0, 212)">
      <text x="28" y="0" font-size="11.5" class="muted">TOTAL</text>
      <text x="28" y="26" font-size="22" font-weight="800" class="fg">${st.total}</text>
      <text x="210" y="0" font-size="11.5" class="muted">CURRENT</text>
      <text x="210" y="26" font-size="22" font-weight="800" fill="${theme.squares[3]}">${st.current}d</text>
      <text x="392" y="0" font-size="11.5" class="muted">LONGEST</text>
      <text x="392" y="26" font-size="22" font-weight="800" fill="#F5B700">${st.longest} days</text>
    </g>
  `;
  return cardShell(MW, H, theme, "Contribution streak", "", body);
}

function renderMobileProjects(theme) {
  const projs = config.projects.slice(0, 4);
  const startY = 66;
  const rowH = 88;
  const gap = 12;
  const H = startY + projs.length * rowH + (projs.length - 1) * gap + 22;

  const cards = projs.map((p, i) => {
    const y = startY + i * (rowH + gap);
    return `<g>
      <rect x="24" y="${y}" width="${MW - 48}" height="${rowH}" rx="12" fill="${theme.squares[0]}" fill-opacity="0.4" stroke="${theme.border}" stroke-width="1"/>
      <rect x="40" y="${y + 18}" width="11" height="11" rx="3" fill="${p.langColor || theme.squares[3]}"/>
      <text x="60" y="${y + 29}" font-size="16" font-weight="700" class="fg">${esc(p.name)}</text>
      <text x="${MW - 40}" y="${y + 29}" text-anchor="end" font-size="12" class="muted">${esc(p.language)}</text>
      <text x="40" y="${y + 56}" font-size="12.5" class="muted">${esc(p.description.slice(0, 56))}</text>
      <text x="40" y="${y + 74}" font-size="11" font-weight="600" fill="${theme.squares[3]}">${(p.tags || []).map((t) => "#" + t).join("  ")}</text>
    </g>`;
  }).join("\n");

  const body = `
    <text x="26" y="40" font-size="16" font-weight="700" class="fg">PROJECTS</text>
    ${cards}
  `;
  return cardShell(MW, H, theme, "Featured projects", "", body);
}

function renderMobileFooter(theme) {
  const H = 82;
  const bars = [];
  for (let i = 0; i < 18; i += 1) {
    bars.push(`M${242 + i * 11} 34h8v14h-8z`);
  }
  const css = `
    .ft-sweep { animation: ftScan 3.4s linear infinite; }
    @keyframes ftScan {
      0% { transform: translateX(0); opacity: 0; }
      15%, 80% { opacity: 0.9; }
      100% { transform: translateX(198px); opacity: 0; }
    }
  `;
  const body = `
    <text x="26" y="46" font-size="14" font-weight="700" class="fg">$ git push origin main</text>
    <path fill="${theme.squares[3]}" d="${bars.join("")}"/>
    <rect class="ft-sweep" x="242" y="34" width="22" height="14" rx="2" fill="#FFE680"/>
    <text x="${MW - 26}" y="46" text-anchor="end" font-size="13" font-weight="700" fill="${theme.squares[4]}">Up-to-date</text>
  `;
  return cardShell(MW, H, theme, "Footer", css, body);
}

fs.mkdirSync(cardsDir, { recursive: true });
const rendered = { light: {}, dark: {} };

for (const mode of ["light", "dark"]) {
  const theme = config.colors[mode];
  const entries = [
    ["header", renderMobileHeader(theme, mode)],
    ["about", renderMobileAbout(theme, mode)],
    ["stack", renderMobileStack(theme, mode)],
    ["stats", renderMobileStats(theme)],
    ["languages", renderMobileLanguages(theme, mode)],
    ["streak", renderMobileStreak(theme)],
    ["projects", renderMobileProjects(theme)],
    ["footer", renderMobileFooter(theme)]
  ];
  for (const [name, svg] of entries) {
    fs.writeFileSync(path.join(cardsDir, `${name}-${mode}.svg`), svg);
    rendered[mode][name] = svg;
  }
}

function pic(name, alt) {
  return `<img alt="${esc(alt)}" src="./profile/cards/${name}-light.svg" width="100%">`;
}

const readme = `<div align="center">

${pic("header", `${config.displayName} header`)}

${pic("about", "About git log")}

${pic("stack", "Stack and languages with crowned Vibe Code")}

${pic("stats", "GitHub stats")}

${pic("languages", "Languages 10x10 grid")}

${pic("streak", "Contribution streak")}

${pic("projects", "Featured projects")}

${pic("footer", "git push origin main footer")}

</div>
`;
fs.writeFileSync(readmePath, readme);

function makeBundle(mode) {
  const m = rendered[mode];
  return [
    m["header"],
    m["about"],
    m["stack"],
    m["stats"],
    m["languages"],
    m["streak"],
    m["projects"],
    m["footer"]
  ].map((s) => `<div class="card">${s}</div>`).join("\n");
}

// Mount only ONE theme in the live DOM (the other sits inert in <template>) for zero mobile lag!
const previewHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Mobile Profile Preview — Vibe Code Crown</title>
<style>
  :root { --bg: #0d1117; --panel: #161b22; --line: #30363d; --text: #f0f6fc; --muted: #8b949e; }
  body.light { --bg: #ffffff; --panel: #f6f8fa; --line: #d0d7de; --text: #1f2328; --muted: #656d76; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 12px; background: var(--bg); color: var(--text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .bar { max-width: 480px; margin: 0 auto 12px; padding: 10px 12px; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .title { font-size: 12.5px; font-weight: 700; }
  .sub { font-size: 10.5px; color: var(--muted); margin-top: 2px; }
  .btns { display: flex; gap: 6px; flex-shrink: 0; }
  button { cursor: pointer; border: 1px solid var(--line); background: var(--bg); color: var(--text); border-radius: 8px; padding: 5px 10px; font-family: inherit; font-size: 11.5px; font-weight: 600; }
  button.active { background: #E1141A; border-color: #E1141A; color: #fff; }
  .wrap { max-width: 480px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
  .card svg { width: 100%; height: auto; display: block; }
</style>
</head>
<body class="light">
  <div class="bar">
    <div>
      <div class="title">DucDuc · Mobile Edition + Sweep Sheen</div>
      <div class="sub">40×40 Pixel RLE · Vibe Code Crown · Live GitHub API Data</div>
    </div>
    <div class="btns">
      <button id="btnDark" onclick="setMode('dark')">Dark</button>
      <button id="btnLight" class="active" onclick="setMode('light')">Light</button>
    </div>
  </div>
  <div id="mount" class="wrap">${makeBundle("light")}</div>
  <template id="tplDark">${makeBundle("dark")}</template>
  <template id="tplLight">${makeBundle("light")}</template>
  <script>
    function setMode(m) {
      const isDark = m === 'dark';
      document.body.className = isDark ? 'dark' : 'light';
      document.getElementById('btnDark').classList.toggle('active', isDark);
      document.getElementById('btnLight').classList.toggle('active', !isDark);
      const tpl = document.getElementById(isDark ? 'tplDark' : 'tplLight');
      document.getElementById('mount').innerHTML = tpl.innerHTML;
    }
  </script>
</body>
</html>
`;
fs.writeFileSync(previewPath, previewHtml);

const filesCount = fs.readdirSync(cardsDir).filter((f) => f.endsWith(".svg")).length;
console.log(`[render] Generated ${filesCount} mobile SVGs, README.md, and preview.html.`);
