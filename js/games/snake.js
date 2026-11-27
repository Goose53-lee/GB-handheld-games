// SNAKE CYBER DX — 160x144 Dual-Mode Arcade & Labyrinth Snake
// Features 2-step turn input queue (zero accidental U-turn deaths!), A/B Turbo Boost,
// Golden Cyber Bug bonus targets, and Labyrinth Warp-Gate progression!

const CELL = 8;
const GW = 20; // 20 * 8 = 160px
const GH = 16; // 16 * 8 = 128px (y: 16..143)
const OFF_Y = 16;

export function createSnakeGame(sys) {
  let state = 'title'; // 'title' | 'play' | 'stageclear' | 'paused' | 'gameover'
  let mode = 0; // 0 = Arcade Endless, 1 = Labyrinth Quest
  let score = 0;
  let topScore = sys.getHighScore();
  let stage = 1;
  let tick = 0;

  let snake = [];
  let dir = { x: 1, y: 0 };
  let turnQueue = [];
  let walls = [];
  let food = null;
  let bonusBug = null;
  let exitGate = null;
  let eatenInStage = 0;
  let stepTimer = 0;
  let clearTimer = 0;
  let sparks = [];

  function hasWall(gx, gy) {
    return walls.some(w => w.x === gx && w.y === gy);
  }

  function hasSnake(gx, gy) {
    return snake.some(s => s.x === gx && s.y === gy);
  }

  function buildMaze(st) {
    walls = [];
    // Border walls with side warp tunnel at row 8!
    for (let x = 0; x < GW; x++) {
      walls.push({ x, y: 0 });
      walls.push({ x, y: GH - 1 });
    }
    for (let y = 1; y < GH - 1; y++) {
      if (y === 7 || y === 8) continue; // Warp tunnel gap on left & right!
      walls.push({ x: 0, y });
      walls.push({ x: GW - 1, y });
    }

    if (mode === 1) {
      const m = (st - 1) % 3;
      if (m === 0) {
        for (let x = 5; x <= 14; x++) {
          if (x === 9 || x === 10) continue;
          walls.push({ x, y: 4 });
          walls.push({ x, y: 11 });
        }
      } else if (m === 1) {
        for (let y = 3; y <= 12; y++) {
          if (y === 7 || y === 8) continue;
          walls.push({ x: 5, y });
          walls.push({ x: 14, y });
        }
      } else {
        [[4,4],[5,4],[4,5],[15,4],[14,4],[15,5],[4,11],[5,11],[4,10],[15,11],[14,11],[15,10]].forEach(([x, y]) => {
          walls.push({ x, y });
        });
        for (let x = 8; x <= 11; x++) walls.push({ x, y: 6 });
      }
    }
  }

  function spawnFood() {
    for (let tries = 0; tries < 200; tries++) {
      const gx = 1 + ((Math.random() * (GW - 2)) | 0);
      const gy = 1 + ((Math.random() * (GH - 2)) | 0);
      if (!hasWall(gx, gy) && !hasSnake(gx, gy) && (!exitGate || exitGate.x !== gx || exitGate.y !== gy)) {
        food = { x: gx, y: gy };
        return;
      }
    }
  }

  function setupRound(resetAll = true) {
    if (resetAll) {
      score = 0;
      stage = 1;
    }
    eatenInStage = 0;
    exitGate = null;
    bonusBug = null;
    sparks = [];
    buildMaze(stage);
    snake = [
      { x: 6, y: 8 },
      { x: 5, y: 8 },
      { x: 4, y: 8 },
      { x: 3, y: 8 }
    ];
    dir = { x: 1, y: 0 };
    turnQueue = [];
    stepTimer = 0;
    spawnFood();
  }

  function startGame() {
    setupRound(true);
    state = 'play';
    sys.audio.startMusic('snake');
  }

  function enqueueTurn(nx, ny) {
    const last = turnQueue.length > 0 ? turnQueue[turnQueue.length - 1] : dir;
    if ((last.x === nx && last.y === ny) || (last.x === -nx && last.y === -ny)) return;
    if (turnQueue.length < 2) turnQueue.push({ x: nx, y: ny });
  }

  function burst(gx, gy) {
    const cx = gx * CELL + 4;
    const cy = OFF_Y + gy * CELL + 4;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      sparks.push({ x: cx, y: cy, vx: Math.cos(a) * 42, vy: Math.sin(a) * 42, life: 0.25 });
    }
  }

  return {
    init() {
      state = 'title';
      topScore = sys.getHighScore();
      setupRound(true);
    },

    update(dt, input) {
      tick += dt;

      if (state === 'title') {
        if (input.pressed.select || input.pressed.up || input.pressed.down) {
          mode = 1 - mode;
          sys.audio.playSFX('move');
        }
        if (input.pressed.start || input.pressed.a) startGame();
        return;
      }

      if (state === 'gameover') {
        if (input.pressed.start || input.pressed.a) startGame();
        if (input.pressed.select) state = 'title';
        return;
      }

      if (state === 'stageclear') {
        clearTimer -= dt;
        if (clearTimer <= 0) {
          stage++;
          setupRound(false);
          state = 'play';
          sys.audio.startMusic('snake');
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
          sys.audio.startMusic('snake');
        }
        return;
      }
      if (state === 'paused') return;

      // Buffer directional turns cleanly
      if (input.pressed.up) enqueueTurn(0, -1);
      if (input.pressed.down) enqueueTurn(0, 1);
      if (input.pressed.left) enqueueTurn(-1, 0);
      if (input.pressed.right) enqueueTurn(1, 0);

      for (const s of sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
      }
      sparks = sparks.filter(s => s.life > 0);

      if (bonusBug) {
        bonusBug.timer -= dt;
        if (bonusBug.timer <= 0) bonusBug = null;
      }

      const turbo = input.held.a || input.held.b;
      const baseStep = Math.max(0.068, 0.145 - (stage - 1) * 0.01 - Math.min(0.04, eatenInStage * 0.002));
      const interval = turbo ? baseStep * 0.58 : baseStep;

      stepTimer += dt;
      if (stepTimer >= interval) {
        stepTimer -= interval;
        if (turnQueue.length > 0) dir = turnQueue.shift();

        const head = snake[0];
        let nx = (head.x + dir.x + GW) % GW;
        let ny = (head.y + dir.y + GH) % GH;

        // Exit Gate Clear in Labyrinth Quest!
        if (exitGate && nx === exitGate.x && ny === exitGate.y) {
          score += 500 * stage;
          if (score > topScore) topScore = sys.onScore(score);
          state = 'stageclear';
          clearTimer = 1.6;
          sys.audio.stopMusic();
          sys.audio.playSFX('stageclear');
          return;
        }

        // Check wall or body collision (tail tip moves away unless growing)
        const hitsBody = snake.slice(0, snake.length - 1).some(seg => seg.x === nx && seg.y === ny);
        if (hasWall(nx, ny) || hitsBody) {
          state = 'gameover';
          sys.audio.stopMusic();
          sys.audio.playSFX('gameover');
          return;
        }

        snake.unshift({ x: nx, y: ny });

        if (food && nx === food.x && ny === food.y) {
          eatenInStage++;
          const mult = turbo ? 2 : 1;
          score += 20 * stage * mult;
          if (score > topScore) topScore = sys.onScore(score);
          sys.audio.playSFX('eat');
          burst(nx, ny);

          if (mode === 1 && eatenInStage >= 8 && !exitGate) {
            exitGate = { x: 10, y: 2 };
            food = null;
            sys.audio.playSFX('powerup');
          } else {
            spawnFood();
            if (eatenInStage % 5 === 0 && !bonusBug) {
              bonusBug = { x: 10, y: 8, timer: 6.0 };
              if (hasSnake(10, 8) || hasWall(10, 8)) bonusBug = { x: 2, y: 2, timer: 6.0 };
            }
          }
          if (mode === 0 && eatenInStage % 10 === 0) {
            stage++;
            sys.audio.playSFX('powerup');
          }
        } else {
          snake.pop();
        }

        if (bonusBug && nx === bonusBug.x && ny === bonusBug.y) {
          score += 150 * stage;
          if (score > topScore) topScore = sys.onScore(score);
          sys.audio.playSFX('powerup');
          burst(nx, ny);
          bonusBug = null;
        }
      }
    },

    render(lcd) {
      lcd.clear(0, 0);

      if (state === 'title') {
        lcd.strokeRect(4, 4, 152, 136, 3, 0);
        lcd.fillRect(14, 14, 132, 26, 3, 1);
        lcd.strokeRect(16, 16, 128, 22, 0, 1);
        lcd.drawText('SNAKE CYBER', 80, 20, 0, { align: 'center', scale: 2, layer: 1 });

        // Coiled cyber snake illustration
        for (let i = 0; i < 8; i++) {
          const sx = 42 + i * 9;
          const sy = 56 + Math.round(Math.sin(tick * 5 + i * 0.7) * 4);
          lcd.fillRect(sx, sy, 8, 8, i === 7 ? 3 : 2, 1);
          lcd.strokeRect(sx + 1, sy + 1, 6, 6, 0, 1);
        }

        lcd.drawText(mode === 0 ? '> ARCADE ENDLESS <' : '  ARCADE ENDLESS  ', 80, 82, mode === 0 ? 3 : 2, {
          align: 'center',
          layer: mode === 0 ? 2 : 0
        });
        lcd.drawText(mode === 1 ? '> LABYRINTH QUEST <' : '  LABYRINTH QUEST  ', 80, 94, mode === 1 ? 3 : 2, {
          align: 'center',
          layer: mode === 1 ? 2 : 0
        });
        lcd.drawText(`TOP:${String(topScore).padStart(6, '0')}`, 80, 110, 2, { align: 'center', size: '3x5' });

        if (Math.floor(tick * 2.5) % 2 === 0) {
          lcd.drawText('PRESS START', 80, 124, 3, { align: 'center', layer: 1 });
        }
        return;
      }

      // Top HUD Bar (y: 0..15)
      lcd.fillRect(0, 0, 160, 15, 3, 0);
      lcd.drawText(`LV${stage}`, 4, 4, 0, { layer: 1 });
      if (bonusBug) {
        const bw = Math.max(2, Math.round((bonusBug.timer / 6) * 32));
        lcd.fillRect(42, 6, bw, 4, 1, 2);
      } else if (exitGate) {
        lcd.drawText('GATE OPEN!', 40, 5, 0, { size: '3x5', layer: 2 });
      } else {
        lcd.drawText(mode === 1 ? `CORE ${eatenInStage}/8` : `LEN ${snake.length}`, 40, 5, 0, { size: '3x5' });
      }
      lcd.drawText(String(score).padStart(6, '0'), 156, 4, 0, { align: 'right', layer: 2 });

      // Subtle Cyber Grid Dots
      for (let gy = 1; gy < GH - 1; gy += 2) {
        for (let gx = 1; gx < GW - 1; gx += 2) {
          lcd.pset(gx * CELL + 4, OFF_Y + gy * CELL + 4, 1, 0);
        }
      }

      // Walls
      for (const w of walls) {
        const wx = w.x * CELL;
        const wy = OFF_Y + w.y * CELL;
        lcd.fillRect(wx, wy, CELL, CELL, 3, 0);
        lcd.fillRect(wx + 1, wy + 1, CELL - 2, CELL - 2, 2, 0);
        lcd.pset(wx + 2, wy + 2, 0, 0);
      }

      // Food Apple
      if (food) {
        const fx = food.x * CELL;
        const fy = OFF_Y + food.y * CELL;
        const pulse = Math.floor(tick * 6) % 2 === 0 ? 0 : 1;
        lcd.fillRect(fx + 1 + pulse, fy + 2, 6 - pulse * 2, 5, 3, 2);
        lcd.pset(fx + 3, fy + 3, 0, 2);
        lcd.pset(fx + 4, fy + 1, 2, 1);
      }

      // Bonus Cyber Bug
      if (bonusBug && Math.floor(tick * 10) % 2 === 0) {
        const bx = bonusBug.x * CELL;
        const by = OFF_Y + bonusBug.y * CELL;
        lcd.strokeRect(bx, by, CELL, CELL, 3, 2);
        lcd.fillRect(bx + 2, by + 2, 4, 4, 2, 2);
      }

      // Labyrinth Exit Warp Gate
      if (exitGate) {
        const gx = exitGate.x * CELL;
        const gy = OFF_Y + exitGate.y * CELL;
        const inv = Math.floor(tick * 10) % 2 === 0;
        lcd.fillRect(gx, gy, CELL, CELL, inv ? 3 : 1, 2);
        lcd.strokeRect(gx + 1, gy + 1, 6, 6, inv ? 0 : 3, 2);
      }

      // Snake Body & Articulated Head
      for (let i = snake.length - 1; i >= 0; i--) {
        const seg = snake[i];
        const sx = seg.x * CELL;
        const sy = OFF_Y + seg.y * CELL;
        if (i === 0) {
          lcd.fillRect(sx, sy, CELL, CELL, 3, 1);
          lcd.fillRect(sx + 1, sy + 1, 6, 6, 2, 1);
          // Directional eyes
          if (dir.x !== 0) {
            const ex = dir.x > 0 ? sx + 5 : sx + 1;
            lcd.pset(ex, sy + 2, 0, 2);
            lcd.pset(ex, sy + 5, 0, 2);
          } else {
            const ey = dir.y > 0 ? sy + 5 : sy + 1;
            lcd.pset(sx + 2, ey, 0, 2);
            lcd.pset(sx + 5, ey, 0, 2);
          }
        } else {
          lcd.fillRect(sx + 1, sy + 1, 6, 6, 3, 1);
          if (i % 2 === 0) lcd.fillRect(sx + 2, sy + 2, 4, 4, 1, 1);
        }
      }

      // Chomp Sparks
      for (const s of sparks) {
        lcd.fillRect(s.x, s.y, 2, 2, 3, 2);
      }

      if (state === 'stageclear') {
        lcd.fillRect(28, 60, 104, 24, 3, 1);
        lcd.strokeRect(30, 62, 100, 20, 0, 1);
        lcd.drawText(`WARP TO LV.${stage + 1}!`, 80, 69, 0, { align: 'center', layer: 1 });
      }

      if (state === 'paused') {
        lcd.fillRect(50, 62, 60, 22, 0, 0);
        lcd.strokeRect(50, 62, 60, 22, 3, 1);
        lcd.drawText('PAUSED', 80, 70, 3, { align: 'center', layer: 1 });
      }

      if (state === 'gameover') {
        lcd.fillRect(34, 52, 92, 48, 0, 0);
        lcd.strokeRect(34, 52, 92, 48, 3, 2);
        lcd.drawText('GAME OVER', 80, 60, 3, { align: 'center', layer: 2 });
        lcd.drawText(`SCORE ${score}`, 80, 73, 2, { align: 'center', size: '3x5' });
        lcd.drawText('START:RETRY', 80, 86, 3, { align: 'center', size: '3x5', layer: 1 });
      }
    },

    destroy() {
      sys.audio.stopMusic();
    }
  };
}
