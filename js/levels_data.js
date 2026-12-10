/**
 * BOB LINUX WARGAME - LEVELS 0 TO 100 DATABASE
 * OverTheWire / Bandit style Linux learning challenges
 */

const LinuxWargameLevels = (() => {
  // Deterministic password generator for consistency
  // Random 3-letter words with case-sensitivity (e.g. 'xKq', 'pLm', 'Rzt', 'wKa')
  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function makeLevelPass(lvl) {
    if (lvl === 0) return 'BOB';
    let hash = 0;
    const str = `case_sensitive_3letter_level_${lvl}_wargame`;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    let seed = Math.abs(hash);
    let pass = '';
    for (let i = 0; i < 3; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      pass += letters[Math.floor((seed / 233280) * letters.length)];
    }
    return pass;
  }

  // Pre-generate random 3-letter case-sensitive passwords for all 101 levels (0 to 100)
  const passwords = [];
  passwords[0] = 'BOB'; // Starting password for Level 0
  for (let i = 1; i <= 101; i++) {
    passwords[i] = makeLevelPass(i);
  }

  const categories = [
    { range: [0, 10], name: 'Foundations & File Navigation', icon: '📁' },
    { range: [11, 20], name: 'Text Processing & Filters', icon: '🔍' },
    { range: [21, 30], name: 'Encoding, Ciphers & Hashes', icon: '🔐' },
    { range: [31, 40], name: 'Compression & Archives', icon: '📦' },
    { range: [41, 50], name: 'File Permissions & SUID', icon: '🛡️' },
    { range: [51, 60], name: 'Processes & Crontabs', icon: '⚡' },
    { range: [61, 70], name: 'Networking & Sockets', icon: '🌐' },
    { range: [71, 80], name: 'Bash Pipelines & RegEx', icon: '💻' },
    { range: [81, 90], name: 'Log Forensics & Inspection', icon: '📜' },
    { range: [91, 100], name: 'Mainframe Master CTF', icon: '👑' }
  ];

  function getCategoryForLevel(lvl) {
    const found = categories.find(c => lvl >= c.range[0] && lvl <= c.range[1]);
    return found ? found.name : 'Advanced Systems';
  }

  // Generate levels 0 to 100
  const levels = [];

  for (let lvl = 0; lvl <= 100; lvl++) {
    const nextPass = passwords[lvl + 1];
    const category = getCategoryForLevel(lvl);

    let levelObj = {
      level: lvl,
      category: category,
      title: `Level ${lvl}: ${category}`,
      passwordRequired: passwords[lvl],
      nextLevelPassword: nextPass,
      goal: `Find the password for Level ${lvl + 1} located in this environment.`,
      commands: [],
      hints: [],
      files: {}
    };

    // Level-specific scenarios
    if (lvl === 0) {
      levelObj.title = "Level 0 -> Level 1: Welcome to the Terminal";
      levelObj.description = "The goal of this level is to read the 'readme.txt' file located in the home directory to find the password for Level 1.";
      levelObj.commands = ['ls', 'cat', 'pwd', 'help'];
      levelObj.hints = [
        "Run 'ls' to see the files in the current folder.",
        "Run 'cat readme.txt' to print the file contents.",
        "Copy the password, then run 'ssh level1' or submit the password in the top bar to advance!"
      ];
      levelObj.files = {
        'readme.txt': `Welcome to Level 0!\n\nThe password for Level 1 is:\n${nextPass}\n\nTo login to the next level, run: ssh level1\nOr enter the password above in the Level Key field.`
      };
    } else if (lvl === 1) {
      levelObj.title = "Level 1 -> Level 2: Dashed Filename (-)";
      levelObj.description = "The password for Level 2 is stored in a file named '-' located in the home directory. How do you read a file whose name is a dash?";
      levelObj.commands = ['ls', 'cat', 'cat ./-'];
      levelObj.hints = [
        "In Linux, 'cat -' reads from standard input (keyboard) because '-' is interpreted as an option.",
        "To specify a relative file path, use: cat ./-"
      ];
      levelObj.files = {
        '-': `Congratulations! You bypassed the dashed file ambiguity.\nPassword for Level 2: ${nextPass}`
      };
    } else if (lvl === 2) {
      levelObj.title = "Level 2 -> Level 3: Filename with Spaces";
      levelObj.description = "The password for Level 3 is stored in a file named 'spaces in this filename' located in the home directory.";
      levelObj.commands = ['ls', 'cat', 'tab completion'];
      levelObj.hints = [
        "Filenames with spaces must be enclosed in quotes: cat \"spaces in this filename\"",
        "Or use backslash escapes: cat spaces\\ in\\ this\\ filename",
        "Tip: Type 'cat sp' and press TAB to autocomplete!"
      ];
      levelObj.files = {
        'spaces in this filename': `Great job handling spaces in filenames!\nPassword for Level 3: ${nextPass}`
      };
    } else if (lvl === 3) {
      levelObj.title = "Level 3 -> Level 4: Hidden Files";
      levelObj.description = "The password for Level 4 is stored in a hidden file inside the 'inhere' directory.";
      levelObj.commands = ['ls -a', 'ls -la', 'cd', 'cat'];
      levelObj.hints = [
        "In Linux, files starting with a dot (e.g. .hidden) are hidden from normal 'ls'.",
        "Run 'cd inhere' and then 'ls -la' to reveal all hidden files.",
        "Then use 'cat .hidden_password' to view it."
      ];
      levelObj.files = {
        'inhere': {
          type: 'dir',
          children: {
            '.hidden_password': `Found the hidden file!\nPassword for Level 4: ${nextPass}`
          }
        }
      };
    } else if (lvl === 4) {
      levelObj.title = "Level 4 -> Level 5: Human-Readable File Types";
      levelObj.description = "The password for Level 5 is stored in the 'inhere' directory in the only human-readable file among multiple binary files.";
      levelObj.commands = ['file', 'file inhere/*', 'cat'];
      levelObj.hints = [
        "Use the 'file' command to check file formats: file inhere/*",
        "Look for the file reported as 'ASCII text', then read it with cat."
      ];
      levelObj.files = {
        'inhere': {
          type: 'dir',
          children: {
            '-file00': 'ELF 64-bit LSB executable binary data \x7f\x45\x4c\x46\x02',
            '-file01': 'data stream \x00\xff\xee\xdd\xcc\xbb\xaa',
            '-file02': `ASCII text: Password for Level 5 is ${nextPass}`,
            '-file03': 'gzip compressed data, max speed'
          }
        }
      };
    } else if (lvl === 5) {
      levelObj.title = "Level 5 -> Level 6: Finding Files by Size & Properties";
      levelObj.description = "The password for Level 6 is stored somewhere under the 'inhere' directory and has the following properties: human-readable, 1033 bytes in size, not executable.";
      levelObj.commands = ['find', 'find inhere/ -size 1033c', 'cat'];
      levelObj.hints = [
        "Use 'find inhere/ -size 1033c' to locate the exact 1033-byte file.",
        "Then cat the resulting file path."
      ];
      const dummy = "x".repeat(1000);
      levelObj.files = {
        'inhere': {
          type: 'dir',
          children: {
            'maybehere01': {
              type: 'dir',
              children: {
                'fileA': 'short dummy',
                'target_1033': `Password for Level 6 is: ${nextPass}\n${dummy.slice(0, 980)}`
              }
            },
            'maybehere02': {
              type: 'dir',
              children: {
                'fileB': 'dummy file two'
              }
            }
          }
        }
      };
    } else if (lvl === 6) {
      levelObj.title = "Level 6 -> Level 7: Grep Filter in Huge File";
      levelObj.description = "The password for Level 7 is stored in 'data.txt' next to the word 'millionth'.";
      levelObj.commands = ['grep', 'grep millionth data.txt'];
      levelObj.hints = [
        "Use 'grep' to search for text patterns: grep \"millionth\" data.txt"
      ];
      const lines = [];
      for (let k = 1; k <= 200; k++) {
        lines.push(`entry_${k}: noise_token_${Math.random().toString(36).substring(7)}`);
      }
      lines.splice(142, 0, `millionth password is ${nextPass}`);
      levelObj.files = { 'data.txt': lines.join('\n') };
    } else if (lvl === 7) {
      levelObj.title = "Level 7 -> Level 8: Unique Line (sort | uniq -u)";
      levelObj.description = "The password for Level 8 is stored in 'data.txt' and is the only line of text that occurs exactly once.";
      levelObj.commands = ['sort', 'uniq', 'uniq -u', 'sort data.txt | uniq -u'];
      levelObj.hints = [
        "'uniq' only detects adjacent duplicates, so always sort first!",
        "Run: sort data.txt | uniq -u"
      ];
      const dups = ["duplicate_alpha_record", "duplicate_beta_record", "duplicate_gamma_record"];
      const lines = [];
      for (let k = 0; k < 50; k++) {
        lines.push(dups[k % dups.length]);
      }
      lines.push(`unique_password_${nextPass}`);
      for (let k = 0; k < 50; k++) {
        lines.push(dups[k % dups.length]);
      }
      levelObj.files = { 'data.txt': lines.join('\n') };
    } else if (lvl === 8) {
      levelObj.title = "Level 8 -> Level 9: Printable Strings in Binary (strings)";
      levelObj.description = "The password for Level 9 is stored in 'data.txt' in one of the few human-readable strings, preceded by several '=' characters.";
      levelObj.commands = ['strings', 'grep', 'strings data.txt | grep "==="'];
      levelObj.hints = [
        "Use the 'strings' command to extract readable text from binary data.",
        "Pipe to grep: strings data.txt | grep \"===\""
      ];
      levelObj.files = {
        'data.txt': `\x00\x01\x02\xff\xfe\n==== THE PASSWORD IS: ${nextPass} ====\n\x00\x12\x34\x56\x78`
      };
    } else if (lvl === 9) {
      levelObj.title = "Level 9 -> Level 10: Base64 Decoded Data";
      levelObj.description = "The password for Level 10 is stored in 'data.txt', which contains base64 encoded data.";
      levelObj.commands = ['base64', 'base64 -d data.txt'];
      levelObj.hints = [
        "Use 'base64 -d data.txt' or 'cat data.txt | base64 --decode' to decode the password."
      ];
      const rawText = `Decoded Secret: Password for Level 10 is ${nextPass}`;
      levelObj.files = {
        'data.txt': btoa(rawText)
      };
    } else if (lvl === 10) {
      levelObj.title = "Level 10 -> Level 11: ROT13 / Caesar Cipher (tr)";
      levelObj.description = "The password for Level 11 is stored in 'data.txt', where all lowercase (a-z) and uppercase (A-Z) letters have been rotated by 13 positions.";
      levelObj.commands = ['tr', 'tr "A-Za-z" "N-ZA-Mn-za-m" < data.txt'];
      levelObj.hints = [
        "Use 'tr' to perform character translation: tr 'A-Za-z' 'N-ZA-Mn-za-m' < data.txt"
      ];
      function rot13(str) {
        return str.replace(/[a-zA-Z]/g, c => {
          const base = c <= 'Z' ? 65 : 97;
          return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
        });
      }
      levelObj.files = {
        'data.txt': rot13(`The ROT13 decoded password for Level 11 is ${nextPass}`)
      };
    } else {
      // Dynamic level generation with curriculum mapping
      const mod = lvl % 10;
      if (mod === 1) {
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: Archive & Compression Extraction`;
        levelObj.description = `The password for Level ${lvl + 1} is compressed inside 'archive.tar.gz'.`;
        levelObj.commands = ['tar', 'tar -xzf archive.tar.gz', 'cat pass.txt'];
        levelObj.hints = [
          "Use 'tar -xzf archive.tar.gz' or 'tar -tf archive.tar.gz' to unpack.",
          "Then cat the extracted pass.txt."
        ];
        levelObj.files = {
          'archive.tar.gz': `[TAR GZIP ARCHIVE]\nExtracting pass.txt...\nPassword for Level ${lvl + 1} is ${nextPass}`
        };
      } else if (mod === 2) {
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: SUID & File Permissions`;
        levelObj.description = `The password is inside restricted file '/etc/bob_pass/level${lvl + 1}'. An executable binary has SUID permissions to read it.`;
        levelObj.commands = ['ls -l', './read_secret', 'chmod'];
        levelObj.hints = [
          "Run './read_secret' to execute the elevated binary that outputs the password."
        ];
        levelObj.files = {
          'read_secret': {
            type: 'file',
            perm: 'rwsr-xr-x',
            isExecutable: true,
            content: `[SUID ROOT EXECUTION]\nElevated credentials verified.\nPassword for Level ${lvl + 1}: ${nextPass}`
          }
        };
      } else if (mod === 3) {
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: Cron Job Inspection (/etc/cron.d)`;
        levelObj.description = `A scheduled background cron job runs a script in '/etc/cron.d/cronjob_level${lvl}'. Inspect the cron configuration to find where the password is written!`;
        levelObj.commands = ['cat /etc/cron.d/cronjob', 'cat /tmp/pass.txt'];
        levelObj.hints = [
          `Read '/etc/cron.d/cronjob' to see the target output path.`,
          "Then read the destination file in /tmp/."
        ];
        levelObj.files = {
          'etc': {
            type: 'dir',
            children: {
              'cron.d': {
                type: 'dir',
                children: {
                  'cronjob': `* * * * * bob /usr/bin/cron_task.sh > /tmp/cron_output_${lvl}.txt`
                }
              }
            }
          },
          'tmp': {
            type: 'dir',
            children: {
              [`cron_output_${lvl}.txt`]: `Cron execution successful.\nLevel ${lvl + 1} Password: ${nextPass}`
            }
          }
        };
      } else if (mod === 4) {
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: Netcat Network Socket Query`;
        levelObj.description = `The password for Level ${lvl + 1} is being transmitted by a local daemon listening on port 3000${lvl % 100}.`;
        levelObj.commands = ['nc', 'nc localhost 30000', 'curl'];
        levelObj.hints = [
          `Connect to the local port using netcat: nc localhost 3000${lvl % 100}`,
          "Or query using curl."
        ];
        levelObj.files = {
          'service_info.txt': `Port 3000${lvl % 100} is active. Run: nc localhost 3000${lvl % 100}`
        };
        levelObj.networkPort = `3000${lvl % 100}`;
      } else if (mod === 5) {
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: Hex Dump & Binary Inspection (xxd / hexdump)`;
        levelObj.description = `The password for Level ${lvl + 1} is stored as a hex-encoded stream inside 'data.hex'.`;
        levelObj.commands = ['xxd -r data.hex', 'hexdump -C data.hex'];
        levelObj.hints = [
          "Use 'xxd -r data.hex' to reverse the hex dump into plain text."
        ];
        const hexStr = Array.from(`Password for Level ${lvl + 1} is ${nextPass}`).map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join(' ');
        levelObj.files = {
          'data.hex': hexStr
        };
      } else if (mod === 6) {
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: Differences Between Two Files (diff)`;
        levelObj.description = `There are two files: 'fileA.txt' and 'fileB.txt'. The password for Level ${lvl + 1} is the only line that differs between them!`;
        levelObj.commands = ['diff fileA.txt fileB.txt', 'sdiff'];
        levelObj.hints = [
          "Use 'diff fileA.txt fileB.txt' to spot the single differing line."
        ];
        levelObj.files = {
          'fileA.txt': `system_config=active\ncluster_id=402\nregion=us-east\nnode_status=healthy\nprotocol=v2`,
          'fileB.txt': `system_config=active\ncluster_id=402\nPASSWORD_IS_${nextPass}\nnode_status=healthy\nprotocol=v2`
        };
      } else if (mod === 7) {
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: Environment Variables & PATH Manipulation`;
        levelObj.description = `The password for Level ${lvl + 1} is hidden in one of the active environment variables.`;
        levelObj.commands = ['env', 'printenv', 'echo $LEVEL_SECRET'];
        levelObj.hints = [
          "Run 'env' or 'printenv' and search for PASS or SECRET."
        ];
        levelObj.envVar = { name: `BOB_SECRET_LEVEL_${lvl}`, val: nextPass };
        levelObj.files = {
          'hint.txt': `The secret key is stored in your environment variables. Check 'env'.`
        };
      } else if (mod === 8) {
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: Regular Expression Pattern Matching`;
        levelObj.description = `Search 'dataset.log' for lines matching the regex format: [KEY-XXXX-PASSWORD].`;
        levelObj.commands = ['grep -E "\\[KEY-[0-9]{4}-[A-Za-z0-9]+\\]" dataset.log', 'awk'];
        levelObj.hints = [
          "Use extended grep with regex: grep -E '\\[KEY-[0-9]+\\]' dataset.log"
        ];
        levelObj.files = {
          'dataset.log': `[LOG] boot verified\n[AUTH] token rejected\n[KEY-9942-${nextPass}]\n[DEBUG] core initialized`
        };
      } else if (mod === 9) {
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: SSL/TLS Certificate & OpenSSL Query`;
        levelObj.description = `The password for Level ${lvl + 1} is contained in the SSL certificate subject field or served over TLS.`;
        levelObj.commands = ['openssl s_client -connect localhost:4433', 'curl -k https://localhost:4433'];
        levelObj.hints = [
          "Use 'openssl s_client -connect localhost:4433' or 'curl -k https://localhost:4433'."
        ];
        levelObj.files = {
          'cert_info.txt': `SSL daemon listening on port 4433. Run: openssl s_client -connect localhost:4433`
        };
      } else {
        // Milestone Boss Level (e.g. 20, 30, 40, 50, 60, 70, 80, 90, 100)
        levelObj.title = `Level ${lvl} -> Level ${lvl + 1}: Milestone Security Decryption Gateway`;
        levelObj.description = `You have reached Sector ${lvl}! Decompile the master decryption script 'decrypt_gate.sh' and pipe its output to retrieve the master key for Level ${lvl + 1}.`;
        levelObj.commands = ['chmod +x decrypt_gate.sh', './decrypt_gate.sh', 'cat', 'grep'];
        levelObj.hints = [
          "Run 'chmod +x decrypt_gate.sh' then './decrypt_gate.sh'.",
          "Read the output to discover the master level key."
        ];
        levelObj.files = {
          'decrypt_gate.sh': {
            type: 'file',
            perm: 'rwxr-xr-x',
            isExecutable: true,
            content: `#!/bin/bash\n# Master Decryption Gate Level ${lvl}\necho '[GATEWAY SECTOR ${lvl} UNLOCKED]'\necho 'Master Key for Level ${lvl + 1}: ${nextPass}'`
          }
        };
      }
    }

    levels.push(levelObj);
  }

  return {
    levels,
    passwords,
    categories,
    getLevel: (lvl) => levels[lvl] || levels[0]
  };
})();
