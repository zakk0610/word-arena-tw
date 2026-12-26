import test from 'node:test';
import assert from 'node:assert/strict';

import { ctx as appCtx, allocateMatchId } from '../../js/state.js';
import { getHero } from '../../js/heroes.js';
import { applyDamage } from '../../js/battle-combat.js';
import { finishBattle } from '../../js/battle-hud.js';
import { clearAllBattleTimers } from '../../js/battle-timers.js';
import { showView, setLeaveBattleHandler } from '../../js/ui-core.js';
import {
  ensureAudio,
  unlockAudio,
  _flushRoomInitForTest,
  _resetAudioForTest,
  BGM,
  SFX,
  COMBO_PENTATONIC,
  duckBgmForSpeech,
  restoreBgmAfterSpeech,
  speakWord,
  cancelSpeech
} from '../../js/audio.js';

function createParam(initial = 0) {
  const ops = [];
  return {
    value: initial,
    ops,
    setValueAtTime(v, t) {
      this.value = v;
      ops.push(['set', v, t]);
    },
    linearRampToValueAtTime(v, t) {
      this.value = v;
      ops.push(['lin', v, t]);
    },
    exponentialRampToValueAtTime(v, t) {
      this.value = v;
      ops.push(['exp', v, t]);
    },
    setTargetAtTime(v, t, tc) {
      this.value = v;
      ops.push(['target', v, t, tc]);
    },
    cancelScheduledValues(t) {
      ops.push(['cancel', t]);
    }
  };
}

function makeFakeAudioContext(opts = {}) {
  const nodes = {
    gains: [],
    oscillators: [],
    filters: [],
    panners: [],
    compressors: [],
    convolvers: [],
    bufferSources: []
  };

  function baseNode(kind) {
    return {
      kind,
      connections: [],
      connect(dest) {
        this.connections.push(dest);
        return dest;
      }
    };
  }

  class FakeAudioContext {
    constructor() {
      this.state = 'running';
      this.currentTime = 1.0;
      this.sampleRate = 44100;
      this.destination = { kind: 'destination' };
    }
    resume() {
      this.state = 'running';
      return Promise.resolve();
    }
    createGain() {
      const n = { ...baseNode('gain'), gain: createParam(1) };
      nodes.gains.push(n);
      return n;
    }
    createBiquadFilter() {
      const n = {
        ...baseNode('filter'),
        type: 'lowpass',
        frequency: createParam(20000),
        Q: createParam(1)
      };
      nodes.filters.push(n);
      return n;
    }
    createOscillator() {
      const n = {
        ...baseNode('osc'),
        type: 'sine',
        frequency: createParam(440),
        detune: createParam(0),
        started: [],
        stopped: [],
        start(t) { this.started.push(t); },
        stop(t) { this.stopped.push(t); }
      };
      nodes.oscillators.push(n);
      return n;
    }
    createBuffer(channels, length, sampleRate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData(ch) { return data[ch]; }
      };
    }
    createBufferSource() {
      const n = {
        ...baseNode('bufsrc'),
        buffer: null,
        start() {},
        stop() {}
      };
      nodes.bufferSources.push(n);
      return n;
    }
  }

  if (opts.withCompressor !== false) {
    FakeAudioContext.prototype.createDynamicsCompressor = function () {
      const n = {
        ...baseNode('compressor'),
        threshold: createParam(-24),
        knee: createParam(30),
        ratio: createParam(12),
        attack: createParam(0.003),
        release: createParam(0.25)
      };
      nodes.compressors.push(n);
      return n;
    };
  }

  if (opts.withConvolver !== false) {
    FakeAudioContext.prototype.createConvolver = function () {
      const n = { ...baseNode('convolver'), buffer: null };
      nodes.convolvers.push(n);
      return n;
    };
  }

  if (opts.withPanner !== false) {
    FakeAudioContext.prototype.createStereoPanner = function () {
      const n = { ...baseNode('panner'), pan: createParam(0) };
      nodes.panners.push(n);
      return n;
    };
  }

  return { FakeAudioContext, nodes };
}

function withFakeAudio(opts, fn) {
  const prevWin = globalThis.window;
  const { FakeAudioContext, nodes } = makeFakeAudioContext(opts);
  const spoken = [];
  class FakeUtterance {
    constructor(text) {
      this.text = text;
      this.lang = '';
      this.rate = 1;
      this.onend = null;
      this.onerror = null;
    }
  }
  const prevUtt = globalThis.SpeechSynthesisUtterance;
  globalThis.SpeechSynthesisUtterance = FakeUtterance;
  globalThis.window = {
    AudioContext: FakeAudioContext,
    speechSynthesis: {
      speaking: false,
      pending: false,
      cancel() {},
      speak(u) { spoken.push(u); }
    }
  };
  const prevSound = appCtx.state.policy.soundOn;
  const prevBgm = appCtx.state.policy.bgmOn;
  const prevMode = appCtx.state.policy.playMode;
  const prevStyle = appCtx.state.policy.artStyle;
  const prevBattle = appCtx.battle;

  appCtx.state.policy.soundOn = true;
  appCtx.state.policy.bgmOn = true;
  appCtx.state.policy.playMode = 'ai';
  appCtx.state.policy.artStyle = 'style1';
  appCtx.battle = null;
  _resetAudioForTest();

  const restore = () => {
    cancelSpeech();
    _resetAudioForTest();
    appCtx.state.policy.soundOn = prevSound;
    appCtx.state.policy.bgmOn = prevBgm;
    appCtx.state.policy.playMode = prevMode;
    appCtx.state.policy.artStyle = prevStyle;
    appCtx.battle = prevBattle;
    globalThis.window = prevWin;
    globalThis.SpeechSynthesisUtterance = prevUtt;
  };

  try {
    const res = fn({ nodes, spoken });
    if (res && typeof res.then === 'function') {
      return res.finally(restore);
    }
    restore();
    return res;
  } catch (err) {
    restore();
    throw err;
  }
}

test('mixing bus: defers ConvolverNode init out of sync unlock path and routes BGM short room inside bgmGain', () => {
  withFakeAudio({}, ({ nodes }) => {
    const ctx = ensureAudio();
    assert.ok(ctx, 'AudioContext should initialize');
    assert.equal(nodes.compressors.length, 1, 'master compressor should be created');
    assert.equal(nodes.convolvers.length, 0, 'ConvolverNode FFT init must be deferred out of sync first-click unlock');

    _flushRoomInitForTest();
    assert.equal(nodes.convolvers.length, 2, 'BGM and SFX short room convolvers should attach asynchronously');

    const [bgmConv, sfxConv] = nodes.convolvers;
    const comp = nodes.compressors[0];
    // BGM convolver must feed into bgmGain (not directly into compressor), so BGM volume/duck/filter apply!
    assert.equal(bgmConv.connections.length, 1);
    assert.notEqual(bgmConv.connections[0], comp, 'BGM convolver must not bypass bgmGain/bgmDuck/bgmFilter');
    assert.equal(bgmConv.connections[0].kind, 'gain');
    // SFX convolver feeds into master compressor
    assert.equal(sfxConv.connections[0], comp);
    // Impulse response is stereo and ~0.28s smooth short room
    assert.equal(bgmConv.buffer.numberOfChannels, 2);
    assert.ok(bgmConv.buffer.length > 8000 && bgmConv.buffer.length < 20000);
  });
});

test('mixing bus: ConvolverNode setups are staged across separate tasks to avoid a single Long Task', async () => {
  await withFakeAudio({}, async ({ nodes }) => {
    ensureAudio();
    assert.equal(nodes.convolvers.length, 0);
    await new Promise(r => setTimeout(r, 90));
    assert.equal(nodes.convolvers.length, 1, 'only BGM room convolver is built in the first deferred task');
    await new Promise(r => setTimeout(r, 160));
    assert.equal(nodes.convolvers.length, 2, 'SFX room convolver follows in a later task');
  });
});

test('graceful fallback: works when browser AudioContext omits compressor/convolver/panner', () => {
  withFakeAudio({ withCompressor: false, withConvolver: false, withPanner: false }, ({ nodes }) => {
    ensureAudio();
    assert.equal(nodes.compressors.length, 0);
    assert.equal(nodes.convolvers.length, 0);
    assert.doesNotThrow(() => {
      SFX.correct(5, 1);
      SFX.hit(8, 2);
      SFX.shieldUp(1);
      SFX.block(2);
      SFX.shieldBreak(2);
      SFX.ko();
      SFX.win();
      SFX.lose();
      SFX.uiPop();
      BGM._scheduleStepForTest('2B', 0, 1.0, 0.1);
    });
    assert.ok(nodes.oscillators.length > 10);
  });
});

test('BGM 2B pitch fix: lead uses Fs5 (739.99 Hz) in E minor and never out-of-key F5 (698.46 Hz)', () => {
  const lead2B = BGM.PATTERNS['2B'].lead;
  assert.ok(lead2B.includes(739.99), '2B lead should contain Fs5 (739.99 Hz)');
  assert.ok(!lead2B.some(f => Math.abs(f - 698.46) < 0.5), '2B lead must not contain out-of-key F5 (698.46 Hz)');
});

test('BGM 128-step A/B section & high-combo layer schedule extra voices without error', () => {
  withFakeAudio({}, ({ nodes }) => {
    ensureAudio();
    // Section A step 0 on 1A
    BGM._scheduleStepForTest('1A', 0, 1.0, 0.11);
    const countA = nodes.oscillators.length;

    // Section B step 64 on 1A adds 5th harmony voice
    BGM._scheduleStepForTest('1A', 64, 2.0, 0.11);
    const countB = nodes.oscillators.length - countA;
    assert.ok(countB > countA, `Section B (${countB}) should layer extra harmony over Section A (${countA})`);

    // High combo (>= 5) unlocks extra sparkle voice on empty lead step 14 with bass (1A lead[14] === 0, bass[14] === A2)
    const beforeCombo = nodes.oscillators.length;
    BGM._scheduleStepForTest('1A', 14, 3.0, 0.11);
    const normalStepVoices = nodes.oscillators.length - beforeCombo;

    appCtx.battle = { active: true, ended: false, players: { 1: { hp: 1000, maxHp: 1000, combo: 6 }, 2: { hp: 1000, maxHp: 1000, combo: 0 } } };
    const beforeHot = nodes.oscillators.length;
    BGM._scheduleStepForTest('1A', 14, 4.0, 0.11);
    const hotStepVoices = nodes.oscillators.length - beforeHot;
    assert.ok(hotStepVoices > normalStepVoices, `High-combo step (${hotStepVoices}) must add sparkle voice over normal (${normalStepVoices})`);

    // 1C (C major) step 14 has bass B2 (123.47 Hz) & empty lead: sparkle must be in-key B4 (493.88 Hz), never out-of-key F#4 (~370.4 Hz)
    const before1C = nodes.oscillators.length;
    BGM._scheduleStepForTest('1C', 14, 5.0, 0.11);
    const freqs1C = nodes.oscillators.slice(before1C).map(o => o.frequency.ops[0][1]);
    assert.ok(freqs1C.some(f => Math.abs(f - 493.88) < 0.1), '1C high-combo sparkle on B2 should be in-key B4 (493.88 Hz)');
    assert.ok(!freqs1C.some(f => Math.abs(f - 370.41) < 1.0), '1C high-combo sparkle must never emit out-of-key F#4');
  });
});

test('SFX.correct climbs Major Pentatonic scale cleanly with soft attack envelope', () => {
  withFakeAudio({}, ({ nodes }) => {
    ensureAudio();
    const firstFreqs = [];
    for (let c = 1; c <= 6; c++) {
      const startIdx = nodes.oscillators.length;
      SFX.correct(c, 1);
      const firstOsc = nodes.oscillators[startIdx];
      firstFreqs.push(firstOsc.frequency.ops[0][1]);
      // Verify anti-click linear ramp attack on its gain node
      const gainNode = firstOsc.connections[0];
      assert.equal(gainNode.gain.ops[0][0], 'set');
      assert.ok(gainNode.gain.ops[0][1] <= 0.001, 'starts near zero to prevent pop');
      assert.equal(gainNode.gain.ops[1][0], 'lin', 'uses linear attack ramp');
    }
    assert.deepEqual(firstFreqs, COMBO_PENTATONIC.slice(0, 6));
  });
});

test('PvP dual mode pans P1 left and P2 right; AI mode stays centered', () => {
  withFakeAudio({}, ({ nodes }) => {
    ensureAudio();
    appCtx.state.policy.playMode = 'ai';
    SFX.hit(3, 1);
    assert.equal(nodes.panners.length, 0, 'AI mode SFX should stay centered');

    appCtx.state.policy.playMode = 'dual';
    SFX.hit(3, 1);
    assert.ok(nodes.panners.some(p => p.pan.value < 0), 'P1 dual SFX should pan left');
    const prevCount = nodes.panners.length;
    SFX.hit(3, 2);
    assert.ok(nodes.panners.slice(prevCount).some(p => p.pan.value > 0), 'P2 dual SFX should pan right');
  });
});

test('SFX split & finish cues: shieldUp/block/shieldBreak/ko/win/lose all synthesize cleanly', () => {
  withFakeAudio({}, ({ nodes }) => {
    ensureAudio();
    for (const fn of [
      () => SFX.shield(1),
      () => SFX.shieldUp(1),
      () => SFX.block(2),
      () => SFX.shieldBreak(2),
      () => SFX.ko(),
      () => SFX.win(),
      () => SFX.lose()
    ]) {
      const before = nodes.oscillators.length + nodes.bufferSources.length;
      fn();
      const after = nodes.oscillators.length + nodes.bufferSources.length;
      assert.ok(after > before, 'SFX call should schedule audio nodes');
    }
  });
});

test('TTS ducking restores BGM immediately on utterance onend', async () => {
  await withFakeAudio({}, async ({ nodes, spoken }) => {
    ensureAudio();
    // bgmDuckGain is index 1 (0: masterGain, 1: bgmDuckGain, 2: bgmGain, 3: bgmSidechainGain, 4: sfxGain)
    const bgmDuckGain = nodes.gains[1];
    speakWord('adventure', { coalesceMs: 0 });
    await new Promise(r => setTimeout(r, 20));
    assert.equal(spoken.length, 1, 'TTS utterance should have been queued');
    assert.ok(bgmDuckGain.gain.value < 0.6, 'BGM should duck while speaking');
    spoken[0].onend();
    assert.equal(bgmDuckGain.gain.value, 1.0, 'BGM should restore immediately on utterance end');

    // Direct duck/restore helpers remain compatible
    duckBgmForSpeech(1000);
    assert.ok(bgmDuckGain.gain.value < 0.6);
    restoreBgmAfterSpeech();
    assert.equal(bgmDuckGain.gain.value, 1.0);
  });
});

test('BGM.previewChime restores bgmGain after BGM.stop so lobby toggle preview stays audible', () => {
  withFakeAudio({}, ({ nodes }) => {
    ensureAudio();
    const bgmGain = nodes.gains[2];
    BGM.stop();
    assert.equal(bgmGain.gain.value, 0, 'BGM.stop fades bgmGain to 0');
    BGM.previewChime();
    assert.ok(bgmGain.gain.value > 0.2, 'previewChime restores bgmGain so chime is audible');
  });
});

function withMinimalBattleDom(fn) {
  const prevDoc = globalThis.document;
  const prevLs = globalThis.localStorage;
  globalThis.document = {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    activeElement: null
  };
  globalThis.localStorage = {
    getItem: () => null,
    setItem() {},
    removeItem() {}
  };
  const restore = () => {
    clearAllBattleTimers(appCtx.battle);
    appCtx.battle = null;
    globalThis.document = prevDoc;
    globalThis.localStorage = prevLs;
  };
  try {
    const res = fn();
    if (res && typeof res.then === 'function') return res.finally(restore);
    restore();
    return res;
  } catch (err) {
    restore();
    throw err;
  }
}

test('battle integration: applyDamage routes invuln/mirror chip to SFX.block and shield shatters to SFX.shieldBreak', () => {
  withFakeAudio({}, () => {
    withMinimalBattleDom(() => {
      const calls = [];
      const origBlock = SFX.block;
      const origBreak = SFX.shieldBreak;
      SFX.block = (side) => calls.push(['block', side]);
      SFX.shieldBreak = (side) => calls.push(['shieldBreak', side]);
      try {
        const p1 = { side: 1, hp: 1000, maxHp: 1000, shield: true, invulnUntil: performance.now() + 5000, stats: { def: 0 }, hero: getHero('blaze') };
        const p2 = { side: 2, hp: 1000, maxHp: 1000, shield: true, invulnUntil: 0, stats: { def: 0 }, hero: getHero('frost') };
        appCtx.battle = {
          matchId: allocateMatchId(),
          active: true,
          ended: false,
          artStyle: 'style1',
          players: { 1: p1, 2: p2 },
          solo: { isEndless: true, isDrill: false, phantomShield: true, mirrorBarrierHp: 200, currentFloorCfg: {} }
        };

        // Invuln target -> SFX.block
        applyDamage(p1, 120, false, 1);
        assert.deepEqual(calls[0], ['block', 1]);

        // Mirror barrier absorbs partial hit -> phantomShield breaks + mirrorBarrier chips
        applyDamage(p2, 100, false, 1);
        assert.ok(calls.some(([k, s]) => k === 'shieldBreak' && s === 2), 'phantomShield shatter triggers SFX.shieldBreak');
        assert.ok(calls.some(([k, s]) => k === 'block' && s === 2), 'mirrorBarrier chip triggers SFX.block');

        // Mirror barrier shatters on lethal barrier hit -> SFX.shieldBreak
        const beforeShatter = calls.length;
        applyDamage(p2, 300, false, 2);
        assert.ok(calls.slice(beforeShatter).some(([k, s]) => k === 'shieldBreak' && s === 2), 'mirrorBarrier shatter triggers SFX.shieldBreak');
      } finally {
        SFX.block = origBlock;
        SFX.shieldBreak = origBreak;
      }
    });
  });
});

test('battle integration: finishBattle triggers SFX.ko + SFX.lose on AI loss, and SFX.ko + SFX.win on PvP or P1 win', () => {
  withFakeAudio({}, () => {
    withMinimalBattleDom(() => {
      const scheduled = [];
      const origSetTimeout = globalThis.setTimeout;
      const origClearTimeout = globalThis.clearTimeout;
      const origKo = SFX.ko;
      const origWin = SFX.win;
      const origLose = SFX.lose;
      const events = [];

      globalThis.setTimeout = (fn, ms) => {
        const entry = { fn, ms, cleared: false };
        scheduled.push(entry);
        return entry;
      };
      globalThis.clearTimeout = (entry) => {
        if (entry && typeof entry === 'object') entry.cleared = true;
      };
      SFX.ko = () => events.push('ko');
      SFX.win = () => events.push('win');
      SFX.lose = () => events.push('lose');

      const makeBattle = (playMode) => {
        appCtx.state.policy.playMode = playMode;
        const makeP = (side, heroId) => ({
          side,
          name: `P${side}`,
          hero: getHero(heroId),
          hp: 1000,
          maxHp: 1000,
          correct: 5,
          wrong: 1,
          maxCombo: 3,
          supersUsed: 0,
          healsUsed: 0,
          wrongList: [],
          answers: []
        });
        return {
          matchId: allocateMatchId(),
          active: true,
          ended: false,
          paused: false,
          artStyle: 'style1',
          startTime: performance.now() - 5000,
          players: { 1: makeP(1, 'blaze'), 2: makeP(2, 'frost') },
          solo: null
        };
      };

      const flushResultSfx = () => {
        for (const e of scheduled.splice(0)) {
          if (!e.cleared && e.ms === 340) e.fn();
        }
      };

      try {
        // 1. AI mode P2 wins (human loss) -> ko + lose
        appCtx.battle = makeBattle('ai');
        finishBattle(2);
        flushResultSfx();
        assert.deepEqual(events.splice(0), ['ko', 'lose']);

        // 2. AI mode P1 wins -> ko + win
        appCtx.battle = makeBattle('ai');
        finishBattle(1);
        flushResultSfx();
        assert.deepEqual(events.splice(0), ['ko', 'win']);

        // 3. Dual PvP P2 wins -> ko + win (celebrate human winner!)
        appCtx.battle = makeBattle('dual');
        finishBattle(2);
        flushResultSfx();
        assert.deepEqual(events.splice(0), ['ko', 'win']);
      } finally {
        globalThis.setTimeout = origSetTimeout;
        globalThis.clearTimeout = origClearTimeout;
        SFX.ko = origKo;
        SFX.win = origWin;
        SFX.lose = origLose;
      }
    });
  });
});

test('Lobby BGM tracks L1 (Style 1) and L2 (Style 2) have valid 64-step patterns and synthesize A/B sections cleanly', () => {
  assert.equal(BGM.TRACK_BPM['L1'], 112);
  assert.equal(BGM.TRACK_BPM['L2'], 106);

  for (const id of ['L1', 'L2']) {
    const p = BGM.PATTERNS[id];
    assert.ok(p, `Pattern ${id} must exist`);
    assert.equal(p.lead.length, 64, `${id} lead must have 64 steps`);
    assert.equal(p.bass.length, 64, `${id} bass must have 64 steps`);
    assert.ok(p.lead.every(v => typeof v === 'number' && v >= 0), `${id} lead values must be non-negative numbers`);
    assert.ok(p.bass.every(v => typeof v === 'number' && v >= 0), `${id} bass values must be non-negative numbers`);
    const extra = p.pad || p.arp;
    assert.ok(extra && extra.length === 64, `${id} accompaniment layer must have 64 steps`);
  }

  withFakeAudio({}, ({ nodes }) => {
    ensureAudio();
    const beforeL1A = nodes.oscillators.length;
    BGM._scheduleStepForTest('L1', 0, 1.0, 0.13);
    assert.ok(nodes.oscillators.length > beforeL1A, 'L1 Section A should schedule oscillators');

    const beforeL1B = nodes.oscillators.length;
    BGM._scheduleStepForTest('L1', 64, 2.0, 0.13);
    assert.ok(nodes.oscillators.length > beforeL1B, 'L1 Section B should schedule oscillators');

    const beforeL2A = nodes.oscillators.length;
    BGM._scheduleStepForTest('L2', 0, 3.0, 0.14);
    assert.ok(nodes.oscillators.length > beforeL2A, 'L2 Section A should schedule oscillators');

    const beforeL2B = nodes.oscillators.length;
    BGM._scheduleStepForTest('L2', 64, 4.0, 0.14);
    assert.ok(nodes.oscillators.length > beforeL2B, 'L2 Section B should schedule oscillators');
  });
});

test('BGM.startLobby defers AudioContext creation until user gesture and starts L1/L2 on unlockAudio', () => {
  withFakeAudio({}, ({ nodes }) => {
    appCtx.state.policy.artStyle = 'style1';
    const startedImmediate = BGM.startLobby();
    assert.equal(startedImmediate, false, 'startLobby before first gesture must defer');
    assert.equal(nodes.gains.length, 0, 'AudioContext must not be instantiated before user gesture');
    assert.equal(BGM.isRunning(), false);

    // Suppressed unlock (e.g., clicking mute/teacher/quick-start) must not auto-start lobby BGM
    unlockAudio({ startPendingBgm: false });
    assert.equal(BGM.isRunning(), false, 'unlockAudio with startPendingBgm:false keeps lobby armed without playing');

    // Normal user gesture unlock starts lobby BGM immediately
    unlockAudio();
    assert.equal(BGM.isRunning(), true, 'unlockAudio must start armed lobby BGM');
    assert.equal(BGM.getMode(), 'lobby');
    assert.equal(BGM.getActiveTrackId(), 'L1');

    // Switching artStyle to style2 maps active lobby track to L2
    appCtx.state.policy.artStyle = 'style2';
    assert.equal(BGM.getActiveTrackId(), 'L2');

    BGM.stop();
    assert.equal(BGM.isRunning(), false);
  });
});

test('BGM.startLobby starts automatically after async Safari/iPadOS AudioContext.resume resolves', async () => {
  await withFakeAudio({}, async () => {
    const OrigCtx = globalThis.window.AudioContext;
    let resolveResume = null;
    class SuspendedAudioContext extends OrigCtx {
      constructor() {
        super();
        this.state = 'suspended';
      }
      resume() {
        return new Promise(r => {
          resolveResume = () => {
            this.state = 'running';
            r();
          };
        });
      }
    }
    globalThis.window.AudioContext = SuspendedAudioContext;

    appCtx.state.policy.artStyle = 'style2';
    assert.equal(BGM.startLobby(), false);
    unlockAudio();
    assert.equal(BGM.isRunning(), false, 'must wait until suspended AudioContext resolves resume()');

    resolveResume();
    await new Promise(r => setTimeout(r, 10));
    assert.equal(BGM.isRunning(), true, 'lobby BGM should start once resume() resolves');
    assert.equal(BGM.getMode(), 'lobby');
    assert.equal(BGM.getActiveTrackId(), 'L2');
    BGM.stop();
  });
});

test('BGM.previewTrack auditions chosen battle track and reverts to lobby BGM after timeout or auto selection', async () => {
  await withFakeAudio({}, async () => {
    ensureAudio();
    appCtx.state.policy.artStyle = 'style1';
    BGM.startLobby({ deferIfLocked: false });
    assert.equal(BGM.getMode(), 'lobby');
    assert.equal(BGM.getActiveTrackId(), 'L1');

    BGM.previewTrack('1A', 35);
    assert.equal(BGM.isRunning(), true);
    assert.equal(BGM.getMode(), 'preview');
    assert.equal(BGM.getActiveTrackId(), '1A');

    await new Promise(r => setTimeout(r, 60));
    assert.equal(BGM.isRunning(), true, 'BGM should keep running after preview reverts');
    assert.equal(BGM.getMode(), 'lobby', 'previewTrack must revert to lobby mode after duration');
    assert.equal(BGM.getActiveTrackId(), 'L1');

    // Selecting 'auto' immediately returns to lobby BGM
    BGM.previewTrack('2B', 5000);
    assert.equal(BGM.getMode(), 'preview');
    assert.equal(BGM.getActiveTrackId(), '2B');
    BGM.previewTrack('auto');
    assert.equal(BGM.getMode(), 'lobby');
    assert.equal(BGM.getActiveTrackId(), 'L1');

    // BGM.stop() cancels pending preview timer so music never resurrects
    BGM.previewTrack('1C', 30);
    BGM.stop();
    await new Promise(r => setTimeout(r, 60));
    assert.equal(BGM.isRunning(), false, 'BGM.stop must cancel preview auto-revert timer');
  });
});

test('showView manages lobby BGM across home/setup/teacher/battle without restarting on home <-> setup', () => {
  withFakeAudio({}, () => {
    const prevDoc = globalThis.document;
    const prevLs = globalThis.localStorage;
    const makeClassList = (initial = []) => {
      const set = new Set(initial);
      return {
        add: (...c) => c.forEach(x => set.add(x)),
        remove: (...c) => c.forEach(x => set.delete(x)),
        toggle: (x, force) => {
          const on = force === undefined ? !set.has(x) : !!force;
          if (on) set.add(x);
          else set.delete(x);
          return on;
        },
        contains: (x) => set.has(x)
      };
    };
    const makeEl = (initialClasses = []) => ({
      classList: makeClassList(initialClasses),
      style: { setProperty() {} },
      dataset: {},
      value: '',
      textContent: '',
      innerHTML: '',
      children: [],
      appendChild(c) { this.children.push(c); return c; },
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener() {}
    });
    const views = {
      'view-home': makeEl([]),
      'view-setup': makeEl(['hidden']),
      'view-teacher': makeEl(['hidden']),
      'view-battle': makeEl(['hidden'])
    };
    const stubCache = new Map();
    globalThis.document = {
      body: makeEl([]),
      createElement: () => makeEl([]),
      getElementById: (id) => {
        if (views[id]) return views[id];
        if (!stubCache.has(id)) stubCache.set(id, makeEl([]));
        return stubCache.get(id);
      },
      querySelector: () => null,
      querySelectorAll: () => []
    };
    globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

    let leaveCalls = 0;
    setLeaveBattleHandler(() => {
      leaveCalls++;
      BGM.stop();
    });

    try {
      ensureAudio();
      appCtx.state.policy.bgmOn = true;
      appCtx.state.policy.artStyle = 'style1';

      showView('home');
      assert.equal(BGM.isRunning(), true, 'home view starts lobby BGM when unlocked');
      assert.equal(BGM.getMode(), 'lobby');
      assert.equal(leaveCalls, 0);

      // Home -> Setup must NOT tear down or restart lobby BGM
      showView('setup');
      assert.equal(BGM.isRunning(), true, 'setup view keeps lobby BGM running');
      assert.equal(BGM.getMode(), 'lobby');
      assert.equal(leaveCalls, 0, 'home -> setup should not invoke leaveBattleHandler');

      // Setup -> Teacher stays silent
      showView('teacher');
      assert.equal(BGM.isRunning(), false, 'teacher view must stop BGM');

      // Teacher -> Setup resumes lobby BGM
      showView('setup');
      assert.equal(BGM.isRunning(), true, 'leaving teacher back to setup resumes lobby BGM');
      assert.equal(BGM.getMode(), 'lobby');

      // Leaving Battle -> Home cleans up battle and starts lobby BGM
      views['view-battle'].classList.remove('hidden');
      views['view-setup'].classList.add('hidden');
      BGM.start('battle');
      assert.equal(BGM.getMode(), 'battle');
      showView('home');
      assert.equal(leaveCalls, 1, 'leaving battle must invoke leaveBattleHandler');
      assert.equal(BGM.isRunning(), true, 'returning from battle to home starts lobby BGM');
      assert.equal(BGM.getMode(), 'lobby');
    } finally {
      setLeaveBattleHandler(null);
      BGM.stop();
      globalThis.document = prevDoc;
      globalThis.localStorage = prevLs;
    }
  });
});

