/**
 * Simulation Canvas Renderer for Linux Terminal Adventure
 * Draws Agent Bob, Server Racks, Laser Firewalls, Enemies, and Special FX
 */

class TerminalGameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.bob = { x: 100, y: 150, facing: 1, state: 'idle', targetX: 100 };
    this.lasers = [];
    this.particles = [];
    this.scanRadarRadius = 0;
    this.isScanning = false;
    this.holoText = null;
    this.holoTimer = 0;
    this.firewallOpen = false;
    this.time = 0;
  }

  triggerScan() {
    this.isScanning = true;
    this.scanRadarRadius = 10;
  }

  triggerHolo(text) {
    this.holoText = text;
    this.holoTimer = 2.5;
  }

  triggerLaserShoot(targetX, targetY) {
    this.bob.facing = targetX > this.bob.x ? 1 : -1;
    this.lasers.push({
      startX: this.bob.x + (this.bob.facing > 0 ? 20 : -20),
      startY: this.bob.y - 10,
      targetX: targetX,
      targetY: targetY,
      progress: 0,
      color: '#00f0ff'
    });
  }

  addExplosion(x, y, color = '#ff0055') {
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5);
      const speed = Math.random() * 4 + 2;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5,
        maxLife: 0.5,
        color: Math.random() > 0.3 ? color : '#ffffff',
        size: Math.random() * 4 + 2
      });
    }
  }

  update(dt, enemies) {
    this.time += dt;

    // Bob walk towards target
    if (Math.abs(this.bob.x - this.bob.targetX) > 2) {
      this.bob.x += (this.bob.targetX - this.bob.x) * 0.1;
      this.bob.state = 'walk';
    } else {
      this.bob.state = 'idle';
    }

    // Radar scan update
    if (this.isScanning) {
      this.scanRadarRadius += 180 * dt;
      if (this.scanRadarRadius > 500) {
        this.isScanning = false;
      }
    }

    // Holo timer
    if (this.holoTimer > 0) {
      this.holoTimer -= dt;
      if (this.holoTimer <= 0) this.holoText = null;
    }

    // Laser beams update
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.progress += dt * 5;
      if (l.progress >= 1.0) {
        this.addExplosion(l.targetX, l.targetY, '#ff0055');
        this.lasers.splice(i, 1);
      }
    }

    // Particles update
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  render(mission, enemies, firewallActive) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Background Cyber Grid
    ctx.fillStyle = '#030509';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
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

    // Draw Server Racks
    this.drawServerRacks(ctx, w, h);

    // Floor Platform
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, h - 50, w, 50);
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(0, h - 50, w, 2);

    // Laser Firewall (if active)
    if (firewallActive) {
      this.drawLaserFirewall(ctx, w - 180, h - 50);
    } else {
      this.drawUnlockedGate(ctx, w - 180, h - 50);
    }

    // Radar Scan Wave
    if (this.isScanning) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 255, 102, 0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.bob.x, this.bob.y - 10, this.scanRadarRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw Enemies (corrupted processes)
    for (const e of enemies) {
      this.drawEnemy(ctx, e);
    }

    // Draw Agent Bob
    this.drawBob(ctx, this.bob.x, this.bob.y);

    // Holographic popup above Bob
    if (this.holoText) {
      this.drawHoloProjection(ctx, this.bob.x, this.bob.y - 45, this.holoText);
    }

    // Draw Laser Projectiles
    for (const l of this.lasers) {
      ctx.save();
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = l.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      const curX = l.startX + (l.targetX - l.startX) * Math.min(1, l.progress);
      const curY = l.startY + (l.targetY - l.startY) * Math.min(1, l.progress);
      ctx.moveTo(l.startX, l.startY);
      ctx.lineTo(curX, curY);
      ctx.stroke();
      ctx.restore();
    }

    // Draw Particles
    for (const p of this.particles) {
      const alpha = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.restore();
    }
  }

  drawServerRacks(ctx, w, h) {
    const rackX = [40, 260, 480, 700];
    for (let rx of rackX) {
      ctx.fillStyle = '#090e17';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(rx, 40, 90, h - 90);
      ctx.strokeRect(rx, 40, 90, h - 90);

      // Blinking LEDs
      for (let y = 50; y < h - 100; y += 18) {
        ctx.fillStyle = (Math.floor(this.time * 4 + rx + y) % 3 === 0) ? '#00ff66' : '#00f0ff';
        ctx.fillRect(rx + 10, y, 4, 4);
        ctx.fillStyle = (Math.floor(this.time * 3 + rx + y) % 2 === 0) ? '#ffe600' : '#334155';
        ctx.fillRect(rx + 20, y, 4, 4);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(rx + 32, y, 48, 4);
      }
    }
  }

  drawLaserFirewall(ctx, x, floorY) {
    const pulse = (Math.sin(this.time * 10) + 1) * 0.5;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 0, 85, ${0.7 + pulse * 0.3})`;
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff0055';
    ctx.shadowBlur = 15;

    // Vertical Laser Beams
    for (let i = 0; i < 4; i++) {
      const lx = x + i * 14;
      ctx.beginPath();
      ctx.moveTo(lx, 20);
      ctx.lineTo(lx, floorY);
      ctx.stroke();
    }

    // Emitter Base
    ctx.fillStyle = '#1e101a';
    ctx.fillRect(x - 10, floorY - 12, 60, 12);
    ctx.fillStyle = '#ff0055';
    ctx.font = '10px Orbitron, sans-serif';
    ctx.fillText('FIREWALL', x - 4, 18);
    ctx.restore();
  }

  drawUnlockedGate(ctx, x, floorY) {
    ctx.save();
    ctx.strokeStyle = '#00ff66';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#00ff66';
    ctx.shadowBlur = 15;

    ctx.strokeRect(x - 10, 40, 60, floorY - 40);
    ctx.fillStyle = 'rgba(0, 255, 102, 0.15)';
    ctx.fillRect(x - 10, 40, 60, floorY - 40);

    ctx.fillStyle = '#00ff66';
    ctx.font = '10px Orbitron, sans-serif';
    ctx.fillText('OPEN GATE', x - 8, 30);
    ctx.restore();
  }

  drawBob(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    if (this.bob.facing < 0) ctx.scale(-1, 1);

    const bobPulse = Math.sin(this.time * 8) * 2;

    // Antenna
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, -42);
    ctx.stroke();

    // Antenna light
    ctx.fillStyle = '#00ff66';
    ctx.beginPath();
    ctx.arc(0, -44, 3, 0, Math.PI * 2);
    ctx.fill();

    // Robot Head
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -32, 28, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Visor LED Eyes
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;
    ctx.fillRect(-8, -26, 6, 6);
    ctx.fillRect(2, -26, 6, 6);
    ctx.shadowBlur = 0;

    // Body
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0088aa';
    ctx.beginPath();
    ctx.roundRect(-12, -8, 24, 18, 4);
    ctx.fill();
    ctx.stroke();

    // Chest Core
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.arc(0, -1, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Arm Cannon
    ctx.fillStyle = '#0088aa';
    ctx.strokeStyle = '#00f0ff';
    ctx.strokeRect(6, -4, 12, 6);
    ctx.fillRect(6, -4, 12, 6);

    // Boots / Legs
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#00f0ff';
    ctx.fillRect(-10, 10 + (this.bob.state === 'walk' ? bobPulse : 0), 8, 8);
    ctx.fillRect(2, 10 - (this.bob.state === 'walk' ? bobPulse : 0), 8, 8);

    ctx.restore();
  }

  drawEnemy(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    const floatY = Math.sin(this.time * 6 + e.pid) * 3;
    ctx.translate(0, floatY);

    if (e.type === 'bug') {
      ctx.fillStyle = '#ff0055';
      ctx.strokeStyle = '#ff3344';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(-5, -4, 4, 4);
      ctx.fillRect(2, -4, 4, 4);

      // PID tag
      ctx.fillStyle = '#ffffff';
      ctx.font = '10px Fira Code, monospace';
      ctx.fillText(`PID:${e.pid}`, -22, -18);
    } else if (e.type === 'drone') {
      ctx.fillStyle = '#2e1065';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Eye
      ctx.fillStyle = '#ff0077';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      // PID tag
      ctx.fillStyle = '#ffffff';
      ctx.font = '10px Fira Code, monospace';
      ctx.fillText(`PID:${e.pid}`, -22, -18);
    } else if (e.type === 'boss') {
      ctx.fillStyle = '#2a0015';
      ctx.strokeStyle = '#ff0055';
      ctx.lineWidth = 3;
      ctx.strokeRect(-28, -28, 56, 56);
      ctx.fillRect(-28, -28, 56, 56);

      ctx.fillStyle = '#ffe600';
      ctx.fillRect(-14, -10, 8, 8);
      ctx.fillRect(6, -10, 8, 8);

      ctx.fillStyle = '#ff3344';
      ctx.font = '10px Orbitron, sans-serif';
      ctx.fillText('CORE BOSS', -28, -34);
    }

    ctx.restore();
  }

  drawHoloProjection(ctx, x, y, text) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 12, 24, 0.9)';
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;

    const pad = 10;
    ctx.font = '11px Fira Code, monospace';
    const textWidth = ctx.measureText(text).width;
    const boxW = textWidth + pad * 2;
    const boxH = 24;

    ctx.fillRect(x - boxW / 2, y - boxH, boxW, boxH);
    ctx.strokeRect(x - boxW / 2, y - boxH, boxW, boxH);

    ctx.fillStyle = '#00ff66';
    ctx.fillText(text, x - boxW / 2 + pad, y - 8);
    ctx.restore();
  }
}
