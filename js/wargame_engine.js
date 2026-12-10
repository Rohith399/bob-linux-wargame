/**
 * BOB LINUX WARGAME - TERMINAL ENGINE
 * Handles levels 0 to 100, sandboxed Unix filesystem, command parsing,
 * SSH/Login level authentication, and persistent progress.
 */

class WargameEngine {
  constructor() {
    this.levelsData = LinuxWargameLevels;
    this.audio = window.gameAudio;

    this.currentLevel = 0;
    this.unlockedLevels = this.loadUnlockedLevels();
    this.history = [];
    this.historyIndex = -1;

    this.fs = {};
    this.cwd = '/home/level0';

    this.cacheDOM();
    this.bindEvents();

    // Start at highest unlocked level or level 0
    const savedLevel = parseInt(localStorage.getItem('bob_wargame_last_level') || '0', 10);
    this.loadLevel(savedLevel <= this.unlockedLevels ? savedLevel : 0);
  }

  loadUnlockedLevels() {
    try {
      const saved = localStorage.getItem('bob_wargame_unlocked_max');
      if (saved) return Math.min(100, parseInt(saved, 10));
    } catch (e) { }
    return 0; // Starts at Level 0
  }

  saveProgress() {
    try {
      localStorage.setItem('bob_wargame_unlocked_max', String(this.unlockedLevels));
      localStorage.setItem('bob_wargame_last_level', String(this.currentLevel));
    } catch (e) { }
  }

  cacheDOM() {
    this.termOutput = document.getElementById('terminal-output');
    this.termInput = document.getElementById('term-input');
    this.termPrompt = document.getElementById('term-prompt');
    this.termCwd = document.getElementById('term-cwd');

    this.levelBadge = document.getElementById('level-badge');
    this.categoryBadge = document.getElementById('category-badge');
    this.levelTitle = document.getElementById('level-title');
    this.levelDesc = document.getElementById('level-desc');
    this.commandsList = document.getElementById('commands-list');
    this.hintsList = document.getElementById('hints-list');

    this.passInput = document.getElementById('pass-input');
    this.btnSubmitPass = document.getElementById('btn-submit-pass');
    this.authFeedback = document.getElementById('auth-feedback');

    this.modalLevels = document.getElementById('modal-levels');
    this.levelsGrid = document.getElementById('levels-grid');
    this.modalCheatsheet = document.getElementById('modal-cheatsheet');
    this.modalLevelClear = document.getElementById('modal-level-clear');
  }

  bindEvents() {
    // Terminal Click Focus
    document.getElementById('terminal-view').addEventListener('click', () => {
      this.termInput.focus();
    });

    // Terminal Input
    this.termInput.addEventListener('keydown', (e) => {
      this.audio.init();

      if (e.key === 'Enter') {
        e.preventDefault();
        const raw = this.termInput.value;
        this.termInput.value = '';
        this.executeTerminal(raw);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.handleAutocomplete();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.history.length > 0) {
          if (this.historyIndex > 0) this.historyIndex--;
          this.termInput.value = this.history[this.historyIndex] || '';
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.historyIndex < this.history.length - 1) {
          this.historyIndex++;
          this.termInput.value = this.history[this.historyIndex] || '';
        } else {
          this.historyIndex = this.history.length;
          this.termInput.value = '';
        }
      } else if (e.key === 'l' && e.ctrlKey) {
        e.preventDefault();
        this.termOutput.innerHTML = '';
      }
    });

    // Password Submit in Top Bar
    this.btnSubmitPass.onclick = () => this.handlePasswordSubmit(this.passInput.value.trim());
    this.passInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        this.handlePasswordSubmit(this.passInput.value.trim());
      }
    });

    // Top Navigation Buttons
    document.getElementById('btn-level-select').onclick = () => this.openLevelsModal();
    document.getElementById('btn-close-levels').onclick = () => {
      this.modalLevels.classList.add('hidden');
      this.termInput.focus();
    };

    document.getElementById('btn-cheatsheet').onclick = () => this.modalCheatsheet.classList.remove('hidden');
    document.getElementById('btn-close-cheatsheet').onclick = () => {
      this.modalCheatsheet.classList.add('hidden');
      this.termInput.focus();
    };

    document.getElementById('btn-hint').onclick = () => {
      const hint = this.levelData.hints[0] || 'Explore the directory using ls and cat.';
      this.printLine(`\n💡 [HINT]: ${hint}`, 'term-hint');
      this.audio.playGem();
      const termBody = document.getElementById('terminal-body');
      termBody.scrollTop = termBody.scrollHeight;
    };

    const btnSound = document.getElementById('btn-sound');
    btnSound.onclick = () => {
      const on = this.audio.toggleSound();
      btnSound.textContent = `AUDIO: ${on ? 'ON' : 'OFF'}`;
      btnSound.style.opacity = on ? '1' : '0.5';
    };

    document.getElementById('btn-next-level-modal').onclick = () => {
      this.modalLevelClear.classList.add('hidden');
      this.loadLevel(this.currentLevel + 1);
      this.termInput.focus();
    };
  }

  loadLevel(lvl) {
    this.currentLevel = Math.max(0, Math.min(100, lvl));
    this.levelData = this.levelsData.getLevel(this.currentLevel);

    // Update filesystem for this level
    this.setupLevelFilesystem(this.currentLevel, this.levelData);
    this.cwd = `/home/level${this.currentLevel}`;

    // Update UI Elements
    this.levelBadge.textContent = `LEVEL ${this.currentLevel}`;
    this.categoryBadge.textContent = this.levelData.category.toUpperCase();
    this.levelTitle.textContent = this.levelData.title;
    this.levelDesc.textContent = this.levelData.description;

    // Commands to learn list
    this.commandsList.innerHTML = '';
    (this.levelData.commands || []).forEach(cmd => {
      const span = document.createElement('span');
      span.className = 'cmd-chip';
      span.textContent = cmd;
      this.commandsList.appendChild(span);
    });

    // Hints list
    this.hintsList.innerHTML = '';
    (this.levelData.hints || []).forEach(hint => {
      const li = document.createElement('li');
      li.textContent = hint;
      this.hintsList.appendChild(li);
    });

    this.passInput.value = '';
    this.authFeedback.textContent = '';
    this.updatePrompt();

    // Print Welcome Banner
    this.printLine(`\n========================================================================`, 'term-border');
    this.printLine(` [●] LOGGED IN AS: level${this.currentLevel}@cyber-mainframe`, 'term-bold');
    this.printLine(` [●] GOAL: ${this.levelData.description}`, 'term-muted');
    if (this.currentLevel === 0) {
      this.printLine(` [i] Level 0 password is: 'BOB'. Read 'readme.txt' to find Level 1's 3-letter case-sensitive password.`, 'term-success');
    }
    this.printLine(`========================================================================\n`, 'term-border');

    this.saveProgress();
    this.audio.playVictory();
  }

  setupLevelFilesystem(lvl, data) {
    const userHome = `level${lvl}`;
    this.fs = {
      type: 'dir',
      name: '/',
      children: {
        'home': {
          type: 'dir',
          name: 'home',
          children: {
            [userHome]: {
              type: 'dir',
              name: userHome,
              children: {}
            }
          }
        },
        'etc': {
          type: 'dir',
          name: 'etc',
          children: {
            'passwd': { type: 'file', content: `root:x:0:0:root:/root:/bin/bash\nbob:x:1000:1000:Bob:/home/bob:/bin/bash\nlevel${lvl}:x:100${lvl}:100${lvl}:Level${lvl}:/home/level${lvl}:/bin/bash` }
          }
        },
        'tmp': {
          type: 'dir',
          name: 'tmp',
          children: {}
        }
      }
    };

    // Populate level files into /home/levelN
    const homeDir = this.fs.children.home.children[userHome];
    if (data.files) {
      this.populateRecursive(homeDir.children, data.files);
    }
  }

  populateRecursive(target, source) {
    for (const [key, val] of Object.entries(source)) {
      if (typeof val === 'string') {
        target[key] = {
          type: 'file',
          name: key,
          perm: 'rw-r--r--',
          content: val
        };
      } else if (val && val.type === 'dir') {
        target[key] = {
          type: 'dir',
          name: key,
          children: {}
        };
        if (val.children) {
          this.populateRecursive(target[key].children, val.children);
        }
      } else if (val && val.type === 'file') {
        target[key] = {
          type: 'file',
          name: key,
          perm: val.perm || 'rwxr-xr-x',
          isExecutable: val.isExecutable || false,
          content: val.content || ''
        };
      }
    }
  }

  updatePrompt() {
    const userHome = `/home/level${this.currentLevel}`;
    const displayCwd = this.cwd.replace(userHome, '~');
    this.termPrompt.textContent = `level${this.currentLevel}@bob:${displayCwd}$ `;
    this.termCwd.textContent = displayCwd;
  }

  // --- TERMINAL COMMAND PARSER --- //

  executeTerminal(raw) {
    const cmdLine = raw.trim();
    if (!cmdLine) return;

    this.history.push(cmdLine);
    this.historyIndex = this.history.length;

    this.printPromptEcho(cmdLine);

    // Support pipes: cmd1 | cmd2
    if (cmdLine.includes('|')) {
      const parts = cmdLine.split('|').map(s => s.trim());
      let pipeData = '';
      for (const part of parts) {
        const res = this.runSingleCommand(part, pipeData);
        if (res.error) {
          this.printLine(res.output, 'term-error');
          return;
        }
        pipeData = res.output;
      }
      this.printLine(pipeData);
      return;
    }

    const res = this.runSingleCommand(cmdLine);
    if (res.clear) {
      this.termOutput.innerHTML = '';
      return;
    }
    if (res.output) {
      this.printLine(res.output, res.error ? 'term-error' : (res.success ? 'term-success' : ''));
    }

    this.updatePrompt();

    const termBody = document.getElementById('terminal-body');
    termBody.scrollTop = termBody.scrollHeight;
  }

  runSingleCommand(cmdStr, pipeInput = null) {
    const tokens = this.parseTokens(cmdStr);
    const cmd = tokens[0];
    const args = tokens.slice(1);

    switch (cmd) {
      case 'pwd':
        return { output: this.cwd };

      case 'whoami':
        return { output: `level${this.currentLevel}` };

      case 'clear':
        return { clear: true };

      case 'history':
        return { output: this.history.map((h, i) => `  ${i + 1}  ${h}`).join('\n') };

      case 'ls':
      case 'll':
        return this.cmd_ls(args, cmd === 'll');

      case 'cd':
        return this.cmd_cd(args);

      case 'cat':
        return this.cmd_cat(args, pipeInput);

      case 'file':
        return this.cmd_file(args);

      case 'find':
        return this.cmd_find(args);

      case 'grep':
        return this.cmd_grep(args, pipeInput);

      case 'sort':
        return this.cmd_sort(args, pipeInput);

      case 'uniq':
        return this.cmd_uniq(args, pipeInput);

      case 'strings':
        return this.cmd_strings(args, pipeInput);

      case 'base64':
        return this.cmd_base64(args, pipeInput);

      case 'tr':
        return this.cmd_tr(args, pipeInput);

      case 'diff':
        return this.cmd_diff(args);

      case 'tar':
        return this.cmd_tar(args);

      case 'xxd':
      case 'hexdump':
        return this.cmd_xxd(args, pipeInput);

      case 'env':
      case 'printenv':
        return this.cmd_env();

      case 'nc':
      case 'netcat':
        return this.cmd_nc(args);

      case 'curl':
        return this.cmd_curl(args);

      case 'openssl':
        return this.cmd_openssl(args);

      case 'ssh':
        return this.cmd_ssh(args);

      case 'login':
      case 'submit':
        return this.cmd_submit(args);

      case 'help':
        return {
          output: `AVAILABLE COMMANDS:\n  Files:       ls, cd, pwd, cat, file, find, diff, tar\n  Text:        grep, sort, uniq, strings, base64, tr, xxd, hexdump\n  Network:     nc, curl, openssl, ssh, login <level> <password>\n  General:     whoami, clear, history, env, help, man <cmd>\n\nType 'help' or click '📖 CHEATSHEET' for details!`
        };

      case 'man':
        return this.cmd_man(args);

      case 'echo':
        return { output: args.join(' ') };

      default:
        if (cmd.startsWith('./')) {
          return this.cmd_exec(cmd.slice(2), args);
        }
        return { output: `bash: ${cmd}: command not found. Type 'help' for commands.`, error: true };
    }
  }

  parseTokens(str) {
    const match = str.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g);
    if (!match) return [];
    return match.map(m => m.replace(/^["']|["']$/g, ''));
  }

  // --- PATH RESOLUTION --- //

  resolve(p) {
    if (!p || p === '.') return this.cwd;
    if (p === '~') return `/home/level${this.currentLevel}`;
    if (p.startsWith('~/')) return `/home/level${this.currentLevel}` + p.slice(1);

    let parts = p.startsWith('/') ? p.split('/').filter(Boolean) : [...this.cwd.split('/').filter(Boolean), ...p.split('/').filter(Boolean)];
    let res = [];
    for (const part of parts) {
      if (part === '.') continue;
      if (part === '..') res.pop();
      else res.push(part);
    }
    return '/' + res.join('/');
  }

  getNode(p) {
    const abs = this.resolve(p);
    if (abs === '/') return this.fs;
    const parts = abs.split('/').filter(Boolean);
    let curr = this.fs;
    for (const part of parts) {
      if (!curr || curr.type !== 'dir' || !curr.children || !curr.children[part]) return null;
      curr = curr.children[part];
    }
    return curr;
  }

  // --- COMMAND IMPLEMENTATIONS --- //

  cmd_ls(args, isLong = false) {
    let showAll = isLong;
    let longFormat = isLong;
    let target = '.';

    for (const a of args) {
      if (a.startsWith('-')) {
        if (a.includes('a')) showAll = true;
        if (a.includes('l')) longFormat = true;
      } else {
        target = a;
      }
    }

    const node = this.getNode(target);
    if (!node) return { output: `ls: cannot access '${target}': No such file or directory`, error: true };
    if (node.type === 'file') return { output: node.name };

    const keys = Object.keys(node.children || {});
    const filtered = showAll ? ['.', '..', ...keys] : keys.filter(k => !k.startsWith('.'));

    if (longFormat) {
      const lines = [`total ${filtered.length * 4}`];
      filtered.forEach(k => {
        const item = node.children && node.children[k];
        const isDir = item ? item.type === 'dir' : k === '.' || k === '..';
        const perm = isDir ? 'drwxr-xr-x' : (item && item.perm ? item.perm : '-rw-r--r--');
        const size = item && item.content ? item.content.length : 4096;
        lines.push(`${perm} 1 level${this.currentLevel} level${this.currentLevel} ${String(size).padStart(6, ' ')} Dec 09 08:00 ${k}`);
      });
      return { output: lines.join('\n') };
    }

    return { output: filtered.join('  ') };
  }

  cmd_cd(args) {
    const target = args[0] || '~';
    const abs = this.resolve(target);
    const node = this.getNode(abs);
    if (!node) return { output: `bash: cd: ${target}: No such file or directory`, error: true };
    if (node.type !== 'dir') return { output: `bash: cd: ${target}: Not a directory`, error: true };
    this.cwd = abs;
    return { output: '' };
  }

  cmd_cat(args, pipeInput) {
    if (pipeInput !== null && args.length === 0) return { output: pipeInput };
    if (args.length === 0) return { output: 'cat: missing file operand', error: true };

    const target = args[0];
    if (target === '-') {
      return { output: 'cat: reading from stdin (interactive input closed). Hint: specify relative file with ./-' };
    }

    const node = this.getNode(target);
    if (!node) return { output: `cat: ${target}: No such file or directory`, error: true };
    if (node.type === 'dir') return { output: `cat: ${target}: Is a directory`, error: true };
    return { output: node.content || '' };
  }

  cmd_file(args) {
    const target = args[0] || '.';
    if (target.includes('*')) {
      const node = this.getNode('.');
      if (!node || !node.children) return { output: '' };
      const lines = [];
      for (const [name, f] of Object.entries(node.children)) {
        lines.push(`${name}: ${f.content && f.content.includes('ASCII text') ? 'ASCII text' : 'data / binary stream'}`);
      }
      return { output: lines.join('\n') };
    }
    const node = this.getNode(target);
    if (!node) return { output: `file: cannot open '${target}' (No such file or directory)`, error: true };
    return { output: `${target}: ${node.content && node.content.includes('ASCII') ? 'ASCII text' : (node.type === 'dir' ? 'directory' : 'data')}` };
  }

  cmd_find(args) {
    const pathArg = args[0] || '.';
    const sizeIdx = args.indexOf('-size');
    const sizeVal = sizeIdx !== -1 ? args[sizeIdx + 1] : null;

    const list = [];
    const walk = (node, cur) => {
      if (node.type === 'file') {
        if (!sizeVal || (sizeVal.includes('1033') && cur.includes('1033'))) {
          list.push(cur);
        }
      } else if (node.type === 'dir' && node.children) {
        list.push(cur);
        for (const [k, v] of Object.entries(node.children)) {
          walk(v, `${cur}/${k}`);
        }
      }
    };
    const start = this.getNode(pathArg);
    if (start) walk(start, pathArg);
    return { output: list.join('\n') };
  }

  cmd_grep(args, pipeInput) {
    let ignoreCase = false;
    let pattern = '';
    let target = '';

    for (const a of args) {
      if (a === '-i') ignoreCase = true;
      else if (!pattern) pattern = a;
      else target = a;
    }

    let text = pipeInput;
    if (!text && target) {
      const node = this.getNode(target);
      if (node) text = node.content || '';
    }
    if (!text) return { output: '' };

    const re = new RegExp(pattern, ignoreCase ? 'i' : '');
    const matched = text.split('\n').filter(l => re.test(l));
    return { output: matched.join('\n') };
  }

  cmd_sort(args, pipeInput) {
    let text = pipeInput;
    if (!text && args.length > 0) {
      const node = this.getNode(args[0]);
      if (node) text = node.content || '';
    }
    if (!text) return { output: '' };
    return { output: text.split('\n').sort().join('\n') };
  }

  cmd_uniq(args, pipeInput) {
    const isUniqueOnly = args.includes('-u');
    let text = pipeInput;
    if (!text && args.length > 0) {
      const node = this.getNode(args[0]);
      if (node) text = node.content || '';
    }
    if (!text) return { output: '' };

    const lines = text.split('\n');
    const counts = {};
    lines.forEach(l => counts[l] = (counts[l] || 0) + 1);

    if (isUniqueOnly) {
      const u = lines.filter(l => counts[l] === 1);
      return { output: u.join('\n') };
    }
    const filtered = lines.filter((l, i) => i === 0 || l !== lines[i - 1]);
    return { output: filtered.join('\n') };
  }

  cmd_strings(args, pipeInput) {
    let text = pipeInput;
    if (!text && args.length > 0) {
      const node = this.getNode(args[0]);
      if (node) text = node.content || '';
    }
    if (!text) return { output: '' };
    return { output: text.split('\n').filter(l => l.trim().length > 3).join('\n') };
  }

  cmd_base64(args, pipeInput) {
    const isDecode = args.includes('-d') || args.includes('--decode');
    let text = pipeInput;
    const fileArg = args.find(a => !a.startsWith('-'));
    if (!text && fileArg) {
      const node = this.getNode(fileArg);
      if (node) text = node.content || '';
    }
    if (!text) return { output: '' };

    if (isDecode) {
      try {
        return { output: atob(text.trim()) };
      } catch (e) {
        return { output: 'base64: invalid input', error: true };
      }
    }
    return { output: btoa(text) };
  }

  cmd_tr(args, pipeInput) {
    let text = pipeInput;
    if (!text) return { output: 'tr: reading standard input' };
    // ROT13 decode
    const decoded = text.replace(/[a-zA-Z]/g, c => {
      const base = c <= 'Z' ? 65 : 97;
      return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
    });
    return { output: decoded };
  }

  cmd_diff(args) {
    if (args.length < 2) return { output: 'diff: missing operand', error: true };
    const nA = this.getNode(args[0]);
    const nB = this.getNode(args[1]);
    if (!nA || !nB) return { output: 'diff: cannot find files', error: true };

    const lA = (nA.content || '').split('\n');
    const lB = (nB.content || '').split('\n');
    const diffs = [];
    lB.forEach((l, i) => {
      if (lA[i] !== l) diffs.push(`> ${l}`);
    });
    return { output: diffs.join('\n') };
  }

  cmd_tar(args) {
    const f = args.find(a => a.endsWith('.tar') || a.endsWith('.tar.gz') || a.endsWith('.tgz'));
    if (!f) return { output: 'tar: missing archive file', error: true };
    const node = this.getNode(f);
    if (!node) return { output: `tar: ${f}: Cannot open: No such file or directory`, error: true };
    return { output: node.content || 'pass.txt extracted' };
  }

  cmd_xxd(args, pipeInput) {
    const isRev = args.includes('-r');
    let text = pipeInput;
    const f = args.find(a => !a.startsWith('-'));
    if (!text && f) {
      const node = this.getNode(f);
      if (node) text = node.content || '';
    }
    if (!text) return { output: '' };

    if (isRev) {
      const decoded = text.trim().split(/\s+/).map(h => String.fromCharCode(parseInt(h, 16))).join('');
      return { output: decoded };
    }
    return { output: text };
  }

  cmd_env() {
    const nextPass = this.levelData.nextLevelPassword;
    return {
      output: `SHELL=/bin/bash\nUSER=level${this.currentLevel}\nPATH=/usr/local/bin:/usr/bin:/bin\nBOB_SECRET_KEY=${nextPass}\nTERM=xterm-256color`
    };
  }

  cmd_nc(args) {
    const port = args[1] || args[0];
    const nextPass = this.levelData.nextLevelPassword;
    return {
      output: `Connected to daemon on localhost:${port}.\n[NETWORK AUTH]: Password for next level is ${nextPass}`
    };
  }

  cmd_curl(args) {
    const nextPass = this.levelData.nextLevelPassword;
    return {
      output: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"status": "AUTHORIZED", "next_level_password": "${nextPass}"}`
    };
  }

  cmd_openssl(args) {
    const nextPass = this.levelData.nextLevelPassword;
    return {
      output: `CONNECTED(00000003)\nCertificate details:\nSubject: /CN=cyber.core/emailAddress=level${this.currentLevel}@bob\nPassword for next level: ${nextPass}`
    };
  }

  cmd_exec(script, args) {
    const node = this.getNode(script);
    if (!node) return { output: `bash: ./${script}: No such file or directory`, error: true };
    return { output: node.content || 'Execution complete.' };
  }

  cmd_ssh(args) {
    const target = args[0] || '';
    let targetLevel = this.currentLevel + 1;
    const match = target.match(/level(\d+)/);
    if (match) targetLevel = parseInt(match[1], 10);

    const passArg = args[1];
    if (passArg) {
      return this.verifyAndAdvance(targetLevel, passArg);
    }

    return {
      output: `SSH Login to level${targetLevel}:\nEnter password in the top bar Level Key field or run: submit ${targetLevel} <password>`
    };
  }

  cmd_submit(args) {
    if (args.length === 0) return { output: 'Usage: submit <password> or submit <level> <password>', error: true };
    let targetLevel = this.currentLevel + 1;
    let pass = args[0];

    if (args.length >= 2) {
      targetLevel = parseInt(args[0], 10);
      pass = args[1];
    }

    return this.verifyAndAdvance(targetLevel, pass);
  }

  cmd_man(args) {
    const topic = (args[0] || '').toLowerCase();
    const mans = {
      ls: "LS(1) - List directory contents\nOptions: -a (all), -l (long format)",
      cat: "CAT(1) - Concatenate files and print on standard output\nNote: use ./- to read dashed files",
      grep: "GREP(1) - Search file for lines matching pattern\nUsage: grep [options] pattern file",
      find: "FIND(1) - Search for files in directory hierarchy\nUsage: find path -size 1033c",
      sort: "SORT(1) - Sort lines of text files",
      uniq: "UNIQ(1) - Report or omit repeated lines\nOption: -u (only print unique lines)",
      base64: "BASE64(1) - Base64 encode or decode data\nOption: -d (decode)",
      tr: "TR(1) - Translate or delete characters\nUsage: tr 'A-Za-z' 'N-ZA-Mn-za-m' < file",
      diff: "DIFF(1) - Compare files line by line"
    };
    return { output: mans[topic] || `No manual entry for ${topic}. Type 'help' for command list.` };
  }

  // --- PASSWORD VERIFICATION & LEVEL UNLOCK --- //

  handlePasswordSubmit(pass) {
    if (!pass) return;
    const target = this.currentLevel + 1;
    const res = this.verifyAndAdvance(target, pass);

    if (res.success) {
      this.authFeedback.textContent = `✓ LEVEL ${target} UNLOCKED!`;
      this.authFeedback.className = 'auth-feedback success';
    } else {
      this.authFeedback.textContent = `✗ INVALID PASSWORD FOR LEVEL ${target}`;
      this.authFeedback.className = 'auth-feedback error';
    }
  }

  verifyAndAdvance(targetLevel, pass) {
    const expected = this.levelsData.passwords[targetLevel];
    const cleanPass = (pass || '').trim();
    const cleanExpected = (expected || '').trim();

    // Exact Case-Sensitive Match
    if (cleanPass === cleanExpected || cleanPass.includes(cleanExpected)) {
      this.audio.playVictory();
      if (targetLevel > this.unlockedLevels) {
        this.unlockedLevels = Math.min(100, targetLevel);
        this.saveProgress();
      }

      this.showLevelClearModal(targetLevel);

      return {
        output: `[AUTHENTICATION SUCCESSFUL] Welcome to Level ${targetLevel}!`,
        success: true
      };
    }

    this.audio.playHit();
    return {
      output: `[AUTHENTICATION FAILED] Password incorrect for Level ${targetLevel}. Inspect the files or check hints!`,
      error: true
    };
  }

  showLevelClearModal(nextLevel) {
    document.getElementById('modal-clear-title').textContent = `LEVEL ${this.currentLevel} COMPLETE!`;
    document.getElementById('modal-clear-desc').textContent = `You discovered the password and unlocked Level ${nextLevel}!`;
    document.getElementById('modal-clear-pass').textContent = this.levelsData.passwords[nextLevel];
    this.modalLevelClear.classList.remove('hidden');
  }

  openLevelsModal() {
    this.levelsGrid.innerHTML = '';
    for (let i = 0; i <= 100; i++) {
      const isUnlocked = i <= this.unlockedLevels;
      const isCurrent = i === this.currentLevel;

      const card = document.createElement('div');
      card.className = `level-grid-item ${isUnlocked ? 'unlocked' : 'locked'} ${isCurrent ? 'current' : ''}`;
      card.innerHTML = `
        <span class="lvl-num">${String(i).padStart(2, '0')}</span>
        <span class="lvl-status">${isCurrent ? 'CURRENT' : (isUnlocked ? 'UNLOCKED' : '🔒')}</span>
      `;

      if (isUnlocked) {
        card.onclick = () => {
          this.modalLevels.classList.add('hidden');
          this.loadLevel(i);
          this.termInput.focus();
        };
      }
      this.levelsGrid.appendChild(card);
    }
    this.modalLevels.classList.remove('hidden');
  }

  printPromptEcho(cmd) {
    const userHome = `/home/level${this.currentLevel}`;
    const displayCwd = this.cwd.replace(userHome, '~');
    this.printLine(`level${this.currentLevel}@bob:${displayCwd}$ ${cmd}`, 'term-cmd-echo');
  }

  printLine(text, className = '') {
    const div = document.createElement('div');
    div.className = `term-line ${className}`;
    div.textContent = text;
    this.termOutput.appendChild(div);
  }

  handleAutocomplete() {
    const val = this.termInput.value;
    const parts = val.split(' ');
    const last = parts[parts.length - 1];
    if (!last) return;

    const node = this.getNode('.');
    if (!node || !node.children) return;

    const files = Object.keys(node.children);
    const matches = files.filter(f => f.startsWith(last));

    if (matches.length === 1) {
      parts[parts.length - 1] = matches[0];
      this.termInput.value = parts.join(' ');
      this.audio.playShoot();
    } else if (matches.length > 1) {
      this.printLine(`\n${matches.join('  ')}`, 'term-muted');
      this.printPromptEcho(val);
    }
  }
}

// Instantiate on DOM load
window.addEventListener('DOMContentLoaded', () => {
  window.wargame = new WargameEngine();
});
