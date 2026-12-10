# Bob's Linux Wargame (Levels 0 to 100)

An interactive, browser-based Linux command line learning game & wargame inspired by OverTheWire / Bandit, designed in a minimalist black & white theme.

![Bob Linux Wargame](https://img.shields.io/badge/Theme-Black%20%26%20White-white?style=for-the-badge)
![Levels](https://img.shields.io/badge/Levels-0%20to%20100-black?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-gray?style=for-the-badge)

---

## 🎮 How to Play

1. **Start at Level 0**: Read `readme.txt` using `cat readme.txt` to discover the secret 3-letter case-sensitive password for Level 1.
2. **Advance**: Submit the password in the **KEY FOR NEXT LEVEL** field or run `submit <password>` / `ssh level1 <password>` in the terminal.
3. **Progress**: Work your way through all 100 levels spanning:
   - **Levels 0–10**: Foundations & File Navigation (`pwd`, `ls -la`, dashed files, spaces in filenames, `file`)
   - **Levels 11–20**: Text Processing & Filtering (`grep`, `sort`, `uniq -u`, `strings`, `diff`)
   - **Levels 21–30**: Ciphers & Encodings (`base64 -d`, `tr` ROT13, `xxd -r`)
   - **Levels 31–40**: Compression & Archiving (`tar -xzf`, `gzip`)
   - **Levels 41–50**: File Permissions & SUID binaries
   - **Levels 51–60**: Processes & Crontabs (`ps`, `/etc/cron.d`)
   - **Levels 61–70**: Networking & Sockets (`nc`, `curl`)
   - **Levels 71–80**: SSL/TLS & Environment Variables (`openssl`, `env`)
   - **Levels 81–90**: Log Forensics & Regular Expressions
   - **Levels 91–100**: Mainframe Master CTF Challenges

---

## 🚀 Live Deployment on GitHub Pages

1. Go to your repository **Settings** > **Pages**.
2. Select **Source**: `Deploy from a branch`.
3. Select **Branch**: `main` and folder `/ (root)`.
4. Click **Save** — your game will be live at `https://Rohith489.github.io/bob-linux-wargame/`.

---

## 💻 Tech Stack
- **Pure Vanilla HTML5 / CSS3 / JavaScript** (Zero dependencies, 100% offline & client-side).
- **Web Audio API** for procedural sound effects.
