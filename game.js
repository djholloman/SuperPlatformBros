(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const overlaySelect = document.getElementById('overlay-select');
  const overlayEnd = document.getElementById('overlay-end');
  const hudChar = document.getElementById('hud-char');
  const hudHearts = document.getElementById('hud-hearts');
  const hudCherries = document.getElementById('hud-cherries');
  const hudScore = document.getElementById('hud-score');
  const btnMute = document.getElementById('btn-mute');

  // Simple WebAudio Retro Synthesizer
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

  // Character Profiles (Authentic SMB2 Archetypes)
  const CHARACTERS = {
    mario: {
      name: 'MARIO',
      speed: 235,
      jumpForce: -510,
      gravity: 1220,
      floatTime: 0,
      pluckFrames: 12,
      hat: '#e52521',
      shirt: '#e52521',
      overalls: '#1e50d8'
    },
    luigi: {
      name: 'LUIGI',
      speed: 225,
      jumpForce: -575,
      gravity: 1120,
      floatTime: 0,
      pluckFrames: 13,
      hat: '#2bb62b',
      shirt: '#2bb62b',
      overalls: '#1e50d8'
    },
    peach: {
      name: 'PEACH',
      speed: 215,
      jumpForce: -490,
      gravity: 1180,
      floatTime: 1.35, // Iconic hover float!
      pluckFrames: 15,
      hat: '#f7c948',
      shirt: '#ff85b3',
      overalls: '#ff5c97'
    },
    toad: {
      name: 'TOAD',
      speed: 280,
      jumpForce: -495,
      gravity: 1260,
      floatTime: 0,
      pluckFrames: 6, // Fastest plucking!
      hat: '#ffffff',
      shirt: '#1e50d8',
      overalls: '#ffffff'
    }
  };

  let selectedCharKey = 'mario';

  // Character selection UI
  document.querySelectorAll('.char-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.char-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedCharKey = card.dataset.char;
    });
  });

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

  // Mobile Touch Controls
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

  // Game World Constants & State
  const WORLD_WIDTH = 3400;
  const GROUND_Y = 380;

  let gameState = 'select'; // 'select' | 'playing' | 'win' | 'gameover'
  let score = 0;
  let cherriesCollected = 0;
  let cameraX = 0;
  let globalTime = 0;

  let player = null;
  let platforms = [];
  let sprouts = [];
  let items = [];
  let enemies = [];
  let projectiles = [];
  let cherries = [];
  let particles = [];
  let birdo = null;
  let hawkmouth = null;

  function initLevel() {
    const spec = CHARACTERS[selectedCharKey];
    score = 0;
    cherriesCollected = 0;
    cameraX = 0;

    player = {
      x: 90,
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
      crouchCharge: 0,
      floatTimer: 0,
      holding: null, // { type: 'turnip' | 'bomb' | 'enemy', data: ... }
      pluckTimer: 0,
      pluckTarget: null,
      spec
    };

    // Solid ground + jump-through semi-solid platforms (SMB2 style logs & hills)
    platforms = [
      // Main Ground segments with a small pit
      { x: 0, y: GROUND_Y, w: 1150, h: 70, solid: true, theme: 'grass' },
      { x: 1250, y: GROUND_Y, w: 1200, h: 70, solid: true, theme: 'grass' },
      { x: 2520, y: GROUND_Y, w: 880, h: 70, solid: true, theme: 'stone' },

      // Elevated semi-solid platforms (can jump up through them!)
      { x: 240, y: 285, w: 140, h: 18, solid: false, theme: 'log' },
      { x: 470, y: 220, w: 160, h: 18, solid: false, theme: 'log' },
      { x: 760, y: 270, w: 180, h: 18, solid: false, theme: 'log' },
      { x: 1120, y: 295, w: 160, h: 18, solid: false, theme: 'cloud' },
      { x: 1420, y: 255, w: 190, h: 18, solid: false, theme: 'log' },
      { x: 1720, y: 195, w: 150, h: 18, solid: false, theme: 'cloud' },
      { x: 2020, y: 265, w: 200, h: 18, solid: false, theme: 'log' },
      { x: 2680, y: 260, w: 130, h: 18, solid: false, theme: 'log' }
    ];

    // Pluckable grass tufts (Turnips & Bob-ombs)
    sprouts = [
      { x: 190, y: GROUND_Y, kind: 'turnip', pulled: false },
      { x: 300, y: 285, kind: 'turnip', pulled: false },
      { x: 540, y: 220, kind: 'bomb', pulled: false },
      { x: 670, y: GROUND_Y, kind: 'turnip', pulled: false },
      { x: 840, y: 270, kind: 'turnip', pulled: false },
      { x: 1020, y: GROUND_Y, kind: 'bomb', pulled: false },
      { x: 1350, y: GROUND_Y, kind: 'turnip', pulled: false },
      { x: 1500, y: 255, kind: 'turnip', pulled: false },
      { x: 1880, y: GROUND_Y, kind: 'bomb', pulled: false },
      { x: 2110, y: 265, kind: 'turnip', pulled: false },
      { x: 2320, y: GROUND_Y, kind: 'turnip', pulled: false },
      // Boss arena sprouts
      { x: 2620, y: GROUND_Y, kind: 'turnip', pulled: false },
      { x: 2740, y: 260, kind: 'turnip', pulled: false },
      { x: 2840, y: GROUND_Y, kind: 'turnip', pulled: false },
      { x: 2960, y: GROUND_Y, kind: 'turnip', pulled: false }
    ];

    // Shy Guys & Snifits (you can ride on them and pick them up!)
    enemies = [
      { x: 430, y: GROUND_Y - 30, w: 28, h: 30, vx: -65, vy: 0, type: 'shyguy', minX: 330, maxX: 620, alive: true },
      { x: 860, y: 270 - 30, w: 28, h: 30, vx: 60, vy: 0, type: 'shyguy', minX: 765, maxX: 910, alive: true },
      { x: 1080, y: GROUND_Y - 30, w: 28, h: 30, vx: -75, vy: 0, type: 'snifit', minX: 930, maxX: 1120, alive: true, shootTimer: 2.0 },
      { x: 1550, y: GROUND_Y - 30, w: 28, h: 30, vx: -80, vy: 0, type: 'shyguy', minX: 1380, maxX: 1750, alive: true },
      { x: 1780, y: 195 - 30, w: 28, h: 30, vx: 55, vy: 0, type: 'shyguy', minX: 1725, maxX: 1840, alive: true },
      { x: 2150, y: GROUND_Y - 30, w: 28, h: 30, vx: -85, vy: 0, type: 'snifit', minX: 1950, maxX: 2380, alive: true, shootTimer: 1.5 }
    ];

    // Cherries (Collect 5 for a Starman!)
    cherries = [
      { x: 295, y: 245, collected: false },
      { x: 545, y: 175, collected: false },
      { x: 1195, y: 240, collected: false },
      { x: 1790, y: 145, collected: false },
      { x: 2260, y: 330, collected: false }
    ];

    // Boss: Birdo!
    birdo = {
      x: 3120,
      y: GROUND_Y - 56,
      w: 42,
      h: 56,
      hp: 3,
      alive: true,
      shootTimer: 1.8,
      hurtTimer: 0,
      jumpTimer: 2.6,
      vy: 0
    };

    // Goal: Hawkmouth Gate
    hawkmouth = {
      x: 3290,
      y: GROUND_Y - 96,
      w: 64,
      h: 96,
      open: false
    };

    projectiles = [];
    items = [];
    particles = [];
    updateHud();
  }

  function updateHud() {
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

  function endGame(won) {
    gameState = won ? 'win' : 'gameover';
    const title = document.getElementById('end-title');
    const msg = document.getElementById('end-message');
    const sc = document.getElementById('end-score');
    if (won) {
      sfx.win();
      title.textContent = 'SUBCON SAVED!';
      title.style.color = '#f7c948';
      msg.textContent = 'You defeated Birdo and stepped through the Hawkmouth gate!';
    } else {
      title.textContent = 'GAME OVER';
      title.style.color = '#ff4d6d';
      msg.textContent = 'Wart’s minions got the best of you. Try another hero!';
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
          player.holding = { type: t.sprout.kind, fuse: 3.0 };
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

    // Horizontal Movement
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;

    if (moveDir !== 0) {
      player.facing = moveDir;
      player.vx = moveDir * spec.speed;
    } else {
      player.vx *= 0.72;
      if (Math.abs(player.vx) < 8) player.vx = 0;
    }

    // Crouch Super-Jump Charge (Signature SMB2 mechanic!)
    if (player.grounded && keys.down && moveDir === 0) {
      player.crouchCharge = Math.min(1.0, player.crouchCharge + dt * 1.4);
    } else if (!keys.down) {
      player.crouchCharge = Math.max(0, player.crouchCharge - dt * 3);
    }

    // Jump & Peach Hover
    if (justPressed.a) {
      if (player.grounded) {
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
    }

    // Peach Hover Float while holding A in midair
    let currentGravity = spec.gravity;
    if (!player.grounded && keys.a && player.vy > 0 && player.floatTimer > 0) {
      player.floatTimer -= dt;
      player.vy = 25;
      currentGravity = 0;
    }

    // Action Button B: Throw held item OR Pluck sprout / enemy beneath feet
    if (justPressed.b) {
      if (player.holding) {
        // Throw projectile!
        sfx.throw();
        projectiles.push({
          x: player.x + (player.facing === 1 ? player.w : -18),
          y: player.y + 8,
          w: 20,
          h: 20,
          vx: player.facing * 440,
          vy: -110,
          kind: player.holding.type,
          fromPlayer: true,
          bounces: 0
        });
        player.holding = null;
      } else if (player.grounded) {
        // Check if standing on an enemy first (classic SMB2 ride & lift!)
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
          // Check nearby grass sprout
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
    if (player.x > WORLD_WIDTH - player.w - 10) player.x = WORLD_WIDTH - player.w - 10;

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
        // One-way semi-solid platform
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

    // Ride on top of Shy Guys / Snifits safely! (Core SMB2 mechanic)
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

    // Update Enemies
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

      if (en.type === 'snifit') {
        en.shootTimer -= dt;
        if (en.shootTimer <= 0 && Math.abs(en.x - player.x) < 420) {
          en.shootTimer = 2.6;
          const dir = player.x < en.x ? -1 : 1;
          projectiles.push({
            x: en.x + (dir === 1 ? en.w : -10),
            y: en.y + 10,
            w: 10,
            h: 10,
            vx: dir * 230,
            vy: 0,
            kind: 'bullet',
            fromPlayer: false
          });
        }
      }
    }

    // Update Birdo Boss
    if (birdo && birdo.alive) {
      if (birdo.hurtTimer > 0) birdo.hurtTimer -= dt;
      birdo.jumpTimer -= dt;
      if (birdo.jumpTimer <= 0 && birdo.y >= GROUND_Y - birdo.h - 1) {
        birdo.vy = -340;
        birdo.jumpTimer = 2.8;
      }
      birdo.vy += 900 * dt;
      birdo.y += birdo.vy * dt;
      if (birdo.y > GROUND_Y - birdo.h) {
        birdo.y = GROUND_Y - birdo.h;
        birdo.vy = 0;
      }

      // Birdo shoots rideable eggs!
      if (Math.abs(player.x - birdo.x) < 650) {
        birdo.shootTimer -= dt;
        if (birdo.shootTimer <= 0) {
          birdo.shootTimer = 2.1;
          projectiles.push({
            x: birdo.x - 24,
            y: birdo.y + 14,
            w: 24,
            h: 18,
            vx: -220,
            vy: 0,
            kind: 'egg',
            fromPlayer: false
          });
        }
      }

      if (rectsOverlap(player, birdo)) {
        damagePlayer();
      }
    }

    // Update Projectiles (Turnips, Bombs, Enemies, Birdo Eggs)
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      if (pr.fromPlayer) {
        pr.vy += 680 * dt;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      // Egg interaction: Player can ride on Birdo's eggs or pick them up!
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
      } else if (!pr.fromPlayer && pr.kind === 'bullet') {
        if (rectsOverlap(player, pr)) {
          damagePlayer();
          projectiles.splice(i, 1);
          continue;
        }
      }

      // Player-thrown projectiles hitting enemies or Birdo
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

        if (!hitSomething && birdo && birdo.alive && rectsOverlap(pr, birdo)) {
          hitSomething = true;
          if (birdo.hurtTimer <= 0) {
            birdo.hp -= 1;
            birdo.hurtTimer = 0.6;
            score += 500;
            sfx.hit();
            spawnParticles(birdo.x + 20, birdo.y + 25, '#ff85b3', 16);
            updateHud();
            if (birdo.hp <= 0) {
              birdo.alive = false;
              hawkmouth.open = true;
              score += 2000;
              sfx.win();
              spawnParticles(birdo.x + 20, birdo.y + 28, '#f7c948', 28);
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

      if (pr.x < cameraX - 100 || pr.x > cameraX + canvas.width + 200) {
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

    // Enter Hawkmouth Gate after defeating Birdo
    if (hawkmouth.open && rectsOverlap(player, hawkmouth)) {
      score += 1000;
      updateHud();
      endGame(true);
      return;
    }

    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 400 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Smooth Camera Follow
    const targetCam = player.x - canvas.width * 0.36;
    cameraX += (targetCam - cameraX) * Math.min(1, dt * 8);
    cameraX = Math.max(0, Math.min(WORLD_WIDTH - canvas.width, cameraX));

    // Clear edge-triggered button presses
    justPressed.a = false;
    justPressed.b = false;
  }

  // Rendering
  function draw() {
    // Subcon Sky Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#4dabf7');
    grad.addColorStop(1, '#a5d8ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Parallax Distant Hills & Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 8; i++) {
      const cx = ((i * 340 - cameraX * 0.25) % 2400 + 2400) % 2400 - 150;
      const cy = 55 + (i % 3) * 32;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 6, 28, 0, Math.PI * 2);
      ctx.arc(cx + 46, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant Subcon Pyramids/Hills
    for (let i = 0; i < 6; i++) {
      const hx = ((i * 480 - cameraX * 0.45) % 2600 + 2600) % 2600 - 200;
      ctx.fillStyle = '#74c0fc';
      ctx.beginPath();
      ctx.moveTo(hx, GROUND_Y);
      ctx.lineTo(hx + 110, GROUND_Y - 140);
      ctx.lineTo(hx + 220, GROUND_Y);
      ctx.fill();
    }

    if (!player) return;

    ctx.save();
    ctx.translate(-Math.floor(cameraX), 0);

    // Draw Platforms & Ground
    for (const p of platforms) {
      if (p.theme === 'grass') {
        // Checkered Subcon dirt
        ctx.fillStyle = '#c97a3a';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#a85d24';
        for (let gx = p.x; gx < p.x + p.w; gx += 32) {
          ctx.fillRect(gx, p.y + 16, 16, 16);
          ctx.fillRect(gx + 16, p.y + 32, 16, 16);
        }
        // Lush green top rim
        ctx.fillStyle = '#2fb344';
        ctx.fillRect(p.x, p.y, p.w, 12);
        ctx.fillStyle = '#69db7c';
        ctx.fillRect(p.x, p.y, p.w, 4);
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

    // Draw Hawkmouth Goal Gate
    ctx.fillStyle = hawkmouth.open ? '#2b2d42' : '#6c757d';
    ctx.fillRect(hawkmouth.x, hawkmouth.y, hawkmouth.w, hawkmouth.h);
    ctx.strokeStyle = '#f7c948';
    ctx.lineWidth = 4;
    ctx.strokeRect(hawkmouth.x, hawkmouth.y, hawkmouth.w, hawkmouth.h);
    // Hawk beak/eyes motif
    ctx.fillStyle = hawkmouth.open ? '#ffd43b' : '#adb5bd';
    ctx.fillRect(hawkmouth.x + 12, hawkmouth.y + 16, 12, 10);
    ctx.fillRect(hawkmouth.x + 40, hawkmouth.y + 16, 12, 10);
    if (hawkmouth.open) {
      ctx.fillStyle = '#ffec99';
      ctx.fillRect(hawkmouth.x + 14, hawkmouth.y + 38, hawkmouth.w - 28, hawkmouth.h - 42);
    }

    // Draw Pluckable Grass Sprouts
    for (const s of sprouts) {
      if (s.pulled) continue;
      const sway = Math.sin(globalTime * 6 + s.x) * 3;
      ctx.strokeStyle = '#2b8a3e';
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

    // Draw Cherries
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

    // Draw Shy Guys & Snifits
    for (const en of enemies) {
      if (!en.alive) continue;
      ctx.fillStyle = en.type === 'snifit' ? '#364fc7' : '#e03131';
      ctx.fillRect(en.x, en.y, en.w, en.h);
      // White mask
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(en.x + 4, en.y + 4, en.w - 8, 16);
      // Eyes
      ctx.fillStyle = '#111';
      ctx.fillRect(en.x + 7, en.y + 8, 4, 5);
      ctx.fillRect(en.x + 17, en.y + 8, 4, 5);
      if (en.type === 'snifit') {
        ctx.fillRect(en.x + 11, en.y + 14, 6, 6);
      }
    }

    // Draw Birdo Boss
    if (birdo && birdo.alive) {
      if (birdo.hurtTimer <= 0 || Math.floor(globalTime * 20) % 2 === 0) {
        // Pink body
        ctx.fillStyle = '#ff6b9d';
        ctx.fillRect(birdo.x + 8, birdo.y + 14, 30, 42);
        // Snout
        ctx.fillRect(birdo.x - 6, birdo.y + 12, 18, 16);
        ctx.fillStyle = '#2b2d42';
        ctx.fillRect(birdo.x - 6, birdo.y + 15, 5, 10);
        // Red bow on head
        ctx.fillStyle = '#e03131';
        ctx.fillRect(birdo.x + 16, birdo.y, 16, 12);
        // Eye
        ctx.fillStyle = '#fff';
        ctx.fillRect(birdo.x + 12, birdo.y + 8, 7, 7);
        ctx.fillStyle = '#000';
        ctx.fillRect(birdo.x + 12, birdo.y + 10, 3, 4);
      }
      // Boss HP Bar
      ctx.fillStyle = '#000';
      ctx.fillRect(birdo.x, birdo.y - 14, 42, 6);
      ctx.fillStyle = '#ff3b5c';
      ctx.fillRect(birdo.x + 1, birdo.y - 13, (40 * birdo.hp) / 3, 4);
    }

    // Draw Projectiles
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

    // Draw Player Character
    const flash = player.invuln > 0 && Math.floor(globalTime * 18) % 2 === 0;
    if (!flash) {
      const crouchOffset = player.crouchCharge > 0.1 ? 8 : 0;
      const py = player.y + crouchOffset;
      const ph = player.h - crouchOffset;

      // Starman rainbow aura
      if (player.starTimer > 0) {
        ctx.strokeStyle = `hsl(${(globalTime * 400) % 360}, 95%, 60%)`;
        ctx.lineWidth = 4;
        ctx.strokeRect(player.x - 3, py - 3, player.w + 6, ph + 6);
      } else if (player.crouchCharge >= 0.75) {
        // Super-jump ready glow
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 3;
        ctx.strokeRect(player.x - 2, py - 2, player.w + 4, ph + 4);
      }

      // Overalls / Body
      ctx.fillStyle = player.spec.overalls;
      ctx.fillRect(player.x + 4, py + ph * 0.48, player.w - 8, ph * 0.52);

      // Shirt
      ctx.fillStyle = player.spec.shirt;
      ctx.fillRect(player.x + 2, py + ph * 0.32, player.w - 4, ph * 0.25);

      // Face
      ctx.fillStyle = '#ffcca6';
      ctx.fillRect(player.x + 5, py + 8, player.w - 10, 13);

      // Eye
      ctx.fillStyle = '#111';
      const eyeX = player.facing === 1 ? player.x + player.w - 9 : player.x + 6;
      ctx.fillRect(eyeX, py + 11, 3, 4);

      // Hat / Crown / Mushroom Cap
      ctx.fillStyle = player.spec.hat;
      ctx.fillRect(player.x + 2, py, player.w - 4, 9);
    }

    // Draw Item Held Overhead (Signature SMB2 Pose!)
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
        ctx.fillStyle = player.holding.enemyType === 'snifit' ? '#364fc7' : '#e03131';
        ctx.fillRect(hx, hy, 20, 20);
        ctx.fillStyle = '#fff';
        ctx.fillRect(hx + 3, hy + 3, 14, 10);
      }
    }

    // Draw Particles
    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }

    ctx.restore();
  }

  // Main Animation Frame Loop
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
    initLevel();
    gameState = 'playing';
  });

  document.getElementById('btn-restart').addEventListener('click', () => {
    overlayEnd.classList.remove('active');
    overlaySelect.classList.add('active');
    gameState = 'select';
  });

  // Initial background draw
  initLevel();
  gameState = 'select';
  requestAnimationFrame(loop);
})();
