/**
 * Linux Learning Missions Definition and Validation Logic
 */

const LinuxMissions = [
  // --- MISSION 1 --- //
  {
    id: 1,
    title: "MISSION 1: FILE SYSTEM NAVIGATION",
    sectorName: "SECTOR 1: SILICON CORRIDOR",
    description: "Agent Bob is trapped in Sector 1. Learn basic file exploration commands to locate the sector gate access key.",
    skills: ["pwd", "ls", "ls -la", "cat", "cd"],
    enemies: [],
    firewallActive: true,
    setupFs: (fs) => {
      fs.cwd = '/home/bob';
      fs.initFileSystem();
    },
    objectives: [
      {
        id: 'pwd',
        text: "Run `pwd` to check your current working directory",
        hint: "Type 'pwd' and press Enter to print your directory path.",
        check: (cmdRes) => cmdRes.cmd === 'pwd'
      },
      {
        id: 'ls',
        text: "Run `ls` or `ls -la` to scan Sector 1 files",
        hint: "Type 'ls' to see normal files, or 'ls -la' to see hidden files with permissions.",
        check: (cmdRes) => cmdRes.cmd === 'ls'
      },
      {
        id: 'cat_readme',
        text: "Read the briefing file with `cat readme.txt`",
        hint: "Type 'cat readme.txt' to print the file contents.",
        check: (cmdRes) => cmdRes.cmd === 'cat' && cmdRes.targetFile && cmdRes.targetFile.includes('readme')
      },
      {
        id: 'cat_key',
        text: "Read `cat access_key.txt` to decrypt gate credentials",
        hint: "Type 'cat access_key.txt' to reveal the authorization token.",
        check: (cmdRes) => cmdRes.cmd === 'cat' && cmdRes.targetFile && cmdRes.targetFile.includes('access_key')
      },
      {
        id: 'cd_next',
        text: "Traverse into `cd next_sector` to enter Sector 2",
        hint: "Type 'cd next_sector' to move Bob through the opened gate.",
        check: (cmdRes) => cmdRes.cmd === 'cd' && cmdRes.newCwd && cmdRes.newCwd.includes('next_sector')
      }
    ]
  },

  // --- MISSION 2 --- //
  {
    id: 2,
    title: "MISSION 2: PROCESS MANAGEMENT & BUG HUNTING",
    sectorName: "SECTOR 2: CORRUPTED CPU CORES",
    description: "Malicious glitch bugs (malware.worm and trojan.virus) have infected Sector 2. Identify their PIDs and terminate them with Linux signals!",
    skills: ["ps", "ps aux", "top", "kill", "kill -9", "pkill"],
    enemies: [
      { pid: 1042, name: 'malware.worm', type: 'bug', x: 220, y: 160 },
      { pid: 2048, name: 'trojan.virus', type: 'drone', x: 620, y: 110 }
    ],
    firewallActive: true,
    setupFs: (fs) => {
      fs.cwd = '/home/bob';
      fs.processes = [
        { user: 'root', pid: 1, cpu: '0.0', mem: '0.1', stat: 'Ss', cmd: '/sbin/init' },
        { user: 'bob', pid: 512, cpu: '0.1', mem: '0.4', stat: 'S', cmd: '-bash' },
        { user: 'corrupted', pid: 1042, cpu: '48.2', mem: '14.5', stat: 'R', cmd: 'malware.worm --infect-all' },
        { user: 'corrupted', pid: 2048, cpu: '36.8', mem: '12.0', stat: 'R', cmd: 'trojan.virus --drain-core' }
      ];
    },
    objectives: [
      {
        id: 'ps',
        text: "Inspect active processes with `ps` or `ps aux`",
        hint: "Type 'ps aux' to see all running processes, their PIDs, and CPU usage.",
        check: (cmdRes) => cmdRes.cmd === 'ps' || cmdRes.cmd === 'top'
      },
      {
        id: 'kill_worm',
        text: "Terminate the malware worm with `kill 1042` or `kill -9 1042`",
        hint: "Look at the PID for 'malware.worm' (PID 1042) and run 'kill -9 1042'.",
        check: (cmdRes) => (cmdRes.cmd === 'kill' && cmdRes.killedPid === 1042) ||
                           (cmdRes.cmd === 'pkill' && cmdRes.killedMatches && cmdRes.killedMatches.some(m => m.pid === 1042))
      },
      {
        id: 'kill_trojan',
        text: "Terminate the flying trojan with `kill 2048` or `pkill trojan`",
        hint: "Run 'kill -9 2048' or 'pkill trojan' to blast the second enemy.",
        check: (cmdRes) => (cmdRes.cmd === 'kill' && cmdRes.killedPid === 2048) ||
                           (cmdRes.cmd === 'pkill' && cmdRes.killedMatches && cmdRes.killedMatches.some(m => m.pid === 2048))
      },
      {
        id: 'verify_ps',
        text: "Verify all malware is dead with `ps`",
        hint: "Type 'ps' or 'ps aux' to confirm no corrupted processes remain.",
        check: (cmdRes, fs) => (cmdRes.cmd === 'ps' || cmdRes.cmd === 'top') && !fs.processes.some(p => p.pid === 1042 || p.pid === 2048)
      }
    ]
  },

  // --- MISSION 3 --- //
  {
    id: 3,
    title: "MISSION 3: FILE PERMISSIONS & SCRIPTS",
    sectorName: "SECTOR 3: FIREWALL CITADEL",
    description: "An electric laser firewall blocks your path. A bypass script exists, but lacks execution permissions. Use chmod to fix permissions and execute it!",
    skills: ["ls -l", "chmod +x", "chmod 755", "./script.sh"],
    enemies: [],
    firewallActive: true,
    setupFs: (fs) => {
      fs.cwd = '/home/bob';
      const home = fs.getNode('/home/bob');
      home.children['bypass_laser.sh'] = {
        type: 'file',
        name: 'bypass_laser.sh',
        owner: 'bob',
        perm: 'rw-r--r--',
        isExecutable: false,
        content: "#!/bin/bash\n# Laser grid deactivation protocol\necho 'Deactivating laser barriers...'\necho 'Firewall rules updated: ACCEPT ALL'\necho 'Laser grid powered down!'",
        execOutput: "Deactivating laser barriers...\nFirewall rules updated: ACCEPT ALL\nLaser grid powered down! Safe to pass!"
      };
    },
    objectives: [
      {
        id: 'ls_l',
        text: "Inspect file permissions using `ls -l`",
        hint: "Type 'ls -l' to check the permissions of 'bypass_laser.sh' (notice it has no 'x').",
        check: (cmdRes) => cmdRes.cmd === 'ls' && cmdRes.args && cmdRes.args.some(a => a.includes('l'))
      },
      {
        id: 'chmod',
        text: "Make script executable with `chmod +x bypass_laser.sh`",
        hint: "Type 'chmod +x bypass_laser.sh' to grant execute permissions.",
        check: (cmdRes, fs) => {
          const file = fs.getNode('/home/bob/bypass_laser.sh');
          return file && (file.isExecutable || file.perm.includes('x'));
        }
      },
      {
        id: 'exec_script',
        text: "Run `./bypass_laser.sh` to lower the laser firewall",
        hint: "Type './bypass_laser.sh' and press Enter to execute the script and lower the lasers.",
        check: (cmdRes) => cmdRes.cmd === './' && cmdRes.scriptExecuted === 'bypass_laser.sh'
      }
    ]
  },

  // --- MISSION 4 --- //
  {
    id: 4,
    title: "MISSION 4: LOG DECRYPTION WITH GREP",
    sectorName: "SECTOR 4: DATA VAULT & LOGS",
    description: "A huge corrupted security log contains thousands of entries. Use grep and filtering to find the root authentication passcode.",
    skills: ["grep", "grep -i", "head", "tail", "find"],
    enemies: [],
    firewallActive: true,
    setupFs: (fs) => {
      fs.cwd = '/var/log';
      const varLog = fs.getNode('/var/log');
      const lines = [];
      for (let i = 1; i <= 60; i++) {
        lines.push(`Dec 09 08:0${i % 10}:${(i * 3) % 60} [INFO] [packet_${i}] connection check OK`);
      }
      lines.splice(24, 0, "Dec 09 08:02:44 [CRITICAL] [DECRYPTION_KEY] ROOT_PASSCODE=QUANTUM_BOB_777_SECURE");
      for (let i = 61; i <= 100; i++) {
        lines.push(`Dec 09 08:1${i % 10}:${(i * 2) % 60} [DEBUG] buffer heartbeat alive`);
      }

      varLog.children['security.log'] = {
        type: 'file',
        name: 'security.log',
        owner: 'root',
        perm: 'rw-r--r--',
        content: lines.join('\n')
      };
    },
    objectives: [
      {
        id: 'cd_log',
        text: "Navigate to log directory with `cd /var/log`",
        hint: "Type 'cd /var/log' to go to the system log vault.",
        check: (cmdRes, fs) => fs.cwd === '/var/log'
      },
      {
        id: 'grep_pass',
        text: "Filter logs with `grep \"PASSCODE\" security.log`",
        hint: "Type 'grep \"PASSCODE\" security.log' or 'grep -i \"passcode\" security.log'.",
        check: (cmdRes) => cmdRes.cmd === 'grep' && cmdRes.pattern && cmdRes.pattern.toUpperCase().includes('PASS')
      },
      {
        id: 'echo_key',
        text: "Save token by typing `echo \"QUANTUM_BOB_777_SECURE\" > auth.key` or `touch auth.key`",
        hint: "Type 'touch auth.key' or 'echo \"QUANTUM_BOB_777_SECURE\"' to store authorization.",
        check: (cmdRes) => (cmdRes.cmd === 'touch' && cmdRes.fileName === 'auth.key') ||
                           (cmdRes.cmd === 'echo' && cmdRes.output.includes('QUANTUM_BOB'))
      }
    ]
  },

  // --- MISSION 5 --- //
  {
    id: 5,
    title: "MISSION 5: MAINFRAME REBOOT & LIBERATION",
    sectorName: "SECTOR 5: MAINFRAME CORE OMEGA",
    description: "You have reached the core! Ping the mainframe server, restore the system via curl API, and SSH into the root terminal to liberate the digital world!",
    skills: ["ping", "curl", "curl -X POST", "ssh"],
    enemies: [
      { pid: 9999, name: 'GLITCH_CORE_BOSS', type: 'boss', x: 740, y: 120 }
    ],
    firewallActive: true,
    setupFs: (fs) => {
      fs.cwd = '/home/bob';
      fs.processes = [
        { user: 'root', pid: 9999, cpu: '99.9', mem: '80.0', stat: 'R', cmd: 'GLITCH_CORE_BOSS --override' }
      ];
    },
    objectives: [
      {
        id: 'ping',
        text: "Test connectivity with `ping mainframe.core`",
        hint: "Type 'ping mainframe.core' to verify network latency to the server.",
        check: (cmdRes) => cmdRes.cmd === 'ping' && cmdRes.host.includes('mainframe')
      },
      {
        id: 'curl_post',
        text: "Trigger restore API with `curl -X POST http://mainframe.core/restore -d \"token=RESTORE\"`",
        hint: "Type 'curl -X POST http://mainframe.core/restore' or 'curl http://mainframe.core/restore'.",
        check: (cmdRes) => cmdRes.cmd === 'curl' && cmdRes.url && cmdRes.url.includes('mainframe')
      },
      {
        id: 'ssh_root',
        text: "SSH into root with `ssh root@mainframe.core`",
        hint: "Type 'ssh root@mainframe.core' to claim root administrative control!",
        check: (cmdRes) => cmdRes.cmd === 'ssh' && cmdRes.target && cmdRes.target.includes('mainframe')
      }
    ]
  }
];
