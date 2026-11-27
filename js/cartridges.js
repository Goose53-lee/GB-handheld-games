// Game Pak Cartridge Catalog & Custom Pixel-Art Sticker Renderer

export const CARTRIDGES = [
  {
    id: 'tetris',
    code: 'DMG-TR-CHN',
    title: 'TETRA DX',
    cnTitle: '俄罗斯方块 DX',
    genre: 'PUZZLE · 益智消除',
    shellColor: 'classic-grey',
    accent: '#e03c52',
    song: 'tetris',
    highScoreKey: 'gbboy_hi_tetris',
    controlsHint: '◀▶ 移动 · ▲/A 旋转 · ▼ 软降 · SELECT 瞬降'
  },
  {
    id: 'shooter',
    code: 'DMG-SV-CHN',
    title: 'STAR VIPER',
    cnTitle: '星际毒蛇号',
    genre: 'SHMUP · 太空射击',
    shellColor: 'space-blue',
    accent: '#38bdf8',
    song: 'shooter',
    highScoreKey: 'gbboy_hi_shooter',
    controlsHint: '十字键 8向飞行 · A 连射激光 · B 超新星清屏雷'
  },
  {
    id: 'platformer',
    code: 'DMG-PL-CHN',
    title: 'PIXEL LAND',
    cnTitle: '像素大陆冒险',
    genre: 'ACTION · 横版闯关',
    shellColor: 'sun-yellow',
    accent: '#f59e0b',
    song: 'platformer',
    highScoreKey: 'gbboy_hi_platformer',
    controlsHint: '◀▶ 奔跑 · A 跳跃(长按高跳) · B 冲刺加速'
  },
  {
    id: 'snake',
    code: 'DMG-SN-CHN',
    title: 'SNAKE CYBER',
    cnTitle: '赛博贪吃蛇 DX',
    genre: 'ARCADE · 街机迷宫',
    shellColor: 'emerald-clear',
    accent: '#10b981',
    song: 'snake',
    highScoreKey: 'gbboy_hi_snake',
    controlsHint: '十字键 转向 · A/B 氮气加速 · SELECT 切换迷宫模式'
  }
];

export function getHighScore(cart) {
  try {
    return Number(localStorage.getItem(cart.highScoreKey) || 0);
  } catch {
    return 0;
  }
}

export function saveHighScore(cart, score) {
  const prev = getHighScore(cart);
  if (score > prev) {
    try {
      localStorage.setItem(cart.highScoreKey, String(score));
    } catch {}
    return score;
  }
  return prev;
}

// Draws crisp retro 90s box-art onto a 136x76 pixel canvas for each cartridge sticker!
export function paintCartridgeArtwork(canvas, cartId) {
  const w = 136;
  const h = 76;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const rect = (x, y, rw, rh, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x | 0, y | 0, rw | 0, rh | 0);
  };

  if (cartId === 'tetris') {
    // Deep indigo twilight sky + Kremlin dome silhouette + falling 3D blocks
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#13092b');
    grad.addColorStop(0.65, '#3b1554');
    grad.addColorStop(1, '#9e2a47');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Stars
    [[14, 10], [32, 18], [58, 8], [92, 14], [118, 9], [108, 26], [22, 30]].forEach(([sx, sy]) => {
      rect(sx, sy, 2, 2, '#fde68a');
    });

    // Onion domes silhouette at bottom
    rect(0, 62, w, 14, '#12071f');
    // Center spire + onion dome
    rect(64, 34, 8, 28, '#1e0b33');
    rect(66, 24, 4, 10, '#f59e0b');
    rect(60, 38, 16, 10, '#d946ef');
    rect(62, 35, 12, 4, '#f43f5e');
    // Left dome
    rect(38, 48, 14, 16, '#1e0b33');
    rect(36, 43, 18, 7, '#f97316');
    rect(44, 37, 2, 6, '#fde047');
    // Right dome
    rect(86, 46, 14, 18, '#1e0b33');
    rect(84, 41, 18, 7, '#38bdf8');
    rect(92, 35, 2, 6, '#fde047');
    // Lit windows
    rect(66, 52, 4, 6, '#fde047');
    rect(43, 53, 4, 5, '#fde047');
    rect(91, 52, 4, 5, '#fde047');

    // Floating beveled 3D Tetromino blocks
    const drawBlock = (bx, by, main, hi, lo) => {
      rect(bx, by, 8, 8, main);
      rect(bx, by, 8, 1, hi);
      rect(bx, by, 1, 8, hi);
      rect(bx + 7, by, 1, 8, lo);
      rect(bx, by + 7, 8, 1, lo);
      rect(bx + 2, by + 2, 4, 4, hi);
      rect(bx + 3, by + 3, 2, 2, main);
    };
    // T-piece
    [[14, 14], [22, 14], [30, 14], [22, 22]].forEach(([x, y]) =>
      drawBlock(x, y, '#ec4899', '#fbcfe8', '#831843')
    );
    // Z-piece
    [[94, 12], [102, 12], [102, 20], [110, 20]].forEach(([x, y]) =>
      drawBlock(x, y, '#22d3ee', '#cffafe', '#155e75')
    );
    // L-piece
    [[12, 40], [12, 48], [20, 48]].forEach(([x, y]) =>
      drawBlock(x, y, '#facc15', '#fef9c3', '#854d0e')
    );
  } else if (cartId === 'shooter') {
    // Deep cosmos + planet horizon + twin-laser starfighter vs boss core
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#040816');
    grad.addColorStop(0.6, '#0c1f47');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Nebula band
    rect(0, 22, w, 12, 'rgba(139, 92, 246, 0.22)');
    rect(0, 26, w, 5, 'rgba(236, 72, 153, 0.20)');

    // Stars
    [[10, 8], [28, 15], [46, 6], [77, 11], [116, 16], [124, 38], [16, 52], [54, 44]].forEach(([sx, sy]) => {
      rect(sx, sy, 2, 2, '#e0f2fe');
    });

    // Alien Dreadnought silhouette top-right
    rect(82, 8, 42, 16, '#334155');
    rect(76, 13, 54, 8, '#475569');
    rect(96, 11, 14, 10, '#ef4444');
    rect(99, 13, 8, 6, '#fef08a');
    // Twin cyan laser beams diagonal/vertical
    rect(40, 14, 3, 36, '#38bdf8');
    rect(52, 14, 3, 36, '#38bdf8');
    rect(41, 14, 1, 36, '#ffffff');
    rect(53, 14, 1, 36, '#ffffff');
    // Explosion spark
    rect(78, 22, 8, 8, '#f97316');
    rect(80, 24, 4, 4, '#fef08a');

    // Hero Star Viper Fighter bottom-left
    rect(44, 42, 6, 22, '#f8fafc');
    rect(45, 38, 4, 6, '#38bdf8');
    rect(34, 52, 26, 8, '#cbd5e1');
    rect(28, 56, 38, 5, '#ef4444');
    rect(45, 47, 4, 7, '#0ea5e9'); // cockpit
    // Thruster flames
    rect(42, 64, 4, 7, '#f97316');
    rect(48, 64, 4, 7, '#f97316');
    rect(43, 64, 2, 4, '#fef08a');
    rect(49, 64, 2, 4, '#fef08a');
  } else if (cartId === 'platformer') {
    // Sunny sky + fluffy clouds + green hills + [?] blocks + pipe + pixel hero
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.75, '#7dd3fc');
    grad.addColorStop(1, '#bae6fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Clouds
    const cloud = (cx, cy) => {
      rect(cx + 4, cy, 16, 8, '#ffffff');
      rect(cx, cy + 3, 24, 6, '#ffffff');
      rect(cx + 2, cy + 8, 20, 2, '#e0f2fe');
    };
    cloud(12, 10);
    cloud(92, 14);

    // Rolling hill + ground bricks
    rect(8, 44, 28, 18, '#16a34a');
    rect(12, 40, 20, 6, '#22c55e');
    rect(0, 62, w, 14, '#b45309');
    rect(0, 60, w, 4, '#22c55e');
    for (let gx = 0; gx < w; gx += 12) {
      rect(gx + 5, 65, 2, 10, '#78350f');
    }

    // Green warp pipe on right
    rect(98, 40, 22, 22, '#15803d');
    rect(95, 36, 28, 7, '#22c55e');
    rect(98, 36, 5, 26, '#86efac');

    // Golden [?] block + brick blocks
    const qBlock = (bx, by) => {
      rect(bx, by, 14, 14, '#f59e0b');
      rect(bx + 1, by + 1, 12, 12, '#facc15');
      rect(bx + 5, by + 3, 4, 5, '#92400e');
      rect(bx + 6, by + 10, 2, 2, '#92400e');
    };
    qBlock(56, 18);
    // Spinning coin above [?] block
    rect(60, 6, 6, 10, '#fef08a');
    rect(62, 8, 2, 6, '#d97706');

    // Jumping pixel hero
    rect(38, 28, 12, 5, '#ef4444'); // cap
    rect(40, 33, 9, 6, '#fed7aa'); // face
    rect(46, 34, 2, 2, '#1e293b'); // eye
    rect(38, 39, 11, 8, '#2563eb'); // overalls
    rect(35, 40, 4, 5, '#ef4444'); // arm
    rect(37, 47, 5, 4, '#78350f'); // boot L
    rect(45, 45, 5, 4, '#78350f'); // boot R
  } else if (cartId === 'snake') {
    // Synthwave emerald/teal grid + cyber viper chasing glowing energy core
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#022c22');
    grad.addColorStop(0.65, '#064e3b');
    grad.addColorStop(1, '#065f46');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Cyber grid lines
    for (let x = 0; x < w; x += 16) rect(x, 0, 1, h, 'rgba(52, 211, 153, 0.16)');
    for (let y = 0; y < h; y += 12) rect(0, y, w, 1, 'rgba(52, 211, 153, 0.16)');

    // Coiled cyber snake segments
    const segs = [
      [18, 50], [28, 50], [38, 50], [38, 38], [38, 26],
      [48, 26], [58, 26], [68, 26], [68, 38], [78, 38]
    ];
    segs.forEach(([sx, sy], i) => {
      rect(sx, sy, 11, 11, i % 2 === 0 ? '#10b981' : '#059669');
      rect(sx + 2, sy + 2, 7, 7, '#6ee7b7');
      rect(sx + 4, sy + 4, 3, 3, '#065f46');
    });

    // Snake head + glowing visor + forked red tongue
    rect(86, 35, 16, 16, '#34d399');
    rect(88, 37, 12, 12, '#a7f3d0');
    rect(94, 38, 6, 4, '#0f172a');
    rect(96, 39, 3, 2, '#f43f5e'); // cyber eye
    rect(94, 45, 6, 4, '#0f172a');
    rect(96, 46, 3, 2, '#f43f5e');
    // Tongue
    rect(102, 42, 7, 2, '#fb7185');
    rect(109, 40, 3, 2, '#fb7185');
    rect(109, 44, 3, 2, '#fb7185');

    // Glowing Energy Apple / Core on right
    rect(114, 16, 12, 12, '#f43f5e');
    rect(116, 18, 8, 8, '#fda4af');
    rect(118, 20, 3, 3, '#ffffff');
    rect(119, 12, 3, 4, '#4ade80');
  }

  // Subtle retro print scanlines & glossy border highlight
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, w, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, h - 2, w, 2);
}
