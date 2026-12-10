/**
 * Level Definitions, Boss Logic, and Endless Mode Procedural Generator
 */

const LevelManager = {
  getLevelData(levelNum) {
    if (levelNum === 1) {
      return this.buildLevel1();
    } else if (levelNum === 2) {
      return this.buildLevel2();
    } else if (levelNum === 3) {
      return this.buildLevel3();
    }
    return this.buildLevel1();
  },

  // --- LEVEL 1: SILICON VALLEY --- //
  buildLevel1() {
    return {
      id: 1,
      title: "LEVEL 1: SILICON VALLEY",
      theme: 1,
      worldWidth: 3200,
      worldHeight: 800,
      spawn: { x: 100, y: 550 },
      tiles: [
        // Ground segments
        { x: 0, y: 640, width: 800, height: 160, type: 'solid' },
        { x: 920, y: 640, width: 700, height: 160, type: 'solid' },
        { x: 1720, y: 640, width: 600, height: 160, type: 'solid' },
        { x: 2420, y: 640, width: 800, height: 160, type: 'solid' },

        // Platforms & Steps
        { x: 300, y: 520, width: 140, height: 20, type: 'solid' },
        { x: 500, y: 440, width: 160, height: 20, type: 'solid' },
        { x: 720, y: 380, width: 140, height: 20, type: 'solid' },

        // Middle Section Platforms
        { x: 1050, y: 520, width: 180, height: 20, type: 'solid' },
        { x: 1300, y: 440, width: 150, height: 20, type: 'solid' },
        { x: 1500, y: 360, width: 180, height: 20, type: 'solid' },

        // Hazards / Spikes
        { x: 800, y: 760, width: 120, height: 40, type: 'hazard' },
        { x: 1620, y: 760, width: 100, height: 40, type: 'hazard' },
        { x: 2320, y: 760, width: 100, height: 40, type: 'hazard' },

        // End Sector Platforms
        { x: 1850, y: 500, width: 140, height: 20, type: 'solid' },
        { x: 2100, y: 420, width: 160, height: 20, type: 'solid' },
        { x: 2500, y: 500, width: 200, height: 20, type: 'solid' },
        { x: 2800, y: 400, width: 220, height: 20, type: 'solid' }
      ],
      enemies: [
        { id: 1, type: 'bug', x: 450, y: 600, width: 28, height: 24, vx: -1.5, hp: 1, minX: 200, maxX: 750 },
        { id: 2, type: 'bug', x: 600, y: 400, width: 28, height: 24, vx: 1.5, hp: 1, minX: 500, maxX: 640 },
        { id: 3, type: 'bug', x: 1100, y: 600, width: 28, height: 24, vx: 2, hp: 1, minX: 950, maxX: 1550 },
        { id: 4, type: 'drone', x: 1350, y: 340, width: 28, height: 28, vx: 1.8, hp: 2, minX: 1250, maxX: 1550 },
        { id: 5, type: 'bug', x: 1900, y: 600, width: 28, height: 24, vx: -2, hp: 1, minX: 1750, maxX: 2250 },
        { id: 6, type: 'drone', x: 2600, y: 350, width: 28, height: 28, vx: -2, hp: 2, minX: 2450, maxX: 2800 }
      ],
      items: [
        // Gems
        { x: 350, y: 480, width: 16, height: 16, type: 'gem' },
        { x: 550, y: 400, width: 16, height: 16, type: 'gem' },
        { x: 770, y: 340, width: 16, height: 16, type: 'gem' },
        { x: 1120, y: 480, width: 16, height: 16, type: 'gem' },
        { x: 1360, y: 400, width: 16, height: 16, type: 'gem' },
        { x: 1580, y: 320, width: 16, height: 16, type: 'gem' },
        { x: 1900, y: 460, width: 16, height: 16, type: 'gem' },
        { x: 2160, y: 380, width: 16, height: 16, type: 'gem' },
        { x: 2580, y: 460, width: 16, height: 16, type: 'gem' },
        { x: 2880, y: 360, width: 16, height: 16, type: 'gem' },

        // Powerups
        { x: 620, y: 600, width: 24, height: 24, type: 'powerup', subType: 'speed' },
        { x: 1520, y: 320, width: 24, height: 24, type: 'powerup', subType: 'shield' },
        { x: 2200, y: 600, width: 24, height: 24, type: 'powerup', subType: 'multishot' },

        // Level Exit Portal
        { x: 3000, y: 560, width: 40, height: 40, type: 'portal' }
      ]
    };
  },

  // --- LEVEL 2: FIREWALL CITADEL --- //
  buildLevel2() {
    return {
      id: 2,
      title: "LEVEL 2: FIREWALL CITADEL",
      theme: 2,
      worldWidth: 3800,
      worldHeight: 800,
      spawn: { x: 100, y: 550 },
      tiles: [
        // Ground Sections with deep laser chasms
        { x: 0, y: 640, width: 600, height: 160, type: 'solid' },
        { x: 750, y: 640, width: 500, height: 160, type: 'solid' },
        { x: 1450, y: 640, width: 450, height: 160, type: 'solid' },
        { x: 2100, y: 640, width: 550, height: 160, type: 'solid' },
        { x: 2850, y: 640, width: 950, height: 160, type: 'solid' },

        // Laser Hazards
        { x: 600, y: 740, width: 150, height: 60, type: 'hazard' },
        { x: 1250, y: 740, width: 200, height: 60, type: 'hazard' },
        { x: 1900, y: 740, width: 200, height: 60, type: 'hazard' },
        { x: 2650, y: 740, width: 200, height: 60, type: 'hazard' },

        // High vertical laser towers
        { x: 950, y: 540, width: 30, height: 100, type: 'hazard' },
        { x: 2300, y: 540, width: 30, height: 100, type: 'hazard' },

        // Moving and High Platforms
        { x: 350, y: 480, width: 150, height: 20, type: 'solid' },
        { x: 650, y: 420, width: 140, height: 20, type: 'moving', minX: 600, maxX: 850, vx: 2 },
        { x: 900, y: 340, width: 160, height: 20, type: 'solid' },
        { x: 1200, y: 400, width: 140, height: 20, type: 'moving', minX: 1150, maxX: 1400, vx: -2.5 },
        { x: 1550, y: 460, width: 160, height: 20, type: 'solid' },
        { x: 1750, y: 360, width: 150, height: 20, type: 'solid' },
        { x: 1950, y: 450, width: 140, height: 20, type: 'moving', minX: 1900, maxX: 2150, vx: 2 },
        { x: 2400, y: 480, width: 160, height: 20, type: 'solid' },
        { x: 2650, y: 380, width: 150, height: 20, type: 'solid' },
        { x: 3000, y: 500, width: 200, height: 20, type: 'solid' },
        { x: 3300, y: 420, width: 200, height: 20, type: 'solid' }
      ],
      enemies: [
        { id: 1, type: 'drone', x: 400, y: 380, width: 28, height: 28, vx: 2, hp: 2, minX: 300, maxX: 600 },
        { id: 2, type: 'bug', x: 800, y: 600, width: 28, height: 24, vx: 2.5, hp: 1, minX: 750, maxX: 1200 },
        { id: 3, type: 'drone', x: 1000, y: 260, width: 28, height: 28, vx: -2.2, hp: 2, minX: 850, maxX: 1150 },
        { id: 4, type: 'drone', x: 1600, y: 380, width: 28, height: 28, vx: 2.5, hp: 2, minX: 1450, maxX: 1850 },
        { id: 5, type: 'bug', x: 2200, y: 600, width: 28, height: 24, vx: -2.5, hp: 1, minX: 2100, maxX: 2550 },
        { id: 6, type: 'drone', x: 2700, y: 300, width: 28, height: 28, vx: 2.5, hp: 2, minX: 2550, maxX: 2900 },
        { id: 7, type: 'bug', x: 3100, y: 600, width: 28, height: 24, vx: 3, hp: 1, minX: 2900, maxX: 3500 }
      ],
      items: [
        // Gems
        { x: 400, y: 440, width: 16, height: 16, type: 'gem' },
        { x: 700, y: 380, width: 16, height: 16, type: 'gem' },
        { x: 960, y: 300, width: 16, height: 16, type: 'gem' },
        { x: 1250, y: 360, width: 16, height: 16, type: 'gem' },
        { x: 1600, y: 420, width: 16, height: 16, type: 'gem' },
        { x: 1800, y: 320, width: 16, height: 16, type: 'gem' },
        { x: 2000, y: 410, width: 16, height: 16, type: 'gem' },
        { x: 2460, y: 440, width: 16, height: 16, type: 'gem' },
        { x: 2700, y: 340, width: 16, height: 16, type: 'gem' },
        { x: 3050, y: 460, width: 16, height: 16, type: 'gem' },
        { x: 3350, y: 380, width: 16, height: 16, type: 'gem' },

        // Powerups
        { x: 980, y: 300, width: 24, height: 24, type: 'powerup', subType: 'magnet' },
        { x: 1820, y: 320, width: 24, height: 24, type: 'powerup', subType: 'shield' },
        { x: 2750, y: 340, width: 24, height: 24, type: 'powerup', subType: 'multishot' },

        // Exit
        { x: 3600, y: 560, width: 40, height: 40, type: 'portal' }
      ]
    };
  },

  // --- LEVEL 3: THE MAINFRAME CORE (BOSS ARENA) --- //
  buildLevel3() {
    return {
      id: 3,
      title: "LEVEL 3: MAINFRAME CORE",
      theme: 3,
      isBossLevel: true,
      worldWidth: 1600,
      worldHeight: 800,
      spawn: { x: 150, y: 550 },
      tiles: [
        // Boss Arena Ground & Boundaries
        { x: 0, y: 640, width: 1600, height: 160, type: 'solid' },
        { x: -40, y: 0, width: 40, height: 800, type: 'solid' },
        { x: 1600, y: 0, width: 40, height: 800, type: 'solid' },

        // Left & Right Defense Platforms
        { x: 150, y: 480, width: 180, height: 20, type: 'solid' },
        { x: 400, y: 380, width: 200, height: 20, type: 'solid' },
        { x: 700, y: 460, width: 200, height: 20, type: 'solid' },
        { x: 1000, y: 380, width: 200, height: 20, type: 'solid' },
        { x: 1270, y: 480, width: 180, height: 20, type: 'solid' }
      ],
      enemies: [
        {
          id: 99,
          type: 'boss',
          x: 1200,
          y: 480,
          width: 80,
          height: 80,
          vx: -2,
          vy: 0,
          hp: 30,
          maxHp: 30,
          phase: 1,
          attackTimer: 0,
          minX: 200,
          maxX: 1450
        }
      ],
      items: [
        { x: 200, y: 440, width: 24, height: 24, type: 'powerup', subType: 'multishot' },
        { x: 800, y: 420, width: 24, height: 24, type: 'powerup', subType: 'shield' },
        { x: 1350, y: 440, width: 24, height: 24, type: 'powerup', subType: 'speed' }
      ]
    };
  },

  // --- ENDLESS RUNNER PROCEDURAL CHUNK GENERATOR --- //
  generateEndlessChunk(startX, difficulty) {
    const chunkWidth = 1000;
    const tiles = [];
    const enemies = [];
    const items = [];

    // Platform generation
    const gap = Math.min(180, 80 + difficulty * 10);
    const platW = Math.max(300, 600 - difficulty * 30);

    tiles.push({
      x: startX,
      y: 640,
      width: platW,
      height: 160,
      type: 'solid'
    });

    // Elevated platform
    const elevatedY = 480 - (Math.random() > 0.5 ? 80 : 0);
    tiles.push({
      x: startX + 200,
      y: elevatedY,
      width: 180,
      height: 20,
      type: Math.random() > 0.6 ? 'moving' : 'solid',
      minX: startX + 100,
      maxX: startX + 400,
      vx: 2
    });

    // Collectible gems in arc
    for (let i = 0; i < 4; i++) {
      items.push({
        x: startX + 220 + i * 40,
        y: elevatedY - 40 - Math.sin((i / 3) * Math.PI) * 30,
        width: 16,
        height: 16,
        type: 'gem'
      });
    }

    // Powerup chance
    if (Math.random() > 0.45) {
      const types = ['speed', 'shield', 'magnet', 'multishot'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      items.push({
        x: startX + platW - 100,
        y: 600,
        width: 24,
        height: 24,
        type: 'powerup',
        subType: chosen
      });
    }

    // Enemy spawn
    if (Math.random() > 0.3) {
      const isDrone = Math.random() > 0.5;
      if (isDrone) {
        enemies.push({
          id: Math.random(),
          type: 'drone',
          x: startX + 450,
          y: elevatedY - 60,
          width: 28,
          height: 28,
          vx: -2.5 - difficulty * 0.2,
          hp: 2,
          minX: startX + 150,
          maxX: startX + 700
        });
      } else {
        enemies.push({
          id: Math.random(),
          type: 'bug',
          x: startX + 350,
          y: 600,
          width: 28,
          height: 24,
          vx: -2 - difficulty * 0.2,
          hp: 1,
          minX: startX + 50,
          maxX: startX + platW - 50
        });
      }
    }

    return {
      chunkWidth: platW + gap,
      tiles,
      enemies,
      items
    };
  }
};
