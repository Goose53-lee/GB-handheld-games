// TETRA DX — Classic 160x144 Handheld Falling-Block Puzzle Game
// Authentic 8x8 GB patterned tiles, DAS/ARR smooth horizontal input, wall-kicks,
// row-blink clear animation, ghost shadow toggle (SELECT), and curtain Game Over.

const COLS = 10;
const ROWS = 18;
const CELL = 8;
const WELL_X = 14;
const WELL_Y = 0;

// 7 Classic Tetrominoes (rotations in 4x4 local coords)
const PIECES = [
  { id: 1, style: 0, layer: 1, shapes: [ // I
    [[0,1],[1,1],[2,1],[3,1]],
    [[2,0],[2,1],[2,2],[2,3]],
    [[0,2],[1,2],[2,2],[3,2]],
    [[1,0],[1,1],[1,2],[1,3]]
  ]},
  { id: 2, style: 1, layer: 2, shapes: [ // O
    [[1,0],[2,0],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[2,1]]
  ]},
  { id: 3, style: 2, layer: 2, shapes: [ // T
    [[1,0],[0,1],[1,1],[2,1]],
    [[1,0],[1,1],[2,1],[1,2]],
    [[0,1],[1,1],[2,1],[1,2]],
    [[1,0],[0,1],[1,1],[1,2]]
  ]},
  { id: 4, style: 3, layer: 1, shapes: [ // S
    [[1,0],[2,0],[0,1],[1,1]],
    [[1,0],[1,1],[2,1],[2,2]],
    [[1,1],[2,1],[0,2],[1,2]],
    [[0,0],[0,1],[1,1],[1,2]]
  ]},
  { id: 5, style: 4, layer: 2, shapes: [ // Z
    [[0,0],[1,0],[1,1],[2,1]],
    [[2,0],[1,1],[2,1],[1,2]],
    [[0,1],[1,1],[1,2],[2,2]],
    [[1,0],[0,1],[1,1],[0,2]]
  ]},
  { id: 6, style: 5, layer: 1, shapes: [ // J
    [[0,0],[0,1],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[1,2]],
    [[0,1],[1,1],[2,1],[2,2]],
    [[1,0],[1,1],[0,2],[1,2]]
  ]},
  { id: 7, style: 6, layer: 2, shapes: [ // L
    [[2,0],[0,1],[1,1],[2,1]],
    [[1,0],[1,1],[1,2],[2,2]],
    [[0,1],[1,1],[2,1],[0,2]],
    [[0,0],[1,0],[1,1],[1,2]]
  ]}
];

// Authentic 8x8 pixel art tile patterns for each piece type
const TILE_SPRITES = [
  ['33333333','30000013','30222213','30211213','30211213','30222213','31111113','33333333'], // I
  ['33333333','30000003','30333303','30300303','30300303','30333303','30000003','33333333'], // O
  ['33333333','30000023','30111223','30133223','30133223','30222223','32222223','33333333'], // T
  ['33333333','31111123','31000123','31030123','31000123','31111123','32222223','33333333'], // S
  ['33333333','32222223','32000023','32033023','32033023','32000023','32222223','33333333'], // Z
  ['33333333','30000013','30121213','30212113','30121213','30212113','31111113','33333333'], // J
  ['33333333','30000023','30222023','30202023','30222023','30000023','32222223','33333333']  // L
];

export function createTetrisGame(sys) {
  let state = 'title'; // 'title' | 'play' | 'clearing' | 'paused' | 'gameover'
  let startLevel = 1;
  let level = 1;
  let lines = 0;
  let score = 0;
  let topScore = sys.getHighScore();
  let showGhost = true;

  let board = [];
  let boardLayers = [];
  let bag = [];
  let current = null;
  let nextPiece = null;

  let dropTimer = 0;
  let dasDir = 0;
  let dasTimer = 0;
  let clearRows = [];
  let clearTimer = 0;
  let bannerText = '';
  let bannerTimer = 0;
  let curtainRow = ROWS;
  let curtainTimer = 0;
  let animTick = 0;

  function resetBoard() {
    board = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
    boardLayers = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
  }

  function pullFromBag() {
    if (bag.length === 0) {
      bag = [0, 1, 2, 3, 4, 5, 6];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }
    return PIECES[bag.pop()];
  }

  function spawnPiece() {
    const def = nextPiece || pullFromBag();
    nextPiece = pullFromBag();
    current = {
      def,
      rot: 0,
      x: 3,
      y: 0
    };
    if (collides(current.x, current.y, current.rot)) {
      state = 'gameover';
      curtainRow = ROWS - 1;
      curtainTimer = 0;
      sys.audio.stopMusic();
      sys.audio.playSFX('gameover');
    }
  }

  function collides(px, py, rot) {
    const cells = current.def.shapes[rot];
    for (let i = 0; i < 4; i++) {
      const cx = px + cells[i][0];
      const cy = py + cells[i][1];
      if (cx < 0 || cx >= COLS || cy >= ROWS) return true;
      if (cy >= 0 && board[cy][cx] !== 0) return true;
    }
    return false;
  }

  function tryRotate(dir) {
    const nextRot = (current.rot + dir + 4) % 4;
    const kicks = [0, -1, 1, -2, 2];
    for (const dx of kicks) {
      if (!collides(current.x + dx, current.y, nextRot)) {
        current.x += dx;
        current.rot = nextRot;
        sys.audio.playSFX('rotate');
        return;
      }
    }
  }

  function ghostY() {
    let gy = current.y;
    while (!collides(current.x, gy + 1, current.rot)) {
      gy++;
    }
    return gy;
  }

  function lockPiece() {
    const cells = current.def.shapes[current.rot];
    for (let i = 0; i < 4; i++) {
      const cx = current.x + cells[i][0];
      const cy = current.y + cells[i][1];
      if (cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS) {
        board[cy][cx] = current.def.id;
        boardLayers[cy][cx] = current.def.layer;
      }
    }
    sys.audio.playSFX('lock');

    // Check full lines
    clearRows = [];
    for (let r = 0; r < ROWS; r++) {
      let full = true;
      for (let c = 0; c < COLS; c++) {
        if (board[r][c] === 0) { full = false; break; }
      }
      if (full) clearRows.push(r);
    }

    if (clearRows.length > 0) {
      state = 'clearing';
      clearTimer = 0.30;
      if (clearRows.length === 4) {
        sys.audio.playSFX('tetris');
        bannerText = 'TETRIS! +1200';
        bannerTimer = 1.1;
      } else {
        sys.audio.playSFX('line');
      }
    } else {
      spawnPiece();
    }
  }

  function finishLineClear() {
    const count = clearRows.length;
    const pts = [0, 40, 100, 300, 1200][count] * level;
    score += pts;
    lines += count;
    level = Math.max(startLevel, Math.floor(lines / 10) + 1);
    if (score > topScore) {
      topScore = sys.onScore(score);
    }

    // Collapse rows
    const keep = [];
    const keepL = [];
    for (let r = 0; r < ROWS; r++) {
      if (!clearRows.includes(r)) {
        keep.push(board[r]);
        keepL.push(boardLayers[r]);
      }
    }
    while (keep.length < ROWS) {
      keep.unshift(new Uint8Array(COLS));
      keepL.unshift(new Uint8Array(COLS));
    }
    board = keep;
    boardLayers = keepL;
    clearRows = [];
    state = 'play';
    spawnPiece();
  }

  function startGame() {
    resetBoard();
    bag = [];
    level = startLevel;
    lines = 0;
    score = 0;
    dropTimer = 0;
    bannerTimer = 0;
    nextPiece = pullFromBag();
    state = 'play';
    spawnPiece();
    sys.audio.startMusic('tetris');
  }

  return {
    init() {
      state = 'title';
      topScore = sys.getHighScore();
      resetBoard();
    },

    update(dt, input) {
      animTick += dt;
      if (bannerTimer > 0) bannerTimer -= dt;

      if (state === 'title') {
        if (input.pressed.left) {
          startLevel = Math.max(1, startLevel - 1);
          sys.audio.playSFX('move');
        }
        if (input.pressed.right) {
          startLevel = Math.min(9, startLevel + 1);
          sys.audio.playSFX('move');
        }
        if (input.pressed.start || input.pressed.a) {
          startGame();
        }
        return;
      }

      if (state === 'gameover') {
        if (curtainRow >= 0) {
          curtainTimer += dt;
          if (curtainTimer >= 0.035) {
            curtainTimer = 0;
            for (let c = 0; c < COLS; c++) {
              board[curtainRow][c] = ((curtainRow + c) % 7) + 1;
              boardLayers[curtainRow][c] = 2;
            }
            curtainRow--;
          }
        } else if (input.pressed.start || input.pressed.a) {
          startGame();
        } else if (input.pressed.select || input.pressed.b) {
          state = 'title';
        }
        return;
      }

      if (input.pressed.start) {
        if (state === 'play') {
          state = 'paused';
          sys.audio.stopMusic();
          sys.audio.playSFX('pause');
        } else if (state === 'paused') {
          state = 'play';
          sys.audio.playSFX('pause');
          sys.audio.startMusic('tetris');
        }
        return;
      }

      if (state === 'paused') return;

      if (state === 'clearing') {
        clearTimer -= dt;
        if (clearTimer <= 0) finishLineClear();
        return;
      }

      // Toggle ghost shadow with SELECT
      if (input.pressed.select) {
        showGhost = !showGhost;
        sys.audio.playSFX('move');
      }

      // Horizontal movement with crisp DAS / ARR
      const moveDir = input.held.left ? -1 : input.held.right ? 1 : 0;
      if (input.pressed.left || input.pressed.right) {
        const dir = input.pressed.left ? -1 : 1;
        dasDir = dir;
        dasTimer = 0.17;
        if (!collides(current.x + dir, current.y, current.rot)) {
          current.x += dir;
          sys.audio.playSFX('move');
        }
      } else if (moveDir !== 0 && moveDir === dasDir) {
        dasTimer -= dt;
        if (dasTimer <= 0) {
          dasTimer = 0.048;
          if (!collides(current.x + moveDir, current.y, current.rot)) {
            current.x += moveDir;
            sys.audio.playSFX('move');
          }
        }
      } else {
        dasDir = 0;
      }

      // Rotations
      if (input.pressed.a) tryRotate(1);
      if (input.pressed.b) tryRotate(-1);

      // Hard Drop on UP
      if (input.pressed.up) {
        const gy = ghostY();
        score += (gy - current.y) * 2;
        if (score > topScore) topScore = sys.onScore(score);
        current.y = gy;
        lockPiece();
        return;
      }

      // Gravity + Soft Drop
      const baseInterval = Math.max(0.08, 0.72 - (level - 1) * 0.068);
      const stepInterval = input.held.down ? Math.min(0.045, baseInterval * 0.2) : baseInterval;
      dropTimer += dt;
      if (dropTimer >= stepInterval) {
        dropTimer = 0;
        if (!collides(current.x, current.y + 1, current.rot)) {
          current.y++;
          if (input.held.down) {
            score += 1;
            if (score > topScore) topScore = sys.onScore(score);
          }
        } else {
          lockPiece();
        }
      }
    },

    render(lcd) {
      lcd.clear(0, 0);

      if (state === 'title') {
        // Starry frame & Kremlin silhouette
        lcd.strokeRect(3, 3, 154, 138, 3, 0);
        lcd.strokeRect(5, 5, 150, 134, 1, 0);

        // Title Banner
        lcd.fillRect(14, 14, 132, 26, 3, 2);
        lcd.strokeRect(16, 16, 128, 22, 0, 2);
        lcd.drawText('TETRA DX', 80, 20, 0, { align: 'center', scale: 2, layer: 2 });

        // Kremlin Pixel Towers
        lcd.fillRect(20, 92, 120, 4, 3, 0);
        // Spire
        lcd.fillRect(76, 56, 8, 36, 2, 1);
        lcd.fillRect(78, 46, 4, 10, 3, 2);
        lcd.fillRect(72, 66, 16, 10, 3, 2);
        lcd.fillRect(78, 80, 4, 8, 0, 0);
        // Side domes
        lcd.fillRect(52, 72, 14, 20, 2, 1);
        lcd.fillRect(50, 67, 18, 6, 3, 1);
        lcd.fillRect(94, 72, 14, 20, 2, 1);
        lcd.fillRect(92, 67, 18, 6, 3, 2);

        // Animated decorative tetrominoes on sides
        const bob = Math.sin(animTick * 4) > 0 ? 0 : 2;
        lcd.drawSprite(22, 54 + bob, TILE_SPRITES[2], 2);
        lcd.drawSprite(30, 54 + bob, TILE_SPRITES[2], 2);
        lcd.drawSprite(26, 62 + bob, TILE_SPRITES[2], 2);

        lcd.drawSprite(122, 56 - bob, TILE_SPRITES[0], 1);
        lcd.drawSprite(130, 56 - bob, TILE_SPRITES[0], 1);

        lcd.drawText(`< SPEED LV.${startLevel} >`, 80, 103, 3, { align: 'center', layer: 1 });
        lcd.drawText(`TOP:${String(topScore).padStart(6, '0')}`, 80, 114, 2, { align: 'center', size: '3x5' });

        if (Math.floor(animTick * 2.4) % 2 === 0) {
          lcd.drawText('PRESS START', 80, 126, 3, { align: 'center', layer: 2 });
        }
        return;
      }

      // Left & Right Brick Borders around 10x18 Well (x:14..93)
      lcd.fillRect(0, 0, WELL_X, 144, 1, 0);
      lcd.fillRect(WELL_X - 4, 0, 4, 144, 3, 0);
      lcd.fillRect(WELL_X + COLS * CELL, 0, 4, 144, 3, 0);
      for (let y = 0; y < 144; y += 6) {
        lcd.hline(WELL_X - 3, y, 2, 1, 0);
        lcd.hline(WELL_X + COLS * CELL + 1, y, 2, 1, 0);
      }

      // Right HUD Panel (x:98..159)
      const hx = 98;
      lcd.fillRect(hx, 0, 160 - hx, 144, 1, 0);

      const drawBox = (y, h, label, val) => {
        lcd.fillRect(hx + 3, y, 56, h, 0, 0);
        lcd.strokeRect(hx + 3, y, 56, h, 3, 0);
        lcd.drawText(label, hx + 6, y + 3, 2, { size: '3x5' });
        lcd.drawText(val, hx + 56, y + 10, 3, { align: 'right', layer: 0 });
      };

      drawBox(3, 21, 'SCORE', String(score).padStart(6, '0'));
      drawBox(27, 21, 'TOP', String(topScore).padStart(6, '0'));
      drawBox(51, 20, 'LEVEL', String(level).padStart(2, '0'));
      drawBox(74, 20, 'LINES', String(lines).padStart(3, '0'));

      // NEXT Piece Window
      lcd.fillRect(hx + 3, 97, 56, 43, 0, 0);
      lcd.strokeRect(hx + 3, 97, 56, 43, 3, 0);
      lcd.drawText('NEXT', hx + 6, 100, 2, { size: '3x5' });
      if (nextPiece) {
        const cells = nextPiece.shapes[0];
        const ox = nextPiece.id === 1 ? hx + 15 : nextPiece.id === 2 ? hx + 19 : hx + 19;
        const oy = nextPiece.id === 1 ? 114 : 112;
        for (const [cx, cy] of cells) {
          lcd.drawSprite(ox + cx * CELL, oy + cy * CELL, TILE_SPRITES[nextPiece.style], nextPiece.layer);
        }
      }

      // Draw Locked Board Tiles
      for (let r = 0; r < ROWS; r++) {
        const isFlashing = state === 'clearing' && clearRows.includes(r);
        if (isFlashing && Math.floor(clearTimer * 24) % 2 === 0) {
          lcd.fillRect(WELL_X, WELL_Y + r * CELL, COLS * CELL, CELL, 3, 2);
          continue;
        }
        for (let c = 0; c < COLS; c++) {
          const id = board[r][c];
          if (id > 0) {
            lcd.drawSprite(
              WELL_X + c * CELL,
              WELL_Y + r * CELL,
              TILE_SPRITES[id - 1],
              boardLayers[r][c]
            );
          }
        }
      }

      // Draw Active Piece & Ghost Shadow
      if (current && state === 'play') {
        const cells = current.def.shapes[current.rot];
        if (showGhost) {
          const gy = ghostY();
          if (gy > current.y) {
            for (const [cx, cy] of cells) {
              const px = WELL_X + (current.x + cx) * CELL;
              const py = WELL_Y + (gy + cy) * CELL;
              lcd.strokeRect(px + 1, py + 1, CELL - 2, CELL - 2, 1, 0);
            }
          }
        }
        for (const [cx, cy] of cells) {
          const ry = current.y + cy;
          if (ry >= 0) {
            lcd.drawSprite(
              WELL_X + (current.x + cx) * CELL,
              WELL_Y + ry * CELL,
              TILE_SPRITES[current.def.style],
              current.def.layer
            );
          }
        }
      }

      // Celebration Banner
      if (bannerTimer > 0) {
        lcd.fillRect(WELL_X + 4, 56, 72, 15, 3, 2);
        lcd.strokeRect(WELL_X + 5, 57, 70, 13, 0, 2);
        lcd.drawText(bannerText, WELL_X + 40, 61, 0, { align: 'center', size: '3x5', layer: 2 });
      }

      if (state === 'paused') {
        lcd.fillRect(WELL_X + 10, 56, 60, 24, 0, 0);
        lcd.strokeRect(WELL_X + 10, 56, 60, 24, 3, 2);
        lcd.drawText('PAUSED', WELL_X + 40, 65, 3, { align: 'center', layer: 2 });
      }

      if (state === 'gameover' && curtainRow < 0) {
        lcd.fillRect(WELL_X + 6, 44, 68, 52, 0, 0);
        lcd.strokeRect(WELL_X + 6, 44, 68, 52, 3, 2);
        lcd.strokeRect(WELL_X + 8, 46, 64, 48, 2, 2);
        lcd.drawText('GAME', WELL_X + 40, 52, 3, { align: 'center', layer: 2 });
        lcd.drawText('OVER', WELL_X + 40, 62, 3, { align: 'center', layer: 2 });
        lcd.drawText('START:RETRY', WELL_X + 40, 78, 2, { align: 'center', size: '3x5' });
      }
    },

    destroy() {
      sys.audio.stopMusic();
    }
  };
}
