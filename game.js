(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const overlaySelect = document.getElementById('overlay-select');
  const overlayStage = document.getElementById('overlay-stage');
  const overlayEnd = document.getElementById('overlay-end');
  const hudLevel = document.getElementById('hud-level');
  const hudChar = document.getElementById('hud-char');
  const hudHearts = document.getElementById('hud-hearts');
  const hudCherries = document.getElementById('hud-cherries');
  const hudScore = document.getElementById('hud-score');
  const btnMute = document.getElementById('btn-mute');

  // Retro WebAudio Synthesizer
  let audioCtx = null;
  let muted = false;

  function playTone(freq, type = 'square', duration = 0.1, slide = 0) {
    if (muted) return;
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slide !== 0) {
      osc.frequency.linearRampToValueAtTime(freq + slide, audioCtx.currentTime + duration);
    }
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  const sfx = {
    jump: () => playTone(320, 'square', 0.16, 260),
    superJump: () => playTone(260, 'square', 0.28, 480),
    pluck: () => playTone(220, 'triangle', 0.14, 180),
    throw: () => playTone(440, 'square', 0.12, -180),
    hit: () => playTone(150, 'sawtooth', 0.18, -80),
    heart: () => {
      playTone(587, 'triangle', 0.09);
      setTimeout(() => playTone(880, 'triangle', 0.14), 80);
    },
    cherry: () => {
      playTone(660, 'square', 0.08);
      setTimeout(() => playTone(880, 'square', 0.12), 70);
    },
    hurt: () => playTone(190, 'sawtooth', 0.3, -120),
    win: () => {
      [523, 659, 784, 1046].forEach((n, i) => setTimeout(() => playTone(n, 'square', 0.16), i * 110));
    }
  };

  btnMute.addEventListener('click', () => {
    muted = !muted;
    btnMute.textContent = muted ? '🔇' : '🔊';
  });

  // 4 Authentic Playable Archetypes
  const CHARACTERS = {
    mario: {
      name: 'MARIO',
      speed: 235,
      jumpForce: -515,
      gravity: 1220,
      floatTime: 0,
      pluckFrames: 11,
      hat: '#e52521',
      shirt: '#e52521',
      overalls: '#1e50d8'
    },
    luigi: {
      name: 'LUIGI',
      speed: 225,
      jumpForce: -580,
      gravity: 1110,
      floatTime: 0,
      pluckFrames: 13,
      hat: '#2bb62b',
      shirt: '#2bb62b',
      overalls: '#1e50d8'
    },
    peach: {
      name: 'PEACH',
      speed: 215,
      jumpForce: -495,
      gravity: 1180,
      floatTime: 1.4,
      pluckFrames: 15,
      hat: '#f7c948',
      shirt: '#ff85b3',
      overalls: '#ff5c97'
    },
    toad: {
      name: 'TOAD',
      speed: 280,
      jumpForce: -500,
      gravity: 1250,
      floatTime: 0,
      pluckFrames: 5,
      hat: '#ffffff',
      shirt: '#1e50d8',
      overalls: '#ffffff'
    }
  };

  let selectedCharKey = 'mario';
  let currentLevelIdx = 0;
  let score = 0;

  function syncCharCards() {
    document.querySelectorAll('.char-card').forEach(c => {
      c.classList.toggle('selected', c.dataset.char === selectedCharKey);
    });
  }

  document.querySelectorAll('.char-card').forEach(card => {
    card.addEventListener('click', () => {
      selectedCharKey = card.dataset.char;
      syncCharCards();
    });
  });

  document.querySelectorAll('.level-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.level-pill').forEach(p => p.classList.remove('selected'));
      pill.classList.add('selected');
      currentLevelIdx = parseInt(pill.dataset.level, 10) || 0;
    });
  });

  // 5 Distinct Subcon Worlds
  const LEVELS = [
    {
      code: '1-1',
      name: 'Subcon Grasslands',
      worldWidth: 3400,
      skyTop: '#4dabf7',
      skyBottom: '#a5d8ff',
      hillColor: '#74c0fc',
      groundTheme: 'grass',
      slippery: false,
      bossType: 'birdo_pink',
      bossHp: 3,
      platforms: [
        { x: 0, y: 380, w: 1150, h: 70, solid: true, theme: 'grass' },
        { x: 1250, y: 380, w: 1200, h: 70, solid: true, theme: 'grass' },
        { x: 2530, y: 380, w: 870, h: 70, solid: true, theme: 'stone' },
        { x: 240, y: 285, w: 140, h: 18, solid: false, theme: 'log' },
        { x: 470, y: 220, w: 160, h: 18, solid: false, theme: 'log' },
        { x: 760, y: 270, w: 180, h: 18, solid: false, theme: 'log' },
        { x: 1120, y: 295, w: 160, h: 18, solid: false, theme: 'cloud' },
        { x: 1420, y: 255, w: 190, h: 18, solid: false, theme: 'log' },
        { x: 1720, y: 195, w: 150, h: 18, solid: false, theme: 'cloud' },
        { x: 2020, y: 265, w: 200, h: 18, solid: false, theme: 'log' },
        { x: 2680, y: 260, w: 140, h: 18, solid: false, theme: 'log' }
      ],
      sprouts: [
        { x: 190, y: 380, kind: 'turnip' },
        { x: 300, y: 285, kind: 'turnip' },
        { x: 540, y: 220, kind: 'bomb' },
        { x: 670, y: 380, kind: 'turnip' },
        { x: 840, y: 270, kind: 'turnip' },
        { x: 1020, y: 380, kind: 'bomb' },
        { x: 1350, y: 380, kind: 'turnip' },
        { x: 1500, y: 255, kind: 'heart' },
        { x: 1880, y: 380, kind: 'bomb' },
        { x: 2110, y: 265, kind: 'turnip' },
        { x: 2320, y: 380, kind: 'turnip' },
        { x: 2620, y: 380, kind: 'turnip' },
        { x: 2750, y: 260, kind: 'turnip' },
        { x: 2860, y: 380, kind: 'turnip' },
        { x: 2980, y: 380, kind: 'turnip' }
      ],
      enemies: [
        { x: 430, y: 350, vx: -65, type: 'shyguy', minX: 330, maxX: 620 },
        { x: 860, y: 240, vx: 60, type: 'shyguy', minX: 765, maxX: 910 },
        { x: 1080, y: 350, vx: -75, type: 'snifit', minX: 930, maxX: 1120 },
        { x: 1550, y: 350, vx: -80, type: 'shyguy', minX: 1380, maxX: 1750 },
        { x: 1780, y: 165, vx: 55, type: 'shyguy', minX: 1725, maxX: 1840 },
        { x: 2150, y: 350, vx: -85, type: 'snifit', minX: 1950, maxX: 2380 }
      ],
      cherries: [
        { x: 295, y: 245 },
        { x: 545, y: 175 },
        { x: 1195, y: 240 },
        { x: 1790, y: 145 },
        { x: 2260, y: 330 }
      ]
    },
    {
      code: '2-1',
      name: 'Sunlit Desert',
      worldWidth: 3600,
      skyTop: '#ff922b',
      skyBottom: '#ffe066',
      hillColor: '#fcc419',
      groundTheme: 'sand',
      slippery: false,
      bossType: 'tryclyde',
      bossHp: 4,
      platforms: [
        { x: 0, y: 380, w: 980, h: 70, solid: true, theme: 'sand' },
        { x: 1100, y: 380, w: 680, h: 70, solid: true, theme: 'sand' },
        { x: 1900, y: 380, w: 720, h: 70, solid: true, theme: 'sand' },
        { x: 2730, y: 380, w: 870, h: 70, solid: true, theme: 'stone' },
        // Sandstone pyramids & ledges
        { x: 310, y: 300, w: 160, h: 18, solid: false, theme: 'sandstone' },
        { x: 350, y: 230, w: 80, h: 18, solid: false, theme: 'sandstone' },
        { x: 640, y: 275, w: 170, h: 18, solid: false, theme: 'sandstone' },
        { x: 960, y: 290, w: 150, h: 18, solid: false, theme: 'log' },
        { x: 1320, y: 260, w: 180, h: 18, solid: false, theme: 'sandstone' },
        { x: 1770, y: 280, w: 150, h: 18, solid: false, theme: 'log' },
        { x: 2120, y: 245, w: 200, h: 18, solid: false, theme: 'sandstone' },
        { x: 2860, y: 265, w: 150, h: 18, solid: false, theme: 'sandstone' }
      ],
      sprouts: [
        { x: 220, y: 380, kind: 'turnip' },
        { x: 390, y: 230, kind: 'bomb' },
        { x: 720, y: 275, kind: 'turnip' },
        { x: 890, y: 380, kind: 'turnip' },
        { x: 1220, y: 380, kind: 'bomb' },
        { x: 1410, y: 260, kind: 'heart' },
        { x: 1640, y: 380, kind: 'turnip' },
        { x: 2040, y: 380, kind: 'bomb' },
        { x: 2220, y: 245, kind: 'turnip' },
        { x: 2480, y: 380, kind: 'turnip' },
        { x: 2800, y: 380, kind: 'turnip' },
        { x: 2930, y: 265, kind: 'turnip' },
        { x: 3060, y: 380, kind: 'bomb' },
        { x: 3170, y: 380, kind: 'turnip' }
      ],
      enemies: [
        { x: 520, y: 350, vx: -85, type: 'ninji', minX: 420, maxX: 680 },
        { x: 750, y: 245, vx: 65, type: 'shyguy', minX: 645, maxX: 780 },
        { x: 1250, y: 350, vx: -80, type: 'snifit', minX: 1120, maxX: 1480 },
        { x: 1580, y: 350, vx: 90, type: 'ninji', minX: 1450, maxX: 1740 },
        { x: 2020, y: 350, vx: -90, type: 'snifit', minX: 1920, maxX: 2250 },
        { x: 2420, y: 350, vx: -85, type: 'ninji', minX: 2260, maxX: 2580 }
      ],
      cherries: [
        { x: 390, y: 185 },
        { x: 1035, y: 230 },
        { x: 1410, y: 210 },
        { x: 1845, y: 220 },
        { x: 2540, y: 325 }
      ]
    },
    {
      code: '3-1',
      name: 'Sky Cascade',
      worldWidth: 3650,
      skyTop: '#228be6',
      skyBottom: '#d0ebff',
      hillColor: '#a5d8ff',
      groundTheme: 'cloud_ground',
      slippery: false,
      bossType: 'birdo_red',
      bossHp: 4,
      platforms: [
        { x: 0, y: 380, w: 620, h: 70, solid: true, theme: 'grass' },
        // Aerial cloud & waterfall stepping platforms
        { x: 690, y: 330, w: 170, h: 18, solid: false, theme: 'cloud' },
        { x: 930, y: 270, w: 170, h: 18, solid: false, theme: 'cloud' },
        { x: 1170, y: 210, w: 180, h: 18, solid: false, theme: 'cloud' },
        { x: 1430, y: 280, w: 200, h: 18, solid: false, theme: 'log' },
        { x: 1710, y: 350, w: 480, h: 70, solid: true, theme: 'grass' },
        { x: 2260, y: 290, w: 160, h: 18, solid: false, theme: 'cloud' },
        { x: 2490, y: 230, w: 170, h: 18, solid: false, theme: 'cloud' },
        { x: 2760, y: 380, w: 890, h: 70, solid: true, theme: 'stone' },
        { x: 2920, y: 255, w: 150, h: 18, solid: false, theme: 'cloud' }
      ],
      sprouts: [
        { x: 240, y: 380, kind: 'turnip' },
        { x: 480, y: 380, kind: 'turnip' },
        { x: 770, y: 330, kind: 'turnip' },
        { x: 1015, y: 270, kind: 'bomb' },
        { x: 1260, y: 210, kind: 'heart' },
        { x: 1530, y: 280, kind: 'turnip' },
        { x: 1850, y: 350, kind: 'bomb' },
        { x: 2060, y: 350, kind: 'turnip' },
        { x: 2340, y: 290, kind: 'turnip' },
        { x: 2575, y: 230, kind: 'turnip' },
        { x: 2840, y: 380, kind: 'turnip' },
        { x: 2995, y: 255, kind: 'turnip' },
        { x: 3110, y: 380, kind: 'bomb' },
        { x: 3220, y: 380, kind: 'turnip' }
      ],
      enemies: [
        { x: 420, y: 350, vx: -75, type: 'shyguy', minX: 280, maxX: 580 },
        { x: 1000, y: 240, vx: 55, type: 'shyguy', minX: 935, maxX: 1070 },
        { x: 1220, y: 150, vx: 70, type: 'beezo', minX: 1120, maxX: 1420 },
        { x: 1920, y: 320, vx: -85, type: 'snifit', minX: 1730, maxX: 2150 },
        { x: 2350, y: 200, vx: -85, type: 'beezo', minX: 2220, maxX: 2640 },
        { x: 2540, y: 200, vx: 60, type: 'shyguy', minX: 2495, maxX: 2630 }
      ],
      cherries: [
        { x: 775, y: 285 },
        { x: 1260, y: 160 },
        { x: 1530, y: 230 },
        { x: 2340, y: 240 },
        { x: 2575, y: 180 }
      ]
    },
    {
      code: '4-1',
      name: 'Frost Cavern',
      worldWidth: 3750,
      skyTop: '#1864ab',
      skyBottom: '#74c0fc',
      hillColor: '#e7f5ff',
      groundTheme: 'ice',
      slippery: true,
      bossType: 'fryguy',
      bossHp: 5,
      platforms: [
        { x: 0, y: 380, w: 940, h: 70, solid: true, theme: 'ice' },
        { x: 1060, y: 380, w: 820, h: 70, solid: true, theme: 'ice' },
        { x: 2000, y: 380, w: 760, h: 70, solid: true, theme: 'ice' },
        { x: 2860, y: 380, w: 890, h: 70, solid: true, theme: 'stone' },
        { x: 280, y: 280, w: 160, h: 18, solid: false, theme: 'ice_ledge' },
        { x: 560, y: 215, w: 170, h: 18, solid: false, theme: 'ice_ledge' },
        { x: 930, y: 295, w: 150, h: 18, solid: false, theme: 'cloud' },
        { x: 1290, y: 255, w: 190, h: 18, solid: false, theme: 'ice_ledge' },
        { x: 1610, y: 195, w: 170, h: 18, solid: false, theme: 'ice_ledge' },
        { x: 2180, y: 260, w: 210, h: 18, solid: false, theme: 'ice_ledge' },
        { x: 3010, y: 255, w: 150, h: 18, solid: false, theme: 'ice_ledge' }
      ],
      sprouts: [
        { x: 210, y: 380, kind: 'turnip' },
        { x: 360, y: 280, kind: 'turnip' },
        { x: 645, y: 215, kind: 'bomb' },
        { x: 840, y: 380, kind: 'turnip' },
        { x: 1180, y: 380, kind: 'turnip' },
        { x: 1385, y: 255, kind: 'heart' },
        { x: 1700, y: 195, kind: 'bomb' },
        { x: 2090, y: 380, kind: 'turnip' },
        { x: 2285, y: 260, kind: 'turnip' },
        { x: 2620, y: 380, kind: 'bomb' },
        { x: 2940, y: 380, kind: 'turnip' },
        { x: 3085, y: 255, kind: 'turnip' },
        { x: 3200, y: 380, kind: 'turnip' },
        { x: 3320, y: 380, kind: 'turnip' }
      ],
      enemies: [
        { x: 480, y: 350, vx: -85, type: 'flurry', minX: 340, maxX: 660 },
        { x: 760, y: 350, vx: 90, type: 'flurry', minX: 620, maxX: 900 },
        { x: 1220, y: 350, vx: -80, type: 'snifit', minX: 1080, maxX: 1420 },
        { x: 1650, y: 350, vx: 95, type: 'flurry', minX: 1480, maxX: 1840 },
        { x: 2250, y: 230, vx: -70, type: 'shyguy', minX: 2185, maxX: 2350 },
        { x: 2520, y: 350, vx: -95, type: 'flurry', minX: 2320, maxX: 2720 }
      ],
      cherries: [
        { x: 360, y: 235 },
        { x: 645, y: 165 },
        { x: 1005, y: 235 },
        { x: 1700, y: 145 },
        { x: 2285, y: 210 }
      ]
    },
    {
      code: '5-1',
      name: "King Wart's Castle",
      worldWidth: 3900,
      skyTop: '#1a1423',
      skyBottom: '#461220',
      hillColor: '#6b1d2f',
      groundTheme: 'castle',
      slippery: false,
      bossType: 'wart',
      bossHp: 6,
      platforms: [
        { x: 0, y: 380, w: 860, h: 70, solid: true, theme: 'castle' },
        { x: 980, y: 380, w: 740, h: 70, solid: true, theme: 'castle' },
        { x: 1840, y: 380, w: 460, h: 70, solid: true, theme: 'castle' },
        { x: 2380, y: 315, w: 160, h: 18, solid: false, theme: 'log' },
        { x: 2620, y: 255, w: 160, h: 18, solid: false, theme: 'log' },
        { x: 2900, y: 380, w: 1000, h: 70, solid: true, theme: 'castle' },
        { x: 260, y: 280, w: 160, h: 18, solid: false, theme: 'log' },
        { x: 540, y: 215, w: 170, h: 18, solid: false, theme: 'log' },
        { x: 1180, y: 265, w: 190, h: 18, solid: false, theme: 'log' },
        { x: 1480, y: 205, w: 170, h: 18, solid: false, theme: 'log' },
        { x: 1980, y: 265, w: 180, h: 18, solid: false, theme: 'log' },
        { x: 3060, y: 255, w: 160, h: 18, solid: false, theme: 'log' }
      ],
      sprouts: [
        { x: 180, y: 380, kind: 'turnip' },
        { x: 340, y: 280, kind: 'bomb' },
        { x: 625, y: 215, kind: 'turnip' },
        { x: 790, y: 380, kind: 'bomb' },
        { x: 1080, y: 380, kind: 'turnip' },
        { x: 1275, y: 265, kind: 'heart' },
        { x: 1565, y: 205, kind: 'bomb' },
        { x: 2070, y: 265, kind: 'heart' },
        { x: 2460, y: 315, kind: 'turnip' },
        { x: 2700, y: 255, kind: 'bomb' },
        // Wart's Dream Machine vegetable dispensers!
        { x: 2980, y: 380, kind: 'turnip' },
        { x: 3140, y: 255, kind: 'turnip' },
        { x: 3230, y: 380, kind: 'turnip' },
        { x: 3360, y: 380, kind: 'turnip' },
        { x: 3480, y: 380, kind: 'turnip' }
      ],
      enemies: [
        { x: 450, y: 350, vx: -90, type: 'snifit', minX: 310, maxX: 620 },
        { x: 720, y: 350, vx: 95, type: 'ninji', minX: 590, maxX: 830 },
        { x: 1260, y: 350, vx: -95, type: 'snifit', minX: 1020, maxX: 1450 },
        { x: 1560, y: 150, vx: 85, type: 'beezo', minX: 1380, maxX: 1700 },
        { x: 2060, y: 350, vx: -100, type: 'ninji', minX: 1870, maxX: 2260 },
        { x: 2540, y: 195, vx: -90, type: 'beezo', minX: 2350, maxX: 2780 }
      ],
      cherries: [
        { x: 340, y: 235 },
        { x: 625, y: 165 },
        { x: 1565, y: 155 },
        { x: 2070, y: 215 },
        { x: 2700, y: 205 }
      ]
    }
  ];

  // Input State
  const keys = { left: false, right: false, up: false, down: false, a: false, b: false };
  const justPressed = { a: false, b: false };

  function setKey(k, state) {
    if (state && !keys[k]) {
      if (k === 'a') justPressed.a = true;
      if (k === 'b') justPressed.b = true;
    }
    keys[k] = state;
  }

  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': setKey('left', true); break;
      case 'ArrowRight': case 'KeyD': setKey('right', true); break;
      case 'ArrowUp': case 'KeyW': setKey('up', true); break;
      case 'ArrowDown': case 'KeyS': setKey('down', true); break;
      case 'Space': case 'KeyX': case 'KeyK': setKey('a', true); break;
      case 'ShiftLeft': case 'ShiftRight': case 'KeyZ': case 'KeyJ': setKey('b', true); break;
    }
  });

  window.addEventListener('keyup', e => {
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': setKey('left', false); break;
      case 'ArrowRight': case 'KeyD': setKey('right', false); break;
      case 'ArrowUp': case 'KeyW': setKey('up', false); break;
      case 'ArrowDown': case 'KeyS': setKey('down', false); break;
      case 'Space': case 'KeyX': case 'KeyK': setKey('a', false); break;
      case 'ShiftLeft': case 'ShiftRight': case 'KeyZ': case 'KeyJ': setKey('b', false); break;
    }
  });

  document.querySelectorAll('[data-key]').forEach(btn => {
    const k = btn.dataset.key;
    const press = (e) => {
      e.preventDefault();
      btn.classList.add('active');
      setKey(k, true);
    };
    const release = (e) => {
      e.preventDefault();
      btn.classList.remove('active');
      setKey(k, false);
    };
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('touchcancel', release, { passive: false });
    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
  });

  // Game World Runtime State
  const GROUND_Y = 380;
  let gameState = 'select'; // 'select' | 'playing' | 'stageclear' | 'win' | 'gameover'
  let cherriesCollected = 0;
  let cameraX = 0;
  let globalTime = 0;

  let currentLevel = LEVELS[0];
  let player = null;
  let platforms = [];
  let sprouts = [];
  let enemies = [];
  let projectiles = [];
  let cherries = [];
  let particles = [];
  let boss = null;
  let hawkmouth = null;

  function initLevel(levelIdx) {
    currentLevelIdx = levelIdx;
    currentLevel = LEVELS[currentLevelIdx];
    const spec = CHARACTERS[selectedCharKey];
    cherriesCollected = 0;
    cameraX = 0;

    player = {
      x: 80,
      y: GROUND_Y - 42,
      w: 28,
      h: 42,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      hp: 2,
      maxHp: 2,
      invuln: 0,
      starTimer: 0,
      crouchCharge: 0,
      floatTimer: 0,
      holding: null,
      pluckTimer: 0,
      pluckTarget: null,
      spec
    };

    platforms = currentLevel.platforms.map(p => ({ ...p }));
    sprouts = currentLevel.sprouts.map(s => ({ ...s, pulled: false, respawnTimer: 0 }));
    enemies = currentLevel.enemies.map(e => ({
      ...e,
      w: 28,
      h: 30,
      vy: 0,
      alive: true,
      shootTimer: 1.6 + Math.random(),
      jumpTimer: 1.4 + Math.random()
    }));
    cherries = currentLevel.cherries.map(c => ({ ...c, collected: false }));

    const bx = currentLevel.worldWidth - 290;
    const isWart = currentLevel.bossType === 'wart';
    boss = {
      x: bx,
      y: GROUND_Y - (isWart ? 68 : 56),
      w: isWart ? 54 : 42,
      h: isWart ? 68 : 56,
      hp: currentLevel.bossHp,
      maxHp: currentLevel.bossHp,
      type: currentLevel.bossType,
      alive: true,
      shootTimer: 1.7,
      hurtTimer: 0,
      jumpTimer: 2.4,
      vy: 0
    };

    hawkmouth = {
      x: currentLevel.worldWidth - 110,
      y: GROUND_Y - 96,
      w: 64,
      h: 96,
      open: false
    };

    projectiles = [];
    particles = [];
    updateHud();
  }

  function updateHud() {
    hudLevel.textContent = currentLevel.code;
    hudChar.textContent = CHARACTERS[selectedCharKey].name;
    hudCherries.textContent = `${cherriesCollected} / 5`;
    hudScore.textContent = String(score).padStart(6, '0');

    hudHearts.innerHTML = '';
    for (let i = 0; i < player.maxHp; i++) {
      const span = document.createElement('span');
      span.className = 'heart ' + (i < player.hp ? 'full' : 'empty');
      span.textContent = '♥';
      hudHearts.appendChild(span);
    }
  }

  function spawnParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 140;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life: 0.45 + Math.random() * 0.25,
        color
      });
    }
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function damagePlayer() {
    if (player.invuln > 0 || player.starTimer > 0) return;
    player.hp -= 1;
    player.invuln = 1.6;
    player.vy = -280;
    sfx.hurt();
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#ff3b5c', 12);
    updateHud();
    if (player.hp <= 0) {
      endGame(false);
    }
  }

  function handleStageComplete() {
    sfx.win();
    if (currentLevelIdx < LEVELS.length - 1) {
      gameState = 'stageclear';
      const nextLv = LEVELS[currentLevelIdx + 1];
      document.getElementById('stage-title').textContent = `WORLD ${currentLevel.code} CLEAR!`;
      document.getElementById('stage-subtitle').textContent = `Next: World ${nextLv.code} — ${nextLv.name}`;
      syncCharCards();
      overlayStage.classList.add('active');
    } else {
      endGame(true);
    }
  }

  function endGame(won) {
    gameState = won ? 'win' : 'gameover';
    const title = document.getElementById('end-title');
    const msg = document.getElementById('end-message');
    const sc = document.getElementById('end-score');
    if (won) {
      sfx.win();
      title.textContent = 'SUBCON LIBERATED!';
      title.style.color = '#f7c948';
      msg.textContent = 'You defeated King Wart across all 5 Dream Worlds!';
    } else {
      title.textContent = 'GAME OVER';
      title.style.color = '#ff4d6d';
      msg.textContent = `Fell in World ${currentLevel.code} (${currentLevel.name}). Try another hero!`;
    }
    sc.textContent = `FINAL SCORE: ${score}`;
    overlayEnd.classList.add('active');
  }

  // Main Update Loop
  function update(dt) {
    globalTime += dt;
    if (gameState !== 'playing') return;

    const spec = player.spec;

    if (player.invuln > 0) player.invuln -= dt;
    if (player.starTimer > 0) player.starTimer -= dt;

    // Boss arena sprouts regrow after 4.5s so you never run out of ammo!
    for (const s of sprouts) {
      if (s.pulled && s.x > currentLevel.worldWidth - 650) {
        s.respawnTimer += dt;
        if (s.respawnTimer >= 4.5) {
          s.pulled = false;
          s.respawnTimer = 0;
        }
      }
    }

    // Plucking animation lock
    if (player.pluckTimer > 0) {
      player.pluckTimer -= dt;
      if (player.pluckTimer <= 0 && player.pluckTarget) {
        const t = player.pluckTarget;
        if (t.isEnemy) {
          t.enemy.alive = false;
          player.holding = { type: 'enemy', enemyType: t.enemy.type };
        } else {
          t.sprout.pulled = true;
          if (t.sprout.kind === 'heart') {
            player.hp = Math.min(player.maxHp, player.hp + 1);
            sfx.heart();
            spawnParticles(player.x + 14, player.y, '#ff3b5c', 12);
          } else {
            player.holding = { type: t.sprout.kind, fuse: 3.2 };
          }
        }
        player.pluckTarget = null;
        score += 100;
        updateHud();
      }
      return;
    }

    // Bob-omb fuse while holding
    if (player.holding && player.holding.type === 'bomb') {
      player.holding.fuse -= dt;
      if (player.holding.fuse <= 0) {
        spawnParticles(player.x + 14, player.y, '#ff922b', 18);
        sfx.hit();
        player.holding = null;
        damagePlayer();
      }
    }

    // Horizontal Movement (with icy friction in World 4-1)
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;

    if (moveDir !== 0) {
      player.facing = moveDir;
      if (currentLevel.slippery && player.grounded) {
        player.vx += (moveDir * spec.speed - player.vx) * Math.min(1, dt * 6);
      } else {
        player.vx = moveDir * spec.speed;
      }
    } else {
      const friction = (currentLevel.slippery && player.grounded) ? 0.94 : 0.72;
      player.vx *= friction;
      if (Math.abs(player.vx) < 8) player.vx = 0;
    }

    // Crouch Super-Jump Charge
    if (player.grounded && keys.down && moveDir === 0) {
      player.crouchCharge = Math.min(1.0, player.crouchCharge + dt * 1.4);
    } else if (!keys.down) {
      player.crouchCharge = Math.max(0, player.crouchCharge - dt * 3);
    }

    // Jump & Peach Hover
    if (justPressed.a && player.grounded) {
      const isSuper = player.crouchCharge >= 0.75;
      player.vy = isSuper ? spec.jumpForce * 1.32 : spec.jumpForce;
      player.grounded = false;
      player.crouchCharge = 0;
      player.floatTimer = spec.floatTime;
      if (isSuper) {
        sfx.superJump();
        spawnParticles(player.x + 14, player.y + player.h, '#fff3bf', 10);
      } else {
        sfx.jump();
      }
    }

    // Peach Hover Float
    let currentGravity = spec.gravity;
    if (!player.grounded && keys.a && player.vy > 0 && player.floatTimer > 0) {
      player.floatTimer -= dt;
      player.vy = 25;
      currentGravity = 0;
    }

    // Action Button B: Throw held item OR Pluck sprout / enemy
    if (justPressed.b) {
      if (player.holding) {
        sfx.throw();
        projectiles.push({
          x: player.x + (player.facing === 1 ? player.w : -18),
          y: player.y + 8,
          w: 20,
          h: 20,
          vx: player.facing * 450,
          vy: -110,
          kind: player.holding.type,
          fromPlayer: true
        });
        player.holding = null;
      } else if (player.grounded) {
        const standingEnemy = enemies.find(en =>
          en.alive &&
          Math.abs((player.y + player.h) - en.y) < 10 &&
          player.x + player.w > en.x &&
          player.x < en.x + en.w
        );
        if (standingEnemy) {
          sfx.pluck();
          player.pluckTimer = spec.pluckFrames / 60;
          player.pluckTarget = { isEnemy: true, enemy: standingEnemy };
        } else {
          const sprout = sprouts.find(s =>
            !s.pulled &&
            Math.abs((player.x + player.w / 2) - s.x) < 26 &&
            Math.abs((player.y + player.h) - s.y) < 14
          );
          if (sprout) {
            sfx.pluck();
            player.pluckTimer = spec.pluckFrames / 60;
            player.pluckTarget = { isEnemy: false, sprout };
          }
        }
      }
    }

    // Apply Gravity & Move Player
    const prevY = player.y;
    player.vy += currentGravity * dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    if (player.x < 10) player.x = 10;
    if (player.x > currentLevel.worldWidth - player.w - 10) {
      player.x = currentLevel.worldWidth - player.w - 10;
    }

    // Platform Collisions
    player.grounded = false;
    for (const p of platforms) {
      if (p.solid) {
        if (rectsOverlap(player, p)) {
          if (prevY + player.h <= p.y + 12 && player.vy >= 0) {
            player.y = p.y - player.h;
            player.vy = 0;
            player.grounded = true;
          } else if (player.vx > 0 && player.x + player.w - p.x < 18) {
            player.x = p.x - player.w;
          } else if (player.vx < 0 && (p.x + p.w) - player.x < 18) {
            player.x = p.x + p.w;
          }
        }
      } else {
        if (
          player.vy >= 0 &&
          prevY + player.h <= p.y + 10 &&
          player.y + player.h >= p.y &&
          player.x + player.w > p.x + 4 &&
          player.x < p.x + p.w - 4
        ) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.grounded = true;
        }
      }
    }

    // Ride on top of Enemies safely
    for (const en of enemies) {
      if (!en.alive) continue;
      if (
        player.vy >= 0 &&
        prevY + player.h <= en.y + 10 &&
        player.y + player.h >= en.y &&
        player.x + player.w > en.x + 2 &&
        player.x < en.x + en.w - 2
      ) {
        player.y = en.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.x += en.vx * dt;
      } else if (rectsOverlap(player, en)) {
        if (player.starTimer > 0) {
          en.alive = false;
          score += 300;
          sfx.hit();
          spawnParticles(en.x + 14, en.y + 15, '#ff6b6b', 10);
          updateHud();
        } else {
          damagePlayer();
        }
      }
    }

    // Pit Fall Check
    if (player.y > canvas.height + 40) {
      endGame(false);
      return;
    }

    // Update Enemies (Shy Guy, Snifit, Ninji, Beezo, Flurry)
    for (const en of enemies) {
      if (!en.alive) continue;
      en.x += en.vx * dt;
      if (en.x <= en.minX) {
        en.x = en.minX;
        en.vx = Math.abs(en.vx);
      } else if (en.x + en.w >= en.maxX) {
        en.x = en.maxX - en.w;
        en.vx = -Math.abs(en.vx);
      }

      if (en.type === 'ninji') {
        en.jumpTimer -= dt;
        if (en.jumpTimer <= 0 && en.vy === 0) {
          en.vy = -360;
          en.jumpTimer = 1.6;
        }
        en.vy += 950 * dt;
        en.y += en.vy * dt;
        if (en.y > GROUND_Y - en.h) {
          en.y = GROUND_Y - en.h;
          en.vy = 0;
        }
      } else if (en.type === 'beezo') {
        en.y += Math.sin(globalTime * 4 + en.x * 0.02) * 55 * dt;
      } else if (en.type === 'snifit') {
        en.shootTimer -= dt;
        if (en.shootTimer <= 0 && Math.abs(en.x - player.x) < 440) {
          en.shootTimer = 2.4;
          const dir = player.x < en.x ? -1 : 1;
          projectiles.push({
            x: en.x + (dir === 1 ? en.w : -10),
            y: en.y + 10,
            w: 10,
            h: 10,
            vx: dir * 240,
            vy: 0,
            kind: 'bullet',
            fromPlayer: false
          });
        }
      }
    }

    // Update Stage Boss (Birdo Pink, Tryclyde, Birdo Red, Fryguy, King Wart)
    if (boss && boss.alive) {
      if (boss.hurtTimer > 0) boss.hurtTimer -= dt;
      boss.jumpTimer -= dt;
      if (boss.jumpTimer <= 0 && boss.y >= GROUND_Y - boss.h - 1) {
        boss.vy = boss.type === 'fryguy' ? -410 : -330;
        boss.jumpTimer = boss.type === 'wart' ? 2.1 : 2.6;
      }
      boss.vy += 900 * dt;
      boss.y += boss.vy * dt;
      if (boss.y > GROUND_Y - boss.h) {
        boss.y = GROUND_Y - boss.h;
        boss.vy = 0;
      }

      if (Math.abs(player.x - boss.x) < 680) {
        boss.shootTimer -= dt;
        if (boss.shootTimer <= 0) {
          if (boss.type === 'birdo_pink') {
            boss.shootTimer = 2.0;
            projectiles.push({ x: boss.x - 24, y: boss.y + 14, w: 24, h: 18, vx: -225, vy: 0, kind: 'egg', fromPlayer: false });
          } else if (boss.type === 'tryclyde') {
            boss.shootTimer = 2.2;
            projectiles.push({ x: boss.x - 16, y: boss.y + 10, w: 14, h: 14, vx: -250, vy: -80, kind: 'fireball', fromPlayer: false });
            projectiles.push({ x: boss.x - 16, y: boss.y + 28, w: 14, h: 14, vx: -230, vy: 0, kind: 'fireball', fromPlayer: false });
          } else if (boss.type === 'birdo_red') {
            boss.shootTimer = 1.75;
            const shootFire = Math.random() < 0.45;
            projectiles.push({
              x: boss.x - 24,
              y: boss.y + 14,
              w: shootFire ? 16 : 24,
              h: shootFire ? 16 : 18,
              vx: shootFire ? -275 : -235,
              vy: 0,
              kind: shootFire ? 'fireball' : 'egg',
              fromPlayer: false
            });
          } else if (boss.type === 'fryguy') {
            boss.shootTimer = 1.65;
            projectiles.push({ x: boss.x - 14, y: boss.y + 18, w: 14, h: 14, vx: -245, vy: -140, kind: 'fireball', fromPlayer: false });
            projectiles.push({ x: boss.x - 14, y: boss.y + 18, w: 14, h: 14, vx: -180, vy: -220, kind: 'fireball', fromPlayer: false });
          } else if (boss.type === 'wart') {
            boss.shootTimer = 1.6;
            [-140, -40, 50].forEach(vy => {
              projectiles.push({ x: boss.x - 18, y: boss.y + 20, w: 16, h: 16, vx: -255, vy, kind: 'bubble', fromPlayer: false });
            });
          }
        }
      }

      if (rectsOverlap(player, boss)) {
        damagePlayer();
      }
    }

    // Update Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      if (pr.fromPlayer) {
        pr.vy += 680 * dt;
      } else if (pr.kind === 'fireball' || pr.kind === 'bubble') {
        pr.vy += 320 * dt;
        if (pr.y > GROUND_Y - pr.h) {
          pr.y = GROUND_Y - pr.h;
          pr.vy = -220;
        }
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      // Rideable / liftable Birdo Eggs
      if (pr.kind === 'egg' && !pr.fromPlayer) {
        if (
          player.vy >= 0 &&
          prevY + player.h <= pr.y + 10 &&
          player.y + player.h >= pr.y &&
          player.x + player.w > pr.x &&
          player.x < pr.x + pr.w
        ) {
          player.y = pr.y - player.h;
          player.vy = 0;
          player.grounded = true;
          player.x += pr.vx * dt;
          if (justPressed.b && !player.holding) {
            sfx.pluck();
            player.holding = { type: 'egg' };
            projectiles.splice(i, 1);
            continue;
          }
        } else if (rectsOverlap(player, pr)) {
          damagePlayer();
          projectiles.splice(i, 1);
          continue;
        }
      } else if (!pr.fromPlayer) {
        if (rectsOverlap(player, pr)) {
          damagePlayer();
          projectiles.splice(i, 1);
          continue;
        }
      }

      // Player-thrown projectiles
      if (pr.fromPlayer) {
        let hitSomething = false;
        for (const en of enemies) {
          if (en.alive && rectsOverlap(pr, en)) {
            en.alive = false;
            hitSomething = true;
            score += 200;
            sfx.hit();
            spawnParticles(en.x + 14, en.y + 15, '#ffd43b', 10);
            updateHud();
            break;
          }
        }

        if (!hitSomething && boss && boss.alive && rectsOverlap(pr, boss)) {
          hitSomething = true;
          if (boss.hurtTimer <= 0) {
            boss.hp -= 1;
            boss.hurtTimer = 0.55;
            score += 500;
            sfx.hit();
            spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, '#ff85b3', 16);
            updateHud();
            if (boss.hp <= 0) {
              boss.alive = false;
              hawkmouth.open = true;
              score += 2500;
              sfx.win();
              spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, '#f7c948', 30);
              updateHud();
            }
          }
        }

        if (hitSomething || pr.y > GROUND_Y) {
          if (pr.kind === 'bomb') {
            spawnParticles(pr.x, pr.y, '#ff922b', 18);
            sfx.hit();
          }
          projectiles.splice(i, 1);
          continue;
        }
      }

      if (pr.x < cameraX - 120 || pr.x > cameraX + canvas.width + 220) {
        projectiles.splice(i, 1);
      }
    }

    // Collect Cherries
    for (const ch of cherries) {
      if (!ch.collected && rectsOverlap(player, { x: ch.x - 10, y: ch.y - 10, w: 20, h: 20 })) {
        ch.collected = true;
        cherriesCollected += 1;
        score += 150;
        sfx.cherry();
        spawnParticles(ch.x, ch.y, '#ff4d6d', 8);
        if (cherriesCollected >= 5) {
          player.starTimer = 7.0;
          player.hp = player.maxHp;
          sfx.win();
        }
        updateHud();
      }
    }

    // Enter Hawkmouth Gate
    if (hawkmouth.open && rectsOverlap(player, hawkmouth)) {
      score += 1000;
      updateHud();
      handleStageComplete();
      return;
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 400 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Camera Follow
    const targetCam = player.x - canvas.width * 0.36;
    cameraX += (targetCam - cameraX) * Math.min(1, dt * 8);
    cameraX = Math.max(0, Math.min(currentLevel.worldWidth - canvas.width, cameraX));

    justPressed.a = false;
    justPressed.b = false;
  }

  // Rendering
  function draw() {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, currentLevel.skyTop);
    grad.addColorStop(1, currentLevel.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Parallax Clouds / Embers
    ctx.fillStyle = currentLevel.code === '5-1' ? 'rgba(255, 107, 107, 0.35)' : 'rgba(255, 255, 255, 0.72)';
    for (let i = 0; i < 8; i++) {
      const cx = ((i * 340 - cameraX * 0.25) % 2400 + 2400) % 2400 - 150;
      const cy = 55 + (i % 3) * 32;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 6, 26, 0, Math.PI * 2);
      ctx.arc(cx + 44, cy, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    // Parallax Background Pyramids / Peaks / Castle Towers
    for (let i = 0; i < 6; i++) {
      const hx = ((i * 480 - cameraX * 0.45) % 2600 + 2600) % 2600 - 200;
      ctx.fillStyle = currentLevel.hillColor;
      if (currentLevel.code === '5-1') {
        ctx.fillRect(hx + 40, GROUND_Y - 160, 110, 160);
      } else {
        ctx.beginPath();
        ctx.moveTo(hx, GROUND_Y);
        ctx.lineTo(hx + 110, GROUND_Y - 140);
        ctx.lineTo(hx + 220, GROUND_Y);
        ctx.fill();
      }
    }

    if (!player) return;

    ctx.save();
    ctx.translate(-Math.floor(cameraX), 0);

    // Platforms
    for (const p of platforms) {
      if (p.theme === 'grass') {
        ctx.fillStyle = '#c97a3a';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#a85d24';
        for (let gx = p.x; gx < p.x + p.w; gx += 32) {
          ctx.fillRect(gx, p.y + 16, 16, 16);
          ctx.fillRect(gx + 16, p.y + 32, 16, 16);
        }
        ctx.fillStyle = '#2fb344';
        ctx.fillRect(p.x, p.y, p.w, 12);
        ctx.fillStyle = '#69db7c';
        ctx.fillRect(p.x, p.y, p.w, 4);
      } else if (p.theme === 'sand') {
        ctx.fillStyle = '#e67700';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(p.x, p.y, p.w, 12);
      } else if (p.theme === 'sandstone') {
        ctx.fillStyle = '#f08c00';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = '#fff3bf';
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      } else if (p.theme === 'ice') {
        ctx.fillStyle = '#339af0';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#e7f5ff';
        ctx.fillRect(p.x, p.y, p.w, 12);
      } else if (p.theme === 'ice_ledge') {
        ctx.fillStyle = '#a5d8ff';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x, p.y, p.w, 5);
      } else if (p.theme === 'castle') {
        ctx.fillStyle = '#343a40';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#fa5252';
        ctx.fillRect(p.x, p.y, p.w, 8);
      } else if (p.theme === 'stone') {
        ctx.fillStyle = '#495057';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#868e96';
        ctx.fillRect(p.x, p.y, p.w, 10);
      } else if (p.theme === 'log') {
        ctx.fillStyle = '#8d5524';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = '#4a2511';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      } else if (p.theme === 'cloud') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#d0ebff';
        ctx.fillRect(p.x, p.y + p.h - 5, p.w, 5);
      }
    }

    // Hawkmouth Gate
    ctx.fillStyle = hawkmouth.open ? '#2b2d42' : '#6c757d';
    ctx.fillRect(hawkmouth.x, hawkmouth.y, hawkmouth.w, hawkmouth.h);
    ctx.strokeStyle = '#f7c948';
    ctx.lineWidth = 4;
    ctx.strokeRect(hawkmouth.x, hawkmouth.y, hawkmouth.w, hawkmouth.h);
    ctx.fillStyle = hawkmouth.open ? '#ffd43b' : '#adb5bd';
    ctx.fillRect(hawkmouth.x + 12, hawkmouth.y + 16, 12, 10);
    ctx.fillRect(hawkmouth.x + 40, hawkmouth.y + 16, 12, 10);
    if (hawkmouth.open) {
      ctx.fillStyle = '#ffec99';
      ctx.fillRect(hawkmouth.x + 14, hawkmouth.y + 38, hawkmouth.w - 28, hawkmouth.h - 42);
    }

    // Grass Sprouts (Hearts have a pink leaf tip!)
    for (const s of sprouts) {
      if (s.pulled) continue;
      const sway = Math.sin(globalTime * 6 + s.x) * 3;
      ctx.strokeStyle = s.kind === 'heart' ? '#ff3b5c' : '#2b8a3e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - 7 + sway, s.y - 14);
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + sway, s.y - 17);
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + 7 + sway, s.y - 14);
      ctx.stroke();
    }

    // Cherries
    for (const ch of cherries) {
      if (ch.collected) continue;
      const bob = Math.sin(globalTime * 5 + ch.x) * 3;
      ctx.strokeStyle = '#2b8a3e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ch.x - 5, ch.y + bob);
      ctx.lineTo(ch.x + 2, ch.y - 10 + bob);
      ctx.lineTo(ch.x + 6, ch.y + 2 + bob);
      ctx.stroke();
      ctx.fillStyle = '#e03131';
      ctx.beginPath();
      ctx.arc(ch.x - 5, ch.y + 2 + bob, 5, 0, Math.PI * 2);
      ctx.arc(ch.x + 6, ch.y + 4 + bob, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies
    for (const en of enemies) {
      if (!en.alive) continue;
      if (en.type === 'ninji') {
        ctx.fillStyle = '#212529';
        ctx.fillRect(en.x, en.y, en.w, en.h);
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(en.x + 6, en.y + 8, 5, 5);
        ctx.fillRect(en.x + 17, en.y + 8, 5, 5);
      } else if (en.type === 'beezo') {
        ctx.fillStyle = '#f03e3e';
        ctx.fillRect(en.x, en.y + 6, en.w, en.h - 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(en.x + 6, en.y, 14, 7);
        ctx.fillRect(en.x + 4, en.y + 10, 12, 12);
      } else if (en.type === 'flurry') {
        ctx.fillStyle = '#e7f5ff';
        ctx.beginPath();
        ctx.arc(en.x + 14, en.y + 15, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1864ab';
        ctx.fillRect(en.x + 7, en.y + 10, 4, 5);
        ctx.fillRect(en.x + 16, en.y + 10, 4, 5);
      } else {
        ctx.fillStyle = en.type === 'snifit' ? '#364fc7' : '#e03131';
        ctx.fillRect(en.x, en.y, en.w, en.h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(en.x + 4, en.y + 4, en.w - 8, 16);
        ctx.fillStyle = '#111';
        ctx.fillRect(en.x + 7, en.y + 8, 4, 5);
        ctx.fillRect(en.x + 17, en.y + 8, 4, 5);
        if (en.type === 'snifit') ctx.fillRect(en.x + 11, en.y + 14, 6, 6);
      }
    }

    // Stage Boss
    if (boss && boss.alive) {
      if (boss.hurtTimer <= 0 || Math.floor(globalTime * 20) % 2 === 0) {
        if (boss.type === 'birdo_pink' || boss.type === 'birdo_red') {
          ctx.fillStyle = boss.type === 'birdo_red' ? '#e03131' : '#ff6b9d';
          ctx.fillRect(boss.x + 8, boss.y + 14, 30, 42);
          ctx.fillRect(boss.x - 6, boss.y + 12, 18, 16);
          ctx.fillStyle = '#2b2d42';
          ctx.fillRect(boss.x - 6, boss.y + 15, 5, 10);
          ctx.fillStyle = '#ffd43b';
          ctx.fillRect(boss.x + 16, boss.y, 16, 12);
          ctx.fillStyle = '#fff';
          ctx.fillRect(boss.x + 12, boss.y + 8, 7, 7);
          ctx.fillStyle = '#000';
          ctx.fillRect(boss.x + 12, boss.y + 10, 3, 4);
        } else if (boss.type === 'tryclyde') {
          ctx.fillStyle = '#e8590c';
          ctx.fillRect(boss.x + 6, boss.y + 16, 32, 40);
          ctx.fillStyle = '#ff922b';
          ctx.fillRect(boss.x - 4, boss.y + 4, 22, 14);
          ctx.fillRect(boss.x + 14, boss.y, 22, 14);
          ctx.fillRect(boss.x - 4, boss.y + 22, 22, 14);
        } else if (boss.type === 'fryguy') {
          ctx.fillStyle = '#ff6b6b';
          ctx.beginPath();
          ctx.arc(boss.x + 21, boss.y + 30, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffd43b';
          ctx.beginPath();
          ctx.arc(boss.x + 21, boss.y + 32, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#111';
          ctx.fillRect(boss.x + 12, boss.y + 24, 5, 6);
          ctx.fillRect(boss.x + 24, boss.y + 24, 5, 6);
        } else if (boss.type === 'wart') {
          // King Wart (Frog King!)
          ctx.fillStyle = '#2b8a3e';
          ctx.fillRect(boss.x + 4, boss.y + 14, 46, 54);
          ctx.fillStyle = '#ffe066';
          ctx.fillRect(boss.x + 8, boss.y + 32, 28, 30);
          // Gold Crown
          ctx.fillStyle = '#fcc419';
          ctx.fillRect(boss.x + 14, boss.y, 26, 12);
          // Eyes
          ctx.fillStyle = '#fff';
          ctx.fillRect(boss.x + 10, boss.y + 12, 9, 9);
          ctx.fillStyle = '#e03131';
          ctx.fillRect(boss.x + 10, boss.y + 14, 4, 5);
        }
      }
      // Boss HP Bar
      ctx.fillStyle = '#000';
      ctx.fillRect(boss.x, boss.y - 14, boss.w, 6);
      ctx.fillStyle = '#ff3b5c';
      ctx.fillRect(boss.x + 1, boss.y - 13, ((boss.w - 2) * boss.hp) / boss.maxHp, 4);
    }

    // Projectiles
    for (const pr of projectiles) {
      if (pr.kind === 'turnip') {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(pr.x + 10, pr.y + 10, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2b8a3e';
        ctx.fillRect(pr.x + 6, pr.y - 4, 8, 6);
      } else if (pr.kind === 'bomb') {
        ctx.fillStyle = '#212529';
        ctx.beginPath();
        ctx.arc(pr.x + 10, pr.y + 10, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff922b';
        ctx.fillRect(pr.x + 8, pr.y - 4, 4, 5);
      } else if (pr.kind === 'egg') {
        ctx.fillStyle = '#fff9db';
        ctx.beginPath();
        ctx.ellipse(pr.x + 12, pr.y + 9, 12, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f08c00';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (pr.kind === 'fireball') {
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(pr.x + 7, pr.y + 7, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath();
        ctx.arc(pr.x + 7, pr.y + 7, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'bubble') {
        ctx.fillStyle = 'rgba(116, 192, 252, 0.85)';
        ctx.beginPath();
        ctx.arc(pr.x + 8, pr.y + 8, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (pr.kind === 'enemy') {
        ctx.fillStyle = '#e03131';
        ctx.fillRect(pr.x, pr.y, 22, 22);
        ctx.fillStyle = '#fff';
        ctx.fillRect(pr.x + 4, pr.y + 4, 14, 12);
      } else {
        ctx.fillStyle = '#212529';
        ctx.beginPath();
        ctx.arc(pr.x + 5, pr.y + 5, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player Character
    const flash = player.invuln > 0 && Math.floor(globalTime * 18) % 2 === 0;
    if (!flash) {
      const crouchOffset = player.crouchCharge > 0.1 ? 8 : 0;
      const py = player.y + crouchOffset;
      const ph = player.h - crouchOffset;

      if (player.starTimer > 0) {
        ctx.strokeStyle = `hsl(${(globalTime * 400) % 360}, 95%, 60%)`;
        ctx.lineWidth = 4;
        ctx.strokeRect(player.x - 3, py - 3, player.w + 6, ph + 6);
      } else if (player.crouchCharge >= 0.75) {
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 3;
        ctx.strokeRect(player.x - 2, py - 2, player.w + 4, ph + 4);
      }

      ctx.fillStyle = player.spec.overalls;
      ctx.fillRect(player.x + 4, py + ph * 0.48, player.w - 8, ph * 0.52);

      ctx.fillStyle = player.spec.shirt;
      ctx.fillRect(player.x + 2, py + ph * 0.32, player.w - 4, ph * 0.25);

      ctx.fillStyle = '#ffcca6';
      ctx.fillRect(player.x + 5, py + 8, player.w - 10, 13);

      ctx.fillStyle = '#111';
      const eyeX = player.facing === 1 ? player.x + player.w - 9 : player.x + 6;
      ctx.fillRect(eyeX, py + 11, 3, 4);

      ctx.fillStyle = player.spec.hat;
      ctx.fillRect(player.x + 2, py, player.w - 4, 9);
    }

    // Held Item Overhead
    if (player.holding) {
      const hx = player.x + 4;
      const hy = player.y - 22;
      if (player.holding.type === 'turnip') {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(hx + 10, hy + 10, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2b8a3e';
        ctx.fillRect(hx + 6, hy - 4, 8, 6);
      } else if (player.holding.type === 'bomb') {
        ctx.fillStyle = Math.floor(globalTime * 16) % 2 === 0 ? '#212529' : '#e03131';
        ctx.beginPath();
        ctx.arc(hx + 10, hy + 10, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (player.holding.type === 'egg') {
        ctx.fillStyle = '#fff9db';
        ctx.beginPath();
        ctx.ellipse(hx + 10, hy + 10, 12, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (player.holding.type === 'enemy') {
        ctx.fillStyle = '#e03131';
        ctx.fillRect(hx, hy, 20, 20);
        ctx.fillStyle = '#fff';
        ctx.fillRect(hx + 3, hy + 3, 14, 10);
      }
    }

    // Particles
    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }

    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  document.getElementById('btn-start').addEventListener('click', () => {
    overlaySelect.classList.remove('active');
    score = 0;
    initLevel(currentLevelIdx);
    gameState = 'playing';
  });

  document.getElementById('btn-next-level').addEventListener('click', () => {
    overlayStage.classList.remove('active');
    initLevel(currentLevelIdx + 1);
    gameState = 'playing';
  });

  document.getElementById('btn-restart').addEventListener('click', () => {
    overlayEnd.classList.remove('active');
    overlaySelect.classList.add('active');
    gameState = 'select';
  });

  initLevel(0);
  gameState = 'select';
  requestAnimationFrame(loop);
})();
