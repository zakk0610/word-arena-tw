---
name: word-arena-audio-design
description: Word Arena TW procedural Web Audio API battle BGM design, interactive audition studio workflow, and dynamic Pinch/TTS-ducking rules. Use whenever designing, auditioning, or modifying BGM, SFX, or audio modules in word-arena-tw.
---
# Word Arena TW — Web Audio BGM Design Skill

## 1. Core Audio Principles (Zero-Asset & iPad-Ready)

- **100% Procedural Web Audio API**: Never add external `.mp3`/`.wav` assets; all BGM and SFX must synthesize via `AudioContext` so offline single-file bundling (`scripts/bundle-singlefile.mjs`) and iPadOS/Safari playback (`unlockAudio()`, `audioSession.type = 'playback'`) work seamlessly.
- **Style 1 vs Style 2 Must Sound Distinct**:
  - **Style 1（熱血王道）**: Warm/energetic arcade & fantasy instrumentation (filtered square/sawtooth lead, triangle bass, warm string pads, rock/timpani drums).
  - **Style 2（賽博漫畫）**: Sleek electronic & street-cyber instrumentation (sub-kick, resonant sawtooth/acid bass, 16th-note pluck arpeggios, detuned supersaw leads, breakbeat/synthwave drums).
- **TTS Speech Clarity (`duckBgmForSpeech`)**: Avoid harsh continuous mid-frequency (1–3 kHz) clutter in BGM leads, and always verify BGM smoothly ducks during English/Chinese TTS prompts.

---

## 2. Audition-First Workflow (When Designing New Music)

Whenever proposing multiple music options:
1. Build a standalone `generative_ui` HTML audition artifact (e.g., `bgm_audition.html`) using the exact same Web Audio synthesis code as `js/audio.js`.
2. Include real-time comparison toggles:
   - **Track Switcher** (instant switching between candidates)
   - **🔥 Pinch Mode (`+7% BPM` & brighter filter)** simulating ≤30% HP awakening tension
   - **🎧 Lobby Lowpass Filter (`~460 Hz`)** simulating menu/setup background state
   - **🗣️ TTS Ducking Test** simulating `speakWord()` volume ducking
3. Once approved, integrate into `js/audio.js` with `64-step` (4-bar) patterns and stage-based auto mapping (`auto` / `random` / manual track IDs in `DEFAULT_POLICY.bgmTrack`).

---

## 3. Current 6-Track Stage Mapping (`js/audio.js`)

| Style | Stage / Mode | Track ID | Feel & BPM |
|---|---|---|---|
| **Style 1** | `ai-easy` (草原) | `1C` 元氣明快冒險 | 134 BPM, C major, bright triangle + walking bass |
| **Style 1** | `ai-normal` (聖殿) | `1B` 奇幻史詩對決 | 128 BPM, D minor, warm string pad + horn lead |
| **Style 1** | `ai-hard` / `pvp` | `1A` 王道街機格鬥 | 138 BPM, A minor, dual-osc rock lead + double-kick |
| **Style 2** | `ai-easy` (武道館) | `2C` 賽博潮流碎拍 | 130 BPM, C minor, breakbeat drums + acid bass |
| **Style 2** | `ai-normal` (天台) | `2B` 極速霓虹 Synthwave | 140 BPM, E minor, rolling 16th bass + FM chime |
| **Style 2** | `ai-hard` / `pvp` | `2A` 暗黑戰術電音 | 126 BPM, D minor, sub-kick + 16th pluck arp + supersaw |

- **Pinch Mode**: When either player's HP `<= 30%`, multiply effective BPM by `1.07` and boost filter cutoff by `1.22x`.

---

## 4. Pre-Push Verification
- Follow `word-arena-dev-workflow` (`npm run lint`, `npm run test:unit`, `CHROME_PATH=/usr/bin/google-chrome npm run test:e2e`, and `bundle-singlefile.mjs`).
- Verify audio edits against a local zero-cache server (GitHub Pages CDN can cache ES modules for up to ~10 minutes) to confirm BGM start, Pinch Mode transition, and TTS ducking run with zero console errors.
