/**
 * Renderer: Handles Canvas drawing, Bob Character Sprites, Enemies,
 * Particle Effects, Parallax Backgrounds, and Camera Shake.
 */

class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.ghostTrails = [];
    this.shakeAmount = 0;
    this.shakeDuration = 0;
    this.time = 0;
  }

  triggerShake(intensity = 6, duration = 12) {
    this.shakeAmount = intensity;
    this.shakeDuration = duration;
  }

  addParticle(p) {
    this.particles.push({
      x: p.x,
      y: p.y,
      vx: p.vx || (Math.random() - 0.5) * 4,
      vy: p.vy || (Math.random() - 0.5) * 4,
      life: p.life || 1.0,
      maxLife: p.life || 1.0,
      color: p.color || '#00f0ff',
      size: p.size || 4,
      shape: p.shape || 'circle', // 'circle', 'square', 'spark', 'binary'
      text: p.text || (Math.random() > 0.5 ? '1' : '0')
    });
  }

  addGhostTrail(player) {
    this.ghostTrails.push({
      x: player.x,
      y: player.y,
      width: player.width,
      height: player.height,
      facing: player.facing,
      skin: player.skin,
      life: 0.35,
      maxLife: 0.35
    });
  }

  createExplosion(x, y, color = '#ff0055', count = 16) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = Math.random() * 5 + 2;
      this.addParticle({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.4 + Math.random() * 0.3,
        color: Math.random() > 0.3 ? color : '#ffffff',
        size: Math.random() * 4 + 2,
        shape: Math.random() > 0.4 ? 'square' : 'spark'
      });
    }
  }

  createGemSparks(x, y) {
    for (let i = 0; i < 8; i++) {
      this.addParticle({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 5,
        vy: -Math.random() * 4 - 1,
        life: 0.35,
        color: '#ffe600',
        size: 3,
        shape: 'spark'
      });
    }
  }

  update(dt) {
    this.time += dt;

    // Shake dampening
    if (this.shakeDuration > 0) {
      this.shakeDuration--;
    } else {
      this.shakeAmount = 0;
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Update Ghost Trails
    for (let i = this.ghostTrails.length - 1; i >= 0; i--) {
      const g = this.ghostTrails[i];
      g.life -= dt;
      if (g.life <= 0) {
        this.ghostTrails.splice(i, 1);
      }
    }
  }

  // --- DRAWING METHODS --- //

  clear() {
    this.ctx.fillStyle = '#070a12';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawBackground(cameraX, cameraY, theme = 1) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Deep Cyber Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (theme === 3) {
      // Boss / Mainframe
      bgGrad.addColorStop(0, '#150512');
      bgGrad.addColorStop(0.6, '#0d030c');
      bgGrad.addColorStop(1, '#050205');
    } else if (theme === 2) {
      // Firewall Citadel
      bgGrad.addColorStop(0, '#04101e');
      bgGrad.addColorStop(0.6, '#060a16');
      bgGrad.addColorStop(1, '#020409');
    } else {
      // Silicon Valley
      bgGrad.addColorStop(0, '#061325');
      bgGrad.addColorStop(0.6, '#080d1a');
      bgGrad.addColorStop(1, '#03050a');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Parallax Layer 1: Distant Cyber City Skyline
    ctx.save();
    const cityOffset = -(cameraX * 0.1) % 180;
    ctx.fillStyle = theme === 3 ? 'rgba(80, 10, 50, 0.25)' : 'rgba(0, 150, 200, 0.12)';
    for (let x = cityOffset - 180; x < w + 180; x += 60) {
      const bHeight = 120 + Math.sin(x * 123.45) * 50;
      ctx.fillRect(x, h - bHeight - 40, 50, bHeight + 40);

      // Windows
      ctx.fillStyle = theme === 3 ? 'rgba(255, 50, 120, 0.3)' : 'rgba(0, 240, 255, 0.25)';
      for (let wy = h - bHeight - 30; wy < h - 40; wy += 16) {
        ctx.fillRect(x + 10, wy, 6, 8);
        ctx.fillRect(x + 28, wy, 6, 8);
      }
      ctx.fillStyle = theme === 3 ? 'rgba(80, 10, 50, 0.25)' : 'rgba(0, 150, 200, 0.12)';
    }
    ctx.restore();

    // Parallax Layer 2: Cyber Grid Lines
    ctx.save();
    ctx.strokeStyle = theme === 3 ? 'rgba(255, 0, 100, 0.1)' : 'rgba(0, 240, 255, 0.08)';
    ctx.lineWidth = 1;

    const gridOffset = -(cameraX * 0.3) % 40;
    for (let x = gridOffset - 40; x < w + 40; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw Tiles & Platforms
  drawTile(tile, cameraX, cameraY, theme = 1) {
    const ctx = this.ctx;
    const x = tile.x - cameraX;
    const y = tile.y - cameraY;
    const w = tile.width;
    const h = tile.height;

    if (x + w < 0 || x > this.canvas.width || y + h < 0 || y > this.canvas.height) return;

    if (tile.type === 'solid' || tile.type === 'moving') {
      // Platform body
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y, w, h);

      // Top neon border
      let neonColor = '#00f0ff';
      if (theme === 2) neonColor = '#a855f7';
      if (theme === 3) neonColor = '#ff0055';
      if (tile.type === 'moving') neonColor = '#ffe600';

      ctx.fillStyle = neonColor;
      ctx.fillRect(x, y, w, 3);

      // Circuit lines on platform
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 2, y + 4, w - 4, h - 6);

      // Corner accent dots
      ctx.fillStyle = neonColor;
      ctx.fillRect(x + 2, y + 2, 2, 2);
      ctx.fillRect(x + w - 4, y + 2, 2, 2);
    } else if (tile.type === 'hazard') {
      // Laser / Spike Barrier
      const pulse = (Math.sin(this.time * 8) + 1) * 0.5;
      ctx.fillStyle = `rgba(255, 30, 60, ${0.4 + pulse * 0.4})`;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = '#ff3344';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);

      // Hazard spikes
      const numSpikes = Math.floor(w / 14);
      ctx.fillStyle = '#ff3344';
      for (let i = 0; i < numSpikes; i++) {
        ctx.beginPath();
        const sx = x + i * 14;
        ctx.moveTo(sx, y + h);
        ctx.lineTo(sx + 7, y);
        ctx.lineTo(sx + 14, y + h);
        ctx.fill();
      }
    }
  }

  // Draw Agent Bob
  drawBob(bob, cameraX, cameraY) {
    const ctx = this.ctx;
    const x = bob.x - cameraX;
    const y = bob.y - cameraY;

    ctx.save();
    ctx.translate(x + bob.width / 2, y + bob.height / 2);

    // Apply facing direction
    if (bob.facing < 0) {
      ctx.scale(-1, 1);
    }

    // Skin Color Themes
    let primaryColor = '#00f0ff'; // Chassis / Visor
    let secondaryColor = '#0077aa';
    let bodyColor = '#1e293b';
    let eyeGlow = '#00f0ff';

    if (bob.skin === 'cyberpunk') {
      primaryColor = '#ff0077';
      secondaryColor = '#ffe600';
      bodyColor = '#2d1238';
      eyeGlow = '#ffe600';
    } else if (bob.skin === 'gold') {
      primaryColor = '#ffe600';
      secondaryColor = '#ff9900';
      bodyColor = '#3a2d04';
      eyeGlow = '#ffffff';
    } else if (bob.skin === 'dark') {
      primaryColor = '#ff3344';
      secondaryColor = '#990011';
      bodyColor = '#11131a';
      eyeGlow = '#ff2233';
    }

    // Invulnerability Blink
    if (bob.invulnTimer > 0 && Math.floor(this.time * 20) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // Draw Shield Bubble if active
    if (bob.shieldActive) {
      ctx.save();
      const shieldPulse = Math.sin(this.time * 6) * 3;
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(0, 240, 255, 0.15)';
      ctx.beginPath();
      ctx.arc(0, 0, bob.width * 0.75 + shieldPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Robot Antenna
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -bob.height * 0.45);
    ctx.lineTo(0, -bob.height * 0.58);
    ctx.stroke();

    // Antenna Light (pulsing)
    ctx.fillStyle = (Math.floor(this.time * 6) % 2 === 0) ? eyeGlow : secondaryColor;
    ctx.beginPath();
    ctx.arc(0, -bob.height * 0.60, 3, 0, Math.PI * 2);
    ctx.fill();

    // Robot Head / Chassis (Rounded cyber head)
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2;
    this.roundRect(ctx, -14, -bob.height * 0.45, 28, 22, 6, true, true);

    // Glowing LED Visor
    ctx.fillStyle = '#050a12';
    ctx.fillRect(-10, -bob.height * 0.40, 20, 10);
    ctx.fillStyle = eyeGlow;
    ctx.shadowColor = eyeGlow;
    ctx.shadowBlur = 8;
    // Visor eyes
    ctx.fillRect(-7, -bob.height * 0.38, 5, 6);
    ctx.fillRect(2, -bob.height * 0.38, 5, 6);
    ctx.shadowBlur = 0; // Reset shadow

    // Torso / Jetpack
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = secondaryColor;
    this.roundRect(ctx, -12, -bob.height * 0.05, 24, 18, 4, true, true);

    // Chest Core Badge (Glowing AI symbol)
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(0, 4, 3, 0, Math.PI * 2);
    ctx.fill();

    // Arm Cannon / Blaster
    ctx.fillStyle = secondaryColor;
    ctx.strokeStyle = primaryColor;
    this.roundRect(ctx, 4, -2, 12, 6, 2, true, true);

    // Legs / Thrusters
    let legOffset = 0;
    if (Math.abs(bob.vx) > 0.5 && bob.onGround) {
      legOffset = Math.sin(this.time * 18) * 4;
    }

    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = primaryColor;
    // Left & Right boots
    this.roundRect(ctx, -10, 13 + legOffset, 7, 7, 2, true, true);
    this.roundRect(ctx, 3, 13 - legOffset, 7, 7, 2, true, true);

    // Jump Jet Flames
    if (!bob.onGround) {
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(-6, 26 + Math.random() * 4);
      ctx.lineTo(-4, 20);
      ctx.moveTo(5, 20);
      ctx.lineTo(7, 26 + Math.random() * 4);
      ctx.lineTo(9, 20);
      ctx.fill();
    }

    ctx.restore();
  }

  // Draw Enemies
  drawEnemy(e, cameraX, cameraY) {
    const ctx = this.ctx;
    const x = e.x - cameraX;
    const y = e.y - cameraY;

    if (x + e.width < 0 || x > this.canvas.width || y + e.height < 0 || y > this.canvas.height) return;

    ctx.save();
    ctx.translate(x + e.width / 2, y + e.height / 2);

    if (e.type === 'bug') {
      // Ground Glitch Bug
      const legWiggle = Math.sin(this.time * 16) * 3;
      ctx.fillStyle = '#ff0055';
      ctx.strokeStyle = '#ff3344';
      ctx.lineWidth = 2;

      // Bug body
      ctx.beginPath();
      ctx.arc(0, 0, e.width * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bug Glowing Eyes
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(e.vx > 0 ? 2 : -6, -4, 4, 4);

      // Legs
      ctx.strokeStyle = '#ff0055';
      ctx.beginPath();
      ctx.moveTo(-10, 8); ctx.lineTo(-14, 14 + legWiggle);
      ctx.moveTo(10, 8); ctx.lineTo(14, 14 - legWiggle);
      ctx.moveTo(-10, -2); ctx.lineTo(-16, -4);
      ctx.moveTo(10, -2); ctx.lineTo(16, -4);
      ctx.stroke();

    } else if (e.type === 'drone') {
      // Flying Cyber Sentinel Drone
      const hoverY = Math.sin(this.time * 5 + e.id) * 3;
      ctx.translate(0, hoverY);

      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;

      // Drone Diamond Body
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing Center Eye
      ctx.fillStyle = '#ff0077';
      ctx.shadowColor = '#ff0077';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Propeller Wings
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, -4); ctx.lineTo(18, -4);
      ctx.stroke();

    } else if (e.type === 'boss') {
      // Mega Glitch King Boss
      const glitchShakeX = (Math.random() - 0.5) * 2;
      const glitchShakeY = (Math.random() - 0.5) * 2;
      ctx.translate(glitchShakeX, glitchShakeY);

      // Boss Body
      ctx.fillStyle = '#2a0015';
      ctx.strokeStyle = '#ff0055';
      ctx.lineWidth = 4;
      this.roundRect(ctx, -e.width / 2, -e.height / 2, e.width, e.height, 12, true, true);

      // Corrupted Core Aura
      ctx.fillStyle = '#ff0055';
      ctx.shadowColor = '#ff0055';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(0, -6, 22 + Math.sin(this.time * 6) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Evil Cyber Eyes
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(-18, -12, 10, 8);
      ctx.fillRect(8, -12, 10, 8);

      // Warning spikes
      ctx.fillStyle = '#ff3344';
      ctx.beginPath();
      ctx.moveTo(-20, -e.height / 2);
      ctx.lineTo(0, -e.height / 2 - 16);
      ctx.lineTo(20, -e.height / 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Draw Projectiles
  drawProjectile(p, cameraX, cameraY) {
    const ctx = this.ctx;
    const x = p.x - cameraX;
    const y = p.y - cameraY;

    ctx.save();
    if (p.isEnemy) {
      ctx.fillStyle = '#ff0055';
      ctx.shadowColor = '#ff0055';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(x, y, p.radius || 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 10;
      ctx.fillRect(x - 6, y - 2, 12, 4);
    }
    ctx.restore();
  }

  // Draw Items (Gems & Powerups & Exit Portal)
  drawItem(item, cameraX, cameraY) {
    const ctx = this.ctx;
    const x = item.x - cameraX;
    const y = item.y - cameraY;

    if (x + item.width < 0 || x > this.canvas.width || y + item.height < 0 || y > this.canvas.height) return;

    ctx.save();
    ctx.translate(x + item.width / 2, y + item.height / 2);

    const floatY = Math.sin(this.time * 4 + item.x) * 4;
    ctx.translate(0, floatY);

    if (item.type === 'gem') {
      // Spinning Diamond Code Gem
      const scaleX = Math.cos(this.time * 4);
      ctx.scale(scaleX, 1);

      ctx.fillStyle = '#ffe600';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.shadowColor = '#ffe600';
      ctx.shadowBlur = 8;

      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

    } else if (item.type === 'powerup') {
      // Powerup Crate
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      this.roundRect(ctx, -14, -14, 28, 28, 6, true, true);

      // Icon
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let icon = '⚡';
      if (item.subType === 'shield') icon = '🛡️';
      if (item.subType === 'magnet') icon = '🧲';
      if (item.subType === 'multishot') icon = '💥';
      ctx.fillText(icon, 0, 0);

    } else if (item.type === 'portal') {
      // Data Uplink Exit Portal
      const rot = this.time * 3;
      ctx.rotate(rot);

      ctx.strokeStyle = '#00ff66';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#00ff66';
      ctx.shadowBlur = 15;

      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 18 + i * 4, (Math.PI / 2) * i, (Math.PI / 2) * i + Math.PI / 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(0, 255, 102, 0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Render All Ghost Trails
  drawGhostTrails(cameraX, cameraY) {
    const ctx = this.ctx;
    for (const g of this.ghostTrails) {
      const alpha = (g.life / g.maxLife) * 0.4;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#00f0ff';
      const x = g.x - cameraX;
      const y = g.y - cameraY;
      this.roundRect(ctx, x, y, g.width, g.height, 6, true, false);
      ctx.restore();
    }
  }

  // Render All Particles
  drawParticles(cameraX, cameraY) {
    const ctx = this.ctx;
    for (const p of this.particles) {
      const alpha = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;

      const px = p.x - cameraX;
      const py = p.y - cameraY;

      if (p.shape === 'spark') {
        ctx.fillRect(px - p.size / 2, py - p.size / 2, p.size, p.size);
      } else if (p.shape === 'binary') {
        ctx.font = '10px monospace';
        ctx.fillText(p.text, px, py);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Helper for rounded rectangles
  roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }
}

// Global renderer will be instantiated in game.js
