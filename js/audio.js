/* ================= TABLET-READY AUDIO, BGM & TTS MODULE ================= */
import { ctx as appCtx } from './state.js';

let audioCtx = null;
let masterGain = null;
let masterComp = null;
let bgmGain = null;
let bgmDuckGain = null;
let bgmSidechainGain = null;
let bgmFilter = null;
let bgmRoomSend = null;
let sfxGain = null;
let sfxRoomSend = null;
let audioUnlocked = false;
let speechDuckTimer = null;
let superDuckTimer = null;
let roomInitTimer = null;
let pendingRoomInit = null;
let sfxNoiseBuf = null;
let bgmMuffled = false;

const BGM_BASE_GAIN = 0.25;
const BGM_LOBBY_GAIN = 0.21;
const BGM_ROOM_GAIN = 0.14;
const SFX_ROOM_GAIN = 0.15;

export function setIosPlaybackSession() {
  // iPadOS / iOS 17+ allows Web Audio playback even when silent bell switch is on
  if (typeof navigator !== 'undefined' && navigator.audioSession) {
    try {
      if (navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch (e) {}
  }
}

function isAudioPausedState(ctx) {
  return !!ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted');
}

function createShortRoomIR(ctx, seconds = 0.28) {
  const sr = ctx.sampleRate || 44100;
  const len = Math.max(1, Math.floor(sr * seconds));
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp = 0;
    const attSamples = Math.max(1, sr * 0.008);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      // Smooth exponential decay with 8ms soft attack (zero discrete slapback echo)
      const att = Math.min(1, i / attSamples);
      const env = att * Math.pow(1 - t, 3.6);
      const rnd = Math.random() * 2 - 1;
      lp += 0.24 * (rnd - lp);
      data[i] = lp * env;
    }
  }
  return buf;
}

function connectWithPan(ctx, srcNode, destNode, panVal = 0, roomSend = null) {
  if (panVal && typeof ctx.createStereoPanner === 'function') {
    try {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, panVal));
      srcNode.connect(panner);
      panner.connect(destNode);
      if (roomSend) panner.connect(roomSend);
      return;
    } catch (e) {}
  }
  srcNode.connect(destNode);
  if (roomSend) srcNode.connect(roomSend);
}

function resolveSidePan(side) {
  if (appCtx.state?.policy?.playMode !== 'dual') return 0;
  if (side === 1) return -0.32;
  if (side === 2) return 0.32;
  return 0;
}

function isCyberStyle() {
  return appCtx.state?.policy?.artStyle === 'style2';
}

export function ensureAudio() {
  setIosPlaybackSession();
  if (!audioCtx) {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.9;
    masterGain.connect(audioCtx.destination);

    // Master dynamics compressor prevents clipping on iPad speakers during multi-layer supers
    let busSink = masterGain;
    if (typeof audioCtx.createDynamicsCompressor === 'function') {
      try {
        masterComp = audioCtx.createDynamicsCompressor();
        masterComp.threshold.value = -10;
        masterComp.knee.value = 12;
        masterComp.ratio.value = 5;
        masterComp.attack.value = 0.003;
        masterComp.release.value = 0.12;
        masterComp.connect(masterGain);
        busSink = masterComp;
      } catch (e) {
        masterComp = null;
      }
    }

    bgmFilter = audioCtx.createBiquadFilter();
    bgmFilter.type = 'lowpass';
    bgmFilter.frequency.value = bgmMuffled ? 460 : 20000;
    bgmFilter.Q.value = 0.8;
    bgmFilter.connect(busSink);

    bgmDuckGain = audioCtx.createGain();
    bgmDuckGain.gain.value = 1.0;
    bgmDuckGain.connect(bgmFilter);

    bgmGain = audioCtx.createGain();
    bgmGain.gain.value = BGM_BASE_GAIN;
    bgmGain.connect(bgmDuckGain);

    bgmSidechainGain = audioCtx.createGain();
    bgmSidechainGain.gain.value = 1.0;
    bgmSidechainGain.connect(bgmGain);

    sfxGain = audioCtx.createGain();
    sfxGain.gain.value = 0.92;
    sfxGain.connect(busSink);

    // Defer short stereo room ConvolverNode + IR creation out of the synchronous first-click unlock
    // path (avoids a ~120ms FFT initialization Long Task on the very first pointerdown/tap)
    bgmRoomSend = null;
    sfxRoomSend = null;
    const targetCtx = audioCtx;
    const targetSink = busSink;
    const targetBgmGain = bgmGain;
    clearTimeout(roomInitTimer);
    roomInitTimer = null;
    if (typeof targetCtx.createConvolver === 'function') {
      // Split IR + two ConvolverNode setups across separate timer tasks so no single main-thread task
      // exceeds ~one third of the former combined cost (kills the ~160ms Long Task right after battle start).
      const initSfxRoom = () => {
        pendingRoomInit = null;
        roomInitTimer = null;
        if (audioCtx !== targetCtx || !targetSink || !roomIR) return;
        try {
          const sfxConv = targetCtx.createConvolver();
          sfxConv.buffer = roomIR;
          sfxRoomSend = targetCtx.createGain();
          sfxRoomSend.gain.value = SFX_ROOM_GAIN;
          sfxRoomSend.connect(sfxConv);
          sfxConv.connect(targetSink);
        } catch (e) {
          sfxRoomSend = null;
        }
        roomIR = null;
      };
      let roomIR = null;
      const initBgmRoom = () => {
        pendingRoomInit = null;
        roomInitTimer = null;
        if (audioCtx !== targetCtx || !targetBgmGain || !targetSink) return;
        try {
          roomIR = createShortRoomIR(targetCtx, 0.28);
          const bgmConv = targetCtx.createConvolver();
          bgmConv.buffer = roomIR;
          bgmRoomSend = targetCtx.createGain();
          bgmRoomSend.gain.value = BGM_ROOM_GAIN;
          bgmRoomSend.connect(bgmConv);
          bgmConv.connect(targetBgmGain);
        } catch (e) {
          bgmRoomSend = null;
          return;
        }
        pendingRoomInit = initSfxRoom;
        roomInitTimer = setTimeout(() => {
          if (pendingRoomInit) pendingRoomInit();
        }, 120);
      };
      pendingRoomInit = initBgmRoom;
      roomInitTimer = setTimeout(() => {
        if (pendingRoomInit) pendingRoomInit();
      }, 60);
    }

    // Safari / iPadOS audio interruption recovery
    try {
      audioCtx.onstatechange = () => {
        if (!audioCtx) return;
        if (audioCtx.state === 'interrupted') {
          audioUnlocked = false;
        }
      };
    } catch (e) {}
  }
  if (isAudioPausedState(audioCtx)) {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function _flushRoomInitForTest() {
  clearTimeout(roomInitTimer);
  roomInitTimer = null;
  // Drain the staged init chain (BGM room first, then SFX room)
  for (let i = 0; i < 3 && pendingRoomInit; i++) {
    clearTimeout(roomInitTimer);
    roomInitTimer = null;
    pendingRoomInit();
  }
}

export function _resetAudioForTest() {
  clearTimeout(roomInitTimer);
  roomInitTimer = null;
  pendingRoomInit = null;
  clearTimeout(speechDuckTimer);
  speechDuckTimer = null;
  clearTimeout(superDuckTimer);
  superDuckTimer = null;
  BGM.stop();
  audioCtx = null;
  masterGain = null;
  masterComp = null;
  bgmGain = null;
  bgmDuckGain = null;
  bgmSidechainGain = null;
  bgmFilter = null;
  bgmRoomSend = null;
  sfxGain = null;
  sfxRoomSend = null;
  sfxNoiseBuf = null;
  audioUnlocked = false;
  bgmMuffled = false;
}

export function unlockAudio(opts = null) {
  const startPending = !opts || opts.startPendingBgm !== false;
  if (audioCtx && audioUnlocked && audioCtx.state === 'running') {
    if (startPending) BGM.onAudioUnlocked();
    return;
  }
  const ctx = ensureAudio();
  if (!ctx) return;
  if (isAudioPausedState(ctx)) {
    const resumePromise = ctx.resume();
    if (resumePromise && typeof resumePromise.then === 'function') {
      resumePromise.then(() => {
        if (audioCtx === ctx && ctx.state === 'running') {
          audioUnlocked = true;
          if (startPending) BGM.onAudioUnlocked();
        }
      }).catch(() => {});
    }
  }
  if (!audioUnlocked || ctx.state !== 'running') {
    try {
      // Play 1-sample silent buffer inside synchronous user gesture to unlock iPad WebKit audio
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      if (ctx.state === 'running') {
        audioUnlocked = true;
        if (startPending) BGM.onAudioUnlocked();
      }
    } catch (e) {}
  } else if (startPending) {
    BGM.onAudioUnlocked();
  }
}

export function restoreBgmAfterSpeech() {
  clearTimeout(speechDuckTimer);
  speechDuckTimer = null;
  if (audioCtx && bgmDuckGain && !superDuckTimer) {
    bgmDuckGain.gain.cancelScheduledValues(audioCtx.currentTime);
    bgmDuckGain.gain.setTargetAtTime(1.0, audioCtx.currentTime, 0.12);
  }
}

export function duckBgmForSpeech(fallbackMs = 2400) {
  if (!audioCtx || !bgmDuckGain || !appCtx.state.policy.bgmOn) return;
  if (superDuckTimer) return;
  const now = audioCtx.currentTime;
  bgmDuckGain.gain.cancelScheduledValues(now);
  bgmDuckGain.gain.setTargetAtTime(0.45, now, 0.04);
  clearTimeout(speechDuckTimer);
  speechDuckTimer = setTimeout(() => {
    restoreBgmAfterSpeech();
  }, Math.max(400, Number(fallbackMs) || 2400));
}

export function duckBgmForSuper(ms = 1280) {
  if (!audioCtx || !bgmDuckGain || !appCtx.state.policy.bgmOn) return;
  clearTimeout(speechDuckTimer);
  speechDuckTimer = null;
  const now = audioCtx.currentTime;
  bgmDuckGain.gain.cancelScheduledValues(now);
  bgmDuckGain.gain.setTargetAtTime(0.18, now, 0.03);
  clearTimeout(superDuckTimer);
  superDuckTimer = setTimeout(() => {
    superDuckTimer = null;
    if (audioCtx && bgmDuckGain) {
      bgmDuckGain.gain.cancelScheduledValues(audioCtx.currentTime);
      bgmDuckGain.gain.setTargetAtTime(1.0, audioCtx.currentTime, 0.16);
    }
  }, ms);
}

function playNoise(dur, filterFreq = 1200, filterType = 'bandpass', gainVal = 0.16, delay = 0, endFreq = null, opts = null) {
  const ctx = ensureAudio();
  if (!ctx) return;
  if (!sfxNoiseBuf || sfxNoiseBuf.sampleRate !== ctx.sampleRate) {
    const len = Math.floor(ctx.sampleRate * 1.0);
    sfxNoiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = sfxNoiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  const now = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = sfxNoiseBuf;
  const flt = ctx.createBiquadFilter();
  flt.type = filterType;
  flt.frequency.setValueAtTime(Math.max(40, filterFreq), now);
  if (endFreq) flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
  flt.Q.setValueAtTime(filterType === 'bandpass' ? 2.2 : 1.0, now);
  const g = ctx.createGain();
  const peak = Math.max(0.001, gainVal);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.003);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt);
  flt.connect(g);
  const pan = opts?.pan ?? resolveSidePan(opts?.side);
  const room = opts?.space ? sfxRoomSend : null;
  connectWithPan(ctx, g, sfxGain || ctx.destination, pan, room);
  src.start(now);
  src.stop(now + dur + 0.03);
}

function playTone(freq, dur, type = 'triangle', gainVal = 0.16, delay = 0, endFreq = null, dest = null, opts = null) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  const jitter = opts?.jitter ? (1 + (Math.random() * 2 - 1) * opts.jitter) : 1;
  osc.frequency.setValueAtTime(Math.max(20, freq * jitter), now);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq * jitter), now + dur);
  const peak = Math.max(0.001, gainVal);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(g);
  const targetDest = dest || sfxGain || ctx.destination;
  const pan = opts?.pan ?? resolveSidePan(opts?.side);
  const room = (!dest && opts?.space) ? sfxRoomSend : null;
  connectWithPan(ctx, g, targetDest, pan, room);
  osc.start(now);
  osc.stop(now + dur + 0.025);
}

// Major Pentatonic scale (C5 -> A6) for musical, non-drifting combo climbs
export const COMBO_PENTATONIC = [
  523.25, 587.33, 659.25, 783.99, 880.00,
  1046.50, 1174.66, 1318.51, 1567.98, 1760.00
];

export const SFX = {
  correct(combo, side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    const c = Math.max(1, combo || 1);
    const idx = Math.min(COMBO_PENTATONIC.length - 1, c - 1);
    const base = COMBO_PENTATONIC[idx];
    const cyber = isCyberStyle();
    const w1 = cyber ? 'sine' : 'triangle';
    const w2 = cyber ? 'triangle' : 'sine';
    const baseOpts = { side };
    playTone(base, 0.12, w1, 0.19, 0, null, null, baseOpts);
    playTone(base * 1.25, 0.16, w2, 0.17, 0.048, null, null, baseOpts);
    if (c >= 3) {
      playTone(base * 1.5, 0.20, 'sine', 0.14, 0.092, null, null, baseOpts);
    }
    if (c >= 5) {
      playTone(140, 0.13, 'sine', 0.20, 0.01, 52, null, baseOpts);
      playTone(base * 2, 0.22, 'sine', 0.11, 0.13, null, null, { side, space: true });
    }
    if (c >= 8) {
      [1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
        playTone(f, 0.20, 'triangle', 0.10, 0.06 + i * 0.036, null, null, { side, space: true });
      });
    }
  },
  hit(intensity = 1, side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    const lv = Math.min(10, Math.max(1, intensity || 1));
    const gain = 0.15 + lv * 0.012;
    const dur = 0.13 + lv * 0.014;
    // Crisp 32ms impact transient + punchy low sub + body with micro pitch jitter
    playNoise(0.032 + lv * 0.004, 1800 + lv * 140, 'bandpass', 0.22 + lv * 0.01, 0, 500, { side });
    playTone(185 + lv * 8, dur, 'sawtooth', gain * 0.9, 0, Math.max(36, 58 - lv * 2), null, { side, jitter: 0.04 });
    playTone(125, dur + 0.05, 'sine', Math.min(0.30, gain + 0.07), 0.005, 34, null, { side, jitter: 0.03 });
    if (lv >= 7) {
      playTone(420, 0.11, 'triangle', 0.13, 0.012, 110, null, { side });
    }
  },
  wrong(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    // 柔和無羞辱感提示音（取代刺耳蜂鳴，避免孩童僵住）
    playTone(310, 0.14, 'sine', 0.12, 0, 240, null, { side });
    playTone(230, 0.18, 'triangle', 0.10, 0.08, 185, null, { side });
  },
  shieldUp(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    // 能量護盾展開音
    playTone(392.0, 0.20, 'sine', 0.18, 0, 783.99, null, { side, space: true });
    playTone(587.33, 0.22, 'triangle', 0.14, 0.04, 1174.66, null, { side, space: true });
    playNoise(0.14, 1800, 'bandpass', 0.08, 0.02, 3600, { side });
  },
  shield(side = 0) {
    // Backward-compatible alias for energy shield deploy
    this.shieldUp(side);
  },
  block(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    // 俐落金屬彈反／格擋減傷音（乾脆零拖尾）
    playNoise(0.045, 3400, 'highpass', 0.18, 0, 1400, { side });
    playTone(1280, 0.10, 'triangle', 0.22, 0, 960, null, { side, jitter: 0.04 });
    playTone(1920, 0.08, 'sine', 0.16, 0.01, 1440, null, { side });
  },
  shieldBreak(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    // 護盾／鏡壁脆裂擊碎爆音
    playNoise(0.22, 2800, 'highpass', 0.24, 0, 700, { side });
    [1760, 1396.91, 987.77, 659.25].forEach((f, i) => {
      playTone(f, 0.13, 'triangle', 0.15, i * 0.025, f * 0.72, null, { side, space: true });
    });
    playTone(160, 0.22, 'sawtooth', 0.22, 0.01, 48, null, { side });
  },
  crit(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    // 閃電暴擊俐落閃刃音
    const cyber = isCyberStyle();
    playNoise(0.075, 3600, 'highpass', 0.17, 0, 1400, { side });
    playTone(1046.5, 0.10, cyber ? 'square' : 'triangle', 0.16, 0, 2093.0, null, { side });
    playTone(1567.98, 0.16, 'sine', 0.18, 0.032, 2637.02, null, { side, space: true });
    playTone(180, 0.11, 'sine', 0.22, 0.01, 58, null, { side });
  },
  goldenHit(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    // 黃金懸賞題 Jackpot 閃耀連音
    [880, 1174.66, 1396.91, 1760, 2349.32].forEach((f, i) => {
      const pan = side ? resolveSidePan(side) : (i % 2 ? -0.25 : 0.25);
      playTone(f, 0.22, 'triangle', 0.16, i * 0.036, null, null, { pan, space: true });
    });
  },
  awakening(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    // 30% 殘血「不屈覺醒」燃魂爆氣音
    playNoise(0.36, 420, 'bandpass', 0.22, 0, 2200, { side });
    playTone(220, 0.35, 'sawtooth', 0.18, 0, 660, null, { side });
    [523.25, 659.25, 987.77].forEach((f, i) => {
      playTone(f, 0.24, 'triangle', 0.16, 0.10 + i * 0.05, null, null, { side, space: true });
    });
  },
  shieldClutch(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    // 1 HP 真・爆盾滿氣無敵反殺奇蹟音
    playTone(1318.5, 0.16, 'sine', 0.22, 0, 2093, null, { side, space: true });
    playNoise(0.28, 1800, 'highpass', 0.20, 0.03, 600, { side });
    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
      playTone(f, 0.24, 'triangle', 0.17, 0.08 + i * 0.045, null, null, { side, space: true });
    });
  },
  revenge(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    // 錯題再考雪恥（+2 能量 / +80 血）爽快回血斬擊音
    [587.33, 880, 1174.66, 1567.98].forEach((f, i) => {
      playTone(f, 0.22, 'sine', 0.16, i * 0.045, null, null, { side, space: true });
    });
  },
  clash() {
    if (!appCtx.state.policy.soundOn) return;
    // 空中交鋒金屬劍戟爆鳴
    playTone(1320, 0.14, 'triangle', 0.28, 0, 2640, null, { space: true });
    playTone(1980, 0.18, 'sine', 0.22, 0.015, 990, null, { space: true });
    playNoise(0.16, 2800, 'bandpass', 0.28, 0, 900);
  },
  superCast(heroId = 'blaze', hitDelaySec = 1.16, side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    const h = Math.max(0.85, Number(hitDelaySec) || 1.16);
    duckBgmForSuper(Math.round((h + 0.36) * 1000));
    const sp = { side, space: true };
    const dry = { side };
    // 必殺特寫瞬間「鏘——！」超燃動漫拔刀覺醒音 + 低頻能量聚爆
    playTone(987.77, 0.22, 'triangle', 0.34, 0, 1975.53, null, sp);
    playTone(1479.98, 0.28, 'sine', 0.28, 0.03, 2637.02, null, sp);
    playTone(110, 0.36, 'sine', 0.32, 0.02, 240, null, dry);
    playNoise(0.26, 2200, 'highpass', 0.22, 0.01, 4800, dry);

    if (heroId === 'blaze') {
      playNoise(0.55, 360, 'bandpass', 0.34, 0.06, 1900, dry);
      playTone(190, 0.34, 'sawtooth', 0.3, 0.06, 680, null, dry);
      [h - 0.16, h - 0.06, h].forEach((t, i) => {
        playTone(175 - i * 22, 0.28, 'sawtooth', 0.34, t, 40, null, dry);
        playNoise(0.24, 1000 - i * 180, 'lowpass', 0.32, t, 160, dry);
      });
    } else if (heroId === 'frost') {
      [1174.66, 1567.98, 2093.0, 2637.02, 3135.96].forEach((f, i) => {
        playTone(f, 0.36, 'sine', 0.24, 0.06 + i * 0.055, null, null, sp);
        playTone(f * 1.5, 0.22, 'triangle', 0.14, 0.07 + i * 0.055, null, null, sp);
      });
      playNoise(0.56, 3600, 'highpass', 0.28, h - 0.22, 950, dry);
      playTone(220, 0.38, 'triangle', 0.3, h, 65, null, dry);
    } else if (heroId === 'volt') {
      [660, 1320, 880, 1760, 1175, 2349].forEach((f, i) => {
        const pan = side ? resolveSidePan(side) : (i % 2 ? -0.35 : 0.35);
        playTone(f, 0.10, 'square', 0.22, 0.05 + i * 0.048, f * 0.65, null, { pan, space: true });
      });
      playNoise(0.36, 2600, 'bandpass', 0.32, h - 0.22, 480, dry);
      playTone(155, 0.56, 'sawtooth', 0.35, h, 32, null, dry);
      playNoise(0.48, 460, 'lowpass', 0.36, h, 85, dry);
    } else if (heroId === 'sylvia') {
      [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
        playTone(f, 0.34, 'triangle', 0.24, 0.05 + i * 0.05, null, null, sp);
      });
      [h - 0.24, h - 0.16, h - 0.08, h].forEach((t) => {
        playNoise(0.18, 2400, 'bandpass', 0.26, t, 680, dry);
        playTone(1150, 0.14, 'sine', 0.18, t, 460, null, dry);
      });
    } else if (heroId === 'titan') {
      playTone(320, 0.38, 'triangle', 0.3, 0.06, 285, null, dry);
      playTone(480, 0.32, 'square', 0.2, 0.06, 440, null, dry);
      playTone(135, 0.62, 'sine', 0.4, h, 26, null, dry);
      playTone(98, 0.56, 'sawtooth', 0.34, h + 0.02, 30, null, dry);
      playNoise(0.62, 260, 'lowpass', 0.38, h, 60, dry);
    } else if (heroId === 'zakk_mecha') {
      [987.77, 1318.5, 1975.53].forEach((f, i) => {
        playTone(f, 0.09, 'square', 0.22, 0.03 + i * 0.055, null, null, sp);
      });
      playTone(220, 0.46, 'sawtooth', 0.3, 0.24, 1320, null, dry);
      playNoise(0.50, 800, 'bandpass', 0.32, 0.24, 3400, dry);
      playTone(140, 0.66, 'sawtooth', 0.38, h, 30, null, dry);
      playTone(75, 0.62, 'sine', 0.4, h, 24, null, dry);
      playNoise(0.62, 1200, 'lowpass', 0.38, h, 110, dry);
    } else {
      [523.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        playTone(f, 0.42, 'sine', 0.22, 0.05 + i * 0.045, null, null, sp);
      });
      playTone(1580, 0.44, 'sine', 0.26, h - 0.36, 170, null, dry);
      playNoise(0.52, 1600, 'bandpass', 0.3, h - 0.16, 130, dry);
      playTone(145, 0.55, 'sawtooth', 0.34, h, 38, null, dry);
      playTone(1046.5, 0.42, 'triangle', 0.24, h + 0.03, 1567.98, null, sp);
    }
  },
  healSuper(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    duckBgmForSuper(1340);
    // 聖光豎琴 + 閃耀治癒鈴音（配合半版特寫與第二階段光柱）
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      playTone(f, 0.38, 'sine', 0.26, i * 0.065, null, null, { side, space: true });
      playTone(f * 2, 0.24, 'triangle', 0.14, 0.72 + i * 0.05, null, null, { side, space: true });
    });
    playTone(261.63, 0.52, 'sine', 0.22, 0.06, 523.25, null, { side });
  },
  healCrit(side = 0) {
    if (!appCtx.state.policy.soundOn) return;
    duckBgmForSuper(1480);
    // 10% 奇蹟回血暴擊（1.5x）雙八度聖光奇蹟和弦！
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
      playTone(f, 0.44, 'triangle', 0.28, i * 0.055, null, null, { side, space: true });
      playTone(f * 1.5, 0.3, 'sine', 0.18, 0.72 + i * 0.05, null, null, { side, space: true });
    });
    playTone(261.63, 0.58, 'sine', 0.26, 0.06, 523.25, null, { side });
  },
  zakkBuff() {
    if (!appCtx.state.policy.soundOn) return;
    // Zakk 隱藏彩蛋覺醒皇家金色號角音效！
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      playTone(f, 0.22, 'triangle', 0.17, i * 0.05, null, null, { space: true });
    });
    playTone(261.63, 0.45, 'sawtooth', 0.14, 0.12, 523.25);
  },
  ready() {
    if (!appCtx.state.policy.soundOn) return;
    // 開戰「READY」蓄力升頻號角＋破風氣流音效
    playNoise(0.24, 900, 'bandpass', 0.14, 0, 2200);
    [392.0, 523.25, 659.25].forEach((f, i) => {
      playTone(f, 0.22, 'triangle', 0.17, i * 0.065, null, null, { space: true });
    });
    playTone(196.0, 0.34, 'sawtooth', 0.12, 0.04, 261.63);
  },
  go() {
    if (!appCtx.state.policy.soundOn) return;
    // 開戰「GO!!」格鬥擂台開鑼爆發和弦＋重低音衝擊！
    playTone(130.81, 0.42, 'sawtooth', 0.24, 0, 52);
    playNoise(0.28, 1600, 'lowpass', 0.22, 0, 240);
    [523.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
      playTone(f, 0.38, 'triangle', 0.19, i * 0.025, null, null, { space: true });
    });
    playTone(1046.5, 0.22, 'square', 0.11, 0.03, 1318.5);
  },
  beep(high) {
    if (!appCtx.state.policy.soundOn) return;
    playTone(high ? 880 : 480, high ? 0.28 : 0.12, 'triangle', 0.18);
  },
  ko() {
    if (!appCtx.state.policy.soundOn) return;
    // KO 終結重擊音
    playNoise(0.42, 1400, 'lowpass', 0.32, 0, 120, { space: true });
    playTone(140, 0.58, 'sine', 0.36, 0, 26);
    playTone(220, 0.45, 'sawtooth', 0.24, 0.01, 38);
    playTone(880, 0.22, 'triangle', 0.18, 0, 180, null, { space: true });
  },
  win() {
    if (!appCtx.state.policy.soundOn) return;
    // 凱旋和弦號角＋溫潤低音＋尾韻泛音
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const t = i * 0.095;
      playTone(f, i === 3 ? 0.65 : 0.24, 'triangle', 0.20, t, null, null, { pan: -0.2, space: true });
      playTone(f * 1.5, i === 3 ? 0.55 : 0.18, 'sine', 0.10, t + 0.01, null, null, { pan: 0.25, space: true });
    });
    playTone(130.81, 0.85, 'triangle', 0.24, 0.28);
    [1318.51, 1567.98, 2093.0].forEach((f, i) => {
      playTone(f, 0.45, 'sine', 0.09, 0.36 + i * 0.045, null, null, { space: true });
    });
  },
  lose() {
    if (!appCtx.state.policy.soundOn) return;
    // 溫和鼓勵感敗北音（不刺耳、無羞辱感，鼓勵孩童再戰）
    [440.0, 392.0, 349.23, 329.63].forEach((f, i) => {
      playTone(f, i === 3 ? 0.48 : 0.22, 'sine', 0.14, i * 0.12, null, null, { space: true });
    });
    playTone(196.0, 0.52, 'triangle', 0.11, 0.36);
  },
  uiPop() {
    if (!appCtx.state.policy.soundOn) return;
    if (isCyberStyle()) {
      playTone(760, 0.055, 'triangle', 0.11, 0, 1140, null, { jitter: 0.03 });
    } else {
      playTone(580, 0.075, 'sine', 0.12, 0, 760, null, { jitter: 0.03 });
    }
  },
  heroHover() {
    if (!appCtx.state.policy.soundOn || !audioUnlocked) return;
    // 極輕微俐落街機游標滴答音（不搶耳、僅滑鼠游移觸發）
    playTone(920, 0.032, 'triangle', 0.045, 0, 1240, null, { jitter: 0.02 });
  },
  heroSelect(heroId = 'blaze') {
    if (!appCtx.state.policy.soundOn) return;
    // 街機角色鎖定確認音效（依各英雄元素量身訂製 180ms 俐落進場聲！）
    if (heroId === 'zakk_mecha') {
      SFX.zakkBuff();
      return;
    }
    if (heroId === 'blaze') {
      playNoise(0.14, 520, 'bandpass', 0.14, 0, 1650);
      playTone(220, 0.16, 'sawtooth', 0.12, 0, 440);
      playTone(587.33, 0.14, 'triangle', 0.14, 0.04, 880, null, { space: true });
    } else if (heroId === 'frost') {
      [1046.5, 1318.5, 1760].forEach((f, i) => playTone(f, 0.15, 'sine', 0.11, i * 0.032, null, null, { space: true }));
    } else if (heroId === 'volt') {
      playNoise(0.08, 3200, 'highpass', 0.11, 0, 1400);
      [659.25, 987.77, 1318.5, 1975.5].forEach((f, i) => playTone(f, 0.08, 'square', 0.065, i * 0.024));
    } else if (heroId === 'sylvia') {
      playNoise(0.14, 1400, 'bandpass', 0.10, 0, 2600);
      [587.33, 880, 1174.66].forEach((f, i) => playTone(f, 0.16, 'triangle', 0.12, i * 0.035, null, null, { space: true }));
    } else if (heroId === 'titan') {
      playTone(130.81, 0.18, 'sawtooth', 0.16, 0, 62);
      playNoise(0.10, 420, 'lowpass', 0.16, 0.02, 120);
      playTone(329.63, 0.16, 'triangle', 0.13, 0.04, 392.0);
    } else {
      // nova
      [783.99, 1046.5, 1396.91, 1567.98].forEach((f, i) => playTone(f, 0.16, 'sine', 0.10, i * 0.03, null, null, { space: true }));
    }
  }
};

/* ---- Synthesized BGM (6 Battle Tracks [1A-1C, 2A-2C] + 2 Lobby Tracks [L1, L2] + 128-Step A/B + Pinch + Combo Layer) ---- */
export const BGM = (() => {
  let timer = null;
  let running = false;
  let step = 0;
  let nextNoteTime = 0;
  let noiseBuf = null;
  let activeRandomTrack = null;
  let mode = 'battle'; // 'battle' | 'lobby' | 'preview'
  let previewTrackId = null;
  let previewTimer = null;
  let pendingStartMode = null;

  const N = {
    C2:65.41, D2:73.42, Eb2:77.78, E2:82.41, F2:87.31, G2:98.00, Ab2:103.83, A2:110.00, Bb2:116.54, B2:123.47,
    C3:130.81, D3:146.83, Eb3:155.56, E3:164.81, F3:174.61, G3:196.00, Ab3:207.65, A3:220.00, Bb3:233.08, B3:246.94,
    C4:261.63, D4:293.66, Eb4:311.13, E4:329.63, F4:349.23, Fs4:369.99, G4:392.00, Ab4:415.30, A4:440.00, Bb4:466.16, B4:493.88,
    C5:523.25, D5:587.33, Eb5:622.25, E5:659.25, F5:698.46, Fs5:739.99, G5:783.99, Ab5:830.61, A5:880.00, Bb5:932.33, B5:987.77,
    C6:1046.50, D6:1174.66, E6:1318.51
  };

  const TRACK_BPM = { '1A': 138, '1B': 128, '1C': 134, '2A': 126, '2B': 140, '2C': 130, 'L1': 112, 'L2': 106 };

  const PATTERNS = {
    '1A': {
      lead: [
        N.A4,0,N.C5,0, N.E5,0,N.D5,N.C5, N.A4,0,N.G4,N.A4, N.C5,0,0,0,
        N.F4,0,N.A4,0, N.C5,0,N.E5,N.D5, N.C5,0,N.D5,N.E5, N.G5,0,N.E5,0,
        N.A5,0,N.G5,N.E5, N.D5,0,N.C5,N.D5, N.E5,0,N.C5,0, N.A4,0,0,0,
        N.F5,0,N.E5,N.D5, N.C5,0,N.D5,N.E5, N.G5,0,N.A5,0, N.E5,0,0,0
      ],
      bass: [
        N.A2,0,N.A2,0, N.A2,0,N.C3,0, N.A2,0,N.A2,0, N.G2,0,N.A2,0,
        N.F2,0,N.F2,0, N.F2,0,N.G2,0, N.G2,0,N.G2,0, N.E2,0,N.G2,0,
        N.A2,0,N.A2,N.A2, N.C3,0,N.A2,0, N.G2,0,N.G2,0, N.A2,0,N.E2,0,
        N.F2,0,N.F2,0, N.G2,0,N.G2,0, N.E2,0,N.G2,0, N.A2,0,N.E2,0
      ]
    },
    '1B': {
      lead: [
        N.D4,0,0,0, N.F4,0,N.A4,0, N.G4,0,0,N.F4, N.E4,0,0,0,
        N.Bb4,0,0,0, N.A4,0,N.G4,0, N.A4,0,0,0, N.E4,0,0,0,
        N.D5,0,0,N.C5, N.Bb4,0,N.A4,0, N.G4,0,N.A4,N.Bb4, N.A4,0,0,0,
        N.F4,0,N.G4,0, N.A4,0,N.C5,0, N.D5,0,0,0, N.A4,0,0,0
      ],
      pad: [
        N.D3,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0,
        N.Bb2,0,0,0, 0,0,0,0, N.C3,0,0,0, N.A2,0,0,0,
        N.D3,0,0,0, 0,0,0,0, N.G2,0,0,0, 0,0,0,0,
        N.Bb2,0,0,0, N.C3,0,0,0, N.A2,0,0,0, 0,0,0,0
      ],
      bass: [
        N.D2,0,0,N.D2, N.D2,0,0,0, N.D2,0,0,N.D2, N.D2,0,N.F2,0,
        N.Bb2,0,0,N.Bb2, N.Bb2,0,0,0, N.C2,0,0,N.C2, N.A2,0,0,0,
        N.D2,0,0,N.D2, N.D2,0,N.F2,0, N.G2,0,0,N.G2, N.G2,0,N.A2,0,
        N.Bb2,0,0,N.Bb2, N.C2,0,0,N.C2, N.A2,0,0,N.A2, N.A2,0,N.C3,0
      ]
    },
    '1C': {
      lead: [
        N.E5,0,N.G5,0, N.C6,0,N.G5,0, N.A5,0,N.G5,N.E5, N.D5,0,0,0,
        N.D5,0,N.F5,0, N.A5,0,N.G5,0, N.F5,0,N.E5,N.D5, N.E5,0,0,0,
        N.C5,0,N.E5,0, N.G5,0,N.C6,0, N.B5,0,N.A5,N.G5, N.A5,0,0,0,
        N.F5,0,N.A5,0, N.G5,0,N.E5,0, N.D5,0,N.G5,0, N.C5,0,0,0
      ],
      bass: [
        N.C3,0,N.G2,0, N.C3,0,N.E3,0, N.G2,0,N.D3,0, N.G2,0,N.B2,0,
        N.A2,0,N.E3,0, N.A2,0,N.C3,0, N.F2,0,N.C3,0, N.G2,0,N.D3,0,
        N.C3,0,N.G2,0, N.E2,0,N.G2,0, N.A2,0,N.E3,0, N.A2,0,N.G2,0,
        N.F2,0,N.C3,0, N.G2,0,N.D3,0, N.G2,0,N.B2,0, N.C3,0,N.G2,0
      ]
    },
    '2A': {
      lead: [
        N.D5,0,0,N.C5, N.A4,0,N.C5,0, N.D5,0,N.E5,0, N.D5,0,0,0,
        N.Bb4,0,0,N.A4, N.F4,0,N.A4,0, N.C5,0,N.D5,0, N.E5,0,N.D5,0,
        N.F5,0,0,N.E5, N.D5,0,N.C5,0, N.D5,0,N.A4,0, N.C5,0,0,0,
        N.Bb4,0,N.C5,0, N.D5,0,N.E5,0, N.A4,0,N.C5,0, N.D5,0,0,0
      ],
      arp: [
        N.D4,N.F4,N.A4,N.D5, N.A4,N.F4,N.C5,N.A4, N.D4,N.F4,N.A4,N.C5, N.A4,N.F4,N.E4,N.D4,
        N.Bb3,N.D4,N.F4,N.Bb4, N.F4,N.D4,N.A4,N.F4, N.C4,N.E4,N.G4,N.C5, N.A4,N.G4,N.E4,N.C4,
        N.D4,N.F4,N.A4,N.D5, N.A4,N.F4,N.C5,N.A4, N.G3,N.Bb3,N.D4,N.G4, N.D4,N.Bb3,N.G3,N.D4,
        N.Bb3,N.D4,N.F4,N.Bb4, N.C4,N.E4,N.G4,N.C5, N.A3,N.C4,N.E4,N.A4, N.E4,N.C4,N.A3,N.E4
      ],
      bass: [
        N.D2,0,N.D2,N.D2, 0,N.D2,N.F2,0, N.D2,0,N.D2,0, N.C2,0,N.D2,0,
        N.Bb2,0,N.Bb2,N.Bb2, 0,N.Bb2,N.C2,0, N.C2,0,N.C2,0, N.A2,0,N.C2,0,
        N.D2,0,N.D2,N.D2, 0,N.D2,N.F2,0, N.G2,0,N.G2,0, N.G2,0,N.A2,0,
        N.Bb2,0,N.Bb2,0, N.C2,0,N.C2,0, N.A2,0,N.A2,0, N.A2,0,N.C3,0
      ]
    },
    '2B': {
      lead: [
        N.E5,0,0,N.G5, N.B5,0,N.A5,0, N.G5,0,N.Fs5,0, N.E5,0,0,0,
        N.C5,0,0,N.E5, N.G5,0,N.Fs5,0, N.D5,0,N.E5,0, N.B4,0,0,0,
        N.E5,0,N.G5,0, N.B5,0,N.C6,0, N.B5,0,N.G5,0, N.E5,0,0,0,
        N.C5,0,N.D5,0, N.E5,0,N.G5,0, N.Fs5,0,N.E5,0, N.D5,0,0,0
      ],
      bass: [
        N.E2,N.E2,N.E2,N.E2, N.E2,N.E2,N.E2,N.E2, N.E2,N.E2,N.E2,N.E2, N.E2,N.E2,N.G2,N.E2,
        N.C2,N.C2,N.C2,N.C2, N.C2,N.C2,N.C2,N.C2, N.D2,N.D2,N.D2,N.D2, N.B2,N.B2,N.B2,N.B2,
        N.E2,N.E2,N.E2,N.E2, N.E2,N.E2,N.E2,N.E2, N.E2,N.E2,N.E2,N.E2, N.G2,N.G2,N.E2,N.E2,
        N.C2,N.C2,N.C2,N.C2, N.D2,N.D2,N.D2,N.D2, N.B2,N.B2,N.B2,N.B2, N.E2,N.E2,N.D2,N.B2
      ]
    },
    '2C': {
      lead: [
        N.C5,0,0,N.Eb5, 0,0,N.G5,0, N.F5,0,N.Eb5,0, N.C5,0,0,0,
        N.Ab4,0,0,N.C5, 0,0,N.Eb5,0, N.D5,0,N.C5,0, N.G4,0,0,0,
        N.C5,0,N.Eb5,0, N.G5,0,0,N.Bb5, N.Ab5,0,N.G5,0, N.F5,0,0,0,
        N.Eb5,0,N.F5,0, N.G5,0,N.C6,0, N.B5,0,N.G5,0, N.C5,0,0,0
      ],
      bass: [
        N.C2,0,0,N.C2, 0,0,N.C3,0, 0,0,N.C2,0, N.Eb2,0,N.G2,0,
        N.Ab2,0,0,N.Ab2, 0,0,N.Ab2,0, N.F2,0,0,N.F2, N.G2,0,N.B2,0,
        N.C2,0,0,N.C2, 0,0,N.C3,0, N.Eb2,0,0,N.Eb2, N.F2,0,N.G2,0,
        N.Ab2,0,0,N.Ab2, N.F2,0,0,N.F2, N.G2,0,N.G2,0, N.G2,0,N.B2,0
      ]
    },
    // Style 1 Lobby: 晨光武道廣場 (112 BPM, G major, warm sunlit adventure plaza)
    'L1': {
      lead: [
        N.B4,0,N.D5,0, N.G5,0,N.Fs5,N.D5, N.B4,0,N.A4,N.B4, N.D5,0,0,0,
        N.E5,0,N.D5,0, N.B4,0,N.G4,N.A4, N.B4,0,N.D5,N.B4, N.A4,0,0,0,
        N.C5,0,N.E5,0, N.G5,0,N.E5,N.D5, N.C5,0,N.B4,N.C5, N.E5,0,N.D5,0,
        N.D5,0,N.Fs5,0, N.A5,0,N.G5,N.Fs5, N.D5,0,N.B4,N.A4, N.G4,0,0,0
      ],
      pad: [
        N.G3,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0,
        N.E3,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0,
        N.C3,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0,
        N.D3,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0
      ],
      bass: [
        N.G2,0,0,N.G2, N.B2,0,N.D3,0, N.G2,0,0,N.B2, N.D3,0,N.B2,0,
        N.E2,0,0,N.E2, N.G2,0,N.B2,0, N.E2,0,0,N.G2, N.B2,0,N.A2,0,
        N.C3,0,0,N.C3, N.E3,0,N.G2,0, N.C3,0,0,N.G2, N.E2,0,N.G2,0,
        N.D2,0,0,N.D2, N.A2,0,N.D3,0, N.D2,0,N.A2,0, N.D3,0,N.A2,0
      ]
    },
    // Style 2 Lobby: 霓虹待機基地 (106 BPM, A minor / Fmaj7-G-Am9-Em7 chill neon cyber lounge)
    'L2': {
      lead: [
        N.E5,0,0,N.C5, 0,0,N.A4,0, N.C5,0,N.E5,0, N.G5,0,0,0,
        N.D5,0,0,N.B4, 0,0,N.G4,0, N.B4,0,N.D5,0, N.E5,0,0,0,
        N.C5,0,0,N.B4, N.A4,0,N.E5,0, N.G5,0,N.E5,0, N.C5,0,0,0,
        N.B4,0,0,N.D5, 0,0,N.E5,0, N.G5,0,N.E5,N.D5, N.B4,0,0,0
      ],
      arp: [
        N.F3,0,N.A3,N.C4, N.E4,0,N.C4,N.A3, N.F3,0,N.A3,N.C4, N.E4,0,N.C4,0,
        N.G3,0,N.B3,N.D4, N.G4,0,N.D4,N.B3, N.G3,0,N.B3,N.D4, N.E4,0,N.D4,0,
        N.A3,0,N.C4,N.E4, N.G4,0,N.E4,N.C4, N.A3,0,N.C4,N.E4, N.B4,0,N.G4,0,
        N.E3,0,N.G3,N.B3, N.D4,0,N.B3,N.G3, N.E3,0,N.G3,N.B3, N.D4,0,N.B3,0
      ],
      bass: [
        N.F2,0,0,0, 0,0,N.F2,0, N.F2,0,0,N.A2, 0,0,N.C3,0,
        N.G2,0,0,0, 0,0,N.G2,0, N.G2,0,0,N.B2, 0,0,N.D3,0,
        N.A2,0,0,0, 0,0,N.A2,0, N.A2,0,0,N.G2, 0,0,N.E2,0,
        N.E2,0,0,0, 0,0,N.E2,0, N.E2,0,0,N.G2, 0,0,N.B2,0
      ]
    }
  };

  function getNoiseBuffer(ctx) {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function isPinchMode() {
    if (mode !== 'battle') return false;
    const b = appCtx.battle;
    if (!b || !b.active || b.ended) return false;
    return [b.players?.[1], b.players?.[2]].some(p => p && p.maxHp > 0 && (p.hp / p.maxHp) <= 0.3);
  }

  function isHighComboMode() {
    if (mode !== 'battle') return false;
    const b = appCtx.battle;
    if (!b || !b.active || b.ended) return false;
    return [b.players?.[1], b.players?.[2]].some(p => p && (p.combo || 0) >= 5);
  }

  function resolveBattleTrackId(prefOverride = null) {
    const policy = appCtx.state?.policy || {};
    const pref = prefOverride ?? (policy.bgmTrack || 'auto');
    if (PATTERNS[pref] && pref !== 'L1' && pref !== 'L2') return pref;

    const isCyber = policy.artStyle === 'style2';
    if (pref === 'random') {
      const pool = isCyber ? ['2A', '2B', '2C'] : ['1A', '1B', '1C'];
      if (prefOverride === 'random' || !activeRandomTrack || !pool.includes(activeRandomTrack)) {
        activeRandomTrack = pool[Math.floor(Math.random() * pool.length)];
      }
      return activeRandomTrack;
    }

    // Auto-map by style + stage/difficulty
    const isAi = policy.playMode === 'ai';
    const diff = policy.aiLevel || 'normal';
    if (isCyber) {
      if (isAi && diff === 'easy') return '2C';
      if (isAi && diff === 'normal') return '2B';
      return '2A';
    }
    if (isAi && diff === 'easy') return '1C';
    if (isAi && diff === 'normal') return '1B';
    return '1A';
  }

  function resolveTrackId() {
    const policy = appCtx.state?.policy || {};
    if (mode === 'lobby') {
      return policy.artStyle === 'style2' ? 'L2' : 'L1';
    }
    if (mode === 'preview' && previewTrackId && PATTERNS[previewTrackId]) {
      return previewTrackId;
    }
    return resolveBattleTrackId();
  }

  function playKick(ctx, t, freqStart = 145, freqEnd = 40, gainVal = 0.44, dur = 0.12, sidechain = false) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur * 0.85);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(bgmGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);

    // 12ms transient click for crisp tablet/phone speaker audibility
    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(950, t);
    click.frequency.exponentialRampToValueAtTime(160, t + 0.012);
    cg.gain.setValueAtTime(gainVal * 0.34, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.014);
    click.connect(cg);
    cg.connect(bgmGain);
    click.start(t);
    click.stop(t + 0.02);

    if (sidechain && bgmSidechainGain) {
      bgmSidechainGain.gain.cancelScheduledValues(t);
      bgmSidechainGain.gain.setValueAtTime(0.62, t);
      bgmSidechainGain.gain.linearRampToValueAtTime(1.0, t + 0.14);
    }
  }

  function playSnare(ctx, t, bpFreq = 1800, gainVal = 0.21, dur = 0.11) {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(bpFreq, t);
    bp.Q.setValueAtTime(1.1, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(bgmGain);
    src.start(t);
    src.stop(t + dur + 0.02);

    // Snare drum shell body (210 -> 105 Hz)
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, t);
    body.frequency.exponentialRampToValueAtTime(105, t + 0.07);
    bg.gain.setValueAtTime(gainVal * 0.72, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    body.connect(bg);
    bg.connect(bgmGain);
    body.start(t);
    body.stop(t + 0.1);
  }

  function playHat(ctx, t, hpFreq = 6800, gainVal = 0.085, dur = 0.04, pan = 0) {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(hpFreq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp);
    hp.connect(g);
    connectWithPan(ctx, g, bgmGain, pan);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  function playOsc(ctx, t, freq, dur, type, gainVal, cutoffStart = 2400, cutoffEnd = 900, detune = 0, Q = 1.2, opts = null) {
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (detune) osc.detune.setValueAtTime(detune, t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoffStart, t);
    if (cutoffEnd && cutoffEnd !== cutoffStart) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(80, cutoffEnd), t + dur);
    }
    flt.Q.setValueAtTime(Q, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.010);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(flt);
    flt.connect(g);
    const dest = opts?.sidechain && bgmSidechainGain ? bgmSidechainGain : bgmGain;
    const room = opts?.space ? bgmRoomSend : null;
    connectWithPan(ctx, g, dest, opts?.pan || 0, room);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function scheduleStep(trackId, fullStep, t, dur) {
    if (!audioCtx || !bgmGain) return;
    const ctx = audioCtx;
    const p = PATTERNS[trackId] || PATTERNS['1A'];
    const s = fullStep % 64;
    const isB = fullStep >= 64;
    const isFill = fullStep >= 120;
    const comboHot = isHighComboMode();
    const brightBoost = (isPinchMode() ? 1.22 : 1.0) * (isB ? 1.12 : 1.0);

    if (trackId === '1A') {
      if (s % 4 === 0 || s === 30 || s === 62 || (isFill && s % 2 === 0)) playKick(ctx, t, 145, 42, 0.42, 0.11, false);
      if (s % 8 === 4 || (s >= 60 && s % 2 === 0) || (isFill && s >= 60)) playSnare(ctx, t, 1650, s >= 60 ? 0.19 : 0.21, 0.1);
      if (s % 2 === 1 || s % 4 === 2 || comboHot) playHat(ctx, t, 6000, s % 4 === 2 ? 0.095 : 0.042, 0.035, s % 2 ? -0.25 : 0.25);
      if (p.bass[s]) playOsc(ctx, t, p.bass[s], dur * 1.6, 'triangle', 0.32, 1400, 900);
      if (p.lead[s]) {
        playOsc(ctx, t, p.lead[s], dur * 1.8, 'square', 0.125, 2000 * brightBoost, 1050, 0, 1.2, { pan: -0.18, space: true });
        playOsc(ctx, t, p.lead[s], dur * 1.8, 'sawtooth', 0.075, 2300 * brightBoost, 1150, 6, 1.2, { pan: 0.18, space: true });
        if (isB) playOsc(ctx, t, p.lead[s] * 1.5, dur * 1.4, 'triangle', 0.06, 2600 * brightBoost, 1200, 0, 1.0, { pan: 0.32, space: true });
      }
    } else if (trackId === '1B') {
      if (s % 8 === 0 || s === 12 || s === 44 || (isFill && s % 2 === 0)) playKick(ctx, t, 110, 48, 0.44, 0.17, false);
      if (s % 8 === 4 || s >= 61) playSnare(ctx, t, 1300, s >= 60 ? 0.15 : 0.16, 0.11);
      if (s % 4 === 2 || (comboHot && s % 2 === 1)) playHat(ctx, t, 5200, 0.055, 0.05, 0.2);
      if (p.pad[s]) {
        [1, 1.5].forEach(m => playOsc(ctx, t, p.pad[s] * m, dur * 15, 'triangle', 0.1, 1200 * brightBoost, 700, m === 1 ? -4 : 4, 1.0, { pan: m === 1 ? -0.35 : 0.35, space: true }));
      }
      if (p.bass[s]) playOsc(ctx, t, p.bass[s], dur * 2.1, 'triangle', 0.32, 900, 500);
      if (p.lead[s]) {
        playOsc(ctx, t, p.lead[s], dur * 2.8, 'sawtooth', 0.13, 1500 * brightBoost, 780, 0, 1.5, { space: true });
        if (isB) playOsc(ctx, t, p.lead[s] * 2, dur * 2.2, 'triangle', 0.075, 2400 * brightBoost, 1100, 5, 1.2, { pan: 0.25, space: true });
      }
    } else if (trackId === '1C') {
      if (s % 4 === 0 || (isFill && s === 62)) playKick(ctx, t, 135, 46, 0.37, 0.1, false);
      if (s % 8 === 4 || (isFill && s >= 60 && s % 2 === 0)) playSnare(ctx, t, 2200, 0.16, 0.08);
      if (s % 2 === 1 || comboHot) playHat(ctx, t, 7500, 0.07, 0.03, s % 2 ? 0.28 : -0.28);
      if (p.bass[s]) playOsc(ctx, t, p.bass[s], dur * 1.4, 'triangle', 0.31, 1600, 1000);
      if (p.lead[s]) {
        playOsc(ctx, t, p.lead[s], dur * 1.6, 'triangle', 0.20, 3000 * brightBoost, 2000, 0, 1.2, { pan: -0.15, space: true });
        playOsc(ctx, t, p.lead[s] * 2, dur * 0.9, 'sine', isB ? 0.085 : 0.055, 3800, 1900, 0, 1.0, { pan: 0.25, space: true });
      }
    } else if (trackId === '2A') {
      if (s % 4 === 0 || s === 14 || s === 46 || (isFill && s % 2 === 0)) playKick(ctx, t, 150, 38, 0.44, 0.14, true);
      if (s % 8 === 4 || (isFill && s >= 60)) playSnare(ctx, t, 1950, 0.21, 0.11);
      if (s % 2 === 1 || s % 4 === 2 || comboHot) playHat(ctx, t, 7400, s % 4 === 2 ? 0.105 : 0.05, 0.04, s % 2 ? -0.35 : 0.35);
      if (p.bass[s]) playOsc(ctx, t, p.bass[s], dur * 1.5, 'sawtooth', 0.27, 540 * brightBoost, 150, 0, 3.2, { sidechain: true });
      if (p.arp[s]) playOsc(ctx, t, p.arp[s] * (isB ? 2 : 1), dur * 0.9, 'triangle', 0.095, 2500 * brightBoost, 680, 0, 1.2, { pan: s % 2 ? -0.45 : 0.45, space: true, sidechain: true });
      if (p.lead[s]) {
        [-5, 5].forEach(d => playOsc(ctx, t, p.lead[s], dur * 2.2, 'sawtooth', 0.072, 2200 * brightBoost, 900, d, 1.2, { pan: d < 0 ? -0.3 : 0.3, space: true }));
      }
    } else if (trackId === '2B') {
      if (s % 4 === 0 || (isFill && s >= 60 && s % 2 === 0)) playKick(ctx, t, 155, 42, 0.43, 0.12, true);
      if (s % 8 === 4 || (isFill && s >= 62)) playSnare(ctx, t, 1700, 0.24, 0.15);
      if (s % 4 === 2 || (comboHot && s % 2 === 1)) playHat(ctx, t, 8200, 0.1, 0.055, s % 2 ? 0.3 : -0.3);
      if (p.bass[s]) playOsc(ctx, t, p.bass[s], dur * 0.85, 'sawtooth', 0.21, 720 * brightBoost, 220, 0, 2.2, { sidechain: true });
      if (p.lead[s]) {
        [-6, 6].forEach(d => playOsc(ctx, t, p.lead[s], dur * 2.1, 'sawtooth', 0.075, 2700 * brightBoost, 1150, d, 1.2, { pan: d < 0 ? -0.35 : 0.35, space: true }));
        playOsc(ctx, t, p.lead[s] * (isB ? 2 : 1.5), dur * 0.7, 'sine', 0.075, 4600, 1900, 0, 1.0, { space: true });
      }
    } else if (trackId === '2C') {
      if (s % 16 === 0 || s % 16 === 6 || s % 16 === 10 || (isFill && s === 62)) playKick(ctx, t, 150, 38, 0.46, 0.13, true);
      if (s % 16 === 4 || s % 16 === 12 || s === 31 || s === 63 || (isFill && s >= 60)) playSnare(ctx, t, 1850, (s === 31 || s === 63) ? 0.14 : 0.23, 0.11);
      if (s % 2 === 0 || s === 29 || s === 61 || comboHot) playHat(ctx, t, 7000, s % 4 === 2 ? 0.095 : 0.045, 0.035, s % 2 ? -0.3 : 0.3);
      if (p.bass[s]) playOsc(ctx, t, p.bass[s], dur * 1.7, 'sawtooth', 0.26, 950 * brightBoost, 180, 0, 5.2, { sidechain: true });
      if (p.lead[s]) {
        playOsc(ctx, t, p.lead[s], dur * 1.5, 'square', 0.105, 2300 * brightBoost, 880, -4, 1.2, { pan: -0.25, space: true });
        playOsc(ctx, t, p.lead[s] * (isB ? 2 : 1.5), dur * 0.8, 'triangle', 0.06, 2500, 1150, 4, 1.0, { pan: 0.28, space: true });
      }
    } else if (trackId === 'L1') {
      if (s % 8 === 0 || s % 16 === 10) playKick(ctx, t, 120, 48, 0.28, 0.11, false);
      if (s % 8 === 4 || (isFill && s === 62)) playSnare(ctx, t, 2400, 0.11, 0.06);
      if (s % 2 === 1) playHat(ctx, t, 7600, s % 4 === 3 ? 0.052 : 0.036, 0.028, s % 4 === 1 ? 0.25 : -0.25);
      if (p.pad[s]) {
        [1, 1.5].forEach(m => playOsc(ctx, t, p.pad[s] * m, dur * 15, 'triangle', 0.068, 1300 * brightBoost, 720, m === 1 ? -3 : 3, 0.9, { pan: m === 1 ? -0.32 : 0.32, space: true }));
      }
      if (p.bass[s]) playOsc(ctx, t, p.bass[s], dur * 1.5, 'triangle', 0.24, 1350, 820);
      if (p.lead[s]) {
        playOsc(ctx, t, p.lead[s], dur * 1.6, 'triangle', 0.16, 2400 * brightBoost, 1200, 0, 1.1, { pan: -0.16, space: true });
        playOsc(ctx, t, p.lead[s] * 2, dur * 0.9, 'sine', isB ? 0.068 : 0.042, 3600, 1800, 0, 1.0, { pan: 0.22, space: true });
      }
    } else if (trackId === 'L2') {
      if (s % 16 === 0 || s % 16 === 10) playKick(ctx, t, 130, 38, 0.34, 0.13, true);
      if (s % 8 === 4 || (isFill && s === 62)) playSnare(ctx, t, 2100, 0.13, 0.08);
      if (s % 2 === 0 || s === 15 || s === 47) playHat(ctx, t, 7200, s % 4 === 2 ? 0.062 : 0.035, 0.032, s % 2 ? -0.35 : 0.35);
      if (p.bass[s]) playOsc(ctx, t, p.bass[s], dur * 2.2, 'sawtooth', 0.20, 480 * brightBoost, 160, 0, 2.4, { sidechain: true });
      if (p.arp[s]) playOsc(ctx, t, p.arp[s] * (isB ? 2 : 1), dur * 0.95, 'triangle', isB ? 0.058 : 0.075, 1900 * brightBoost, 520, 0, 1.1, { pan: s % 2 ? -0.4 : 0.4, space: true, sidechain: true });
      if (p.lead[s]) {
        playOsc(ctx, t, p.lead[s], dur * 2.4, 'sine', 0.135, 2800 * brightBoost, 1200, -4, 1.0, { pan: -0.24, space: true });
        playOsc(ctx, t, p.lead[s], dur * 2.1, 'triangle', 0.068, 2200 * brightBoost, 960, 4, 1.1, { pan: 0.24, space: true });
      }
    }

    // Dynamic High-Combo (>= 5) stereo sparkle layer (2 octaves above bass root — always in-key across battle tracks)
    if (comboHot && s % 2 === 0 && p.lead[s] === 0 && p.bass[s]) {
      const arpFreq = p.bass[s] * 4;
      playOsc(ctx, t, arpFreq, dur * 0.7, 'triangle', 0.045, 3200, 900, 0, 1.0, { pan: s % 4 === 0 ? -0.4 : 0.4, space: true });
    }
  }

  function clearPreviewTimer() {
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }
  }

  function targetGainForMode(m) {
    return m === 'lobby' ? BGM_LOBBY_GAIN : BGM_BASE_GAIN;
  }

  function tick() {
    if (!running || !appCtx.state.policy.bgmOn || !audioCtx) return;
    if (isAudioPausedState(audioCtx)) {
      audioCtx.resume().catch(() => {});
      return;
    }
    const trackId = resolveTrackId();
    const baseBpm = TRACK_BPM[trackId] || 132;
    const bpm = Math.round(baseBpm * (isPinchMode() ? 1.07 : 1.0));
    const stepDur = 60 / bpm / 4;
    const lookAhead = 0.14;
    if (nextNoteTime < audioCtx.currentTime - 0.2) {
      nextNoteTime = audioCtx.currentTime + 0.02;
    }
    while (nextNoteTime < audioCtx.currentTime + lookAhead) {
      scheduleStep(trackId, step, nextNoteTime, stepDur);
      nextNoteTime += stepDur;
      step = (step + 1) % 128;
    }
  }

  return {
    PATTERNS,
    TRACK_BPM,
    isRunning() { return running; },
    getMode() { return mode; },
    getActiveTrackId() { return resolveTrackId(); },
    setMuffled(flag) {
      bgmMuffled = !!flag;
      if (audioCtx && bgmFilter) {
        bgmFilter.frequency.setTargetAtTime(bgmMuffled ? 460 : 20000, audioCtx.currentTime, 0.08);
      }
    },
    start(nextMode = 'battle', opts = null) {
      const targetMode = (nextMode === 'lobby' || nextMode === 'preview') ? nextMode : 'battle';
      const forceRestart = !!opts?.forceRestart;
      pendingStartMode = null;
      if (targetMode !== 'preview') {
        clearPreviewTimer();
        previewTrackId = null;
      }
      if (!appCtx.state.policy.bgmOn) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      if (running && mode === targetMode && !forceRestart && targetMode !== 'preview') return;
      mode = targetMode;
      activeRandomTrack = null;
      running = true;
      step = 0;
      nextNoteTime = ctx.currentTime + 0.04;
      if (bgmGain) {
        bgmGain.gain.cancelScheduledValues(ctx.currentTime);
        bgmGain.gain.setTargetAtTime(targetGainForMode(mode), ctx.currentTime, 0.05);
      }
      if (bgmDuckGain && !speechDuckTimer && !superDuckTimer) {
        bgmDuckGain.gain.cancelScheduledValues(ctx.currentTime);
        bgmDuckGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.05);
      }
      clearInterval(timer);
      timer = setInterval(tick, 45);
    },
    startLobby(opts = null) {
      const deferIfLocked = opts?.deferIfLocked !== false;
      const forceRestart = !!opts?.forceRestart;
      clearPreviewTimer();
      previewTrackId = null;
      if (!appCtx.state.policy.bgmOn) {
        this.stop();
        return false;
      }
      if (running && mode === 'lobby' && !forceRestart) {
        pendingStartMode = null;
        return true;
      }
      // Avoid creating/resuming AudioContext before the first user gesture (zero Chrome autoplay warnings)
      if (deferIfLocked && (!audioCtx || isAudioPausedState(audioCtx))) {
        if (running) this.stop();
        mode = 'lobby';
        pendingStartMode = 'lobby';
        return false;
      }
      this.start('lobby', { forceRestart });
      return true;
    },
    previewTrack(pref = null, durationMs = 8500) {
      clearPreviewTimer();
      pendingStartMode = null;
      if (!appCtx.state.policy.bgmOn) return;
      if (!pref || pref === 'auto') {
        previewTrackId = null;
        this.startLobby({ deferIfLocked: false });
        return;
      }
      previewTrackId = resolveBattleTrackId(pref);
      this.start('preview', { forceRestart: true });
      if (durationMs > 0) {
        previewTimer = setTimeout(() => {
          previewTimer = null;
          if (running && mode === 'preview' && appCtx.state.policy.bgmOn) {
            this.startLobby({ deferIfLocked: false });
          }
        }, durationMs);
      }
    },
    onAudioUnlocked() {
      if (!pendingStartMode || running || !appCtx.state.policy.bgmOn) return;
      const next = pendingStartMode;
      pendingStartMode = null;
      this.start(next);
    },
    stop() {
      running = false;
      mode = 'battle';
      activeRandomTrack = null;
      previewTrackId = null;
      pendingStartMode = null;
      clearPreviewTimer();
      clearInterval(timer);
      timer = null;
      clearTimeout(speechDuckTimer);
      speechDuckTimer = null;
      clearTimeout(superDuckTimer);
      superDuckTimer = null;
      // Notes are scheduled ~140ms ahead and pads ring for ~1.7s: fade the BGM bus so music actually stops on KO/pause
      if (audioCtx && bgmGain) {
        bgmGain.gain.cancelScheduledValues(audioCtx.currentTime);
        bgmGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.03);
      }
    },
    restart() {
      if (!running) return;
      const curMode = mode === 'preview' ? 'lobby' : mode;
      this.stop();
      this.start(curMode, { forceRestart: true });
    },
    previewChime() {
      const ctx = ensureAudio();
      if (!ctx) return;
      if (bgmGain) {
        bgmGain.gain.cancelScheduledValues(ctx.currentTime);
        bgmGain.gain.setTargetAtTime(BGM_BASE_GAIN, ctx.currentTime, 0.02);
      }
      [440, 523.25, 659.25].forEach((f, i) => {
        playTone(f, 0.14, 'triangle', 0.14, i * 0.08, null, bgmGain);
      });
    },
    _scheduleStepForTest(trackId, fullStep, t, dur) {
      scheduleStep(trackId, fullStep, t, dur);
    }
  };
})();

const SPEECH_CANCEL_GAP_MS = 25;
let speechCoalesceTimer = null;
let speechSpeakTimer = null;
let pendingSpeech = null;
let speechSeq = 0;

export function cancelSpeech() {
  speechSeq++;
  pendingSpeech = null;
  if (speechCoalesceTimer !== null) {
    clearTimeout(speechCoalesceTimer);
    speechCoalesceTimer = null;
  }
  if (speechSpeakTimer !== null) {
    clearTimeout(speechSpeakTimer);
    speechSpeakTimer = null;
  }
  restoreBgmAfterSpeech();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
    try {
      const ss = window.speechSynthesis;
      if (ss.speaking || ss.pending) {
        ss.cancel();
      }
    } catch (e) {}
  }
}

function flushSpeech(seq) {
  if (seq !== speechSeq || !pendingSpeech) return;
  const req = pendingSpeech;
  pendingSpeech = null;
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) return;
  const ss = window.speechSynthesis;
  const runSpeak = () => {
    if (seq !== speechSeq) return;
    try {
      if (typeof SpeechSynthesisUtterance === 'undefined') return;
      duckBgmForSpeech(2400);
      const u = new SpeechSynthesisUtterance(req.text);
      u.lang = req.lang;
      u.rate = req.rate;
      const onFinish = () => {
        if (seq === speechSeq) restoreBgmAfterSpeech();
      };
      u.onend = onFinish;
      u.onerror = onFinish;
      ss.speak(u);
    } catch (e) {}
  };
  try {
    if (ss.speaking || ss.pending) {
      ss.cancel();
      // Separate cancel() from speak() by ~25ms to avoid iPadOS Safari's sync cancel+speak race/stall
      speechSpeakTimer = setTimeout(() => {
        speechSpeakTimer = null;
        runSpeak();
      }, SPEECH_CANCEL_GAP_MS);
    } else {
      runSpeak();
    }
  } catch (e) {}
}

function scheduleSpeech(text, lang, rate, opts = {}) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) return;
  const coalesceMs = Math.max(0, Number(opts?.coalesceMs) || 0);
  speechSeq++;
  const seq = speechSeq;
  pendingSpeech = { text: String(text), lang, rate };
  if (speechCoalesceTimer !== null) {
    clearTimeout(speechCoalesceTimer);
    speechCoalesceTimer = null;
  }
  if (speechSpeakTimer !== null) {
    clearTimeout(speechSpeakTimer);
    speechSpeakTimer = null;
  }
  // Always defer off the synchronous touchstart/pointerdown handler so WebKit IPC never stalls input
  speechCoalesceTimer = setTimeout(() => {
    speechCoalesceTimer = null;
    flushSpeech(seq);
  }, coalesceMs);
}

export function speakWord(word, opts = {}) {
  if (!word) return;
  const spoken = String(word).replace(/\s*\/\s*/g, ', ');
  scheduleSpeech(spoken, 'en-US', 0.92, opts);
}

export function speakZh(text, opts = {}) {
  if (!text) return;
  scheduleSpeech(String(text), 'zh-TW', 0.94, opts);
}
