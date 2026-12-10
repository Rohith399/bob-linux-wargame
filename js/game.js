/**
 * Main Game Engine: Bob's Cyber Quest
 * Controls, Physics, State Machine, UI bindings, and Persistence
 */

class BobQuestGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.renderer = new GameRenderer(this.canvas);
    this.audio = window.gameAudio;

    // Game States: 'LOGIN', 'MENU', 'LEVELS', 'SHOP', 'CONTROLS', 'PLAYING', 'PAUSED', 'GAMEOVER', 'VICTORY'
    this.currentAgentName = 'AGENT BOB';
    this.profiles = this.loadProfiles();

    // High Scores & Progression in LocalStorage
    this.saveData = this.loadSaveData(this.currentAgentName);

    this.state = 'LOGIN';
    this.gameMode = 'story'; // 'story' or 'endless'
    this.currentLevelNum = 1;
    this.highestUnlockedLevel = 1;

    // Player State
    this.player = this.createDefaultPlayer();

    // World & Level Data
    this.currentLevel = null;
    this.tiles = [];
    this.enemies = [];
    this.items = [];
    this.projectiles = [];
    this.camera = { x: 0, y: 0 };

    // Endless Mode generator state
    this.endlessChunkX = 0;
    this.endlessDifficulty = 0;

    // Input States
    this.keys = {
      left: false,
      right: false,
      up: false,
      down: false,
      shoot: false,
      dash: false
    };

    // UI Elements
    this.cacheDOMElements();
    this.bindEvents();

    // Start Main Animation Loop
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.gameLoop(t));

    // Initial UI Update
    this.renderSavedProfileChips();
    this.updateHUDAndShopUI();
    this.updateLevelSelectUI();
    this.renderHeroPreview();
  }

  loadProfiles() {
    try {
      const p = localStorage.getItem('bob_cyber_profiles');
      if (p) {
        return JSON.parse(p);
      }
    } catch (e) { }
    return ['AGENT BOB'];
  }

  saveProfiles() {
    try {
      localStorage.setItem('bob_cyber_profiles', JSON.stringify(this.profiles));
    } catch (e) { }
  }

  loadSaveData(agentName = 'AGENT BOB') {
    const key = `bob_cyber_quest_save_${agentName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    try {
      const data = localStorage.getItem(key);
      if (data) {
        return JSON.parse(data);
      }
      // Migration fallback from old legacy key
      const legacy = localStorage.getItem('bob_cyber_quest_save');
      if (legacy && agentName === 'AGENT BOB') {
        return JSON.parse(legacy);
      }
    } catch (e) { }

    return {
      gems: 0,
      highScore: 0,
      endlessHighScore: 0,
      unlockedLevels: 1,
      equippedSkin: 'classic',
      unlockedSkins: ['classic'],
      upgrades: {
        maxHp: 0,
        blasterPower: 0,
        magnetRadius: 0
      }
    };
  }

  saveGameData() {
    const key = `bob_cyber_quest_save_${this.currentAgentName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    try {
      localStorage.setItem(key, JSON.stringify(this.saveData));
    } catch (e) { }
  }

  createDefaultPlayer() {
    const baseHp = 100 + (this.saveData.upgrades.maxHp || 0) * 25;
    return {
      x: 100,
      y: 500,
      width: 28,
      height: 36,
      vx: 0,
      vy: 0,
      speed: 5.5,
      jumpForce: -11.5,
      onGround: false,
      canDoubleJump: true,
      facing: 1, // 1 = right, -1 = left
      hp: baseHp,
      maxHp: baseHp,
      score: 0,
      gemsCollectedThisRun: 0,
      bugsSquashed: 0,
      startTime: 0,
      skin: this.saveData.equippedSkin || 'classic',

      // Dash ability
      isDashing: false,
      dashTimer: 0,
      dashCooldown: 0,

      // Shoot cooldown
      shootCooldown: 0,

      // Invulnerability
      invulnTimer: 0,

      // Powerups
      shieldActive: false,
      shieldTimer: 0,
      speedTimer: 0,
      magnetTimer: 0,
      multishotTimer: 0
    };
  }

  cacheDOMElements() {
    this.screens = {
      login: document.getElementById('screen-login'),
      menu: document.getElementById('screen-main-menu'),
      levels: document.getElementById('screen-level-select'),
      shop: document.getElementById('screen-shop'),
      controls: document.getElementById('screen-controls'),
      hud: document.getElementById('hud'),
      pause: document.getElementById('screen-pause'),
      gameOver: document.getElementById('screen-game-over'),
      victory: document.getElementById('screen-victory'),
      touchControls: document.getElementById('touch-controls')
    };

    this.hud = {
      healthFill: document.getElementById('health-fill'),
      healthText: document.getElementById('health-text'),
      levelText: document.getElementById('hud-level-text'),
      score: document.getElementById('hud-score'),
      gems: document.getElementById('hud-gems'),
      skinBadge: document.getElementById('skin-badge'),
      bossHud: document.getElementById('boss-hud'),
      bossFill: document.getElementById('boss-fill'),
      slotShield: document.getElementById('slot-shield'),
      shieldMeter: document.getElementById('shield-meter'),
      slotSpeed: document.getElementById('slot-speed'),
      speedMeter: document.getElementById('speed-meter'),
      slotMagnet: document.getElementById('slot-magnet'),
      magnetMeter: document.getElementById('magnet-meter'),
      slotMultishot: document.getElementById('slot-multishot'),
      multishotMeter: document.getElementById('multishot-meter')
    };

    this.toast = {
      box: document.getElementById('game-toast'),
      text: document.getElementById('toast-text'),
      timer: null
    };
  }

  showToast(message, duration = 3000) {
    if (this.toast.timer) clearTimeout(this.toast.timer);
    this.toast.text.textContent = message;
    this.toast.box.classList.remove('hidden');
    this.toast.timer = setTimeout(() => {
      this.toast.box.classList.add('hidden');
    }, duration);
  }

  bindEvents() {
    // --- KEYBOARD LISTENERS --- //
    window.addEventListener('keydown', (e) => {
      this.audio.init();

      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.right = true;
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') {
        if (!this.keys.up) this.handleJumpInput();
        this.keys.up = true;
      }
      if (e.code === 'KeyJ' || e.code === 'KeyF') {
        this.handleShootInput();
        this.keys.shoot = true;
      }
      if (e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.handleDashInput();
        this.keys.dash = true;
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.state === 'PLAYING') {
          this.pauseGame();
        } else if (this.state === 'PAUSED') {
          this.resumeGame();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.right = false;
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') this.keys.up = false;
      if (e.code === 'KeyJ' || e.code === 'KeyF') this.keys.shoot = false;
      if (e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keys.dash = false;
    });

    // Mouse click shooting
    this.canvas.addEventListener('mousedown', (e) => {
      if (this.state === 'PLAYING') {
        this.audio.init();
        this.handleShootInput();
      }
    });

    // Touch device detection
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      this.screens.touchControls.classList.remove('hidden');
      this.bindTouchControls();
    }

    // --- LOGIN FORM & ACTIONS --- //
    const loginForm = document.getElementById('login-form');
    const aliasInp = document.getElementById('agent-alias');
    const loginSubmitBtn = document.getElementById('btn-login-submit');
    const guestBtn = document.getElementById('btn-guest-login');
    const switchAgentBtn = document.getElementById('btn-switch-agent');

    const performLogin = (name) => {
      const agent = (name || aliasInp.value || 'AGENT BOB').trim().toUpperCase();
      this.currentAgentName = agent;

      if (!this.profiles.includes(agent)) {
        this.profiles.push(agent);
        this.saveProfiles();
      }

      this.saveData = this.loadSaveData(this.currentAgentName);
      this.player.skin = this.saveData.equippedSkin || 'classic';
      this.player.hp = 100 + (this.saveData.upgrades.maxHp || 0) * 25;
      this.player.maxHp = this.player.hp;

      this.renderSavedProfileChips();
      this.updateHUDAndShopUI();
      this.updateLevelSelectUI();
      this.renderHeroPreview();

      const feedback = document.getElementById('login-feedback');
      feedback.textContent = `AUTHENTICATED: Welcome ${agent}! Initializing terminal...`;
      feedback.className = 'login-feedback success';
      feedback.classList.remove('hidden');

      this.audio.playVictory();

      setTimeout(() => {
        feedback.classList.add('hidden');
        this.switchState('MENU');
      }, 450);
    };

    loginSubmitBtn.onclick = () => performLogin();
    loginForm.onsubmit = (e) => {
      e.preventDefault();
      performLogin();
    };

    guestBtn.onclick = () => performLogin('GUEST OPERATIVE');

    switchAgentBtn.onclick = () => {
      this.audio.stopBGM();
      this.switchState('LOGIN');
    };

    // --- MENU BUTTONS --- //
    document.getElementById('btn-play-story').onclick = () => {
      this.audio.init();
      this.startStoryGame(this.saveData.unlockedLevels || 1);
    };

    document.getElementById('btn-play-endless').onclick = () => {
      this.audio.init();
      this.startEndlessGame();
    };

    document.getElementById('btn-level-select').onclick = () => this.switchState('LEVELS');
    document.getElementById('btn-shop').onclick = () => this.switchState('SHOP');
    document.getElementById('btn-how-to-play').onclick = () => this.switchState('CONTROLS');

    document.getElementById('btn-back-from-levels').onclick = () => this.switchState('MENU');
    document.getElementById('btn-back-from-shop').onclick = () => this.switchState('MENU');
    document.getElementById('btn-back-from-controls').onclick = () => this.switchState('MENU');

    // Quick Settings Toggles
    const btnSound = document.getElementById('btn-toggle-sound');
    btnSound.onclick = () => {
      this.audio.init();
      const enabled = this.audio.toggleSound();
      btnSound.textContent = `🔊 SOUND: ${enabled ? 'ON' : 'OFF'}`;
      btnSound.style.borderColor = enabled ? 'var(--cyan-glow)' : '#ff3344';
    };

    const btnMusic = document.getElementById('btn-toggle-music');
    btnMusic.onclick = () => {
      this.audio.init();
      const enabled = this.audio.toggleMusic();
      btnMusic.textContent = `🎵 MUSIC: ${enabled ? 'ON' : 'OFF'}`;
      btnMusic.style.borderColor = enabled ? 'var(--purple-glow)' : '#ff3344';
    };

    const btnCrt = document.getElementById('btn-toggle-crt');
    const crtOverlay = document.getElementById('crt-overlay');
    btnCrt.onclick = () => {
      crtOverlay.classList.toggle('crt-active');
      const active = crtOverlay.classList.contains('crt-active');
      btnCrt.textContent = `📺 CRT: ${active ? 'ON' : 'OFF'}`;
    };

    // HUD Pause Button
    document.getElementById('btn-pause').onclick = () => this.pauseGame();

    // Pause Menu Buttons
    document.getElementById('btn-resume').onclick = () => this.resumeGame();
    document.getElementById('btn-restart').onclick = () => {
      if (this.gameMode === 'story') {
        this.startStoryGame(this.currentLevelNum);
      } else {
        this.startEndlessGame();
      }
    };
    document.getElementById('btn-quit').onclick = () => {
      this.audio.stopBGM();
      this.switchState('MENU');
    };

    // Game Over Buttons
    document.getElementById('btn-retry').onclick = () => {
      if (this.gameMode === 'story') {
        this.startStoryGame(this.currentLevelNum);
      } else {
        this.startEndlessGame();
      }
    };
    document.getElementById('btn-go-shop').onclick = () => this.switchState('SHOP');
    document.getElementById('btn-go-menu').onclick = () => this.switchState('MENU');

    // Victory Buttons
    document.getElementById('btn-next-level').onclick = () => {
      if (this.currentLevelNum < 3) {
        this.startStoryGame(this.currentLevelNum + 1);
      } else {
        this.switchState('LEVELS');
      }
    };
    document.getElementById('btn-vic-menu').onclick = () => this.switchState('MENU');

    // Level Select buttons
    document.querySelectorAll('.btn-play-lvl').forEach(btn => {
      btn.onclick = (e) => {
        const lvl = parseInt(e.target.dataset.level, 10);
        this.startStoryGame(lvl);
      };
    });

    // Shop Tabs
    document.querySelectorAll('.tab-btn').forEach(tab => {
      tab.onclick = () => {
        document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const targetTab = tab.dataset.tab;
        if (targetTab === 'skins') {
          document.getElementById('tab-skins').classList.remove('hidden');
          document.getElementById('tab-upgrades').classList.add('hidden');
        } else {
          document.getElementById('tab-skins').classList.add('hidden');
          document.getElementById('tab-upgrades').classList.remove('hidden');
        }
      };
    });

    // Skin purchase / equip
    document.querySelectorAll('.skin-card').forEach(card => {
      card.onclick = (e) => {
        const skinName = card.dataset.skin;
        this.handleSkinClick(skinName);
      };
    });

    // Upgrades purchase
    document.getElementById('btn-upg-hp').onclick = () => this.handleUpgrade('maxHp', 40);
    document.getElementById('btn-upg-blaster').onclick = () => this.handleUpgrade('blasterPower', 60);
    document.getElementById('btn-upg-magnet').onclick = () => this.handleUpgrade('magnetRadius', 50);
  }

  bindTouchControls() {
    const bindTouch = (id, onDown, onUp) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.audio.init();
        onDown();
      });
      el.addEventListener('touchend', (e) => {
        e.preventDefault();
        onUp();
      });
    };

    bindTouch('t-left', () => { this.keys.left = true; }, () => { this.keys.left = false; });
    bindTouch('t-right', () => { this.keys.right = true; }, () => { this.keys.right = false; });
    bindTouch('t-jump', () => { this.handleJumpInput(); this.keys.up = true; }, () => { this.keys.up = false; });
    bindTouch('t-shoot', () => { this.handleShootInput(); }, () => { });
    bindTouch('t-dash', () => { this.handleDashInput(); }, () => { });
  }

  switchState(newState) {
    this.state = newState;

    // Hide all screen layers
    Object.values(this.screens).forEach(scr => {
      if (scr && scr !== this.screens.touchControls) {
        scr.classList.add('hidden');
      }
    });

    if (newState === 'LOGIN') {
      this.screens.login.classList.remove('hidden');
      this.renderSavedProfileChips();
    } else if (newState === 'MENU') {
      this.screens.menu.classList.remove('hidden');
      this.audio.startBGM('theme');
      this.updateHUDAndShopUI();
    } else if (newState === 'LEVELS') {
      this.screens.levels.classList.remove('hidden');
      this.updateLevelSelectUI();
    } else if (newState === 'SHOP') {
      this.screens.shop.classList.remove('hidden');
      this.updateHUDAndShopUI();
    } else if (newState === 'CONTROLS') {
      this.screens.controls.classList.remove('hidden');
    } else if (newState === 'PLAYING') {
      this.screens.hud.classList.remove('hidden');
    } else if (newState === 'PAUSED') {
      this.screens.hud.classList.remove('hidden');
      this.screens.pause.classList.remove('hidden');
    } else if (newState === 'GAMEOVER') {
      this.screens.gameOver.classList.remove('hidden');
      this.audio.stopBGM();
      this.audio.playGameOver();
    } else if (newState === 'VICTORY') {
      this.screens.victory.classList.remove('hidden');
      this.audio.stopBGM();
      this.audio.playVictory();
    }
  }

  // --- GAME START & MODES --- //

  startStoryGame(levelNum) {
    this.gameMode = 'story';
    this.currentLevelNum = levelNum;
    this.currentLevel = LevelManager.getLevelData(levelNum);

    this.player = this.createDefaultPlayer();
    this.player.x = this.currentLevel.spawn.x;
    this.player.y = this.currentLevel.spawn.y;
    this.player.startTime = performance.now();

    this.tiles = JSON.parse(JSON.stringify(this.currentLevel.tiles));
    this.enemies = JSON.parse(JSON.stringify(this.currentLevel.enemies));
    this.items = JSON.parse(JSON.stringify(this.currentLevel.items));
    this.projectiles = [];
    this.renderer.particles = [];
    this.renderer.ghostTrails = [];

    this.hud.levelText.textContent = this.currentLevel.title;
    if (this.currentLevel.isBossLevel) {
      this.hud.bossHud.classList.remove('hidden');
      this.audio.startBGM('boss');
      this.showToast('⚠️ WARNING: GLITCH CORE DETECTED! PURGE THE MAINFRAME!');
    } else {
      this.hud.bossHud.classList.add('hidden');
      this.audio.startBGM('level');
      this.showToast(`SECTOR ${levelNum} INITIALIZED. DESTROY MALWARE & REACH THE PORTAL!`);
    }

    this.switchState('PLAYING');
  }

  startEndlessGame() {
    this.gameMode = 'endless';
    this.currentLevelNum = 0;
    this.endlessChunkX = 0;
    this.endlessDifficulty = 0;

    this.currentLevel = {
      id: 0,
      title: "MODE: ENDLESS RUNNER",
      theme: 2,
      worldWidth: 999999,
      worldHeight: 800,
      spawn: { x: 100, y: 550 }
    };

    this.player = this.createDefaultPlayer();
    this.player.startTime = performance.now();

    this.tiles = [];
    this.enemies = [];
    this.items = [];
    this.projectiles = [];
    this.renderer.particles = [];
    this.renderer.ghostTrails = [];

    // Pre-generate initial chunks
    for (let i = 0; i < 4; i++) {
      this.spawnNextEndlessChunk();
    }

    this.hud.levelText.textContent = 'ENDLESS CODE RUN';
    this.hud.bossHud.classList.add('hidden');
    this.audio.startBGM('endless');
    this.showToast('SURVIVE AND COLLECT CODE GEMS AS LONG AS POSSIBLE!');
    this.switchState('PLAYING');
  }

  spawnNextEndlessChunk() {
    const chunk = LevelManager.generateEndlessChunk(this.endlessChunkX, this.endlessDifficulty);
    this.tiles.push(...chunk.tiles);
    this.enemies.push(...chunk.enemies);
    this.items.push(...chunk.items);
    this.endlessChunkX += chunk.chunkWidth;
    this.endlessDifficulty += 0.2;
  }

  pauseGame() {
    if (this.state === 'PLAYING') {
      this.switchState('PAUSED');
    }
  }

  resumeGame() {
    if (this.state === 'PAUSED') {
      this.switchState('PLAYING');
    }
  }

  // --- PLAYER ACTIONS --- //

  handleJumpInput() {
    if (this.state !== 'PLAYING') return;

    if (this.player.onGround) {
      // Normal Jump
      const boost = this.player.speedTimer > 0 ? 1.2 : 1.0;
      this.player.vy = this.player.jumpForce * boost;
      this.player.onGround = false;
      this.player.canDoubleJump = true;
      this.audio.playJump();

      // Dust particles
      for (let i = 0; i < 6; i++) {
        this.renderer.addParticle({
          x: this.player.x + this.player.width / 2,
          y: this.player.y + this.player.height,
          vx: (Math.random() - 0.5) * 4,
          vy: -Math.random() * 2,
          color: '#00f0ff',
          size: 3
        });
      }
    } else if (this.player.canDoubleJump) {
      // Cyber Double Jump
      this.player.vy = this.player.jumpForce * 0.95;
      this.player.canDoubleJump = false;
      this.audio.playDoubleJump();

      // Double jump spin rings
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10;
        this.renderer.addParticle({
          x: this.player.x + this.player.width / 2,
          y: this.player.y + this.player.height / 2,
          vx: Math.cos(angle) * 3,
          vy: Math.sin(angle) * 3,
          color: '#a855f7',
          size: 3
        });
      }
    }
  }

  handleDashInput() {
    if (this.state !== 'PLAYING') return;
    if (this.player.dashCooldown <= 0 && !this.player.isDashing) {
      this.player.isDashing = true;
      this.player.dashTimer = 0.22; // duration in seconds
      this.player.dashCooldown = 0.8;
      this.player.invulnTimer = 0.3;
      this.player.vx = this.player.facing * 16;
      this.player.vy = 0;
      this.audio.playDash();
      this.renderer.triggerShake(3, 8);
    }
  }

  handleShootInput() {
    if (this.state !== 'PLAYING') return;
    if (this.player.shootCooldown <= 0) {
      const blasterLevel = this.saveData.upgrades.blasterPower || 0;
      const speed = 14 + blasterLevel * 2;
      const damage = 1 + blasterLevel;
      const multishot = this.player.multishotTimer > 0;

      this.player.shootCooldown = multishot ? 0.15 : 0.22;

      const px = this.player.x + (this.player.facing > 0 ? this.player.width + 4 : -4);
      const py = this.player.y + this.player.height * 0.45;

      this.projectiles.push({
        x: px,
        y: py,
        vx: this.player.facing * speed,
        vy: 0,
        radius: 4,
        damage: damage,
        isEnemy: false
      });

      if (multishot) {
        // Angled shots
        this.projectiles.push({
          x: px,
          y: py,
          vx: this.player.facing * speed * 0.95,
          vy: -3,
          radius: 4,
          damage: damage,
          isEnemy: false
        });
        this.projectiles.push({
          x: px,
          y: py,
          vx: this.player.facing * speed * 0.95,
          vy: 3,
          radius: 4,
          damage: damage,
          isEnemy: false
        });
      }

      this.audio.playShoot();
    }
  }

  // --- CORE GAME LOOP & PHYSICS --- //

  gameLoop(time) {
    const dt = Math.min((time - this.lastTime) / 1000, 0.05); // cap delta time
    this.lastTime = time;

    if (this.state === 'PLAYING') {
      this.updatePhysics(dt);
      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.updateItems(dt);
      this.updatePowerupTimers(dt);
      this.updateCamera();
      this.updateHUDValues();
    }

    this.renderer.update(dt);
    this.render();

    requestAnimationFrame((t) => this.gameLoop(t));
  }

  updatePhysics(dt) {
    const p = this.player;

    // Dash Handling
    if (p.isDashing) {
      p.dashTimer -= dt;
      this.renderer.addGhostTrail(p);
      if (p.dashTimer <= 0) {
        p.isDashing = false;
        p.vx = p.facing * p.speed;
      }
    } else {
      // Normal Horizontal Movement
      const moveSpeed = p.speed * (p.speedTimer > 0 ? 1.35 : 1.0);
      if (this.keys.left) {
        p.vx = -moveSpeed;
        p.facing = -1;
      } else if (this.keys.right) {
        p.vx = moveSpeed;
        p.facing = 1;
      } else {
        p.vx *= 0.7; // friction
        if (Math.abs(p.vx) < 0.2) p.vx = 0;
      }

      // Gravity
      p.vy += 28 * dt; // gravity
      if (p.vy > 15) p.vy = 15; // terminal velocity
    }

    // Cooldown decrements
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.shootCooldown > 0) p.shootCooldown -= dt;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;

    // Move & Collide horizontally
    p.x += p.vx;
    this.handleHorizontalCollisions();

    // Move & Collide vertically
    p.y += p.vy;
    this.handleVerticalCollisions();

    // Check Fall Pit Death
    if (p.y > this.currentLevel.worldHeight + 100) {
      this.damagePlayer(999);
    }

    // Endless mode chunk generator trigger
    if (this.gameMode === 'endless') {
      p.score += Math.floor(dt * 50);
      if (p.x > this.endlessChunkX - 1600) {
        this.spawnNextEndlessChunk();
      }
    }
  }

  handleHorizontalCollisions() {
    const p = this.player;
    for (const t of this.tiles) {
      if (t.type === 'hazard') continue;
      if (this.checkAABB(p, t)) {
        if (p.vx > 0) {
          p.x = t.x - p.width;
        } else if (p.vx < 0) {
          p.x = t.x + t.width;
        }
        p.vx = 0;
      }
    }
  }

  handleVerticalCollisions() {
    const p = this.player;
    p.onGround = false;

    for (const t of this.tiles) {
      // Hazard Spikes / Lasers collision
      if (t.type === 'hazard') {
        if (this.checkAABB(p, t)) {
          this.damagePlayer(25);
        }
        continue;
      }

      // Solid & Moving Platform collision
      if (this.checkAABB(p, t)) {
        if (p.vy > 0) {
          p.y = t.y - p.height;
          p.vy = 0;
          p.onGround = true;
          p.canDoubleJump = true;
          // Carry with moving platform
          if (t.type === 'moving' && t.vx) {
            p.x += t.vx;
          }
        } else if (p.vy < 0) {
          p.y = t.y + t.height;
          p.vy = 0;
        }
      }
    }

    // Update moving platform positions
    for (const t of this.tiles) {
      if (t.type === 'moving') {
        t.x += t.vx;
        if (t.x <= t.minX || t.x >= t.maxX) {
          t.vx = -t.vx;
        }
      }
    }
  }

  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      // Bug logic
      if (e.type === 'bug') {
        e.x += e.vx;
        if (e.x <= e.minX || e.x + e.width >= e.maxX) {
          e.vx = -e.vx;
        }
      }
      // Drone logic
      else if (e.type === 'drone') {
        e.x += e.vx;
        if (e.x <= e.minX || e.x + e.width >= e.maxX) {
          e.vx = -e.vx;
        }
        // Drone shoot laser at Bob if in range
        e.shootTimer = (e.shootTimer || 0) + dt;
        if (e.shootTimer > 2.2 && Math.abs(this.player.x - e.x) < 400) {
          e.shootTimer = 0;
          const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
          this.projectiles.push({
            x: e.x + e.width / 2,
            y: e.y + e.height / 2,
            vx: Math.cos(angle) * 5,
            vy: Math.sin(angle) * 5,
            radius: 5,
            damage: 15,
            isEnemy: true
          });
        }
      }
      // Boss logic
      else if (e.type === 'boss') {
        e.attackTimer += dt;
        e.x += e.vx;
        if (e.x <= e.minX || e.x + e.width >= e.maxX) {
          e.vx = -e.vx;
        }

        // Update Boss Health Bar HUD
        const hpPercent = Math.max(0, (e.hp / e.maxHp) * 100);
        this.hud.bossFill.style.width = `${hpPercent}%`;

        // Boss Attack Patterns
        if (e.attackTimer > 2.0) {
          e.attackTimer = 0;
          this.renderer.triggerShake(4, 10);

          // Spray glitch pulses
          for (let k = -2; k <= 2; k++) {
            this.projectiles.push({
              x: e.x + (e.vx < 0 ? 0 : e.width),
              y: e.y + e.height * 0.5,
              vx: (e.vx < 0 ? -6 : 6),
              vy: k * 2.2,
              radius: 6,
              damage: 20,
              isEnemy: true
            });
          }

          // Spawn minion bug in Phase 2 & 3
          if (e.hp < e.maxHp * 0.6 && this.enemies.length < 5) {
            this.enemies.push({
              id: Math.random(),
              type: 'bug',
              x: e.x,
              y: 600,
              width: 28,
              height: 24,
              vx: -2.5,
              hp: 1,
              minX: 200,
              maxX: 1400
            });
          }
        }
      }

      // Check Player vs Enemy contact
      if (this.checkAABB(this.player, e)) {
        // Stomp kill (if jumping on top of bug/drone)
        if (this.player.vy > 0 && this.player.y + this.player.height * 0.7 < e.y && e.type !== 'boss') {
          this.player.vy = this.player.jumpForce * 0.8;
          this.killEnemy(e, i);
        } else {
          this.damagePlayer(e.type === 'boss' ? 30 : 20);
        }
      }
    }
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx;
      p.y += p.vy;

      // Check wall collision
      let hitWall = false;
      for (const t of this.tiles) {
        if (t.type === 'solid' && p.x >= t.x && p.x <= t.x + t.width && p.y >= t.y && p.y <= t.y + t.height) {
          hitWall = true;
          break;
        }
      }

      if (hitWall || p.x < this.camera.x - 100 || p.x > this.camera.x + this.canvas.width + 100) {
        this.renderer.createExplosion(p.x, p.y, p.isEnemy ? '#ff0055' : '#00f0ff', 6);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Player projectile hitting Enemy
      if (!p.isEnemy) {
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (p.x >= e.x && p.x <= e.x + e.width && p.y >= e.y && p.y <= e.y + e.height) {
            e.hp -= p.damage;
            this.renderer.createExplosion(p.x, p.y, '#00f0ff', 8);
            this.audio.playHit();
            this.projectiles.splice(i, 1);

            if (e.hp <= 0) {
              this.killEnemy(e, j);
            }
            break;
          }
        }
      }
      // Enemy projectile hitting Player
      else {
        if (p.x >= this.player.x && p.x <= this.player.x + this.player.width &&
            p.y >= this.player.y && p.y <= this.player.y + this.player.height) {
          this.damagePlayer(p.damage);
          this.renderer.createExplosion(p.x, p.y, '#ff0055', 8);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  killEnemy(enemy, index) {
    this.renderer.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff0055', 20);
    this.renderer.triggerShake(enemy.type === 'boss' ? 10 : 4, 12);
    this.audio.playEnemyExplode();

    this.player.score += enemy.type === 'boss' ? 5000 : 250;
    this.player.bugsSquashed++;

    // Boss death = Instant Victory
    if (enemy.type === 'boss') {
      this.enemies.splice(index, 1);
      setTimeout(() => this.triggerVictory(), 800);
      return;
    }

    // Spawn dropped gems
    this.items.push({
      x: enemy.x + enemy.width / 2 - 8,
      y: enemy.y + enemy.height / 2 - 8,
      width: 16,
      height: 16,
      type: 'gem'
    });

    this.enemies.splice(index, 1);
  }

  updateItems(dt) {
    const p = this.player;
    const magnetRange = 100 + (this.saveData.upgrades.magnetRadius || 0) * 50;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];

      // Magnet attraction
      if (item.type === 'gem' && (p.magnetTimer > 0 || this.saveData.upgrades.magnetRadius > 0)) {
        const dx = (p.x + p.width / 2) - (item.x + item.width / 2);
        const dy = (p.y + p.height / 2) - (item.y + item.height / 2);
        const dist = Math.hypot(dx, dy);

        if (dist < (p.magnetTimer > 0 ? 250 : magnetRange)) {
          item.x += (dx / dist) * 7;
          item.y += (dy / dist) * 7;
        }
      }

      // Collection check
      if (this.checkAABB(p, item)) {
        if (item.type === 'gem') {
          p.score += 100;
          p.gemsCollectedThisRun++;
          this.saveData.gems++;
          this.saveGameData();
          this.renderer.createGemSparks(item.x + 8, item.y + 8);
          this.audio.playGem();
          this.items.splice(i, 1);
        } else if (item.type === 'powerup') {
          this.activatePowerup(item.subType);
          this.renderer.createExplosion(item.x + 12, item.y + 12, '#00f0ff', 12);
          this.audio.playPowerup();
          this.items.splice(i, 1);
        } else if (item.type === 'portal') {
          // Level Completed
          this.triggerVictory();
          return;
        }
      }
    }
  }

  activatePowerup(type) {
    if (type === 'shield') {
      this.player.shieldActive = true;
      this.player.shieldTimer = 10;
      this.showToast('🛡️ DEFENSE SHIELD ACTIVATED (10s)!');
    } else if (type === 'speed') {
      this.player.speedTimer = 8;
      this.showToast('⚡ TURBO OVERDRIVE ENGAGED (8s)!');
    } else if (type === 'magnet') {
      this.player.magnetTimer = 10;
      this.showToast('🧲 QUANTUM GEM MAGNET ACTIVE (10s)!');
    } else if (type === 'multishot') {
      this.player.multishotTimer = 8;
      this.showToast('💥 SPREAD BLASTER ONLINE (8s)!');
    }
  }

  updatePowerupTimers(dt) {
    const p = this.player;

    if (p.shieldTimer > 0) {
      p.shieldTimer -= dt;
      this.hud.slotShield.classList.remove('hidden');
      this.hud.shieldMeter.style.width = `${(p.shieldTimer / 10) * 100}%`;
      if (p.shieldTimer <= 0) {
        p.shieldActive = false;
        this.hud.slotShield.classList.add('hidden');
      }
    }

    if (p.speedTimer > 0) {
      p.speedTimer -= dt;
      this.hud.slotSpeed.classList.remove('hidden');
      this.hud.speedMeter.style.width = `${(p.speedTimer / 8) * 100}%`;
      if (p.speedTimer <= 0) this.hud.slotSpeed.classList.add('hidden');
    }

    if (p.magnetTimer > 0) {
      p.magnetTimer -= dt;
      this.hud.slotMagnet.classList.remove('hidden');
      this.hud.magnetMeter.style.width = `${(p.magnetTimer / 10) * 100}%`;
      if (p.magnetTimer <= 0) this.hud.slotMagnet.classList.add('hidden');
    }

    if (p.multishotTimer > 0) {
      p.multishotTimer -= dt;
      this.hud.slotMultishot.classList.remove('hidden');
      this.hud.multishotMeter.style.width = `${(p.multishotTimer / 8) * 100}%`;
      if (p.multishotTimer <= 0) this.hud.slotMultishot.classList.add('hidden');
    }
  }

  damagePlayer(amount) {
    if (this.player.invulnTimer > 0 || this.player.isDashing) return;

    if (this.player.shieldActive) {
      this.player.shieldActive = false;
      this.player.shieldTimer = 0;
      this.hud.slotShield.classList.add('hidden');
      this.player.invulnTimer = 0.5;
      this.audio.playHit();
      this.renderer.triggerShake(6, 10);
      this.showToast('🛡️ Shield absorbed fatal damage!');
      return;
    }

    this.player.hp -= amount;
    this.player.invulnTimer = 1.0;
    this.renderer.triggerShake(8, 14);
    this.audio.playHit();

    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.triggerGameOver();
    }
  }

  updateCamera() {
    const targetX = this.player.x - this.canvas.width * 0.35;
    const targetY = this.player.y - this.canvas.height * 0.55;

    // Smooth camera lag
    this.camera.x += (targetX - this.camera.x) * 0.1;
    this.camera.y += (targetY - this.camera.y) * 0.1;

    // Clamping
    if (this.camera.x < 0) this.camera.x = 0;
    if (this.currentLevel && this.camera.x > this.currentLevel.worldWidth - this.canvas.width) {
      this.camera.x = this.currentLevel.worldWidth - this.canvas.width;
    }
    if (this.camera.y < 0) this.camera.y = 0;
  }

  updateHUDValues() {
    const hpPercent = Math.max(0, (this.player.hp / this.player.maxHp) * 100);
    this.hud.healthFill.style.width = `${hpPercent}%`;
    this.hud.healthText.textContent = `HP: ${Math.ceil(this.player.hp)}/${this.player.maxHp}`;
    this.hud.score.textContent = String(this.player.score).padStart(6, '0');
    this.hud.gems.textContent = String(this.saveData.gems);
  }

  // --- GAME OVER & VICTORY --- //

  triggerGameOver() {
    this.saveGameData();
    document.getElementById('go-score').textContent = this.player.score;
    document.getElementById('go-gems').textContent = this.player.gemsCollectedThisRun;
    document.getElementById('go-kills').textContent = this.player.bugsSquashed;

    const high = Math.max(this.saveData.highScore, this.player.score);
    this.saveData.highScore = high;
    this.saveGameData();
    document.getElementById('go-high').textContent = high;

    this.switchState('GAMEOVER');
  }

  triggerVictory() {
    const elapsed = Math.floor((performance.now() - this.player.startTime) / 1000);
    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(elapsed % 60).padStart(2, '0');

    this.player.score += 2000;
    if (this.player.score > this.saveData.highScore) {
      this.saveData.highScore = this.player.score;
    }

    if (this.currentLevelNum >= (this.saveData.unlockedLevels || 1) && this.currentLevelNum < 3) {
      this.saveData.unlockedLevels = this.currentLevelNum + 1;
    }
    this.saveGameData();

    document.getElementById('vic-score').textContent = this.player.score;
    document.getElementById('vic-gems').textContent = this.player.gemsCollectedThisRun;
    document.getElementById('vic-time').textContent = `${mins}:${secs}`;
    document.getElementById('vic-subtitle').textContent = `Sector ${this.currentLevelNum} successfully debugged & sanitized!`;

    const nextBtn = document.getElementById('btn-next-level');
    if (this.currentLevelNum >= 3) {
      nextBtn.textContent = 'CAMPAIGN COMPLETE! 🏆';
    } else {
      nextBtn.textContent = 'NEXT MISSION ▶';
    }

    this.switchState('VICTORY');
  }

  // --- RENDERING --- //

  render() {
    this.renderer.clear();

    const shakeX = (Math.random() - 0.5) * this.renderer.shakeAmount;
    const shakeY = (Math.random() - 0.5) * this.renderer.shakeAmount;
    const camX = this.camera.x + shakeX;
    const camY = this.camera.y + shakeY;

    if (this.state === 'PLAYING' || this.state === 'PAUSED') {
      const theme = this.currentLevel ? this.currentLevel.theme : 1;
      this.renderer.drawBackground(camX, camY, theme);

      // Tiles
      for (const t of this.tiles) {
        this.renderer.drawTile(t, camX, camY, theme);
      }

      // Items
      for (const item of this.items) {
        this.renderer.drawItem(item, camX, camY);
      }

      // Enemies
      for (const e of this.enemies) {
        this.renderer.drawEnemy(e, camX, camY);
      }

      // Ghost Trails & Bob
      this.renderer.drawGhostTrails(camX, camY);
      this.renderer.drawBob(this.player, camX, camY);

      // Projectiles & Particles
      for (const p of this.projectiles) {
        this.renderer.drawProjectile(p, camX, camY);
      }
      this.renderer.drawParticles(camX, camY);
    }
  }

  // --- UI & SHOP HELPERS --- //

  renderSavedProfileChips() {
    const container = document.getElementById('profiles-chips-container');
    if (!container) return;
    container.innerHTML = '';

    this.profiles.forEach(name => {
      const chip = document.createElement('div');
      chip.className = 'profile-chip';
      chip.innerHTML = `<span>🤖</span> <span>${name}</span>`;
      chip.onclick = () => {
        document.getElementById('agent-alias').value = name;
        this.audio.playGem();
      };
      container.appendChild(chip);
    });
  }

  updateHUDAndShopUI() {
    const agentDisplay = document.getElementById('menu-agent-display');
    if (agentDisplay) agentDisplay.textContent = this.currentAgentName;

    const hudAgent = document.getElementById('hud-agent-name');
    if (hudAgent) hudAgent.textContent = this.currentAgentName;

    document.getElementById('menu-high-score').textContent = String(this.saveData.highScore).padStart(6, '0');
    document.getElementById('shop-gem-count').textContent = this.saveData.gems;
    this.hud.skinBadge.textContent = this.saveData.equippedSkin.toUpperCase();

    // Upgrades Levels
    const hpLvl = this.saveData.upgrades.maxHp || 0;
    const blasterLvl = this.saveData.upgrades.blasterPower || 0;
    const magLvl = this.saveData.upgrades.magnetRadius || 0;

    document.getElementById('upg-hp-lvl').textContent = hpLvl;
    document.getElementById('upg-blaster-lvl').textContent = blasterLvl;
    document.getElementById('upg-magnet-lvl').textContent = magLvl;

    // Skin equip states
    const skins = ['classic', 'cyberpunk', 'gold', 'dark'];
    skins.forEach(s => {
      const card = document.querySelector(`.skin-card[data-skin="${s}"]`);
      const statusDiv = document.getElementById(`status-skin-${s}`);
      if (!card || !statusDiv) return;

      const isUnlocked = this.saveData.unlockedSkins.includes(s);
      const isEquipped = this.saveData.equippedSkin === s;

      card.classList.toggle('selected', isEquipped);

      if (isEquipped) {
        statusDiv.innerHTML = '<span style="color:var(--green-glow)">EQUIPPED</span>';
      } else if (isUnlocked) {
        statusDiv.innerHTML = '<button class="btn btn-small btn-equip" style="width:100%">EQUIP</button>';
      }
    });
  }

  updateLevelSelectUI() {
    const unlocked = this.saveData.unlockedLevels || 1;
    for (let i = 2; i <= 3; i++) {
      const card = document.getElementById(`card-lvl-${i}`);
      const stars = document.getElementById(`stars-lvl-${i}`);
      const btn = card.querySelector('.btn-play-lvl');

      if (i <= unlocked) {
        card.classList.add('unlocked');
        stars.textContent = '⭐ ⭐ ⭐';
        stars.style.color = 'var(--yellow-glow)';
        btn.disabled = false;
      } else {
        card.classList.remove('unlocked');
        stars.textContent = '🔒 LOCKED';
        stars.style.color = 'var(--text-muted)';
        btn.disabled = true;
      }
    }
  }

  handleSkinClick(skinName) {
    const costs = { classic: 0, cyberpunk: 50, gold: 120, dark: 200 };
    const isUnlocked = this.saveData.unlockedSkins.includes(skinName);

    if (isUnlocked) {
      this.saveData.equippedSkin = skinName;
      this.player.skin = skinName;
      this.saveGameData();
      this.audio.playGem();
      this.updateHUDAndShopUI();
      this.renderHeroPreview();
    } else {
      const cost = costs[skinName] || 50;
      if (this.saveData.gems >= cost) {
        this.saveData.gems -= cost;
        this.saveData.unlockedSkins.push(skinName);
        this.saveData.equippedSkin = skinName;
        this.player.skin = skinName;
        this.saveGameData();
        this.audio.playVictory();
        this.updateHUDAndShopUI();
        this.renderHeroPreview();
      } else {
        this.audio.playHit();
        alert(`Need ${cost} gems! You have ${this.saveData.gems} gems.`);
      }
    }
  }

  handleUpgrade(type, cost) {
    const curLevel = this.saveData.upgrades[type] || 0;
    if (curLevel >= 3) {
      alert('Already at maximum upgrade level!');
      return;
    }
    if (this.saveData.gems >= cost) {
      this.saveData.gems -= cost;
      this.saveData.upgrades[type] = curLevel + 1;
      this.saveGameData();
      this.audio.playPowerup();
      this.updateHUDAndShopUI();
    } else {
      this.audio.playHit();
      alert(`Need ${cost} gems to upgrade!`);
    }
  }

  renderHeroPreview() {
    const previewCanvas = document.getElementById('heroPreviewCanvas');
    if (!previewCanvas) return;
    const ctx = previewCanvas.getContext('2d');
    ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

    const dummyBob = {
      x: previewCanvas.width / 2 - 14,
      y: previewCanvas.height / 2 - 18,
      width: 28,
      height: 36,
      facing: 1,
      skin: this.saveData.equippedSkin || 'classic',
      onGround: true,
      vx: 0,
      vy: 0,
      invulnTimer: 0,
      shieldActive: false
    };

    this.renderer.ctx = ctx;
    this.renderer.drawBob(dummyBob, 0, 0);
    this.renderer.ctx = this.ctx; // Restore main ctx
  }

  checkAABB(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }
}

// Instantiate game on DOMContentLoaded
window.addEventListener('DOMContentLoaded', () => {
  window.gameInstance = new BobQuestGame();
});
