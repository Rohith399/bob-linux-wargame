/**
 * Linux Terminal Adventure - Main Game Controller
 */

class LinuxTerminalQuest {
  constructor() {
    this.fs = new VirtualFileSystem();
    this.audio = window.gameAudio;
    this.canvas = document.getElementById('simCanvas');
    this.renderer = new TerminalGameRenderer(this.canvas);

    this.currentMissionIndex = 0;
    this.currentMission = LinuxMissions[0];
    this.completedObjectives = new Set();
    this.enemies = [];
    this.firewallActive = true;

    this.cacheDOMElements();
    this.bindEvents();

    this.loadMission(0);

    // Main animation loop
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  cacheDOMElements() {
    this.termOutput = document.getElementById('terminal-output');
    this.termInput = document.getElementById('term-input');
    this.termPrompt = document.getElementById('term-prompt');
    this.termCwd = document.getElementById('term-cwd');
    this.levelBadge = document.getElementById('level-badge');
    this.currentTaskText = document.getElementById('current-task-text');
    this.missionTitle = document.getElementById('mission-title');
    this.missionProgress = document.getElementById('mission-progress');
    this.missionDesc = document.getElementById('mission-desc');
    this.objectivesList = document.getElementById('objectives-list');
    this.modalCheatsheet = document.getElementById('modal-cheatsheet');
    this.modalVictory = document.getElementById('modal-victory');
    this.legendEnemies = document.getElementById('legend-enemies');
    this.legendFirewall = document.getElementById('legend-firewall');
  }

  bindEvents() {
    // Keep focus on terminal input when clicking inside terminal
    document.getElementById('terminal-view').addEventListener('click', () => {
      this.termInput.focus();
    });

    // Terminal Input Keyboard handling
    this.termInput.addEventListener('keydown', (e) => {
      this.audio.init();

      if (e.key === 'Enter') {
        e.preventDefault();
        const cmd = this.termInput.value;
        this.termInput.value = '';
        this.handleCommand(cmd);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.handleTabAutocomplete();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.fs.history.length > 0) {
          if (this.fs.historyIndex > 0) this.fs.historyIndex--;
          this.termInput.value = this.fs.history[this.fs.historyIndex] || '';
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.fs.historyIndex < this.fs.history.length - 1) {
          this.fs.historyIndex++;
          this.termInput.value = this.fs.history[this.fs.historyIndex] || '';
        } else {
          this.fs.historyIndex = this.fs.history.length;
          this.termInput.value = '';
        }
      } else if (e.key === 'l' && e.ctrlKey) {
        e.preventDefault();
        this.termOutput.innerHTML = '';
      }
    });

    // Top buttons
    document.getElementById('btn-hint').onclick = () => this.showCurrentHint();
    document.getElementById('btn-cheatsheet').onclick = () => {
      this.modalCheatsheet.classList.remove('hidden');
    };
    document.getElementById('btn-close-cheatsheet').onclick = () => {
      this.modalCheatsheet.classList.add('hidden');
      this.termInput.focus();
    };

    const btnSound = document.getElementById('btn-sound');
    btnSound.onclick = () => {
      const enabled = this.audio.toggleSound();
      btnSound.textContent = `🔊 AUDIO: ${enabled ? 'ON' : 'OFF'}`;
      btnSound.style.borderColor = enabled ? 'var(--cyan-glow)' : 'var(--red-alert)';
    };

    document.getElementById('btn-reset-mission').onclick = () => {
      this.loadMission(this.currentMissionIndex);
      this.printLine(`[SYSTEM] Mission ${this.currentMissionIndex + 1} reset to initial state.`, 'term-hint');
    };

    document.getElementById('btn-next-mission').onclick = () => {
      this.modalVictory.classList.add('hidden');
      if (this.currentMissionIndex < LinuxMissions.length - 1) {
        this.loadMission(this.currentMissionIndex + 1);
      } else {
        this.loadMission(0);
      }
      this.termInput.focus();
    };
  }

  loadMission(index) {
    this.currentMissionIndex = index;
    this.currentMission = LinuxMissions[index];
    this.completedObjectives.clear();
    this.enemies = JSON.parse(JSON.stringify(this.currentMission.enemies || []));
    this.firewallActive = this.currentMission.firewallActive !== false;

    // Reset Bob pos
    this.renderer.bob.x = 100;
    this.renderer.bob.targetX = 100;

    // Setup Mission filesystem
    this.currentMission.setupFs(this.fs);

    // Update UI HUD
    this.levelBadge.textContent = `MISSION ${index + 1} / ${LinuxMissions.length}`;
    this.missionTitle.textContent = this.currentMission.title;
    this.missionDesc.textContent = this.currentMission.description;
    this.updatePrompt();
    this.renderObjectivesList();

    if (this.enemies.length > 0) {
      this.legendEnemies.classList.remove('hidden');
    } else {
      this.legendEnemies.classList.add('hidden');
    }

    this.printLine(`\n------------------------------------------------------------------------`, 'term-banner');
    this.printLine(`>>> [START] ${this.currentMission.title}`, 'term-success');
    this.printLine(`>>> Location: ${this.currentMission.sectorName}`, 'term-cmd-echo');
    this.printLine(`>>> Objective: ${this.currentMission.objectives[0].text}`, 'term-hint');
    this.printLine(`------------------------------------------------------------------------\n`, 'term-banner');

    this.audio.playVictory();
  }

  updatePrompt() {
    const formattedCwd = this.fs.cwd.replace('/home/bob', '~');
    this.termPrompt.textContent = `bob@cyber-mainframe:${formattedCwd}$ `;
    this.termCwd.textContent = formattedCwd;
  }

  renderObjectivesList() {
    this.objectivesList.innerHTML = '';
    const total = this.currentMission.objectives.length;
    const completedCount = this.completedObjectives.size;
    this.missionProgress.textContent = `${completedCount} / ${total} OBJECTIVES`;

    let firstIncomplete = null;

    this.currentMission.objectives.forEach((obj, idx) => {
      const isDone = this.completedObjectives.has(obj.id);
      const isCurrent = !isDone && firstIncomplete === null;
      if (isCurrent) firstIncomplete = obj;

      const item = document.createElement('div');
      item.className = `obj-item ${isDone ? 'completed' : ''} ${isCurrent ? 'active' : ''}`;
      item.innerHTML = `<span>${isDone ? '✓' : idx + 1}.</span> <span>${obj.text}</span>`;
      this.objectivesList.appendChild(item);
    });

    if (firstIncomplete) {
      this.currentTaskText.textContent = firstIncomplete.text;
    } else {
      this.currentTaskText.textContent = 'Mission Complete! Sector unlocked!';
    }
  }

  showCurrentHint() {
    const incomplete = this.currentMission.objectives.find(o => !this.completedObjectives.has(o.id));
    if (incomplete) {
      this.printLine(`💡 [HINT]: ${incomplete.hint}`, 'term-hint');
      this.audio.playGem();
    } else {
      this.printLine(`💡 All objectives completed for this sector!`, 'term-success');
    }
  }

  handleTabAutocomplete() {
    const raw = this.termInput.value;
    const parts = raw.split(' ');
    const lastWord = parts[parts.length - 1];

    if (!lastWord) return;

    // Autocomplete commands or files
    const node = this.fs.getNode(this.fs.cwd);
    if (!node || !node.children) return;

    const files = Object.keys(node.children);
    const candidates = files.filter(f => f.startsWith(lastWord));

    if (candidates.length === 1) {
      parts[parts.length - 1] = candidates[0];
      this.termInput.value = parts.join(' ');
      this.audio.playShoot();
    } else if (candidates.length > 1) {
      this.printLine(`\n${candidates.join('  ')}`, 'term-cmd-echo');
      this.printPromptEcho(raw);
    }
  }

  handleCommand(cmdLine) {
    if (!cmdLine.trim()) return;

    // Print command prompt echo
    this.printPromptEcho(cmdLine);

    // Execute via virtual filesystem
    const res = this.fs.execute(cmdLine);

    if (res.clear) {
      this.termOutput.innerHTML = '';
      return;
    }

    if (res.output) {
      const lineClass = res.error ? 'term-error' : (res.cmd === './' ? 'term-success' : '');
      this.printLine(res.output, lineClass);
    }

    // Trigger Visual Action Animations for Bob
    this.triggerBobVisuals(res);

    // Evaluate Mission Objectives
    this.evaluateObjectives(res);

    // Update Prompt
    this.updatePrompt();

    // Auto-scroll terminal
    const termBody = document.getElementById('terminal-body');
    termBody.scrollTop = termBody.scrollHeight;
  }

  triggerBobVisuals(res) {
    if (res.cmd === 'ls') {
      this.renderer.triggerScan();
      this.audio.playDoubleJump();
    } else if (res.cmd === 'cat') {
      this.renderer.triggerHolo(res.targetFile ? `READING: ${res.targetFile}` : 'DATA ACCESS');
      this.audio.playGem();
    } else if (res.cmd === 'kill') {
      // Find enemy with this PID
      const targetEnemy = this.enemies.find(e => e.pid === res.killedPid);
      if (targetEnemy) {
        this.renderer.triggerLaserShoot(targetEnemy.x, targetEnemy.y);
        this.audio.playShoot();
        setTimeout(() => {
          this.enemies = this.enemies.filter(e => e.pid !== res.killedPid);
          this.audio.playEnemyExplode();
        }, 200);
      }
    } else if (res.cmd === 'pkill') {
      if (this.enemies.length > 0) {
        const first = this.enemies[0];
        this.renderer.triggerLaserShoot(first.x, first.y);
        this.audio.playShoot();
        setTimeout(() => {
          this.enemies = [];
          this.audio.playEnemyExplode();
        }, 200);
      }
    } else if (res.cmd === './') {
      // Lower firewall
      this.firewallActive = false;
      this.legendFirewall.textContent = '🔓 FIREWALL: DEACTIVATED';
      this.legendFirewall.style.color = 'var(--green-term)';
      this.audio.playVictory();
    } else if (res.cmd === 'cd') {
      // Bob moves right towards the gate
      this.renderer.bob.targetX = Math.min(800, this.renderer.bob.x + 140);
      this.audio.playJump();
    } else if (res.cmd === 'ping' || res.cmd === 'curl' || res.cmd === 'ssh') {
      this.renderer.triggerScan();
      this.audio.playPowerup();
    }
  }

  evaluateObjectives(res) {
    let newlyCompleted = false;

    this.currentMission.objectives.forEach(obj => {
      if (!this.completedObjectives.has(obj.id)) {
        if (obj.check(res, this.fs)) {
          this.completedObjectives.add(obj.id);
          newlyCompleted = true;
          this.printLine(`⭐ [OBJECTIVE ACCOMPLISHED]: ${obj.text}`, 'term-success');
          this.audio.playGem();
        }
      }
    });

    if (newlyCompleted) {
      this.renderObjectivesList();

      // Check if all objectives in current mission are done
      if (this.completedObjectives.size === this.currentMission.objectives.length) {
        setTimeout(() => this.triggerMissionVictory(), 800);
      }
    }
  }

  triggerMissionVictory() {
    this.audio.playVictory();
    document.getElementById('vic-mission-title').textContent = `${this.currentMission.title} COMPLETED!`;
    document.getElementById('vic-mission-summary').textContent = `Agent Bob mastered: ${this.currentMission.skills.join(', ')}. Sector security bypassed!`;

    const skillsContainer = document.getElementById('vic-skills-list');
    skillsContainer.innerHTML = '';
    this.currentMission.skills.forEach(skill => {
      const chip = document.createElement('span');
      chip.className = 'skill-chip';
      chip.textContent = `$ ${skill}`;
      skillsContainer.appendChild(chip);
    });

    const nextBtn = document.getElementById('btn-next-mission');
    if (this.currentMissionIndex >= LinuxMissions.length - 1) {
      nextBtn.textContent = '🏆 REPLAY LINUX QUEST';
    } else {
      nextBtn.textContent = `PROCEED TO MISSION ${this.currentMissionIndex + 2} ▶`;
    }

    this.modalVictory.classList.remove('hidden');
  }

  printPromptEcho(cmd) {
    const formattedCwd = this.fs.cwd.replace('/home/bob', '~');
    const promptText = `bob@cyber-mainframe:${formattedCwd}$ ${cmd}`;
    this.printLine(promptText, 'term-cmd-echo');
  }

  printLine(text, className = '') {
    const div = document.createElement('div');
    div.className = `term-line ${className}`;
    div.textContent = text;
    this.termOutput.appendChild(div);
  }

  loop(time) {
    const dt = Math.min((time - this.lastTime) / 1000, 0.05);
    this.lastTime = time;

    this.renderer.update(dt, this.enemies);
    this.renderer.render(this.currentMission, this.enemies, this.firewallActive);

    requestAnimationFrame((t) => this.loop(t));
  }
}

// Instantiate on DOM load
window.addEventListener('DOMContentLoaded', () => {
  window.linuxQuest = new LinuxTerminalQuest();
});
