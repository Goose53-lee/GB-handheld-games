// GB·BOY Main Hardware Controller
// Coordinates Power Switch, Boot Sequence, Cartridge Swap Choreography,
// LCD Display Modes, Shell Skins, Multi-Touch / Mouse / Keyboard Controls & Game Loop.

import { GBBAudio } from './audio.js';
import { DotMatrixLCD, LCD_MODES } from './lcd.js';
import { CARTRIDGES, getHighScore, saveHighScore, paintCartridgeArtwork } from './cartridges.js';
import { createTetrisGame } from './games/tetris.js';
import { createShooterGame } from './games/shooter.js';
import { createPlatformerGame } from './games/platformer.js';
import { createSnakeGame } from './games/snake.js';

const GAME_FACTORIES = {
  tetris: createTetrisGame,
  shooter: createShooterGame,
  platformer: createPlatformerGame,
  snake: createSnakeGame
};

const audio = new GBBAudio();
const lcd = new DotMatrixLCD(document.getElementById('lcd-canvas'));

// DOM Elements
const unitEl = document.getElementById('gbboy-unit');
const powerSwitchEl = document.getElementById('power-switch');
const offOnLabelEl = document.getElementById('off-on-label');
const insertedSlotEl = document.getElementById('inserted-cart-slot');
const insertedCartEl = document.getElementById('inserted-cart');
const insertedLabelEl = document.getElementById('inserted-cart-label');
const cartGridEl = document.getElementById('cartridge-grid');
const rackPanelEl = document.getElementById('cartridge-rack');
const ejectBtnEl = document.getElementById('btn-eject-cart');
const lcdModeBtn = document.getElementById('btn-lcd-mode');
const muteBtn = document.getElementById('btn-mute');
const mobileRackBtn = document.getElementById('btn-mobile-rack');
const wheelLeftEl = document.getElementById('wheel-left');
const wheelRightEl = document.getElementById('wheel-right');
const volSlider = document.getElementById('vol-slider');
const volReadout = document.getElementById('vol-readout');
const lcdSlider = document.getElementById('lcd-slider');
const lcdShortReadout = document.getElementById('lcd-short-readout');
const npNameEl = document.getElementById('np-name');
const npGenreEl = document.getElementById('np-genre');
const npHintEl = document.getElementById('np-hint');
const toastEl = document.getElementById('status-toast');
const dpadWellEl = document.getElementById('dpad-well');
const dpadCrossEl = document.getElementById('dpad-cross');
const abClusterEl = document.getElementById('ab-cluster');
const btnA = document.getElementById('btn-a');
const btnB = document.getElementById('btn-b');
const btnStart = document.getElementById('btn-start');
const btnSelect = document.getElementById('btn-select');

// Hardware State
let poweredOn = true;
let swappingCart = false;
let insertedCart = CARTRIDGES[0]; // Pre-slotted TETRA DX
let activeGame = null;

// Boot State: 'off' | 'booting' | 'nocart' | 'running'
let sysPhase = 'booting';
let bootTimer = 0;
let bootChimePlayed = false;

// Unified Input State (Keyboard + Pointer/Touch merged, with sub-frame tap latch!)
const BUTTON_KEYS = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'select'];
const keyHeld = Object.fromEntries(BUTTON_KEYS.map(k => [k, false]));
const ptrHeld = Object.fromEntries(BUTTON_KEYS.map(k => [k, false]));
const prevHeld = Object.fromEntries(BUTTON_KEYS.map(k => [k, false]));
const latchedPress = Object.fromEntries(BUTTON_KEYS.map(k => [k, false]));

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 1750);
}

function haptic(ms = 10) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {}
}

// ==================== CARTRIDGE RACK UI ====================

const wellElements = new Map();
const hiScoreElements = new Map();

function buildCartridgeRack() {
  cartGridEl.innerHTML = '';
  CARTRIDGES.forEach((cart, idx) => {
    const well = document.createElement('div');
    well.className = 'cart-slot-well';
    if (insertedCart && insertedCart.id === cart.id) {
      well.classList.add('active-in-console');
    }

    const badge = document.createElement('div');
    badge.className = 'slot-in-use-badge';
    badge.innerHTML = `<span>已插入掌机</span><span>#${idx + 1} ${cart.title}</span>`;

    const pak = document.createElement('div');
    pak.className = 'game-pak';
    pak.dataset.color = cart.shellColor;
    pak.dataset.cartId = cart.id;
    pak.style.setProperty('--pak-accent', cart.accent);
    pak.innerHTML = `
      <div class="pak-grip"><i></i><i></i><i></i></div>
      <div class="pak-oval">GB·BOY GAME PAK</div>
      <div class="pak-sticker">
        <canvas class="pak-art-canvas"></canvas>
        <div class="pak-meta">
          <div class="pak-title-en">${cart.title}</div>
          <div class="pak-title-cn">${cart.cnTitle}</div>
          <div class="pak-code-row">
            <span>${cart.code}</span>
            <span class="pak-hi" data-hi="${cart.id}">HI:${getHighScore(cart)}</span>
          </div>
        </div>
      </div>
      <div class="pak-arrow">▼</div>
    `;

    paintCartridgeArtwork(pak.querySelector('.pak-art-canvas'), cart.id);

    pak.addEventListener('click', () => {
      audio.ensureContext();
      swapToCartridge(cart);
    });

    well.appendChild(badge);
    well.appendChild(pak);
    cartGridEl.appendChild(well);
    wellElements.set(cart.id, well);
    hiScoreElements.set(cart.id, pak.querySelector('[data-hi]'));
  });
  syncNowPlayingCard();
}

function syncNowPlayingCard() {
  wellElements.forEach((well, id) => {
    well.classList.toggle('active-in-console', Boolean(insertedCart && insertedCart.id === id));
  });
  if (insertedCart) {
    insertedCartEl.classList.remove('empty');
    insertedCartEl.dataset.color = insertedCart.shellColor;
    insertedLabelEl.textContent = insertedCart.title;
    npNameEl.textContent = `${insertedCart.cnTitle} · ${insertedCart.title}`;
    npGenreEl.textContent = insertedCart.genre;
    npHintEl.textContent = insertedCart.controlsHint;
  } else {
    insertedCartEl.classList.add('empty');
    npNameEl.textContent = '未插入卡带 (EMPTY SLOT)';
    npGenreEl.textContent = 'NO GAME PAK';
    npHintEl.textContent = '点击右侧展示架任意卡带插入，或拨动电源体验无卡开机彩蛋';
  }
}

// ==================== POWER & BOOT SEQUENCE ====================

function destroyActiveGame() {
  if (activeGame) {
    activeGame.destroy?.();
    activeGame = null;
  }
  audio.stopMusic();
}

function powerOnConsole(playSnap = true) {
  if (swappingCart) return;
  poweredOn = true;
  unitEl.classList.add('powered-on');
  lcd.setPower(true);
  if (playSnap) audio.playPowerSwitch(true);

  sysPhase = 'booting';
  bootTimer = 0;
  bootChimePlayed = false;
  destroyActiveGame();
}

function powerOffConsole(playSnap = true) {
  poweredOn = false;
  unitEl.classList.remove('powered-on');
  destroyActiveGame();
  lcd.setPower(false);
  sysPhase = 'off';
  if (playSnap) audio.playPowerSwitch(false);
}

function togglePower() {
  if (swappingCart) return;
  audio.ensureContext();
  haptic(14);
  if (poweredOn) {
    powerOffConsole(true);
    showToast('电源已关闭 (OFF)');
  } else {
    powerOnConsole(true);
    showToast('电源已开启 (ON)');
  }
}

function launchInsertedCartridge() {
  if (!insertedCart) {
    sysPhase = 'nocart';
    return;
  }
  const factory = GAME_FACTORIES[insertedCart.id];
  const cartRef = insertedCart;
  activeGame = factory({
    lcd,
    audio,
    getHighScore: () => getHighScore(cartRef),
    onScore: newScore => {
      const hi = saveHighScore(cartRef, newScore);
      const badge = hiScoreElements.get(cartRef.id);
      if (badge) badge.textContent = `HI:${hi}`;
      return hi;
    }
  });
  activeGame.init();
  sysPhase = 'running';
}

// ==================== PHYSICAL CARTRIDGE SWAP CHOREOGRAPHY ====================

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function animateFlyingPak(sourcePakEl, fromRect, toRect, rotateDeg = 0) {
  const clone = sourcePakEl.cloneNode(true);
  // Copy canvas bitmap onto cloned canvas!
  const srcCanvas = sourcePakEl.querySelector('canvas');
  const dstCanvas = clone.querySelector('canvas');
  if (srcCanvas && dstCanvas) {
    dstCanvas.width = srcCanvas.width;
    dstCanvas.height = srcCanvas.height;
    dstCanvas.getContext('2d').drawImage(srcCanvas, 0, 0);
  }
  clone.classList.add('flying-pak-clone');
  clone.style.width = `${fromRect.width}px`;
  clone.style.left = `${fromRect.left}px`;
  clone.style.top = `${fromRect.top}px`;
  clone.style.opacity = '1';
  clone.style.transform = 'scale(1) rotate(0deg)';
  document.body.appendChild(clone);

  // Force layout before transition
  clone.getBoundingClientRect();
  clone.style.left = `${toRect.left}px`;
  clone.style.top = `${toRect.top}px`;
  clone.style.transform = `scale(${toRect.scale ?? 1}) rotate(${rotateDeg}deg)`;

  await wait(360);
  clone.remove();
}

async function ejectCurrentCartridge() {
  if (!insertedCart || swappingCart) return;
  swappingCart = true;
  audio.ensureContext();
  haptic(16);

  if (poweredOn) {
    powerOffConsole(true);
    await wait(160);
  }

  const oldCart = insertedCart;
  const well = wellElements.get(oldCart.id);
  const pakEl = well?.querySelector('.game-pak');
  const slotRect = insertedSlotEl.getBoundingClientRect();

  audio.playCartEject();
  insertedCartEl.classList.add('ejecting');
  await wait(180);

  insertedCart = null;
  insertedCartEl.classList.remove('ejecting');
  syncNowPlayingCard();

  if (pakEl && well.offsetParent !== null) {
    const targetRect = pakEl.getBoundingClientRect();
    await animateFlyingPak(
      pakEl,
      {
        left: slotRect.left + 12,
        top: slotRect.top - 52,
        width: targetRect.width,
        scale: 0.96
      },
      {
        left: targetRect.left,
        top: targetRect.top,
        width: targetRect.width,
        scale: 1
      },
      0
    );
  }

  swappingCart = false;
  showToast(`已拔出卡带：《${oldCart.cnTitle}》`);
}

async function swapToCartridge(targetCart) {
  if (swappingCart) return;
  if (insertedCart && insertedCart.id === targetCart.id) {
    // Already slotted: if OFF, turn ON; if ON, notify user!
    if (!poweredOn) {
      powerOnConsole(true);
      showToast(`开机运行：《${targetCart.cnTitle}》`);
    } else {
      showToast(`《${targetCart.cnTitle}》已在卡槽中`);
    }
    if (window.innerWidth <= 900) rackPanelEl.classList.add('mobile-collapsed');
    return;
  }

  swappingCart = true;
  haptic(18);

  // Collapse mobile drawer first so user sees the physical top-slot animation!
  if (window.innerWidth <= 900) {
    rackPanelEl.classList.add('mobile-collapsed');
  }

  // Step 1: Safety Interlock — turn power switch OFF before pulling cartridge
  if (poweredOn) {
    powerOffConsole(true);
    await wait(190);
  }

  // Step 2: Eject existing cartridge if present
  if (insertedCart) {
    const oldWell = wellElements.get(insertedCart.id);
    const oldPakEl = oldWell?.querySelector('.game-pak');
    const slotRect = insertedSlotEl.getBoundingClientRect();

    audio.playCartEject();
    insertedCartEl.classList.add('ejecting');
    await wait(190);

    insertedCart = null;
    insertedCartEl.classList.remove('ejecting');
    syncNowPlayingCard();

    if (oldPakEl && oldWell.offsetParent !== null) {
      const dst = oldPakEl.getBoundingClientRect();
      await animateFlyingPak(
        oldPakEl,
        { left: slotRect.left + 12, top: slotRect.top - 54, width: dst.width, scale: 0.94 },
        { left: dst.left, top: dst.top, width: dst.width, scale: 1 },
        0
      );
    }
  }

  // Step 3: Fly new cartridge from Rack to above GB·BOY top slot
  const newWell = wellElements.get(targetCart.id);
  const newPakEl = newWell?.querySelector('.game-pak');
  const slotRect = insertedSlotEl.getBoundingClientRect();

  if (newPakEl && newWell.offsetParent !== null) {
    const src = newPakEl.getBoundingClientRect();
    await animateFlyingPak(
      newPakEl,
      { left: src.left, top: src.top, width: src.width, scale: 1 },
      { left: slotRect.left + 10, top: slotRect.top - 48, width: src.width, scale: 0.98 },
      -1.5
    );
  }

  // Step 4: Plunge into top connector with physical handheld recoil!
  insertedCart = targetCart;
  syncNowPlayingCard();
  insertedCartEl.classList.remove('inserting');
  void insertedCartEl.offsetWidth;
  insertedCartEl.classList.add('inserting');

  audio.playCartInsert();
  unitEl.classList.remove('cart-recoil');
  void unitEl.offsetWidth;
  unitEl.classList.add('cart-recoil');
  haptic(26);

  await wait(320);
  insertedCartEl.classList.remove('inserting');
  swappingCart = false;

  // Step 5: Flick Power ON & trigger classic GB·BOY scrolling logo boot!
  powerOnConsole(true);
  showToast(`已插入《${targetCart.cnTitle}》· 正在开机`);
}

// ==================== CONTROLS: D-PAD, A/B, META, KEYBOARD ====================

function updateControlVisuals() {
  const up = keyHeld.up || ptrHeld.up;
  const down = keyHeld.down || ptrHeld.down;
  const left = keyHeld.left || ptrHeld.left;
  const right = keyHeld.right || ptrHeld.right;

  const rx = (up ? 13 : 0) + (down ? -13 : 0);
  const ry = (left ? -13 : 0) + (right ? 13 : 0);
  const tz = up || down || left || right ? -1.5 : 0;
  dpadCrossEl.style.transform = `translateZ(${tz}px) rotateX(${rx}deg) rotateY(${ry}deg)`;

  btnA.classList.toggle('pressed', Boolean(keyHeld.a || ptrHeld.a));
  btnB.classList.toggle('pressed', Boolean(keyHeld.b || ptrHeld.b));
  btnStart.classList.toggle('pressed', Boolean(keyHeld.start || ptrHeld.start));
  btnSelect.classList.toggle('pressed', Boolean(keyHeld.select || ptrHeld.select));
}

// D-Pad Pointer / Touch Tracking (Supports sliding across directions & diagonals!)
const activeDpadPointers = new Map();

function recomputeDpadFromPointers() {
  const prevDirs = { up: ptrHeld.up, down: ptrHeld.down, left: ptrHeld.left, right: ptrHeld.right };
  ptrHeld.up = ptrHeld.down = ptrHeld.left = ptrHeld.right = false;

  const rect = dpadWellEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  for (const pt of activeDpadPointers.values()) {
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 8) continue;
    const ang = Math.atan2(dy, dx); // -PI .. PI
    // Allow clean cardinals + 8-way diagonal overlap sectors
    if (ang > -2.55 && ang < -0.59) ptrHeld.up = true;
    if (ang > 0.59 && ang < 2.55) ptrHeld.down = true;
    if (Math.abs(ang) > 1.96) ptrHeld.left = true;
    if (Math.abs(ang) < 1.18) ptrHeld.right = true;
  }

  let newlyPressed = false;
  for (const d of ['up', 'down', 'left', 'right']) {
    if (ptrHeld[d] && !prevDirs[d]) {
      latchedPress[d] = true;
      newlyPressed = true;
    }
  }
  if (newlyPressed) {
    audio.playButtonDown('dpad');
    haptic(8);
  }
  updateControlVisuals();
}

dpadWellEl.addEventListener('pointerdown', e => {
  e.preventDefault();
  audio.ensureContext();
  dpadWellEl.setPointerCapture(e.pointerId);
  activeDpadPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  recomputeDpadFromPointers();
});

dpadWellEl.addEventListener('pointermove', e => {
  if (!activeDpadPointers.has(e.pointerId)) return;
  activeDpadPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  recomputeDpadFromPointers();
});

const endDpadPointer = e => {
  if (!activeDpadPointers.has(e.pointerId)) return;
  activeDpadPointers.delete(e.pointerId);
  recomputeDpadFromPointers();
  audio.playButtonUp('dpad');
};
dpadWellEl.addEventListener('pointerup', endDpadPointer);
dpadWellEl.addEventListener('pointercancel', endDpadPointer);

// B & A Cluster Multi-Touch & Thumb Slide Support
const activeAbPointers = new Map();

function recomputeAbFromPointers() {
  const oldA = ptrHeld.a;
  const oldB = ptrHeld.b;
  ptrHeld.a = false;
  ptrHeld.b = false;

  const rectA = btnA.getBoundingClientRect();
  const rectB = btnB.getBoundingClientRect();
  const pad = 10;

  for (const pt of activeAbPointers.values()) {
    if (
      pt.x >= rectA.left - pad && pt.x <= rectA.right + pad &&
      pt.y >= rectA.top - pad && pt.y <= rectA.bottom + pad
    ) {
      ptrHeld.a = true;
    }
    if (
      pt.x >= rectB.left - pad && pt.x <= rectB.right + pad &&
      pt.y >= rectB.top - pad && pt.y <= rectB.bottom + pad
    ) {
      ptrHeld.b = true;
    }
  }

  if (ptrHeld.a && !oldA) latchedPress.a = true;
  if (ptrHeld.b && !oldB) latchedPress.b = true;
  if ((ptrHeld.a && !oldA) || (ptrHeld.b && !oldB)) {
    audio.playButtonDown('ab');
    haptic(10);
  }
  if ((!ptrHeld.a && oldA) || (!ptrHeld.b && oldB)) {
    audio.playButtonUp('ab');
  }
  updateControlVisuals();
}

abClusterEl.addEventListener('pointerdown', e => {
  e.preventDefault();
  audio.ensureContext();
  abClusterEl.setPointerCapture(e.pointerId);
  activeAbPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  recomputeAbFromPointers();
});
abClusterEl.addEventListener('pointermove', e => {
  if (!activeAbPointers.has(e.pointerId)) return;
  activeAbPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  recomputeAbFromPointers();
});
const endAbPointer = e => {
  if (!activeAbPointers.has(e.pointerId)) return;
  activeAbPointers.delete(e.pointerId);
  recomputeAbFromPointers();
};
abClusterEl.addEventListener('pointerup', endAbPointer);
abClusterEl.addEventListener('pointercancel', endAbPointer);

// SELECT & START Silicone Buttons
function bindMetaButton(el, key) {
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    audio.ensureContext();
    el.setPointerCapture(e.pointerId);
    ptrHeld[key] = true;
    latchedPress[key] = true;
    audio.playButtonDown('start');
    haptic(12);
    updateControlVisuals();
  });
  const release = () => {
    if (!ptrHeld[key]) return;
    ptrHeld[key] = false;
    audio.playButtonUp('start');
    updateControlVisuals();
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
}
bindMetaButton(btnStart, 'start');
bindMetaButton(btnSelect, 'select');

// Keyboard Controls
const KEY_MAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  KeyJ: 'a', KeyX: 'a', Space: 'a',
  KeyK: 'b', KeyZ: 'b',
  Enter: 'start',
  ShiftLeft: 'select', ShiftRight: 'select', Backspace: 'select'
};

window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  audio.ensureContext();

  if (e.code === 'KeyP' && !e.repeat) {
    e.preventDefault();
    togglePower();
    return;
  }
  if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code) && !e.repeat) {
    const idx = Number(e.code.slice(-1)) - 1;
    if (CARTRIDGES[idx]) swapToCartridge(CARTRIDGES[idx]);
    return;
  }

  const mapped = KEY_MAP[e.code];
  if (mapped) {
    e.preventDefault();
    if (!keyHeld[mapped]) {
      keyHeld[mapped] = true;
      latchedPress[mapped] = true;
      audio.playButtonDown(mapped === 'start' || mapped === 'select' ? 'start' : mapped === 'a' || mapped === 'b' ? 'ab' : 'dpad');
      updateControlVisuals();
    }
  }
});

window.addEventListener('keyup', e => {
  const mapped = KEY_MAP[e.code];
  if (mapped && keyHeld[mapped]) {
    e.preventDefault();
    keyHeld[mapped] = false;
    audio.playButtonUp(mapped === 'start' || mapped === 'select' ? 'start' : 'ab');
    updateControlVisuals();
  }
});

window.addEventListener('blur', () => {
  BUTTON_KEYS.forEach(k => { keyHeld[k] = false; ptrHeld[k] = false; });
  updateControlVisuals();
});

// ==================== SHELL SKINS, LCD MODES & SIDE WHEELS ====================

const SHORT_LCD_NAMES = ['豌豆绿', '炫彩背光', '冷银黑白', '琥珀夜光'];

function applyLcdMode(idx) {
  const mode = lcd.setModeByIndex(idx);
  unitEl.classList.toggle('backlit-active', mode.backlit);
  lcdModeBtn.textContent = `屏幕：${mode.name}`;
  lcdSlider.value = String(lcd.modeIndex);
  lcdShortReadout.textContent = SHORT_LCD_NAMES[lcd.modeIndex];
  audio.playWheelTick();
  showToast(`屏幕切换：${mode.name}`);
}

document.querySelectorAll('.swatch-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    audio.ensureContext();
    audio.playWheelTick();
    document.querySelectorAll('.swatch-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const skin = btn.dataset.shell;
    unitEl.dataset.shell = skin;
    showToast(`机身换壳：${btn.title}`);
  });
});

lcdModeBtn.addEventListener('click', () => {
  audio.ensureContext();
  applyLcdMode(lcd.modeIndex + 1);
});

lcdSlider.addEventListener('input', () => {
  audio.ensureContext();
  applyLcdMode(Number(lcdSlider.value));
});

wheelLeftEl.addEventListener('click', () => {
  audio.ensureContext();
  applyLcdMode(lcd.modeIndex + 1);
});
wheelLeftEl.addEventListener('wheel', e => {
  e.preventDefault();
  audio.ensureContext();
  applyLcdMode(lcd.modeIndex + (e.deltaY > 0 ? 1 : -1));
}, { passive: false });

function updateVolumeUI(volPct) {
  const clamped = Math.max(0, Math.min(100, Math.round(volPct)));
  audio.setVolume(clamped / 100);
  volSlider.value = String(clamped);
  volReadout.textContent = audio.muted ? '静音' : `${clamped}%`;
  muteBtn.textContent = audio.muted || clamped === 0 ? '🔇 已静音' : '🔊 音效开启';
}

volSlider.addEventListener('input', () => {
  audio.ensureContext();
  if (audio.muted) audio.toggleMute();
  updateVolumeUI(Number(volSlider.value));
});

muteBtn.addEventListener('click', () => {
  audio.ensureContext();
  audio.toggleMute();
  audio.playWheelTick();
  updateVolumeUI(Math.round(audio.volume * 100));
});

wheelRightEl.addEventListener('click', () => {
  audio.ensureContext();
  const next = (Math.round(audio.volume * 100) + 20) % 120;
  if (audio.muted) audio.toggleMute();
  audio.playWheelTick();
  updateVolumeUI(next > 100 ? 20 : next);
  showToast(`音量调节：${Math.round(audio.volume * 100)}%`);
});

wheelRightEl.addEventListener('wheel', e => {
  e.preventDefault();
  audio.ensureContext();
  if (audio.muted) audio.toggleMute();
  const next = Math.round(audio.volume * 100) + (e.deltaY < 0 ? 8 : -8);
  audio.playWheelTick();
  updateVolumeUI(next);
}, { passive: false });

// Power Switch & Eject Triggers
powerSwitchEl.addEventListener('click', togglePower);
offOnLabelEl.addEventListener('click', togglePower);
insertedSlotEl.addEventListener('click', ejectCurrentCartridge);
ejectBtnEl.addEventListener('click', ejectCurrentCartridge);

mobileRackBtn.addEventListener('click', () => {
  rackPanelEl.classList.toggle('mobile-collapsed');
  if (!rackPanelEl.classList.contains('mobile-collapsed')) {
    rackPanelEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});

// ==================== CLASSIC DMG BOOT SCREEN & MAIN 60FPS LOOP ====================

function renderBootSequence(dt) {
  bootTimer += dt;
  lcd.clear(0, 0);

  // Logo drops from y = -14 down to y = 58 over 0.95s
  const dropProgress = Math.min(1, bootTimer / 0.92);
  const logoY = Math.round(-14 + dropProgress * 72);

  if (insertedCart) {
    lcd.drawText('GB·BOY', 74, logoY, 3, { align: 'center', scale: 2, layer: 1 });
    lcd.drawText('®', 120, logoY + 1, 3, { layer: 2 });
    if (dropProgress >= 1) {
      if (!bootChimePlayed) {
        bootChimePlayed = true;
        audio.playBootChime();
      }
      lcd.drawText(insertedCart.code, 80, logoY + 22, 2, { align: 'center', size: '3x5' });
    }
    if (bootTimer >= 1.65) {
      launchInsertedCartridge();
    }
  } else {
    // Authentic DMG-01 No-Cartridge Corrupted Block Easter Egg!
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 68; c++) {
        if (((r + c) & 1) === 0 || c % 5 !== 0) {
          lcd.pset(42 + c, logoY + r, 3, 2);
        }
      }
    }
    lcd.drawText('®', 115, logoY + 2, 3, { layer: 2 });
    if (dropProgress >= 1 && !bootChimePlayed) {
      bootChimePlayed = true;
      audio.playBootCorrupt();
    }
    if (bootTimer >= 1.25) {
      lcd.drawText('NO GAME PAK', 80, 92, 3, { align: 'center', size: '3x5', layer: 2 });
      lcd.drawText('INSERT CARTRIDGE', 80, 102, 2, { align: 'center', size: '3x5' });
    }
  }
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  const held = {};
  const pressed = {};
  for (const k of BUTTON_KEYS) {
    const h = Boolean(keyHeld[k] || ptrHeld[k]);
    held[k] = h || latchedPress[k];
    pressed[k] = Boolean((h && !prevHeld[k]) || latchedPress[k]);
    prevHeld[k] = h;
    latchedPress[k] = false;
  }

  if (poweredOn) {
    if (sysPhase === 'booting' || sysPhase === 'nocart') {
      renderBootSequence(dt);
    } else if (sysPhase === 'running' && activeGame) {
      activeGame.update(dt, { held, pressed });
      activeGame.render(lcd);
    }
  }

  lcd.present();
  requestAnimationFrame(frame);
}

// Initialize Rack & Boot Handheld!
buildCartridgeRack();
if (window.innerWidth <= 900) {
  rackPanelEl.classList.add('mobile-collapsed');
}
lcd.setPower(true);
requestAnimationFrame(frame);
