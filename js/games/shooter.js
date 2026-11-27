// STAR VIPER — 160x144 Vertical Arcade Shoot-'em-up
// Parallax starfield, weapon upgrade capsules [P], Nova Bombs [B], enemy formations & Dreadnought Bosses!

const SHIP_IDLE = [
  '.....3.....',
  '....313....',
  '....313....',
  '...31213...',
  '..3112113..',
  '.311333113.',
  '31131113113',
  '333.313.333',
  '....3.3....'
];

const SCOUT_SPRITE = [
  '..33333..',
  '.3222223.',
  '323030323',
  '322222223',
  '.3323233.',
  '..3...3..'
];

const CRUISER_SPRITE = [
  '...3333333...',
  '.33222222233.',
  '3223003003223',
  '3222223222223',
  '.33322222333.',
  '..33.333.33..',
  '.....3.3.....'
];

const BOSS_SPRITE = [
  '......333333333333......',
  '...333222222222222333...',
  '.3322233300330033322233.',
  '322332222222222222233223',
  '322302233300003332203223',
  '322222230033330032222223',
  '.3332223333333333222333.',
  '..33.333..3333..333.33..',
  '.....33....33....33.....'
];

export function createShooterGame(sys) {
  let state = 'title'; // 'title' | 'play' | 'paused' | 'gameover'
  let score = 0;
  let topScore = sys.getHighScore();
  let stage = 1;
  let tick = 0;

  let player = null;
  let stars = [];
  let bullets = [];
  let eBullets = [];
  let enemies = [];
  let items = [];
  let particles = [];
  let boss = null;

  let waveTimer = 0;
  let stageProgress = 0;
  let bombFlash = 0;
  let bannerText = '';
  let bannerTimer = 0;

  function initStars() {
    stars = Array.from({ length: 28 }, () => ({
      x: Math.random() * 148 + 6,
      y: Math.random() * 132 + 12,
      spd: 18 + Math.random() * 52,
      shade: Math.random() > 0.5 ? 2 : 1
    }));
  }

  function startGame() {
    score = 0;
    stage = 1;
    stageProgress = 0;
    waveTimer = 0.6;
    bullets = [];
    eBullets = [];
    enemies = [];
    items = [];
    particles = [];
    boss = null;
    bombFlash = 0;

    player = {
      x: 74,
      y: 118,
      hp: 3,
      bombs: 2,
      power: 1,
      fireCd: 0,
      invuln: 1.2
    };
    bannerText = 'SECTOR 01 START!';
    bannerTimer = 1.4;
    state = 'play';
    sys.audio.startMusic('shooter');
  }

  function addScore(pts) {
    score += pts;
    if (score > topScore) topScore = sys.onScore(score);
  }

  function spawnExplosion(cx, cy, count = 10, layer = 2) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 22 + Math.random() * 58;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.25 + Math.random() * 0.25,
        layer
      });
    }
  }

  function spawnWave() {
    const roll = Math.random();
    if (roll < 0.55) {
      // V-Formation of Scouts
      const baseX = 28 + Math.random() * 92;
      for (let i = -2; i <= 2; i++) {
        enemies.push({
          type: 'scout',
          x: Math.max(10, Math.min(140, baseX + i * 16)),
          y: -8 - Math.abs(i) * 10,
          w: 9,
          h: 6,
          hp: 1 + Math.floor((stage - 1) / 2),
          vy: 38 + stage * 5,
          vx: 0,
          baseX: Math.max(10, Math.min(140, baseX + i * 16)),
          phase: i * 0.6,
          fireCd: 0.9 + Math.random() * 1.1
        });
      }
    } else {
      // Twin Heavy Cruisers + Escort
      [38, 108].forEach(cx => {
        enemies.push({
          type: 'cruiser',
          x: cx,
          y: -12,
          w: 13,
          h: 7,
          hp: 4 + stage * 2,
          vy: 23 + stage * 3,
          vx: 0,
          baseX: cx,
          phase: 0,
          fireCd: 0.8
        });
      });
    }
  }

  function spawnBoss() {
    boss = {
      x: 68,
      y: -16,
      w: 24,
      h: 9,
      hp: 36 + stage * 18,
      maxHp: 36 + stage * 18,
      vx: 34,
      fireCd: 1.0,
      pattern: 0
    };
    bannerText = `WARNING: BOSS ${stage}`;
    bannerTimer = 1.6;
    sys.audio.playSFX('explode');
  }

  function firePlayerWeapons() {
    sys.audio.playSFX('laser');
    const cx = player.x + 5;
    const cy = player.y - 2;
    if (player.power === 1) {
      bullets.push({ x: cx - 3, y: cy, vx: 0, vy: -195, dmg: 1 });
      bullets.push({ x: cx + 2, y: cy, vx: 0, vy: -195, dmg: 1 });
    } else if (player.power === 2) {
      bullets.push({ x: cx - 4, y: cy, vx: -18, vy: -200, dmg: 1 });
      bullets.push({ x: cx, y: cy - 2, vx: 0, vy: -210, dmg: 1.4 });
      bullets.push({ x: cx + 4, y: cy, vx: 18, vy: -200, dmg: 1 });
    } else {
      bullets.push({ x: cx - 5, y: cy, vx: -36, vy: -195, dmg: 1.2 });
      bullets.push({ x: cx - 2, y: cy - 2, vx: 0, vy: -220, dmg: 1.5 });
      bullets.push({ x: cx + 2, y: cy - 2, vx: 0, vy: -220, dmg: 1.5 });
      bullets.push({ x: cx + 5, y: cy, vx: 36, vy: -195, dmg: 1.2 });
    }
  }

  function triggerNovaBomb() {
    if (player.bombs <= 0) return;
    player.bombs--;
    bombFlash = 0.35;
    eBullets = [];
    sys.audio.playSFX('bomb');
    enemies.forEach(e => {
      e.hp -= 8;
      spawnExplosion(e.x + e.w / 2, e.y + e.h / 2, 6, 2);
    });
    if (boss) {
      boss.hp -= 12;
      spawnExplosion(boss.x + 12, boss.y + 5, 10, 2);
    }
  }

  function hurtPlayer() {
    if (player.invuln > 0) return;
    player.hp--;
    player.invuln = 1.8;
    player.power = Math.max(1, player.power - 1);
    spawnExplosion(player.x + 5, player.y + 4, 14, 1);
    if (player.hp <= 0) {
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
      initStars();
    },

    update(dt, input) {
      tick += dt;
      if (bombFlash > 0) bombFlash -= dt;
      if (bannerTimer > 0) bannerTimer -= dt;

      // Scroll stars always (except paused)
      if (state !== 'paused') {
        for (const s of stars) {
          s.y += s.spd * dt;
          if (s.y >= 144) {
            s.y = 12;
            s.x = 6 + Math.random() * 148;
          }
        }
      }

      if (state === 'title') {
        if (input.pressed.start || input.pressed.a) startGame();
        return;
      }

      if (state === 'gameover') {
        for (const p of particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
        }
        particles = particles.filter(p => p.life > 0);
        if (input.pressed.start || input.pressed.a) startGame();
        if (input.pressed.select) state = 'title';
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
          sys.audio.startMusic('shooter');
        }
        return;
      }
      if (state === 'paused') return;

      // Player 8-way flight
      let dx = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0);
      let dy = (input.held.down ? 1 : 0) - (input.held.up ? 1 : 0);
      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }
      const speed = 88;
      player.x = Math.max(6, Math.min(143, player.x + dx * speed * dt));
      player.y = Math.max(18, Math.min(132, player.y + dy * speed * dt));
      if (player.invuln > 0) player.invuln -= dt;

      // Weapons & Bomb
      player.fireCd -= dt;
      if ((input.held.a || input.pressed.a) && player.fireCd <= 0) {
        firePlayerWeapons();
        player.fireCd = 0.13;
      }
      if (input.pressed.b) {
        triggerNovaBomb();
      }

      // Wave & Boss Director
      if (!boss) {
        stageProgress += dt;
        waveTimer -= dt;
        if (stageProgress >= 26) {
          spawnBoss();
        } else if (waveTimer <= 0) {
          spawnWave();
          waveTimer = Math.max(1.15, 2.2 - stage * 0.14);
        }
      } else {
        // Boss AI
        if (boss.y < 20) {
          boss.y += 22 * dt;
        } else {
          boss.x += boss.vx * dt;
          if (boss.x < 12 || boss.x > 124) boss.vx = -boss.vx;
          boss.fireCd -= dt;
          if (boss.fireCd <= 0) {
            boss.pattern = (boss.pattern + 1) % 2;
            const cx = boss.x + 12;
            const cy = boss.y + 8;
            if (boss.pattern === 0) {
              [-42, -16, 16, 42].forEach(vx => {
                eBullets.push({ x: cx, y: cy, vx, vy: 68 + stage * 6 });
              });
            } else {
              const ang = Math.atan2(player.y - cy, player.x + 5 - cx);
              [-0.24, 0, 0.24].forEach(off => {
                eBullets.push({
                  x: cx,
                  y: cy,
                  vx: Math.cos(ang + off) * (76 + stage * 6),
                  vy: Math.sin(ang + off) * (76 + stage * 6)
                });
              });
            }
            boss.fireCd = Math.max(0.55, 1.05 - stage * 0.08);
          }
        }
      }

      // Update Player Bullets
      for (const b of bullets) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      bullets = bullets.filter(b => b.y > 10 && b.x > 4 && b.x < 156);

      // Update Enemies & Bullet Collisions
      for (const e of enemies) {
        e.phase += dt * 3.2;
        e.y += e.vy * dt;
        if (e.type === 'scout') {
          e.x = Math.max(8, Math.min(142, e.baseX + Math.sin(e.phase) * 14));
        }
        e.fireCd -= dt;
        if (e.fireCd <= 0 && e.y > 16 && e.y < 102) {
          const ang = Math.atan2(player.y - e.y, player.x - e.x);
          const spd = 62 + stage * 5;
          eBullets.push({
            x: e.x + e.w / 2,
            y: e.y + e.h,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd
          });
          e.fireCd = e.type === 'cruiser' ? 1.15 : 1.9;
        }

        // Hit by player bullets
        for (const b of bullets) {
          if (b.dead) continue;
          if (b.x >= e.x - 1 && b.x <= e.x + e.w + 1 && b.y >= e.y && b.y <= e.y + e.h) {
            b.dead = true;
            e.hp -= b.dmg;
            sys.audio.playSFX('hit');
          }
        }

        // Collide with player
        if (
          player.x + 9 > e.x &&
          player.x + 2 < e.x + e.w &&
          player.y + 8 > e.y &&
          player.y + 1 < e.y + e.h
        ) {
          e.hp = 0;
          hurtPlayer();
        }
      }

      // Boss Hit Detection
      if (boss) {
        for (const b of bullets) {
          if (b.dead) continue;
          if (b.x >= boss.x && b.x <= boss.x + boss.w && b.y >= boss.y && b.y <= boss.y + boss.h) {
            b.dead = true;
            boss.hp -= b.dmg;
            sys.audio.playSFX('hit');
          }
        }
        if (boss.hp <= 0) {
          spawnExplosion(boss.x + 12, boss.y + 5, 22, 2);
          sys.audio.playSFX('stageclear');
          addScore(1500 * stage);
          items.push({ x: boss.x + 10, y: boss.y + 6, kind: Math.random() < 0.5 ? 'B' : 'H' });
          boss = null;
          stage++;
          stageProgress = 0;
          waveTimer = 1.6;
          bannerText = `SECTOR 0${stage} CLEAR!`;
          bannerTimer = 1.8;
        }
      }

      bullets = bullets.filter(b => !b.dead);

      // Process Dead Enemies & Drop Capsules
      const alive = [];
      for (const e of enemies) {
        if (e.hp <= 0) {
          addScore(e.type === 'cruiser' ? 250 : 80);
          spawnExplosion(e.x + e.w / 2, e.y + e.h / 2, e.type === 'cruiser' ? 12 : 6, 2);
          sys.audio.playSFX('explode');
          if (Math.random() < (e.type === 'cruiser' ? 0.42 : 0.12)) {
            const r = Math.random();
            const kind = r < 0.62 ? 'P' : r < 0.85 ? 'B' : 'H';
            items.push({ x: e.x + 2, y: e.y, kind });
          }
        } else if (e.y < 148) {
          alive.push(e);
        }
      }
      enemies = alive;

      // Enemy Bullets
      for (const eb of eBullets) {
        eb.x += eb.vx * dt;
        eb.y += eb.vy * dt;
        if (
          eb.x >= player.x + 2 &&
          eb.x <= player.x + 8 &&
          eb.y >= player.y + 2 &&
          eb.y <= player.y + 7
        ) {
          eb.dead = true;
          hurtPlayer();
        }
      }
      eBullets = eBullets.filter(eb => !eb.dead && eb.x > 4 && eb.x < 156 && eb.y > 10 && eb.y < 145);

      // Powerup Capsules
      for (const it of items) {
        it.y += 32 * dt;
        if (
          it.x + 8 > player.x &&
          it.x < player.x + 11 &&
          it.y + 8 > player.y &&
          it.y < player.y + 9
        ) {
          it.dead = true;
          sys.audio.playSFX('powerup');
          addScore(200);
          if (it.kind === 'P') player.power = Math.min(3, player.power + 1);
          else if (it.kind === 'B') player.bombs = Math.min(5, player.bombs + 1);
          else if (it.kind === 'H') player.hp = Math.min(4, player.hp + 1);
        }
      }
      items = items.filter(it => !it.dead && it.y < 144);

      // Particles
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
      }
      particles = particles.filter(p => p.life > 0);
    },

    render(lcd) {
      lcd.clear(bombFlash > 0.18 ? 2 : 0, 0);

      // Space station side rails
      lcd.fillRect(0, 11, 5, 133, 2, 0);
      lcd.fillRect(155, 11, 5, 133, 2, 0);
      const railOff = Math.floor(tick * 50) % 12;
      for (let ry = 12 + railOff; ry < 144; ry += 12) {
        lcd.hline(1, ry, 3, 3, 0);
        lcd.hline(156, ry, 3, 3, 0);
      }

      // Starfield
      for (const s of stars) {
        lcd.pset(s.x, s.y, s.shade, 0);
      }

      if (state === 'title') {
        lcd.fillRect(16, 16, 128, 26, 3, 2);
        lcd.strokeRect(18, 18, 124, 22, 0, 2);
        lcd.drawText('STAR VIPER', 80, 22, 0, { align: 'center', scale: 2, layer: 2 });
        lcd.drawText('SOLAR INTERCEPTOR', 80, 47, 2, { align: 'center', size: '3x5' });

        // Hero Ship Showcase
        const hoverY = 74 + Math.round(Math.sin(tick * 4) * 3);
        lcd.drawSprite(74, hoverY, SHIP_IDLE, 1);
        lcd.fillRect(78, hoverY + 9, 3, 3 + ((tick * 16) & 3), 2, 2);

        lcd.drawText(`HI-SCORE ${String(topScore).padStart(6, '0')}`, 80, 104, 3, { align: 'center', size: '3x5' });
        if (Math.floor(tick * 2.5) % 2 === 0) {
          lcd.drawText('PRESS START', 80, 120, 3, { align: 'center', layer: 1 });
        }
        return;
      }

      // Top HUD Bar
      lcd.fillRect(0, 0, 160, 11, 3, 0);
      const hearts = '♥'.repeat(Math.max(0, player.hp));
      lcd.drawText(hearts, 4, 2, 0, { layer: 2 });
      lcd.drawText(`B:${player.bombs}`, 34, 3, 0, { size: '3x5', layer: 1 });
      if (boss) {
        // Boss HP Bar
        lcd.strokeRect(56, 3, 44, 5, 0, 2);
        const bw = Math.max(0, Math.round((boss.hp / boss.maxHp) * 40));
        lcd.fillRect(58, 4, bw, 3, 1, 2);
      } else {
        lcd.drawText(`LV${player.power}`, 62, 3, 0, { size: '3x5', layer: 1 });
      }
      lcd.drawText(String(score).padStart(6, '0'), 156, 3, 0, { align: 'right', size: '3x5' });

      // Items [P] [B] [H]
      for (const it of items) {
        lcd.fillRect(it.x, it.y, 9, 9, 3, 1);
        lcd.strokeRect(it.x + 1, it.y + 1, 7, 7, 0, 1);
        lcd.drawText(it.kind, it.x + 3, it.y + 2, 0, { size: '3x5', layer: 1 });
      }

      // Player Bullets
      for (const b of bullets) {
        lcd.fillRect(b.x, b.y, 2, 5, 3, 1);
      }

      // Enemies
      for (const e of enemies) {
        lcd.drawSprite(e.x, e.y, e.type === 'cruiser' ? CRUISER_SPRITE : SCOUT_SPRITE, 2);
      }

      // Boss
      if (boss) {
        lcd.drawSprite(boss.x, boss.y, BOSS_SPRITE, 2);
      }

      // Enemy Bullets
      for (const eb of eBullets) {
        lcd.fillRect(eb.x - 1, eb.y - 1, 3, 3, 3, 2);
        lcd.pset(eb.x, eb.y, 0, 2);
      }

      // Player Fighter
      if (state !== 'gameover') {
        const blink = player.invuln > 0 && Math.floor(player.invuln * 18) % 2 === 0;
        if (!blink) {
          lcd.drawSprite(player.x, player.y, SHIP_IDLE, 1);
          // Thruster flame
          if (Math.floor(tick * 24) % 2 === 0) {
            lcd.fillRect(player.x + 4, player.y + 9, 3, 3, 2, 2);
          }
        }
      }

      // Explosion Particles
      for (const p of particles) {
        lcd.fillRect(p.x, p.y, p.life > 0.2 ? 2 : 1, p.life > 0.2 ? 2 : 1, 3, p.layer);
      }

      if (bannerTimer > 0) {
        lcd.fillRect(24, 58, 112, 15, 3, 2);
        lcd.strokeRect(26, 60, 108, 11, 0, 2);
        lcd.drawText(bannerText, 80, 63, 0, { align: 'center', size: '3x5', layer: 2 });
      }

      if (state === 'paused') {
        lcd.fillRect(50, 60, 60, 22, 0, 0);
        lcd.strokeRect(50, 60, 60, 22, 3, 1);
        lcd.drawText('PAUSED', 80, 68, 3, { align: 'center', layer: 1 });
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
