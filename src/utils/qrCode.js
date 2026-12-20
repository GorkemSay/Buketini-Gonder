/**
 * Pure client-side ISO/IEC 18004 QR Code generator (Byte mode, EC Level L, Versions 1–6).
 * Zero external dependencies and zero external network requests.
 */

const VERSIONS = [
  null,
  { size: 21, dataBytes: 19, ecBytes: 7, blocks: 1, align: [] },
  { size: 25, dataBytes: 34, ecBytes: 10, blocks: 1, align: [6, 18] },
  { size: 29, dataBytes: 55, ecBytes: 15, blocks: 1, align: [6, 22] },
  { size: 33, dataBytes: 80, ecBytes: 20, blocks: 1, align: [6, 26] },
  { size: 37, dataBytes: 108, ecBytes: 26, blocks: 1, align: [6, 30] },
  { size: 41, dataBytes: 136, ecBytes: 18, blocks: 2, align: [6, 34] }
];

// GF(256) with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i += 1) {
  GF_EXP[i] = x;
  GF_LOG[x] = i;
  x <<= 1;
  if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];

const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    for (let i = 0; i < ecCount; i += 1) rem[i] ^= gfMul(gen[i + 1], factor);
  }
  return rem;
}

function encodeCodewords(bytes, cfg) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = cfg.dataBytes * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j];
    data.push(byte);
  }
  const pads = [0xec, 0x11];
  for (let i = 0; data.length < cfg.dataBytes; i += 1) data.push(pads[i % 2]);

  const blockSize = cfg.dataBytes / cfg.blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < cfg.blocks; b += 1) {
    const slice = data.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, cfg.ecBytes));
  }

  const out = [];
  for (let i = 0; i < blockSize; i += 1) {
    for (let b = 0; b < cfg.blocks; b += 1) out.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < cfg.ecBytes; i += 1) {
    for (let b = 0; b < cfg.blocks; b += 1) out.push(ecBlocks[b][i]);
  }
  return out;
}

function buildFormatBits(mask) {
  // EC Level L = 01
  const data = (0b01 << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
];

function createBaseMatrix(cfg) {
  const n = cfg.size;
  const mat = Array.from({ length: n }, () => new Array(n).fill(false));
  const reserved = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (r, c, v) => { if (r >= 0 && r < n && c >= 0 && c < n) { mat[r][c] = Boolean(v); reserved[r][c] = true; } };

  const placeFinder = (tr, tc) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onRing = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        set(tr + dr, tc + dc, inside && (onRing || inCore));
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  for (const r of cfg.align) {
    for (const c of cfg.align) {
      if ((r === 6 && c === 6) || (r === 6 && c === n - 7) || (r === n - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  for (let i = 8; i < n - 8; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  set(n - 8, 8, true);

  for (let i = 0; i <= 8; i += 1) {
    if (i !== 6) { reserved[8][i] = true; reserved[i][8] = true; }
  }
  for (let i = 0; i < 8; i += 1) { reserved[8][n - 1 - i] = true; }
  for (let i = 0; i < 7; i += 1) { reserved[n - 1 - i][8] = true; }
  return { mat, reserved };
}

function applyFormatBits(mat, mask) {
  const n = mat.length;
  const bits = buildFormatBits(mask);
  const bit = (i) => ((bits >>> i) & 1) === 1;
  const topLeft = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  for (let i = 0; i < 15; i += 1) {
    mat[topLeft[i][0]][topLeft[i][1]] = bit(14 - i);
    const rr = i < 7 ? n - 1 - i : 8;
    const cc = i < 7 ? 8 : n - 15 + i;
    mat[rr][cc] = bit(14 - i);
  }
}

function penaltyScore(mat) {
  const n = mat.length;
  let score = 0;
  for (let r = 0; r < n; r += 1) {
    let run = 1;
    for (let c = 1; c < n; c += 1) {
      if (mat[r][c] === mat[r][c - 1]) { run += 1; if (run === 5) score += 3; else if (run > 5) score += 1; }
      else run = 1;
    }
  }
  for (let c = 0; c < n; c += 1) {
    let run = 1;
    for (let r = 1; r < n; r += 1) {
      if (mat[r][c] === mat[r - 1][c]) { run += 1; if (run === 5) score += 3; else if (run > 5) score += 1; }
      else run = 1;
    }
  }
  return score;
}

export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  if (bytes.length === 0) throw new Error('QR input cannot be empty.');
  const version = VERSIONS.findIndex((v) => v && bytes.length <= v.dataBytes - 2);
  if (version === -1) throw new Error('QR input exceeds Version 6 EC-L capacity (134 bytes).');
  const cfg = VERSIONS[version];
  const codewords = encodeCodewords(bytes, cfg);
  const { mat: base, reserved } = createBaseMatrix(cfg);
  const n = cfg.size;

  const dataBits = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i -= 1) dataBits.push(((cw >>> i) & 1) === 1);
  }

  let best = null;
  let bestScore = Infinity;
  for (let m = 0; m < 8; m += 1) {
    const mat = base.map((row) => row.slice());
    let bitIdx = 0;
    let upward = true;
    for (let col = n - 1; col > 0; col -= 2) {
      if (col === 6) col -= 1;
      for (let i = 0; i < n; i += 1) {
        const row = upward ? n - 1 - i : i;
        for (const c of [col, col - 1]) {
          if (reserved[row][c]) continue;
          const v = bitIdx < dataBits.length ? dataBits[bitIdx] : false;
          bitIdx += 1;
          mat[row][c] = MASKS[m](row, c) ? !v : v;
        }
      }
      upward = !upward;
    }
    applyFormatBits(mat, m);
    const sc = penaltyScore(mat);
    if (sc < bestScore) { bestScore = sc; best = mat; }
  }
  return { version, size: n, modules: best };
}

export function createQrSvgElement(text, { size = 220, fg = '#2e241f', bg = '#fffdf9' } = {}) {
  const { size: n, modules } = generateQrMatrix(text);
  const quiet = 4;
  const total = n + quiet * 2;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR Kod');
  const bgRect = document.createElementNS(SVG_NS, 'rect');
  bgRect.setAttribute('width', String(total));
  bgRect.setAttribute('height', String(total));
  bgRect.setAttribute('fill', bg);
  svg.appendChild(bgRect);

  let d = '';
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (modules[r][c]) d += `M${c + quiet},${r + quiet}h1v1h-1z`;
    }
  }
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', fg);
  svg.appendChild(path);
  return svg;
}

export function downloadQrPng(text, filename = 'buketini-gonder-qr.png', { size = 640, fg = '#2e241f', bg = '#fffdf9' } = {}) {
  const { size: n, modules } = generateQrMatrix(text);
  const quiet = 4;
  const total = n + quiet * 2;
  const cell = Math.max(4, Math.floor(size / total));
  const canvas = document.createElement('canvas');
  canvas.width = total * cell;
  canvas.height = total * cell;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = fg;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (modules[r][c]) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
    }
  }
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
