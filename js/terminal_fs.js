/**
 * Virtual Linux / Unix Filesystem & Command Parser
 */

class VirtualFileSystem {
  constructor() {
    this.root = {};
    this.cwd = '/home/bob';
    this.processes = [];
    this.history = [];
    this.historyIndex = -1;
    this.initFileSystem();
  }

  initFileSystem() {
    this.root = {
      type: 'dir',
      name: '/',
      owner: 'root',
      perm: 'rwxr-xr-x',
      children: {
        'home': {
          type: 'dir',
          name: 'home',
          owner: 'root',
          perm: 'rwxr-xr-x',
          children: {
            'bob': {
              type: 'dir',
              name: 'bob',
              owner: 'bob',
              perm: 'rwxr-xr-x',
              children: {
                'readme.txt': {
                  type: 'file',
                  name: 'readme.txt',
                  owner: 'bob',
                  perm: 'rw-r--r--',
                  content: "MISSION 1 INTEL:\nAgent Bob, welcome to Sector 1.\nTo open the sector gate, locate 'access_key.txt' and enter the next sector.\nUse 'ls -la' to see hidden files and details."
                },
                'access_key.txt': {
                  type: 'file',
                  name: 'access_key.txt',
                  owner: 'bob',
                  perm: 'rw-r--r--',
                  content: "CYBER_KEY: [GATE_TOKEN_ALPHA_99]\nAuthorization confirmed. Gate is ready for traversal."
                },
                'notes.log': {
                  type: 'file',
                  name: 'notes.log',
                  owner: 'bob',
                  perm: 'rw-r--r--',
                  content: "[SYSTEM LOG]\nSector 1 firewall status: STANDBY\nSector 2 firewall status: CORRUPTED WITH MALWARE"
                },
                'next_sector': {
                  type: 'dir',
                  name: 'next_sector',
                  owner: 'bob',
                  perm: 'rwxr-xr-x',
                  children: {
                    '.gate_beacon': {
                      type: 'file',
                      name: '.gate_beacon',
                      owner: 'bob',
                      perm: 'rw-r--r--',
                      content: "GATE LINK ESTABLISHED"
                    }
                  }
                }
              }
            }
          }
        },
        'bin': {
          type: 'dir',
          name: 'bin',
          owner: 'root',
          perm: 'rwxr-xr-x',
          children: {
            'bash': { type: 'file', name: 'bash', owner: 'root', perm: 'rwxr-xr-x', content: 'ELF 64-bit binary' },
            'ls': { type: 'file', name: 'ls', owner: 'root', perm: 'rwxr-xr-x', content: 'ELF 64-bit binary' },
            'cat': { type: 'file', name: 'cat', owner: 'root', perm: 'rwxr-xr-x', content: 'ELF 64-bit binary' },
            'grep': { type: 'file', name: 'grep', owner: 'root', perm: 'rwxr-xr-x', content: 'ELF 64-bit binary' },
            'ps': { type: 'file', name: 'ps', owner: 'root', perm: 'rwxr-xr-x', content: 'ELF 64-bit binary' },
            'kill': { type: 'file', name: 'kill', owner: 'root', perm: 'rwxr-xr-x', content: 'ELF 64-bit binary' }
          }
        },
        'var': {
          type: 'dir',
          name: 'var',
          owner: 'root',
          perm: 'rwxr-xr-x',
          children: {
            'log': {
              type: 'dir',
              name: 'log',
              owner: 'root',
              perm: 'rwxr-xr-x',
              children: {
                'syslog': { type: 'file', name: 'syslog', owner: 'root', perm: 'rw-r--r--', content: 'Kernel: Linux 5.4.0-cyber-core\nSystem uptime: 42 days' }
              }
            }
          }
        }
      }
    };
  }

  // --- PATH RESOLUTION --- //

  resolvePath(pathStr) {
    if (!pathStr || pathStr === '.') return this.cwd;
    if (pathStr === '~') return '/home/bob';
    if (pathStr.startsWith('~/')) return '/home/bob' + pathStr.slice(1);

    let parts;
    if (pathStr.startsWith('/')) {
      parts = pathStr.split('/').filter(Boolean);
    } else {
      const currentParts = this.cwd.split('/').filter(Boolean);
      const targetParts = pathStr.split('/').filter(Boolean);
      parts = [...currentParts, ...targetParts];
    }

    const resolved = [];
    for (const p of parts) {
      if (p === '.') continue;
      if (p === '..') {
        resolved.pop();
      } else {
        resolved.push(p);
      }
    }
    return '/' + resolved.join('/');
  }

  getNode(pathStr) {
    const absPath = this.resolvePath(pathStr);
    if (absPath === '/') return this.root;

    const parts = absPath.split('/').filter(Boolean);
    let curr = this.root;

    for (const part of parts) {
      if (curr.type !== 'dir' || !curr.children || !curr.children[part]) {
        return null;
      }
      curr = curr.children[part];
    }
    return curr;
  }

  getParentNode(pathStr) {
    const absPath = this.resolvePath(pathStr);
    const parts = absPath.split('/').filter(Boolean);
    if (parts.length === 0) return null;
    parts.pop();
    const parentPath = '/' + parts.join('/');
    return this.getNode(parentPath);
  }

  // --- COMMAND EXECUTION --- //

  execute(commandLine) {
    const raw = commandLine.trim();
    if (!raw) return { output: '', error: null };

    this.history.push(raw);
    this.historyIndex = this.history.length;

    // Handle Pipes: cmd1 | cmd2
    if (raw.includes('|')) {
      const parts = raw.split('|').map(s => s.trim());
      let inputVal = '';
      let lastRes = null;

      for (let i = 0; i < parts.length; i++) {
        const cmdPart = parts[i];
        lastRes = this.executeSingleCommand(cmdPart, inputVal);
        if (lastRes.error) return lastRes;
        inputVal = lastRes.output;
      }
      return lastRes;
    }

    return this.executeSingleCommand(raw);
  }

  executeSingleCommand(cmdStr, pipeInput = null) {
    const tokens = this.parseArgs(cmdStr);
    const cmd = tokens[0];
    const args = tokens.slice(1);

    switch (cmd) {
      case 'pwd':
        return { output: this.cwd, cmd };

      case 'whoami':
        return { output: 'bob', cmd };

      case 'uname':
      case 'uname -a':
        return { output: 'Linux cyber-mainframe 5.4.0-core #42-Bob SMP x86_64 GNU/Linux', cmd };

      case 'date':
        return { output: new Date().toUTCString(), cmd };

      case 'clear':
        return { output: '', clear: true, cmd };

      case 'history':
        return {
          output: this.history.map((h, i) => `  ${i + 1}  ${h}`).join('\n'),
          cmd
        };

      case 'ls':
      case 'll':
        return this.cmd_ls(args, cmd === 'll');

      case 'cd':
        return this.cmd_cd(args);

      case 'cat':
        return this.cmd_cat(args, pipeInput);

      case 'touch':
        return this.cmd_touch(args);

      case 'mkdir':
        return this.cmd_mkdir(args);

      case 'rm':
        return this.cmd_rm(args);

      case 'chmod':
        return this.cmd_chmod(args);

      case 'ps':
        return this.cmd_ps(args);

      case 'top':
        return this.cmd_top();

      case 'kill':
        return this.cmd_kill(args);

      case 'pkill':
        return this.cmd_pkill(args);

      case 'grep':
        return this.cmd_grep(args, pipeInput);

      case 'find':
        return this.cmd_find(args);

      case 'head':
        return this.cmd_head(args, pipeInput);

      case 'tail':
        return this.cmd_tail(args, pipeInput);

      case 'ping':
        return this.cmd_ping(args);

      case 'curl':
        return this.cmd_curl(args);

      case 'ssh':
        return this.cmd_ssh(args);

      case 'echo':
        return { output: args.join(' ').replace(/^["']|["']$/g, ''), cmd };

      case 'help':
        return this.cmd_help();

      case 'man':
        return this.cmd_man(args);

      default:
        // Executing local script: e.g. ./bypass.sh or ./script.sh
        if (cmd.startsWith('./')) {
          return this.cmd_exec_script(cmd.slice(2), args);
        }
        return {
          output: `bash: ${cmd}: command not found. Type 'help' or click CHEATSHEET for commands.`,
          error: true,
          cmd
        };
    }
  }

  parseArgs(str) {
    const match = str.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g);
    if (!match) return [];
    return match.map(m => m.replace(/^["']|["']$/g, ''));
  }

  // --- COMMAND IMPLEMENTATIONS --- //

  cmd_ls(args, isLong = false) {
    let showAll = isLong;
    let longFormat = isLong;
    let targetPath = '.';

    for (const arg of args) {
      if (arg.startsWith('-')) {
        if (arg.includes('a')) showAll = true;
        if (arg.includes('l')) longFormat = true;
      } else {
        targetPath = arg;
      }
    }

    const node = this.getNode(targetPath);
    if (!node) {
      return { output: `ls: cannot access '${targetPath}': No such file or directory`, error: true, cmd: 'ls' };
    }

    if (node.type === 'file') {
      return { output: node.name, cmd: 'ls' };
    }

    const entries = Object.keys(node.children || {});
    const filtered = showAll ? ['.', '..', ...entries] : entries.filter(e => !e.startsWith('.'));

    if (longFormat) {
      const lines = [`total ${filtered.length * 4}`];
      filtered.forEach(name => {
        let child = node.children && node.children[name];
        if (name === '.') child = node;
        if (name === '..') child = { type: 'dir', owner: 'root', perm: 'rwxr-xr-x' };
        if (!child) child = { type: 'file', owner: 'bob', perm: 'rw-r--r--' };

        const typeChar = child.type === 'dir' ? 'd' : '-';
        const perm = `${typeChar}${child.perm || 'rw-r--r--'}`;
        const owner = child.owner || 'bob';
        const size = child.type === 'dir' ? 4096 : (child.content ? child.content.length : 0);
        lines.push(`${perm}  1 ${owner} ${owner}  ${String(size).padStart(5, ' ')} Dec 09 08:00 ${name}`);
      });
      return { output: lines.join('\n'), cmd: 'ls', args, data: { files: filtered } };
    }

    return { output: filtered.join('  '), cmd: 'ls', args, data: { files: filtered } };
  }

  cmd_cd(args) {
    const target = args[0] || '~';
    const absPath = this.resolvePath(target);
    const node = this.getNode(absPath);

    if (!node) {
      return { output: `bash: cd: ${target}: No such file or directory`, error: true, cmd: 'cd' };
    }
    if (node.type !== 'dir') {
      return { output: `bash: cd: ${target}: Not a directory`, error: true, cmd: 'cd' };
    }

    this.cwd = absPath;
    return { output: '', cmd: 'cd', newCwd: this.cwd, targetPath: absPath };
  }

  cmd_cat(args, pipeInput) {
    if (pipeInput !== null && args.length === 0) {
      return { output: pipeInput, cmd: 'cat' };
    }
    if (args.length === 0) {
      return { output: 'cat: missing file operand', error: true, cmd: 'cat' };
    }

    const target = args[0];
    const node = this.getNode(target);

    if (!node) {
      return { output: `cat: ${target}: No such file or directory`, error: true, cmd: 'cat' };
    }
    if (node.type === 'dir') {
      return { output: `cat: ${target}: Is a directory`, error: true, cmd: 'cat' };
    }

    return { output: node.content || '', cmd: 'cat', targetFile: target };
  }

  cmd_touch(args) {
    if (args.length === 0) return { output: 'touch: missing file operand', error: true, cmd: 'touch' };
    const name = args[0];
    const curr = this.getNode(this.cwd);
    if (!curr.children[name]) {
      curr.children[name] = {
        type: 'file',
        name: name,
        owner: 'bob',
        perm: 'rw-r--r--',
        content: ''
      };
    }
    return { output: '', cmd: 'touch', fileName: name };
  }

  cmd_mkdir(args) {
    if (args.length === 0) return { output: 'mkdir: missing operand', error: true, cmd: 'mkdir' };
    const name = args[0];
    const curr = this.getNode(this.cwd);
    if (curr.children[name]) {
      return { output: `mkdir: cannot create directory '${name}': File exists`, error: true, cmd: 'mkdir' };
    }
    curr.children[name] = {
      type: 'dir',
      name: name,
      owner: 'bob',
      perm: 'rwxr-xr-x',
      children: {}
    };
    return { output: '', cmd: 'mkdir', dirName: name };
  }

  cmd_rm(args) {
    if (args.length === 0) return { output: 'rm: missing operand', error: true, cmd: 'rm' };
    const name = args[args.length - 1];
    const curr = this.getNode(this.cwd);
    if (!curr.children || !curr.children[name]) {
      return { output: `rm: cannot remove '${name}': No such file or directory`, error: true, cmd: 'rm' };
    }
    delete curr.children[name];
    return { output: '', cmd: 'rm', target: name };
  }

  cmd_chmod(args) {
    if (args.length < 2) return { output: 'chmod: missing operand', error: true, cmd: 'chmod' };
    const mode = args[0];
    const target = args[1];
    const node = this.getNode(target);

    if (!node) {
      return { output: `chmod: cannot access '${target}': No such file or directory`, error: true, cmd: 'chmod' };
    }

    if (mode === '+x' || mode === 'u+x' || mode === '755' || mode === '777') {
      node.perm = 'rwxr-xr-x';
      node.isExecutable = true;
    } else if (mode === '-x') {
      node.perm = 'rw-r--r--';
      node.isExecutable = false;
    }

    return { output: '', cmd: 'chmod', mode, targetFile: target };
  }

  cmd_exec_script(scriptName, args) {
    const node = this.getNode(scriptName);
    if (!node) {
      return { output: `bash: ./${scriptName}: No such file or directory`, error: true, cmd: './' };
    }
    if (!node.isExecutable && !node.perm.includes('x')) {
      return { output: `bash: ./${scriptName}: Permission denied. (Hint: run chmod +x ${scriptName})`, error: true, cmd: './' };
    }

    return {
      output: `[EXECUTING ./${scriptName}...]\n${node.execOutput || 'Firewall rules updated. Laser barrier deactivated!'}`,
      cmd: './',
      scriptExecuted: scriptName
    };
  }

  cmd_ps(args) {
    const isAux = args.includes('aux') || args.includes('-ef');
    const header = isAux
      ? 'USER       PID  %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND'
      : '  PID TTY          TIME CMD';

    const lines = [header];
    this.processes.forEach(p => {
      if (isAux) {
        lines.push(`${p.user.padEnd(10, ' ')} ${String(p.pid).padStart(5, ' ')}  ${p.cpu}  ${p.mem}  12480  2048 pts/0    ${p.stat}   08:00   0:01 ${p.cmd}`);
      } else {
        lines.push(`${String(p.pid).padStart(5, ' ')} pts/0    00:00:01 ${p.cmd}`);
      }
    });

    return { output: lines.join('\n'), cmd: 'ps', processes: this.processes };
  }

  cmd_top() {
    return {
      output: `top - 08:05:00 up 42 days, 1 user, load average: 0.85, 0.60, 0.45\nTasks: ${this.processes.length} total, 1 running, ${this.processes.length - 1} sleeping\n%Cpu(s): 12.5 us, 3.2 sy, 0.0 ni, 84.3 id\nMiB Mem :  16384.0 total,   8192.0 free,   4096.0 used\n\n` + this.cmd_ps(['aux']).output,
      cmd: 'top'
    };
  }

  cmd_kill(args) {
    let signal = '15'; // SIGTERM
    let pidStr = args[0];

    if (args.length >= 2 && args[0].startsWith('-')) {
      signal = args[0].replace('-', '');
      pidStr = args[1];
    }

    const pid = parseInt(pidStr, 10);
    if (isNaN(pid)) {
      return { output: 'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ...', error: true, cmd: 'kill' };
    }

    const idx = this.processes.findIndex(p => p.pid === pid);
    if (idx === -1) {
      return { output: `kill: (${pid}) - No such process`, error: true, cmd: 'kill' };
    }

    const killed = this.processes[idx];
    this.processes.splice(idx, 1);

    return {
      output: `[PROCESS TERMINATED] PID ${pid} (${killed.cmd}) terminated by signal SIGKILL.`,
      cmd: 'kill',
      killedPid: pid,
      killedProcess: killed
    };
  }

  cmd_pkill(args) {
    if (args.length === 0) return { output: 'pkill: missing process pattern', error: true, cmd: 'pkill' };
    const pattern = args[0].toLowerCase();
    const matches = this.processes.filter(p => p.cmd.toLowerCase().includes(pattern));

    if (matches.length === 0) {
      return { output: `pkill: no matching processes for pattern '${pattern}'`, error: true, cmd: 'pkill' };
    }

    this.processes = this.processes.filter(p => !p.cmd.toLowerCase().includes(pattern));
    return {
      output: `[TERMINATED] Killed ${matches.length} process(es) matching '${pattern}': ${matches.map(m => m.pid).join(', ')}`,
      cmd: 'pkill',
      killedMatches: matches
    };
  }

  cmd_grep(args, pipeInput) {
    let ignoreCase = false;
    let pattern = '';
    let targetFile = '';

    for (const arg of args) {
      if (arg === '-i') {
        ignoreCase = true;
      } else if (!pattern) {
        pattern = arg;
      } else {
        targetFile = arg;
      }
    }

    let textToSearch = '';
    if (pipeInput !== null) {
      textToSearch = pipeInput;
    } else if (targetFile) {
      const node = this.getNode(targetFile);
      if (!node) {
        return { output: `grep: ${targetFile}: No such file or directory`, error: true, cmd: 'grep' };
      }
      textToSearch = node.content || '';
    } else {
      return { output: 'grep: missing pattern or file', error: true, cmd: 'grep' };
    }

    const lines = textToSearch.split('\n');
    const re = new RegExp(pattern, ignoreCase ? 'i' : '');
    const matched = lines.filter(l => re.test(l));

    return {
      output: matched.length > 0 ? matched.join('\n') : '',
      cmd: 'grep',
      pattern,
      matchesCount: matched.length
    };
  }

  cmd_find(args) {
    const rootPath = args[0] || '.';
    const nameIdx = args.indexOf('-name');
    const nameFilter = nameIdx !== -1 ? args[nameIdx + 1] : null;

    const results = [];
    const traverse = (node, currentPath) => {
      if (!nameFilter || node.name.includes(nameFilter.replace(/\*/g, ''))) {
        results.push(currentPath);
      }
      if (node.type === 'dir' && node.children) {
        for (const childName in node.children) {
          traverse(node.children[childName], `${currentPath}/${childName}`);
        }
      }
    };

    const startNode = this.getNode(rootPath);
    if (startNode) traverse(startNode, rootPath === '.' ? '.' : rootPath);
    return { output: results.join('\n'), cmd: 'find' };
  }

  cmd_head(args, pipeInput) {
    const n = 10;
    let text = pipeInput;
    if (args.length > 0) {
      const node = this.getNode(args[0]);
      if (node) text = node.content || '';
    }
    if (!text) return { output: '', cmd: 'head' };
    return { output: text.split('\n').slice(0, n).join('\n'), cmd: 'head' };
  }

  cmd_tail(args, pipeInput) {
    const n = 10;
    let text = pipeInput;
    if (args.length > 0) {
      const node = this.getNode(args[0]);
      if (node) text = node.content || '';
    }
    if (!text) return { output: '', cmd: 'tail' };
    const lines = text.split('\n');
    return { output: lines.slice(Math.max(0, lines.length - n)).join('\n'), cmd: 'tail' };
  }

  cmd_ping(args) {
    const host = args[0] || 'localhost';
    return {
      output: `PING ${host} (10.0.4.20): 56 data bytes\n64 bytes from 10.0.4.20: icmp_seq=0 ttl=64 time=0.042 ms\n64 bytes from 10.0.4.20: icmp_seq=1 ttl=64 time=0.038 ms\n64 bytes from 10.0.4.20: icmp_seq=2 ttl=64 time=0.040 ms\n--- ${host} ping statistics ---\n3 packets transmitted, 3 received, 0% packet loss`,
      cmd: 'ping',
      host
    };
  }

  cmd_curl(args) {
    const url = args.find(a => a.startsWith('http://') || a.startsWith('https://') || a.includes('.core') || a.includes('.net')) || args[0];
    const isPost = args.includes('-X') && (args[args.indexOf('-X') + 1] === 'POST' || args.includes('POST'));
    const dataIdx = args.indexOf('-d');
    const dataPayload = dataIdx !== -1 ? args[dataIdx + 1] : '';

    if (!url) {
      return { output: 'curl: try \'curl --help\' for more information', error: true, cmd: 'curl' };
    }

    if (url.includes('gate') || url.includes('unlock')) {
      return {
        output: `{"status": 200, "message": "FIREWALL_BYPASSED", "sector_access": "GRANTED"}`,
        cmd: 'curl',
        url,
        isPost
      };
    }

    if (url.includes('mainframe') || url.includes('restore') || url.includes('reboot')) {
      return {
        output: `{"system": "MAINFRAME_CORE", "status": "ONLINE", "integrity": "100%", "msg": "LIBERATION COMPLETE"}`,
        cmd: 'curl',
        url,
        isPost,
        dataPayload
      };
    }

    return {
      output: `{"status": "OK", "response_time_ms": 12, "payload": "${dataPayload || 'connected'}"}`,
      cmd: 'curl',
      url
    };
  }

  cmd_ssh(args) {
    const target = args[0] || 'root@mainframe.core';
    return {
      output: `Connecting to ${target}...\nAuthenticated with Agent Bob Cyber Key.\nWelcome to MAINFRAME CORE Linux.\nLast login: Mon Dec 9 08:00:00 2026 from 10.0.4.1`,
      cmd: 'ssh',
      target
    };
  }

  cmd_help() {
    return {
      output: `AVAILABLE LINUX COMMANDS:
  Navigation:   pwd, ls, cd, cat, touch, mkdir, rm
  Processes:    ps, top, kill, pkill
  Permissions:  chmod (+x, 755), whoami
  Search/Logs:  grep, find, head, tail
  Network:      ping, curl, ssh
  Utilities:    echo, clear, date, history, man <cmd>

Click '📖 CHEATSHEET' on the top bar for examples and full syntax!`,
      cmd: 'help'
    };
  }

  cmd_man(args) {
    if (args.length === 0) return { output: 'What manual page do you want? (e.g. man ls, man grep, man kill)', cmd: 'man' };
    const topic = args[0].toLowerCase();
    const manuals = {
      ls: "LS(1) - List directory contents\n\nSYNOPSIS:\n  ls [OPTION]... [FILE]...\n\nOPTIONS:\n  -a, --all    do not ignore entries starting with .\n  -l           use a long listing format (shows permissions & owner)",
      cd: "CD(1) - Change the working directory\n\nSYNOPSIS:\n  cd [DIRECTORY]\n\nEXAMPLES:\n  cd ~          go to user home\n  cd ..         go up one directory level\n  cd /var/log   go to absolute path",
      cat: "CAT(1) - Concatenate files and print on the standard output\n\nSYNOPSIS:\n  cat [FILE]...\n\nEXAMPLE:\n  cat access_key.txt",
      grep: "GREP(1) - Print lines matching a pattern\n\nSYNOPSIS:\n  grep [OPTIONS] PATTERN [FILE]...\n\nOPTIONS:\n  -i    ignore case distinctions in patterns\n\nEXAMPLE:\n  grep -i \"passcode\" security.log",
      chmod: "CHMOD(1) - Change file mode bits (permissions)\n\nSYNOPSIS:\n  chmod [MODE] FILE...\n\nEXAMPLE:\n  chmod +x bypass_laser.sh   (make script executable)\n  ./bypass_laser.sh          (run script)",
      kill: "KILL(1) - Send a signal to a process (terminate bug)\n\nSYNOPSIS:\n  kill [-s SIGNAL | -SIGNAL] PID...\n\nEXAMPLES:\n  kill 1042        send default SIGTERM\n  kill -9 1042     send SIGKILL (force terminate rogue malware)",
      ps: "PS(1) - Report a snapshot of current processes\n\nSYNOPSIS:\n  ps [OPTIONS]\n\nOPTIONS:\n  aux    display all processes for all users with CPU/MEM metrics",
      curl: "CURL(1) - Transfer data from or to a server\n\nSYNOPSIS:\n  curl [OPTIONS] URL\n\nEXAMPLE:\n  curl -X POST http://mainframe.core/restore -d \"token=KEY\""
    };

    return {
      output: manuals[topic] || `No manual entry for ${topic}. Try: ls, cd, cat, grep, chmod, kill, ps, curl`,
      cmd: 'man'
    };
  }
}
