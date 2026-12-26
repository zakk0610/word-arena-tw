---
name: word-arena-audio-design
description: Word Arena TW procedural Web Audio API battle BGM design, interactive audition studio workflow, and dynamic Pinch/TTS-ducking rules. Use whenever designing, auditioning, or modifying BGM, SFX, or audio modules in word-arena-tw.
---
# Word Arena TW — Web Audio BGM Design Skill

## 1. Core Audio Principles (Zero-Asset & iPad-Ready)

- **100% Procedural Web Audio API**: Never add external `.mp3`/`.wav` assets; all BGM and SFX must synthesize via `AudioContext` so offline single-file bundling (`scripts/bundle-singlefile.mjs`) and iPadOS/Safari playback (`unlockAudio()`, `audioSession.type = 'playback'`) work seamlessly.
- **Clean Mixing Bus & Zero Slapback Echo**:
  - Route BGM & SFX through a master `DynamicsCompressorNode` (`threshold -10`, `ratio 5`) to prevent clipping on iPad speakers during multi-layer supers or simultaneous PvP hits.
  - Use a short smooth procedural stereo room `ConvolverNode` (`0.28s` dark decay, zero discrete echo) routed **inside** `bgmGain` for BGM (so BGM volume, TTS ducking, and lobby filter always apply) and selectively on resonant SFX (`win`, `ko`, `lose`, `superCast`, `healSuper`, `goldenHit`, `shieldUp`, `shieldBreak`). Keep snappy combat/UI SFX (`hit`, `block`, `wrong`, `uiPop`, low-combo `correct`, snare/kick) crisp and dry.
  - **Zero First-Click Audio Jank**: Defer `createShortRoomIR()` and `ConvolverNode` creation asynchronously (`setTimeout`) out of synchronous `ensureAudio()` / `unlockAudio()` so the first tap/click never triggers a ~120ms FFT initialization Long Task (locked by `tests/unit/audio.test.mjs`).
  - Apply `3–4ms` linear attack envelopes on all tones/noise bursts to prevent click/pop artifacts.
- **Style 1 vs Style 2 Must Sound Distinct**:
  - **Style 1（熱血王道）**: Warm/energetic arcade & fantasy instrumentation (filtered square/sawtooth lead, triangle bass, warm string pads, rock/timpani drums).
  - **Style 2（賽博漫畫）**: Sleek electronic & street-cyber instrumentation (sub-kick with kick-triggered sidechain ducking on bass/arp, resonant sawtooth/acid bass, 16th-note stereo pluck arpeggios, detuned supersaw leads, breakbeat/synthwave drums).
- **TTS Speech Clarity (`duckBgmForSpeech` + `onend`)**: Avoid harsh continuous mid-frequency (1–3 kHz) clutter in BGM leads, and restore BGM immediately via `SpeechSynthesisUtterance.onend` / `onerror` (with `2400ms` fallback) rather than a short hardcoded timeout.
- **Musical & Non-Shaming SFX Rules**:
  - `SFX.correct(combo, side)` climbs a Major Pentatonic scale (`COMBO_PENTATONIC`, `C5–A6`) instead of linear Hz steps.
  - Differentiate defensive feedback into `SFX.shieldUp()`, `SFX.block()`, and `SFX.shieldBreak()`, and pair `SFX.ko()` with `SFX.win()` (victory) or `SFX.lose()` (gentle, encouraging non-shaming cadence for kids losing to AI/Boss).
  - In `dual` PvP mode, pan P1 SFX slightly left (`-0.32`) and P2 slightly right (`+0.32`).

---

## 2. Audition-First Workflow (When Designing New Music)

Whenever proposing multiple music options:
1. Build a standalone `generative_ui` HTML audition artifact (e.g., `bgm_audition.html`) using the exact same Web Audio synthesis code as `js/audio.js`.
2. Include real-time comparison toggles:
   - **Track Switcher** (instant switching between candidates)
   - **🔥 Pinch Mode (`+7% BPM` & brighter filter)** simulating ≤30% HP awakening tension
   - **🎧 Lobby Lowpass Filter (`~460 Hz`)** simulating menu/setup background state
   - **🗣️ TTS Ducking Test** simulating `speakWord()` volume ducking
3. Once approved, integrate into `js/audio.js` with `128-step` (8-bar A/B + bar-8 drum fill) patterns and stage-based auto mapping (`auto` / `random` / manual track IDs in `DEFAULT_POLICY.bgmTrack`).

---

## 3. Current 8-Track Mapping (`js/audio.js`)

| Style | Stage / Mode | Track ID | Feel & BPM |
|---|---|---|---|
| **Style 1** | `lobby` (`home` / `setup`) | `L1` 晨光武道廣場 | 112 BPM, G major, warm triangle/bell melody + walking bass + stereo pad |
| **Style 1** | `ai-easy` (草原) | `1C` 元氣明快冒險 | 134 BPM, C major, bright triangle + walking bass + B-section sparkle |
| **Style 1** | `ai-normal` (聖殿) | `1B` 奇幻史詩對決 | 128 BPM, D minor, warm string pad + horn lead + octave B-section |
| **Style 1** | `ai-hard` / `pvp` | `1A` 王道街機格鬥 | 138 BPM, A minor, dual-osc rock lead + 5th harmony B-section |
| **Style 2** | `lobby` (`home` / `setup`) | `L2` 霓虹待機基地 | 106 BPM, A minor / Fmaj7–G–Am9–Em7, neon synth bell + stereo pluck arp + soft sidechain |
| **Style 2** | `ai-easy` (武道館) | `2C` 賽博潮流碎拍 | 130 BPM, C minor, breakbeat drums + acid bass + sidechain |
| **Style 2** | `ai-normal` (天台) | `2B` 極速霓虹 Synthwave | 140 BPM, E minor (`Fs5`), rolling 16th bass + stereo supersaw + sidechain |
| **Style 2** | `ai-hard` / `pvp` | `2A` 暗黑戰術電音 | 126 BPM, D minor, sub-kick + stereo 16th pluck arp + sidechain |

- **Lobby & Teacher Silence Rules**: `home` and `setup` play `L1`/`L2` seamlessly via `BGM.startLobby()` (defers `AudioContext` instantiation until the first user gesture via `unlockAudio()` to prevent autoplay warnings); `teacher` stays silent (`BGM.stop()`); selecting a battle track pill on `setup` auditions it via `BGM.previewTrack()` for 8.5s before smoothly returning to lobby BGM.
- **Pinch Mode**: When in `battle` mode and either player's HP `<= 30%`, multiply effective BPM by `1.07` and boost filter cutoff by `1.22x`.
- **High-Combo Layer**: When in `battle` mode and either active player reaches `combo >= 5`, layer extra 16th hi-hats and stereo sparkle arpeggios.

---

## 4. Pre-Push Verification
- Follow `word-arena-dev-workflow` (`npm run lint`, `npm run test:unit`, `CHROME_PATH=/usr/bin/google-chrome npm run test:e2e`, and `bundle-singlefile.mjs`).
- Verify audio edits against a local zero-cache server (GitHub Pages CDN can cache ES modules for up to ~10 minutes) to confirm BGM start, Pinch Mode transition, and TTS ducking run with zero console errors.
