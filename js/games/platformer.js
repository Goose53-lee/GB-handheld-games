// PIXEL LAND — 160x144 Side-Scrolling Action Platformer
// Variable jump height, coyote time, [?] item blocks, coins, slimes & flyer bats,
// moving sky bridges, and end-of-stage Flagpole & Castle fanfare!

const TILE = 8;

const HERO_STAND = [
  '..33333..',
  '.3222223.',
  '.303003..',
  '.3000003.',
  '..31113..',
  '.3211123.',
  '.3311133.',
  '..33.33..'
];

const HERO_RUN = [
  '..33333..',
  '.3222223.',
  '.303003..',
  '.3000003.',
  '.321113..',
  '33111123.',
  '..33.333.',
  '.33....3.'
];

const SLIME_A = [
  '..3333..',
  '.322223.',
  '32302303',
  '32222223',
  '33222233',
  '.33..33.'
];

const BAT_A = [
  '3..33..3',
  '33322333',
  '.320023.',
  '..3333..'
];

export function createPlatformerGame(sys) {
  let state = 'title'; // 'title' | 'play' | 'clear' | 'paused' | 'gameover'
  let score = 0;
  let coins = 0;
  let topScore = sys.getHighScore();
  let world = 1;
  let stageIdx = 0;
  let tick = 0;

  let mapW = 140;
  let grid = []; // 18 rows x mapW cols: 0 empty, 1 ground, 2 brick, 3 [?], 4 used block, 5 pipeL, 6 pipeR, 7 spike
  let entities = [];
  let popups = [];
  let flagX = 0;
  let flagY = 32;
  let camX = 0;
  let clearTimer = 0;

  let hero = null;

  function buildStage(idx) {
    mapW = 150;
    grid = Array.from({ length: 18 }, () => new Uint8Array(mapW));
    entities = [];
    popups = [];

    const setRect = (c0, r0, cw, rh, t) => {
      for (let r = r0; r < r0 + rh; r++) {
        for (let c = c0; c < c0 + cw; c++) {
          if (r >= 0 && r < 18 && c >= 0 && c < mapW) grid[r][c] = t;
        }
      }
    };

    // Base ground (rows 16..17)
    setRect(0, 16, mapW, 2, 1);

    const variant = idx % 3;
    if (variant === 0) {
      // Stage X-1: Sunny Overworld Meadows & Pipes
      setRect(26, 16, 3, 2, 0); // pit 1
      setRect(62, 16, 4, 2, 0); // pit 2
      setRect(102, 16, 3, 2, 0); // pit 3

      // [?] blocks & brick formations
      grid[12][14] = 3;
      setRect(18, 12, 5, 1, 2);
      grid[12][19] = 3;
      grid[12][21] = 3;
      grid[8][20] = 3;

      // Pipes
      const addPipe = (col, h) => {
        for (let r = 16 - h; r < 16; r++) {
          grid[r][col] = 5;
          grid[r][col + 1] = 6;
        }
      };
      addPipe(33, 2);
      addPipe(46, 3);
      addPipe(82, 3);

      // Elevated platforms & coins
      setRect(52, 11, 6, 1, 2);
      grid[11][55] = 3;
      setRect(69, 12, 5, 1, 2);
      setRect(75, 9, 5, 1, 2);
      grid[9][77] = 3;

      // Staircase to Flagpole
      for (let s = 0; s < 5; s++) {
        setRect(118 + s, 15 - s, 5 - s, 1, 2);
      }

      // Coins & Enemies
      [[15, 9], [16, 9], [27, 12], [53, 9], [54, 9], [76, 7], [78, 7], [92, 13], [94, 13]].forEach(([c, r]) => {
        entities.push({ type: 'coin', x: c * TILE + 1, y: r * TILE + 1 });
      });
      [22, 40, 56, 73, 90, 96, 112].forEach(c => {
        entities.push({ type: 'slime', x: c * TILE, y: 15 * TILE + 2, vx: -22 });
      });
      [64, 104].forEach(c => {
        entities.push({ type: 'bat', x: c * TILE, y: 9 * TILE, baseY: 9 * TILE, vx: -18, ph: c });
      });
    } else if (variant === 1) {
      // Stage X-2: Sky Athletic Bridges
      setRect(18, 16, 98, 2, 0); // Huge sky canyon with islands!
      setRect(22, 14, 8, 2, 1);
      setRect(34, 12, 7, 1, 2);
      grid[12][37] = 3;
      setRect(45, 10, 7, 1, 2);
      setRect(56, 13, 9, 3, 1);
      grid[9][60] = 3;
      setRect(69, 11, 7, 1, 2);
      setRect(80, 9, 7, 1, 2);
      grid[9][83] = 3;
      setRect(91, 12, 8, 1, 2);
      setRect(103, 14, 10, 2, 1);

      for (let s = 0; s < 5; s++) setRect(120 + s, 15 - s, 5 - s, 1, 2);

      [[24, 11], [26, 11], [36, 9], [47, 7], [49, 7], [71, 8], [73, 8], [93, 9], [95, 9]].forEach(([c, r]) => {
        entities.push({ type: 'coin', x: c * TILE + 1, y: r * TILE + 1 });
      });
      [26, 61, 95, 108].forEach(c => {
        entities.push({ type: 'slime', x: c * TILE, y: 8 * TILE, vx: -20 });
      });
      [42, 67, 88, 100].forEach(c => {
        entities.push({ type: 'bat', x: c * TILE, y: 8 * TILE, baseY: 8 * TILE, vx: -22, ph: c });
      });
    } else {
      // Stage X-3: Fortress Gauntlet
      setRect(0, 2, mapW - 24, 1, 2); // Fortress ceiling bricks
      setRect(28, 15, 3, 1, 7); // Spikes
      setRect(58, 15, 3, 1, 7);
      setRect(88, 15, 3, 1, 7);
      setRect(26, 12, 7, 1, 2);
      grid[12][29] = 3;
      setRect(44, 11, 6, 1, 2);
      setRect(56, 12, 7, 1, 2);
      grid[12][59] = 3;
      setRect(72, 10, 8, 1, 2);
      setRect(86, 12, 7, 1, 2);
      grid[12][89] = 3;

      for (let s = 0; s < 6; s++) setRect(118 + s, 15 - s, 6 - s, 1, 2);

      [[28, 9], [30, 9], [46, 8], [58, 9], [60, 9], [75, 7], [88, 9]].forEach(([c, r]) => {
        entities.push({ type: 'coin', x: c * TILE + 1, y: r * TILE + 1 });
      });
      [20, 38, 50, 68, 80, 102, 110].forEach(c => {
        entities.push({ type: 'slime', x: c * TILE, y: 15 * TILE + 2, vx: -26 });
      });
      [52, 95].forEach(c => {
        entities.push({ type: 'bat', x: c * TILE, y: 7 * TILE, baseY: 7 * TILE, vx: -25, ph: c });
      });
    }

    flagX = 132 * TILE;
    flagY = 5 * TILE;
    camX = 0;

    hero = {
      x: 24,
      y: 14 * TILE,
      vx: 0,
      vy: 0,
      w: 7,
      h: 8,
      onGround: false,
      coyote: 0,
      facing: 1,
      hp: hero ? hero.hp : 3,
      invuln: 0.5,
      stompChain: 0
    };
  }

  function addScore(pts, px, py) {
    score += pts;
    if (score > topScore) topScore = sys.onScore(score);
    if (px !== undefined) {
      popups.push({ text: String(pts), x: px, y: py, life: 0.65 });
    }
  }

  function isSolid(col, row) {
    if (col < 0 || col >= mapW) return true;
    if (row < 0 || row >= 18) return false;
    const t = grid[row][col];
    return t >= 1 && t <= 6;
  }

  function bumpTile(col, row) {
    if (row < 0 || row >= 18 || col < 0 || col >= mapW) return;
    const t = grid[row][col];
    if (t === 3) {
      grid[row][col] = 4; // Used block
      if (hero.hp < 3 && Math.random() < 0.35) {
        entities.push({ type: 'heart', x: col * TILE, y: (row - 1) * TILE, vy: -50 });
        sys.audio.playSFX('powerup');
      } else {
        coins++;
        sys.audio.playSFX('coin');
        addScore(200, col * TILE, (row - 1) * TILE);
      }
    } else if (t === 2) {
      sys.audio.playSFX('lock');
    }
  }

  function startNewGame() {
    score = 0;
    coins = 0;
    world = 1;
    stageIdx = 0;
    hero = null;
    buildStage(0);
    state = 'play';
    sys.audio.startMusic('platformer');
  }

  function hurtHero() {
    if (hero.invuln > 0) return;
    hero.hp--;
    hero.invuln = 1.6;
    hero.vy = -115;
    if (hero.hp <= 0) {
      state = 'gameover';
      sys.audio.stopMusic();
      sys.audio.playSFX('gameover');
    } else {
      sys.audio.playSFX('hurt');
    }
  }

  return {
    init() {
      state = 'title';
      topScore = sys.getHighScore();
      buildStage(0);
    },

    update(dt, input) {
      tick += dt;

      if (state === 'title') {
        if (input.pressed.start || input.pressed.a) startNewGame();
        return;
      }

      if (state === 'gameover') {
        if (input.pressed.start || input.pressed.a) startNewGame();
        if (input.pressed.select) state = 'title';
        return;
      }

      if (state === 'clear') {
        clearTimer -= dt;
        if (flagY < 14 * TILE) flagY += 48 * dt;
        if (hero.y < 15 * TILE) hero.y += 52 * dt;
        else if (hero.x < flagX + 42) hero.x += 34 * dt;

        if (clearTimer <= 0) {
          stageIdx++;
          world = Math.floor(stageIdx / 3) + 1;
          buildStage(stageIdx);
          state = 'play';
          sys.audio.startMusic('platformer');
        }
        return;
      }

      if (input.pressed.start) {
        if (state === 'play') {
          state = 'paused';
          sys.audio.stopMusic();
          sys.audio.playSFX('pause');
        } else {
          state = 'play';
          sys.audio.playSFX('pause');
          sys.audio.startMusic('platformer');
        }
        return;
      }
      if (state === 'paused') return;

      if (hero.invuln > 0) hero.invuln -= dt;

      // Horizontal run + dash
      const maxSpd = input.held.b ? 96 : 68;
      const accel = hero.onGround ? 460 : 300;
      if (input.held.left) {
        hero.vx = Math.max(-maxSpd, hero.vx - accel * dt);
        hero.facing = -1;
      } else if (input.held.right) {
        hero.vx = Math.min(maxSpd, hero.vx + accel * dt);
        hero.facing = 1;
      } else {
        const drag = hero.onGround ? 520 : 180;
        if (Math.abs(hero.vx) <= drag * dt) hero.vx = 0;
        else hero.vx -= Math.sign(hero.vx) * drag * dt;
      }

      // Coyote time & Variable-height Jump
      if (hero.onGround) {
        hero.coyote = 0.09;
        hero.stompChain = 0;
      } else {
        hero.coyote -= dt;
      }

      if (input.pressed.a && hero.coyote > 0) {
        hero.vy = -196;
        hero.onGround = false;
        hero.coyote = 0;
        sys.audio.playSFX('jump');
      }
      if (!input.held.a && hero.vy < -75) {
        hero.vy *= 0.62; // Short hop when releasing A early!
      }

      // Gravity
      hero.vy = Math.min(220, hero.vy + 460 * dt);

      // Move X & Resolve Tile Collisions
      hero.x += hero.vx * dt;
      if (hero.x < camX + 2) {
        hero.x = camX + 2;
        hero.vx = 0;
      }
      const rTop = Math.floor(hero.y / TILE);
      const rBot = Math.floor((hero.y + hero.h - 1) / TILE);
      if (hero.vx > 0) {
        const cRight = Math.floor((hero.x + hero.w) / TILE);
        if (isSolid(cRight, rTop) || isSolid(cRight, rBot)) {
          hero.x = cRight * TILE - hero.w - 0.01;
          hero.vx = 0;
        }
      } else if (hero.vx < 0) {
        const cLeft = Math.floor(hero.x / TILE);
        if (isSolid(cLeft, rTop) || isSolid(cLeft, rBot)) {
          hero.x = (cLeft + 1) * TILE + 0.01;
          hero.vx = 0;
        }
      }

      // Move Y & Resolve Tile Collisions
      hero.y += hero.vy * dt;
      hero.onGround = false;
      const cL = Math.floor((hero.x + 1) / TILE);
      const cR = Math.floor((hero.x + hero.w - 1) / TILE);
      if (hero.vy > 0) {
        const rB = Math.floor((hero.y + hero.h) / TILE);
        if (isSolid(cL, rB) || isSolid(cR, rB)) {
          hero.y = rB * TILE - hero.h;
          hero.vy = 0;
          hero.onGround = true;
        }
      } else if (hero.vy < 0) {
        const rT = Math.floor(hero.y / TILE);
        if (isSolid(cL, rT) || isSolid(cR, rT)) {
          if (isSolid(cL, rT)) bumpTile(cL, rT);
          else bumpTile(cR, rT);
          hero.y = (rT + 1) * TILE;
          hero.vy = 10;
        }
      }

      // Check Spikes & Pit Fall
      const midC = Math.floor((hero.x + 3) / TILE);
      const footR = Math.floor((hero.y + hero.h - 1) / TILE);
      if (footR >= 0 && footR < 18 && grid[footR][midC] === 7) {
        hurtHero();
      }
      if (hero.y > 152) {
        hero.hp--;
        if (hero.hp <= 0) {
          state = 'gameover';
          sys.audio.stopMusic();
          sys.audio.playSFX('gameover');
        } else {
          sys.audio.playSFX('hurt');
          hero.x = Math.max(16, camX + 16);
          hero.y = 4 * TILE;
          hero.vx = 0;
          hero.vy = 0;
          hero.invuln = 1.6;
        }
        return;
      }

      // Camera smooth follow forward
      const targetCam = hero.x - 56;
      if (targetCam > camX) {
        camX = Math.min(mapW * TILE - 160, targetCam);
      }

      // Flagpole Goal Check!
      if (hero.x + hero.w >= flagX && state === 'play') {
        state = 'clear';
        clearTimer = 2.4;
        hero.x = flagX - 3;
        hero.vx = 0;
        sys.audio.stopMusic();
        sys.audio.playSFX('stageclear');
        const bonus = Math.max(200, Math.round((130 - hero.y) * 10));
        addScore(bonus, hero.x, hero.y - 8);
        return;
      }

      // Entities (Coins, Hearts, Slimes, Bats)
      for (const e of entities) {
        if (e.dead || Math.abs(e.x - hero.x) > 130) continue;

        if (e.type === 'slime') {
          e.vy = Math.min(180, (e.vy || 0) + 380 * dt);
          e.x += e.vx * dt;
          const ec = Math.floor((e.x + (e.vx > 0 ? 7 : 0)) / TILE);
          const er = Math.floor((e.y + 3) / TILE);
          if (isSolid(ec, er)) e.vx = -e.vx;

          e.y += e.vy * dt;
          const gr = Math.floor((e.y + 6) / TILE);
          const gc = Math.floor((e.x + 3) / TILE);
          if (isSolid(gc, gr)) {
            e.y = gr * TILE - 6;
            e.vy = 0;
          }
        } else if (e.type === 'bat') {
          e.ph += dt * 3.5;
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.ph) * 12;
        } else if (e.type === 'heart') {
          e.vy = Math.min(120, e.vy + 260 * dt);
          e.y += e.vy * dt;
          const gr = Math.floor((e.y + 7) / TILE);
          const gc = Math.floor((e.x + 3) / TILE);
          if (isSolid(gc, gr)) {
            e.y = gr * TILE - 7;
            e.vy = 0;
          }
        }

        // Overlap with Hero
        const ew = e.type === 'coin' ? 6 : 8;
        const eh = e.type === 'bat' ? 5 : 6;
        if (
          hero.x + hero.w > e.x &&
          hero.x < e.x + ew &&
          hero.y + hero.h > e.y &&
          hero.y < e.y + eh
        ) {
          if (e.type === 'coin') {
            e.dead = true;
            coins++;
            sys.audio.playSFX('coin');
            addScore(100);
          } else if (e.type === 'heart') {
            e.dead = true;
            hero.hp = Math.min(4, hero.hp + 1);
            sys.audio.playSFX('powerup');
            addScore(500, e.x, e.y);
          } else {
            // Enemy: Stomp if falling from above!
            if (hero.vy > 0 && hero.y + hero.h - hero.vy * dt <= e.y + 4) {
              e.dead = true;
              hero.stompChain++;
              hero.vy = input.held.a ? -185 : -125;
              sys.audio.playSFX('stomp');
              addScore(100 * Math.min(8, 1 << (hero.stompChain - 1)), e.x, e.y - 4);
            } else {
              hurtHero();
            }
          }
        }
      }
      entities = entities.filter(e => !e.dead && e.y < 156);

      for (const p of popups) {
        p.y -= 18 * dt;
        p.life -= dt;
      }
      popups = popups.filter(p => p.life > 0);
    },

    render(lcd) {
      lcd.clear(0, 0);

      if (state === 'title') {
        // Clouds & Hills
        lcd.strokeRect(4, 4, 152, 136, 3, 0);
        lcd.fillRect(14, 16, 132, 26, 3, 1);
        lcd.strokeRect(16, 18, 128, 22, 0, 1);
        lcd.drawText('PIXEL LAND', 80, 22, 0, { align: 'center', scale: 2, layer: 1 });
        lcd.drawText('SUPER POCKET QUEST', 80, 46, 2, { align: 'center', size: '3x5' });

        // Mini diorama ground + pipe + running hero
        lcd.fillRect(10, 98, 140, 8, 3, 0);
        lcd.fillRect(10, 99, 140, 2, 1, 0);
        lcd.fillRect(112, 82, 14, 16, 2, 1);
        lcd.strokeRect(110, 80, 18, 5, 3, 1);
        lcd.drawSprite(48, 90, Math.floor(tick * 8) % 2 === 0 ? HERO_STAND : HERO_RUN, 1);
        lcd.drawSprite(84, 92, SLIME_A, 2);

        lcd.drawText(`TOP:${String(topScore).padStart(6, '0')}`, 80, 112, 2, { align: 'center', size: '3x5' });
        if (Math.floor(tick * 2.5) % 2 === 0) {
          lcd.drawText('PRESS START', 80, 124, 3, { align: 'center', layer: 2 });
        }
        return;
      }

      const cx = Math.round(camX);

      // Parallax background clouds & hills
      for (let i = 0; i < 6; i++) {
        const cloudX = ((i * 68 - Math.floor(cx * 0.25)) % 220 + 220) % 220 - 24;
        const cloudY = 20 + (i % 2) * 12;
        lcd.fillRect(cloudX + 3, cloudY, 14, 5, 1, 0);
        lcd.fillRect(cloudX, cloudY + 2, 20, 4, 1, 0);
      }

      // Draw Visible Map Tiles
      const cStart = Math.max(0, Math.floor(cx / TILE));
      const cEnd = Math.min(mapW - 1, Math.ceil((cx + 160) / TILE));
      for (let r = 1; r < 18; r++) {
        for (let c = cStart; c <= cEnd; c++) {
          const t = grid[r][c];
          if (t === 0) continue;
          const sx = c * TILE - cx;
          const sy = r * TILE;

          if (t === 1) {
            // Ground tile
            lcd.fillRect(sx, sy, TILE, TILE, 2, 0);
            lcd.hline(sx, sy, TILE, 3, 0);
            lcd.pset(sx + 2, sy + 3, 1, 0);
            lcd.pset(sx + 6, sy + 6, 3, 0);
          } else if (t === 2) {
            // Brick tile
            lcd.fillRect(sx, sy, TILE, TILE, 2, 0);
            lcd.strokeRect(sx, sy, TILE, TILE, 3, 0);
            lcd.hline(sx, sy + 4, TILE, 3, 0);
            lcd.vline(sx + 4, sy, 4, 3, 0);
          } else if (t === 3) {
            // Golden [?] Block
            lcd.fillRect(sx, sy, TILE, TILE, 1, 2);
            lcd.strokeRect(sx, sy, TILE, TILE, 3, 2);
            lcd.drawText('?', sx + 3, sy + 2, 3, { size: '3x5', layer: 2 });
          } else if (t === 4) {
            // Used solid block
            lcd.fillRect(sx, sy, TILE, TILE, 2, 0);
            lcd.strokeRect(sx, sy, TILE, TILE, 3, 0);
            lcd.pset(sx + 2, sy + 2, 3, 0);
            lcd.pset(sx + 5, sy + 5, 3, 0);
          } else if (t === 5 || t === 6) {
            // Pipe Left / Right
            lcd.fillRect(sx, sy, TILE, TILE, t === 5 ? 1 : 2, 1);
            lcd.vline(sx + (t === 5 ? 0 : TILE - 1), sy, TILE, 3, 1);
            if (grid[r - 1]?.[c] === 0) lcd.hline(sx, sy, TILE, 3, 1);
          } else if (t === 7) {
            // Spikes
            for (let k = 0; k < 2; k++) {
              lcd.vline(sx + 2 + k * 4, sy + 2, 6, 3, 2);
              lcd.fillRect(sx + 1 + k * 4, sy + 5, 3, 3, 3, 2);
            }
          }
        }
      }

      // Draw Goal Flagpole & Mini Castle
      const fx = flagX - cx;
      if (fx > -24 && fx < 176) {
        lcd.vline(fx + 2, 4 * TILE, 12 * TILE, 3, 0);
        lcd.fillRect(fx + 1, 4 * TILE - 2, 3, 3, 3, 2);
        lcd.fillRect(fx + 3, Math.round(flagY), 9, 6, 3, 2);

        // Castle on right of flagpole
        const casX = fx + 26;
        lcd.fillRect(casX, 11 * TILE, 26, 5 * TILE, 2, 0);
        lcd.strokeRect(casX, 11 * TILE, 26, 5 * TILE, 3, 0);
        lcd.fillRect(casX + 9, 13 * TILE, 8, 3 * TILE, 3, 0);
        for (let b = 0; b < 4; b++) {
          lcd.fillRect(casX + b * 7, 10 * TILE + 3, 5, 5, 3, 0);
        }
      }

      // Entities
      for (const e of entities) {
        const ex = Math.round(e.x - cx);
        if (ex < -10 || ex > 164) continue;
        if (e.type === 'coin') {
          const thin = Math.floor(tick * 7) % 2 === 0;
          lcd.fillRect(ex + (thin ? 2 : 1), e.y, thin ? 2 : 4, 6, 3, 2);
          if (!thin) lcd.pset(ex + 2, e.y + 1, 0, 2);
        } else if (e.type === 'heart') {
          lcd.drawText('♥', ex, Math.round(e.y), 3, { layer: 2 });
        } else if (e.type === 'slime') {
          lcd.drawSprite(ex, Math.round(e.y), SLIME_A, 2);
        } else if (e.type === 'bat') {
          lcd.drawSprite(ex, Math.round(e.y), BAT_A, 2);
        }
      }

      // Hero
      const blink = hero.invuln > 0 && Math.floor(hero.invuln * 18) % 2 === 0;
      if (!blink && state !== 'gameover') {
        const running = Math.abs(hero.vx) > 8 && Math.floor(tick * 11) % 2 === 0;
        lcd.drawSprite(
          Math.round(hero.x - cx) - 1,
          Math.round(hero.y),
          !hero.onGround || running ? HERO_RUN : HERO_STAND,
          1,
          hero.facing < 0
        );
      }

      // Score Popups
      for (const p of popups) {
        lcd.drawText(p.text, Math.round(p.x - cx), Math.round(p.y), 3, { size: '3x5', layer: 2 });
      }

      // Top HUD Bar
      lcd.fillRect(0, 0, 160, 11, 3, 0);
      lcd.drawText('♥'.repeat(Math.max(0, hero.hp)), 3, 2, 0, { layer: 2 });
      lcd.drawText(`C:${String(coins).padStart(2, '0')}`, 36, 3, 0, { size: '3x5', layer: 2 });
      lcd.drawText(`W${world}-${(stageIdx % 3) + 1}`, 74, 3, 0, { size: '3x5', layer: 1 });
      lcd.drawText(String(score).padStart(6, '0'), 157, 3, 0, { align: 'right', size: '3x5' });

      if (state === 'clear') {
        lcd.fillRect(30, 48, 100, 22, 3, 1);
        lcd.strokeRect(32, 50, 96, 18, 0, 1);
        lcd.drawText('COURSE CLEAR!', 80, 56, 0, { align: 'center', layer: 1 });
      }

      if (state === 'paused') {
        lcd.fillRect(50, 58, 60, 22, 0, 0);
        lcd.strokeRect(50, 58, 60, 22, 3, 1);
        lcd.drawText('PAUSED', 80, 66, 3, { align: 'center', layer: 1 });
      }

      if (state === 'gameover') {
        lcd.fillRect(34, 48, 92, 48, 0, 0);
        lcd.strokeRect(34, 48, 92, 48, 3, 2);
        lcd.drawText('GAME OVER', 80, 56, 3, { align: 'center', layer: 2 });
        lcd.drawText(`SCORE ${score}`, 80, 69, 2, { align: 'center', size: '3x5' });
        lcd.drawText('START:RETRY', 80, 82, 3, { align: 'center', size: '3x5', layer: 1 });
      }
    },

    destroy() {
      sys.audio.stopMusic();
    }
  };
}
