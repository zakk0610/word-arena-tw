/* ================= TABLET-READY AUDIO, BGM & TTS MODULE ================= */
import { ctx as appCtx } from './state.js';

let audioCtx = null;
let masterGain = null;
let bgmGain = null;
let sfxGain = null;
let audioUnlocked = false;
let duckTimer = null;
let sfxNoiseBuf = null;

export function setIosPlaybackSession() {
  // iPadOS / iOS 17+ allows Web Audio playback even when silent bell switch is on
  if (typeof navigator !== 'undefined' && navigator.audioSession) {
    try { navigator.audioSession.type = 'playback'; } catch (e) {}
  }
}

function isAudioPausedState(ctx) {
  return !!ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted');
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

    bgmGain = audioCtx.createGain();
    bgmGain.gain.value = 0.24;
    bgmGain.connect(masterGain);

    sfxGain = audioCtx.createGain();
    sfxGain.gain.value = 0.95;
    sfxGain.connect(masterGain);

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

export function unlockAudio() {
  const ctx = ensureAudio();
  if (!ctx) return;
  if (isAudioPausedState(ctx)) {
    ctx.resume().catch(() => {});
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
      }
    } catch (e) {}
  }
}

export function duckBgmForSpeech() {
  if (!audioCtx || !bgmGain || !appCtx.state.policy.bgmOn) return;
  const now = audioCtx.currentTime;
  bgmGain.gain.cancelScheduledValues(now);
  bgmGain.gain.setTargetAtTime(0.07, now, 0.05);
  clearTimeout(duckTimer);
  duckTimer = setTimeout(() => {
    duckTimer = null;
    if (audioCtx && bgmGain) {
      bgmGain.gain.setTargetAtTime(0.24, audioCtx.currentTime, 0.14);
    }
  }, 1150);
}

export function duckBgmForSuper(ms = 1280) {
  if (!audioCtx || !bgmGain || !appCtx.state.policy.bgmOn) return;
  const now = audioCtx.currentTime;
  bgmGain.gain.cancelScheduledValues(now);
  bgmGain.gain.setTargetAtTime(0.045, now, 0.03);
  clearTimeout(duckTimer);
  duckTimer = setTimeout(() => {
    duckTimer = null;
    if (audioCtx && bgmGain) {
      bgmGain.gain.setTargetAtTime(0.24, audioCtx.currentTime, 0.16);
    }
  }, ms);
}

function playNoise(dur, filterFreq = 1200, filterType = 'bandpass', gainVal = 0.16, delay = 0, endFreq = null) {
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
  g.gain.setValueAtTime(Math.max(0.001, gainVal), now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(sfxGain || ctx.destination);
  src.start(now);
  src.stop(now + dur + 0.03);
}

function playTone(freq, dur, type = 'triangle', gainVal = 0.16, delay = 0, endFreq = null, dest = null) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
  g.gain.setValueAtTime(Math.max(0.001, gainVal), now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(g);
  g.connect(dest || sfxGain || ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export const SFX = {
  correct(combo) {
    if (!appCtx.state.policy.soundOn) return;
    const c = Math.max(1, combo || 1);
    const base = 440 + Math.min(c, 12) * 46;
    playTone(base, 0.11, 'triangle', 0.17, 0);
    playTone(base * 1.26, 0.16, 'sine', 0.18, 0.055);
    if (c >= 3) {
      playTone(base * 1.5, 0.18, 'triangle', 0.15, 0.105);
    }
    if (c >= 5) {
      playTone(145, 0.14, 'sine', 0.19, 0.02, 54);
      playTone(base * 2, 0.22, 'sine', 0.14, 0.145);
    }
    if (c >= 10) {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        playTone(f, 0.2, 'triangle', 0.13, 0.04 + idx * 0.045);
      });
    }
  },
  hit(intensity = 1) {
    if (!appCtx.state.policy.soundOn) return;
    const lv = Math.min(10, Math.max(1, intensity || 1));
    const gain = 0.15 + lv * 0.012;
    const dur = 0.13 + lv * 0.014;
    playTone(175 + lv * 8, dur, 'sawtooth', gain, 0, Math.max(38, 62 - lv * 2));
    if (lv >= 4) {
      playTone(115, dur + 0.06, 'sine', Math.min(0.26, gain + 0.04), 0.015, 36);
    }
    if (lv >= 7) {
      playTone(340, 0.12, 'square', 0.11, 0.02, 95);
    }
  },
  wrong() {
    if (!appCtx.state.policy.soundOn) return;
    // 柔和無羞辱感提示音（取代刺耳蜂鳴，避免孩童僵住）
    playTone(310, 0.14, 'sine', 0.12, 0, 240);
    playTone(230, 0.18, 'triangle', 0.10, 0.08, 185);
  },
  shield() {
    if (!appCtx.state.policy.soundOn) return;
    playTone(880, 0.15, 'sine', 0.18, 0, 1320);
    playTone(660, 0.22, 'triangle', 0.17, 0.08, 990);
  },
  crit() {
    if (!appCtx.state.policy.soundOn) return;
    // 閃電暴擊俐落閃刃音
    playTone(987.77, 0.09, 'triangle', 0.18, 0, 1975.5);
    playTone(1567.98, 0.14, 'sine', 0.16, 0.04, 2349.3);
    playNoise(0.10, 2800, 'highpass', 0.14, 0.01, 1200);
  },
  goldenHit() {
    if (!appCtx.state.policy.soundOn) return;
    // 黃金懸賞題 Jackpot 閃耀連音
    [880, 1174.66, 1396.91, 1760, 2349.32].forEach((f, i) => {
      playTone(f, 0.2, 'triangle', 0.16, i * 0.038);
    });
  },
  awakening() {
    if (!appCtx.state.policy.soundOn) return;
    // 30% 殘血「不屈覺醒」燃魂爆氣音
    playNoise(0.36, 420, 'bandpass', 0.22, 0, 2200);
    playTone(220, 0.35, 'sawtooth', 0.18, 0, 660);
    [523.25, 659.25, 987.77].forEach((f, i) => playTone(f, 0.24, 'triangle', 0.16, 0.10 + i * 0.05));
  },
  shieldClutch() {
    if (!appCtx.state.policy.soundOn) return;
    // 1 HP 真・爆盾滿氣無敵反殺奇蹟音
    playTone(1318.5, 0.16, 'sine', 0.22, 0, 2093);
    playNoise(0.28, 1800, 'highpass', 0.20, 0.03, 600);
    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
      playTone(f, 0.24, 'triangle', 0.17, 0.08 + i * 0.045);
    });
  },
  revenge() {
    if (!appCtx.state.policy.soundOn) return;
    // 宿敵復仇雪恥（+2 能量 / +80 血）爽快回血斬擊音
    [587.33, 880, 1174.66, 1567.98].forEach((f, i) => {
      playTone(f, 0.22, 'sine', 0.16, i * 0.045);
    });
  },
  superCast(heroId = 'blaze') {
    if (!appCtx.state.policy.soundOn) return;
    duckBgmForSuper(1480);
    // 必殺特寫瞬間「鏘——！」超燃動漫拔刀覺醒音 + 低頻能量聚爆
    playTone(987.77, 0.22, 'triangle', 0.34, 0, 1975.53);
    playTone(1479.98, 0.28, 'sine', 0.28, 0.03, 2637.02);
    playTone(110, 0.36, 'sine', 0.32, 0.02, 240);
    playNoise(0.26, 2200, 'highpass', 0.22, 0.01, 4800);

    if (heroId === 'blaze') {
      // 【爆炎連擊拳】烈焰咆哮氣爆 + 三連重拳轟炸
      playNoise(0.55, 360, 'bandpass', 0.34, 0.06, 1900);
      playTone(190, 0.34, 'sawtooth', 0.3, 0.06, 680);
      [0.74, 0.88, 1.02].forEach((t, i) => {
        playTone(175 - i * 22, 0.28, 'sawtooth', 0.34, t, 40);
        playNoise(0.24, 1000 - i * 180, 'lowpass', 0.32, t, 160);
      });
    } else if (heroId === 'frost') {
      // 【極冰千槍陣】極寒冰晶清脆琶音 + 冰風暴貫穿碎裂
      [1174.66, 1567.98, 2093.0, 2637.02, 3135.96].forEach((f, i) => {
        playTone(f, 0.36, 'sine', 0.24, 0.06 + i * 0.055);
        playTone(f * 1.5, 0.22, 'triangle', 0.14, 0.07 + i * 0.055);
      });
      playNoise(0.56, 3600, 'highpass', 0.28, 0.72, 950);
      playTone(220, 0.38, 'triangle', 0.3, 0.94, 65);
    } else if (heroId === 'volt') {
      // 【疾雷瞬斬】高壓電弧極速連斬 + 轟天雷鳴低音重擊
      [660, 1320, 880, 1760, 1175, 2349].forEach((f, i) => {
        playTone(f, 0.10, 'square', 0.22, 0.05 + i * 0.048, f * 0.65);
      });
      playNoise(0.36, 2600, 'bandpass', 0.32, 0.72, 480);
      playTone(155, 0.56, 'sawtooth', 0.35, 0.96, 32);
      playNoise(0.48, 460, 'lowpass', 0.36, 0.96, 85);
    } else if (heroId === 'sylvia') {
      // 【星辰萬箭雨】翡翠豎琴聖音 + 密集疾風破空箭雨
      [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
        playTone(f, 0.34, 'triangle', 0.24, 0.05 + i * 0.05);
      });
      [0.72, 0.82, 0.92, 1.02].forEach((t) => {
        playNoise(0.18, 2400, 'bandpass', 0.26, t, 680);
        playTone(1150, 0.14, 'sine', 0.18, t, 460);
      });
    } else if (heroId === 'titan') {
      // 【裂地重擊波】巨錘精鋼鳴響 + 地動山搖震地低頻重壓
      playTone(320, 0.38, 'triangle', 0.3, 0.06, 285);
      playTone(480, 0.32, 'square', 0.2, 0.06, 440);
      playTone(135, 0.62, 'sine', 0.4, 0.88, 26);
      playTone(98, 0.56, 'sawtooth', 0.34, 0.90, 30);
      playNoise(0.62, 260, 'lowpass', 0.38, 0.88, 60);
    } else if (heroId === 'zakk_mecha') {
      // 【終極機神殲滅砲】機甲目標鎖定三連嗶 + 電漿渦輪蓄能升頻 + 軌道超巨砲轟爆！
      [987.77, 1318.5, 1975.53].forEach((f, i) => {
        playTone(f, 0.09, 'square', 0.22, 0.03 + i * 0.055);
      });
      playTone(220, 0.46, 'sawtooth', 0.3, 0.24, 1320);
      playNoise(0.50, 800, 'bandpass', 0.32, 0.24, 3400);
      playTone(140, 0.66, 'sawtooth', 0.38, 0.82, 30);
      playTone(75, 0.62, 'sine', 0.4, 0.82, 24);
      playNoise(0.62, 1200, 'lowpass', 0.38, 0.82, 110);
    } else {
      // 【曙光星隕炮】宇宙星海和弦 + 流星呼嘯墜落 + 超新星大爆炸
      [523.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        playTone(f, 0.42, 'sine', 0.22, 0.05 + i * 0.045);
      });
      playTone(1580, 0.44, 'sine', 0.26, 0.56, 170);
      playNoise(0.52, 1600, 'bandpass', 0.3, 0.76, 130);
      playTone(145, 0.55, 'sawtooth', 0.34, 0.92, 38);
      playTone(1046.5, 0.42, 'triangle', 0.24, 0.96, 1567.98);
    }
  },
  healSuper() {
    if (!appCtx.state.policy.soundOn) return;
    duckBgmForSuper(1340);
    // 聖光豎琴 + 閃耀治癒鈴音（配合半版特寫與第二階段光柱）
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      playTone(f, 0.38, 'sine', 0.26, i * 0.065);
      playTone(f * 2, 0.24, 'triangle', 0.14, 0.72 + i * 0.05);
    });
    playTone(261.63, 0.52, 'sine', 0.22, 0.06, 523.25);
  },
  healCrit() {
    if (!appCtx.state.policy.soundOn) return;
    duckBgmForSuper(1480);
    // 10% 奇蹟回血暴擊（1.5x）雙八度聖光奇蹟和弦！
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
      playTone(f, 0.44, 'triangle', 0.28, i * 0.055);
      playTone(f * 1.5, 0.3, 'sine', 0.18, 0.72 + i * 0.05);
    });
    playTone(261.63, 0.58, 'sine', 0.26, 0.06, 523.25);
  },
  zakkBuff() {
    if (!appCtx.state.policy.soundOn) return;
    // Zakk 隱藏彩蛋覺醒皇家金色號角音效！
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      playTone(f, 0.22, 'triangle', 0.17, i * 0.05);
    });
    playTone(261.63, 0.45, 'sawtooth', 0.14, 0.12, 523.25);
  },
  ready() {
    if (!appCtx.state.policy.soundOn) return;
    // 開戰「READY」蓄力升頻號角＋破風氣流音效
    playNoise(0.24, 900, 'bandpass', 0.14, 0, 2200);
    [392.0, 523.25, 659.25].forEach((f, i) => {
      playTone(f, 0.22, 'triangle', 0.17, i * 0.065);
    });
    playTone(196.0, 0.34, 'sawtooth', 0.12, 0.04, 261.63);
  },
  go() {
    if (!appCtx.state.policy.soundOn) return;
    // 開戰「GO!!」格鬥擂台開鑼爆發和弦＋重低音衝擊！
    playTone(130.81, 0.42, 'sawtooth', 0.24, 0, 52);
    playNoise(0.28, 1600, 'lowpass', 0.22, 0, 240);
    [523.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
      playTone(f, 0.38, 'triangle', 0.19, i * 0.025);
    });
    playTone(1046.5, 0.22, 'square', 0.11, 0.03, 1318.5);
  },
  beep(high) {
    if (!appCtx.state.policy.soundOn) return;
    playTone(high ? 880 : 480, high ? 0.28 : 0.12, 'triangle', 0.18);
  },
  win() {
    if (!appCtx.state.policy.soundOn) return;
    [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.24, 'triangle', 0.18, i * 0.1));
  },
  uiPop() {
    if (!appCtx.state.policy.soundOn) return;
    playTone(620, 0.08, 'sine', 0.12, 0, 780);
  }
};

/* ---- Synthesized Battle BGM (Style 1: 132 BPM Anime Arcade / Style 2: 126 BPM Modern Cyber Electronic) ---- */
export const BGM = (() => {
  let timer = null;
  let running = false;
  let step = 0;
  let nextNoteTime = 0;
  let noiseBuf = null;

  // Style 1: Energetic 32-step anime/arcade arena groove (A minor -> F -> G -> E)
  const LEAD = [
    440, 0, 523.25, 0, 659.25, 0, 587.33, 523.25,
    440, 0, 392.00, 440, 523.25, 0, 0, 0,
    349.23, 0, 440, 0, 523.25, 0, 659.25, 587.33,
    523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 0
  ];
  const BASS = [
    110, 0, 110, 0, 110, 0, 130.81, 0,
    110, 0, 110, 0, 98.00, 0, 110, 0,
    87.31, 0, 87.31, 0, 87.31, 0, 98.00, 0,
    98.00, 0, 98.00, 0, 123.47, 0, 110, 0
  ];

  // Style 2: Sleek modern cyber-tactical electronic battle groove (D minor -> Bb -> C -> A, 126 BPM)
  const CYBER_BASS = [
    73.42, 0, 73.42, 73.42, 0, 73.42, 87.31, 0,
    73.42, 0, 73.42, 0, 65.41, 0, 73.42, 0,
    58.27, 0, 58.27, 58.27, 0, 58.27, 65.41, 0,
    65.41, 0, 65.41, 0, 55.00, 0, 65.41, 0
  ];
  const CYBER_ARP = [
    293.66, 349.23, 440.00, 587.33, 440.00, 349.23, 523.25, 440.00,
    293.66, 349.23, 440.00, 523.25, 440.00, 349.23, 329.63, 293.66,
    233.08, 293.66, 349.23, 466.16, 349.23, 293.66, 440.00, 349.23,
    261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 329.63, 261.63
  ];
  const CYBER_LEAD = [
    587.33, 0, 0, 523.25, 440.00, 0, 523.25, 0,
    587.33, 0, 659.25, 0, 587.33, 0, 0, 0,
    466.16, 0, 0, 440.00, 349.23, 0, 440.00, 0,
    523.25, 0, 587.33, 0, 659.25, 0, 587.33, 0
  ];

  function getNoiseBuffer(ctx) {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function scheduleCyberStep(s, t, dur) {
    const ctx = audioCtx;

    // 1. Deep punchy electronic sub-kick (4-on-the-floor + syncopation)
    if (s % 4 === 0 || s === 14 || s === 30) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.11);
      g.gain.setValueAtTime(s % 4 === 0 ? 0.44 : 0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(bgmGain);
      osc.start(t);
      osc.stop(t + 0.15);
    }

    // 2. Snappy cyber snare/clap on beats 2 & 4 (steps 4, 12, 20, 28)
    if (s % 8 === 4) {
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1850, t);
      bp.Q.setValueAtTime(1.1, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      src.connect(bp);
      bp.connect(g);
      g.connect(bgmGain);
      src.start(t);
      src.stop(t + 0.12);
    }

    // 3. Sleek 16th-note electronic hi-hat pulse
    if (s % 2 === 1 || s % 4 === 2) {
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(7200, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(s % 4 === 2 ? 0.11 : 0.055, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (s % 4 === 2 ? 0.055 : 0.025));
      src.connect(hp);
      hp.connect(g);
      g.connect(bgmGain);
      src.start(t);
      src.stop(t + 0.06);
    }

    // 4. Driving resonant sawtooth cyber bassline
    const bassF = CYBER_BASS[s];
    if (bassF) {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(bassF, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(520, t);
      flt.frequency.exponentialRampToValueAtTime(150, t + dur * 1.4);
      flt.Q.setValueAtTime(3.2, t);
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.5);
      osc.connect(flt);
      flt.connect(g);
      g.connect(bgmGain);
      osc.start(t);
      osc.stop(t + dur * 1.6);
    }

    // 5. Crisp plucky synth arpeggio (Arknights / Neon Tactical atmosphere)
    const arpF = CYBER_ARP[s];
    if (arpF) {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(arpF, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2400, t);
      flt.frequency.exponentialRampToValueAtTime(680, t + dur * 0.9);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.92);
      osc.connect(flt);
      flt.connect(g);
      g.connect(bgmGain);
      osc.start(t);
      osc.stop(t + dur);
    }

    // 6. Modern detuned supersaw cyber lead melody
    const leadF = CYBER_LEAD[s];
    if (leadF) {
      [-5, 5].forEach(detune => {
        const osc = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(leadF, t);
        osc.detune.setValueAtTime(detune, t);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(2200, t);
        flt.frequency.exponentialRampToValueAtTime(920, t + dur * 2.1);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.075, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur * 2.2);
        osc.connect(flt);
        flt.connect(g);
        g.connect(bgmGain);
        osc.start(t);
        osc.stop(t + dur * 2.3);
      });
    }
  }

  function scheduleStep(s, t, dur) {
    if (!audioCtx || !bgmGain) return;
    if (appCtx.state?.policy?.artStyle === 'style2') {
      scheduleCyberStep(s, t, dur);
      return;
    }
    const ctx = audioCtx;

    // Lead melody (warm filtered square/triangle blend)
    const leadF = LEAD[s];
    if (leadF) {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(leadF, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1700, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.7);
      osc.connect(flt);
      flt.connect(g);
      g.connect(bgmGain);
      osc.start(t);
      osc.stop(t + dur * 1.8);
    }

    // Bassline
    const bassF = BASS[s];
    if (bassF) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassF, t);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.75);
      osc.connect(g);
      g.connect(bgmGain);
      osc.start(t);
      osc.stop(t + dur * 1.85);
    }

    // Kick drum on 0, 4, 8, 12...
    if (s % 4 === 0) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.09);
      g.gain.setValueAtTime(0.38, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(bgmGain);
      osc.start(t);
      osc.stop(t + 0.11);
    }

    // Crisp off-beat hi-hat on 2, 6, 10, 14...
    if (s % 4 === 2) {
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(5500, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      src.connect(hp);
      hp.connect(g);
      g.connect(bgmGain);
      src.start(t);
      src.stop(t + 0.045);
    }
  }

  function tick() {
    if (!running || !appCtx.state.policy.bgmOn || !audioCtx) return;
    if (isAudioPausedState(audioCtx)) {
      audioCtx.resume().catch(() => {});
      return;
    }
    const bpm = appCtx.state?.policy?.artStyle === 'style2' ? 126 : 132;
    const stepDur = 60 / bpm / 4;
    const lookAhead = 0.14;
    if (nextNoteTime < audioCtx.currentTime - 0.2) {
      nextNoteTime = audioCtx.currentTime + 0.02;
    }
    while (nextNoteTime < audioCtx.currentTime + lookAhead) {
      scheduleStep(step, nextNoteTime, stepDur);
      nextNoteTime += stepDur;
      step = (step + 1) % LEAD.length;
    }
  }

  return {
    start() {
      if (!appCtx.state.policy.bgmOn) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      if (running) return;
      running = true;
      step = 0;
      nextNoteTime = ctx.currentTime + 0.04;
      if (bgmGain) bgmGain.gain.setTargetAtTime(0.24, ctx.currentTime, 0.05);
      clearInterval(timer);
      timer = setInterval(tick, 45);
    },
    stop() {
      running = false;
      clearInterval(timer);
      timer = null;
      clearTimeout(duckTimer);
      duckTimer = null;
    },
    previewChime() {
      const ctx = ensureAudio();
      if (!ctx) return;
      [440, 523.25, 659.25].forEach((f, i) => {
        playTone(f, 0.14, 'triangle', 0.14, i * 0.08, null, bgmGain);
      });
    }
  };
})();

export function speakWord(text) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    duckBgmForSpeech();
    window.speechSynthesis.cancel();
    const spoken = String(text).replace(/\s*\/\s*/g, ', ');
    const u = new SpeechSynthesisUtterance(spoken);
    u.lang = 'en-US';
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

export function speakZh(text) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    duckBgmForSpeech();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = 'zh-TW';
    u.rate = 0.94;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}
