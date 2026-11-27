// Authentic 160x144 Dot-Matrix LCD Engine (4x physical upscale = 640x576)
// Supports classic DMG olive dot-matrix with pixel grid & ghosting, Pocket Mono,
// Amber Backlight, and GB Boy Backlit Color (3-layer GBC style palettes).

import { FONT_5X7, FONT_3X5 } from './font.js';

export const W = 160;
export const H = 144;
const SCALE = 4;

function hexToAbgr(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (255 << 24) | (b << 16) | (g << 8) | r;
}

function blendHex(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return (255 << 24) | (bl << 16) | (g << 8) | r;
}

export const LCD_MODES = [
  {
    id: 'dmg-green',
    name: 'DMG 初代豌豆绿',
    backlit: false,
    ghosting: 0.28,
    offBg: '#8c9668',
    offGrid: '#828c60',
    gridColor: '#adc278',
    // 3 layers (0=BG, 1=Hero, 2=Accent) share classic 4-shade olive in DMG mode
    layers: [
      ['#9bbc0f', '#7fa00d', '#306230', '#0f380f'],
      ['#9bbc0f', '#7fa00d', '#306230', '#0f380f'],
      ['#9bbc0f', '#7fa00d', '#306230', '#0f380f']
    ]
  },
  {
    id: 'gbboy-color',
    name: 'GB Boy 炫彩背光',
    backlit: true,
    ghosting: 0.0,
    offBg: '#151821',
    offGrid: '#12151d',
    gridColor: '#1a2030',
    // GBC-style dual object palettes over crisp backlit screen!
    layers: [
      ['#e8f6ff', '#7ec8e3', '#2d68a8', '#121c33'], // Layer 0: Crisp Sky / Arena
      ['#e8f6ff', '#62e596', '#169c5c', '#0b2b26'], // Layer 1: Hero / Emerald-Cyan
      ['#e8f6ff', '#ffd15c', '#e84855', '#2d112b']  // Layer 2: Gold / Crimson / Boss
    ]
  },
  {
    id: 'pocket-mono',
    name: 'Pocket 冷银点阵',
    backlit: false,
    ghosting: 0.16,
    offBg: '#aeb3ab',
    offGrid: '#a2a79f',
    gridColor: '#d0d5cc',
    layers: [
      ['#c4cfa1', '#8b956d', '#4d533c', '#1f1f1f'],
      ['#c4cfa1', '#8b956d', '#4d533c', '#1f1f1f'],
      ['#c4cfa1', '#8b956d', '#4d533c', '#1f1f1f']
    ]
  },
  {
    id: 'amber-glow',
    name: '复古琥珀夜光',
    backlit: true,
    ghosting: 0.08,
    offBg: '#211810',
    offGrid: '#1b130d',
    gridColor: '#3a220b',
    layers: [
      ['#ffd275', '#e3962b', '#8f4708', '#261103'],
      ['#ffd275', '#ffb642', '#9e4f0a', '#261103'],
      ['#ffd275', '#ff7b3b', '#992a08', '#261103']
    ]
  }
];

export class DotMatrixLCD {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = W * SCALE;
    this.canvas.height = H * SCALE;
    this.ctx = canvas.getContext('2d', { alpha: false });

    this.shades = new Uint8Array(W * H);
    this.prevShades = new Float32Array(W * H);
    this.layers = new Uint8Array(W * H);

    this.imgData = this.ctx.createImageData(W * SCALE, H * SCALE);
    this.u32 = new Uint32Array(this.imgData.data.buffer);

    this.modeIndex = 0;
    this.powered = false;
    this.powerOffAnim = 0; // >0 draws classic horizontal capacitor fade line

    this._lutCore = [];
    this._lutEdge = [];
    this._lutGrid = 0;
    this._lutOffCore = 0;
    this._lutOffGrid = 0;
    this._rebuildLUT();
    this.renderOff();
  }

  get mode() {
    return LCD_MODES[this.modeIndex];
  }

  setModeByIndex(idx) {
    this.modeIndex = ((idx % LCD_MODES.length) + LCD_MODES.length) % LCD_MODES.length;
    this._rebuildLUT();
    if (!this.powered) this.renderOff();
    return this.mode;
  }

  cycleMode(dir = 1) {
    return this.setModeByIndex(this.modeIndex + dir);
  }

  _rebuildLUT() {
    const m = this.mode;
    this._lutCore = m.layers.map(pal => pal.map(hexToAbgr));
    // Subpixel edge is slightly softer toward grid/substrate for authentic dot roundness
    this._lutEdge = m.layers.map(pal =>
      pal.map(hex => blendHex(hex, m.backlit ? '#0a0e17' : pal[0], m.backlit ? 0.18 : 0.14))
    );
    this._lutGrid = m.backlit
      ? blendHex(m.layers[0][0], '#090d16', 0.86)
      : blendHex(m.layers[0][0], m.gridColor, 0.42);
    this._lutLitGrid = m.backlit
      ? [
          blendHex(m.layers[0][0], '#182235', 0.22),
          blendHex(m.layers[0][1], '#121826', 0.30),
          blendHex(m.layers[0][2], '#0d1320', 0.35),
          blendHex(m.layers[0][3], '#070a12', 0.35)
        ]
      : null;
    this._lutOffCore = hexToAbgr(m.offBg);
    this._lutOffGrid = hexToAbgr(m.offGrid);
  }

  setPower(on) {
    if (this.powered && !on) {
      this.powerOffAnim = 1.0;
    }
    this.powered = on;
    if (!on) {
      this.shades.fill(0);
      this.prevShades.fill(0);
      this.layers.fill(0);
    }
  }

  clear(shade = 0, layer = 0) {
    this.shades.fill(shade & 3);
    this.layers.fill(layer);
  }

  pset(x, y, shade, layer = 0) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    const idx = iy * W + ix;
    this.shades[idx] = shade & 3;
    this.layers[idx] = layer;
  }

  pget(x, y) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return 0;
    return this.shades[iy * W + ix];
  }

  fillRect(x, y, w, h, shade, layer = 0) {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(W, (x + w) | 0);
    const y1 = Math.min(H, (y + h) | 0);
    const s = shade & 3;
    for (let py = y0; py < y1; py++) {
      const row = py * W;
      for (let px = x0; px < x1; px++) {
        this.shades[row + px] = s;
        this.layers[row + px] = layer;
      }
    }
  }

  strokeRect(x, y, w, h, shade, layer = 0) {
    this.hline(x, y, w, shade, layer);
    this.hline(x, y + h - 1, w, shade, layer);
    this.vline(x, y, h, shade, layer);
    this.vline(x + w - 1, y, h, shade, layer);
  }

  hline(x, y, w, shade, layer = 0) {
    this.fillRect(x, y, w, 1, shade, layer);
  }

  vline(x, y, h, shade, layer = 0) {
    this.fillRect(x, y, 1, h, shade, layer);
  }

  // Draw pattern-encoded sprite: '.' or ' ' = transparent, '0'..'3' = shade 0..3
  drawSprite(x, y, rows, layer = 0, flipX = false) {
    const bx = x | 0;
    const by = y | 0;
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      const len = line.length;
      for (let c = 0; c < len; c++) {
        const ch = line[flipX ? len - 1 - c : c];
        if (ch === '.' || ch === ' ') continue;
        const shade = ch.charCodeAt(0) - 48;
        if (shade >= 0 && shade <= 3) {
          this.pset(bx + c, by + r, shade, layer);
        }
      }
    }
  }

  drawText(text, x, y, shade = 3, opts = {}) {
    const str = String(text).toUpperCase();
    const small = opts.size === '3x5';
    const font = small ? FONT_3X5 : FONT_5X7;
    const gw = small ? 3 : 5;
    const gh = small ? 5 : 7;
    const gap = opts.gap ?? 1;
    const scale = opts.scale ?? 1;
    const layer = opts.layer ?? 0;

    const totalW = str.length * (gw + gap) * scale - gap * scale;
    let startX = x | 0;
    if (opts.align === 'center') startX = Math.round(x - totalW / 2);
    else if (opts.align === 'right') startX = Math.round(x - totalW);
    const startY = y | 0;

    if (opts.shadow !== undefined) {
      this.drawText(str, startX + 1, startY + 1, opts.shadow, {
        size: opts.size,
        gap,
        scale,
        layer
      });
    }

    for (let i = 0; i < str.length; i++) {
      const glyph = font[str[i]] || font[' '];
      const gx = startX + i * (gw + gap) * scale;
      for (let r = 0; r < gh; r++) {
        const rowStr = glyph[r];
        for (let c = 0; c < gw; c++) {
          if (rowStr[c] === '1') {
            if (scale === 1) {
              this.pset(gx + c, startY + r, shade, layer);
            } else {
              this.fillRect(gx + c * scale, startY + r * scale, scale, scale, shade, layer);
            }
          }
        }
      }
    }
  }

  renderOff() {
    const out = this.u32;
    const cw = W * SCALE;
    const core = this._lutOffCore;
    const grid = this._lutOffGrid;

    for (let y = 0; y < H; y++) {
      const pyBase = y * SCALE;
      for (let x = 0; x < W; x++) {
        const pxBase = x * SCALE;
        for (let sy = 0; sy < SCALE; sy++) {
          const rowIdx = (pyBase + sy) * cw + pxBase;
          const isGridY = sy === SCALE - 1;
          out[rowIdx] = isGridY ? grid : core;
          out[rowIdx + 1] = isGridY ? grid : core;
          out[rowIdx + 2] = isGridY ? grid : core;
          out[rowIdx + 3] = grid;
        }
      }
    }

    // Authentic DMG capacitor discharge horizontal line on power off
    if (this.powerOffAnim > 0.02) {
      const midY = Math.floor((H * SCALE) / 2);
      const halfSpan = Math.max(1, Math.floor(this.powerOffAnim * 4));
      const lineCol = this.mode.backlit ? hexToAbgr('#b8dcff') : hexToAbgr('#3b4a26');
      const halfWidth = Math.floor((W * SCALE * this.powerOffAnim) / 2);
      const cx = (W * SCALE) >> 1;
      for (let py = midY - halfSpan; py <= midY + halfSpan; py++) {
        const row = py * cw;
        for (let px = cx - halfWidth; px < cx + halfWidth; px++) {
          out[row + px] = lineCol;
        }
      }
      this.powerOffAnim *= 0.82;
    } else {
      this.powerOffAnim = 0;
    }

    this.ctx.putImageData(this.imgData, 0, 0);
  }

  present() {
    if (!this.powered) {
      this.renderOff();
      return;
    }

    const out = this.u32;
    const cw = W * SCALE;
    const ghost = this.mode.ghosting;
    const backlit = this.mode.backlit;
    const baseGrid = this._lutGrid;

    for (let y = 0; y < H; y++) {
      const srcRow = y * W;
      const pyBase = y * SCALE;
      // Top 2 rows of reflective screen receive subtle inner bezel cast shadow
      for (let x = 0; x < W; x++) {
        const idx = srcRow + x;
        const target = this.shades[idx];
        let effectiveShade = target;

        if (ghost > 0) {
          const blended = this.prevShades[idx] * ghost + target * (1 - ghost);
          this.prevShades[idx] = blended;
          effectiveShade = Math.round(blended);
        } else {
          this.prevShades[idx] = target;
        }

        const lyr = this.layers[idx] || 0;
        const core = this._lutCore[lyr][effectiveShade];
        const edge = this._lutEdge[lyr][effectiveShade];
        const grid = backlit ? this._lutLitGrid[effectiveShade] : baseGrid;

        const pxBase = x * SCALE;
        const r0 = pyBase * cw + pxBase;
        const r1 = r0 + cw;
        const r2 = r1 + cw;
        const r3 = r2 + cw;

        // 4x4 subpixel matrix: 3x3 pixel dot with soft corners + 1px LCD matrix gap
        out[r0] = edge;     out[r0 + 1] = core; out[r0 + 2] = edge; out[r0 + 3] = grid;
        out[r1] = core;     out[r1 + 1] = core; out[r1 + 2] = core; out[r1 + 3] = grid;
        out[r2] = edge;     out[r2 + 1] = core; out[r2 + 2] = edge; out[r2 + 3] = grid;
        out[r3] = grid;     out[r3 + 1] = grid; out[r3 + 2] = grid; out[r3 + 3] = grid;
      }
    }

    this.ctx.putImageData(this.imgData, 0, 0);
  }
}
