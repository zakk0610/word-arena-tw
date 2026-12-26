/* ================= CANVAS VFX ENGINE (SHONEN MANGA EDITION) ================= */
import { ctx as appCtx, MAX_CLONE_SLOTS, CLONE_FX_COUNT, CLONE_GHOST_IDS, getEffectiveEndlessAuraTier } from './state.js';

const $ = (id) => document.getElementById(id);

export const MAX_VFX_PARTICLES = 84;
export const MAX_VFX_EFFECTS = 48;
export const vfxEffects = [];
export const vfxParticles = [];
export const vfxBeams = [];
export const vfxFloats = [];
let vfxRaf = null;

function enforceVfxCaps() {
  let seenFlash = false;
  let seenSpeed = false;
  for (let i = vfxEffects.length - 1; i >= 0; i--) {
    const t = vfxEffects[i].type;
    if (t === 'screenFlash') {
      if (seenFlash) vfxEffects.splice(i, 1);
      else seenFlash = true;
    } else if (t === 'speedLines') {
      if (seenSpeed) vfxEffects.splice(i, 1);
      else seenSpeed = true;
    }
  }
  if (vfxEffects.length > MAX_VFX_EFFECTS) {
    vfxEffects.splice(0, vfxEffects.length - MAX_VFX_EFFECTS);
  }
  if (vfxParticles.length > MAX_VFX_PARTICLES) {
    vfxParticles.splice(0, vfxParticles.length - MAX_VFX_PARTICLES);
  }
}

export function clearVfx() {
  vfxEffects.length = 0;
  vfxParticles.length = 0;
  vfxBeams.length = 0;
  vfxFloats.length = 0;
  cloneSlotAnchors = {};
  cloneSlotAnchorsCount = 0;
  const canvas = $('vfx-canvas');
  if (canvas && canvas.getContext) {
    const ctx2d = canvas.getContext('2d');
    if (ctx2d) ctx2d.clearRect(0, 0, canvas.width, canvas.height);
  }
}

export function stopVfxLoop() {
  if (vfxRaf !== null) {
    cancelAnimationFrame(vfxRaf);
    vfxRaf = null;
  }
  clearVfx();
}

export function isVfxRunning() {
  return vfxRaf !== null;
}

/* ================= CANVAS VFX ENGINE (SHONEN MANGA EDITION) ================= */
export const MAX_VFX_CANVAS_W = 960;

const CLONE_FALLBACK_X = {
  2: [0.72, 0.83],
  3: [0.62, 0.73, 0.84],
  4: [0.57, 0.66, 0.75, 0.84],
  5: [0.53, 0.61, 0.69, 0.77, 0.85]
};

let cloneSlotAnchors = {};
let cloneSlotAnchorsCount = 0;

function getFallbackCloneAnchor(slot, count = 2) {
  const n = Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(count) || 2)));
  const row = CLONE_FALLBACK_X[n] || CLONE_FALLBACK_X[2];
  const idx = Math.max(0, Math.min(row.length - 1, Math.floor(Number(slot) || 0)));
  return { xFrac: row[idx], yFrac: 0.64 };
}

function resolveElementCloneSlot(el) {
  const ds = Number.parseInt(el?.dataset?.cloneSlot, 10);
  if (Number.isInteger(ds) && ds >= 0 && ds < MAX_CLONE_SLOTS) return ds;
  if (!el?.classList) return -1;
  for (let s = 0; s < MAX_CLONE_SLOTS; s++) {
    if (el.classList.contains(`clone-slot-${s}`)) return s;
  }
  if (el.classList.contains('clone-slot-left')) return 0;
  if (el.classList.contains('clone-slot-right')) return 1;
  return -1;
}

export function updateCloneSlotAnchors() {
  cloneSlotAnchors = {};
  cloneSlotAnchorsCount = 0;
  const stage = $('arena-stage');
  if (!stage || typeof stage.getBoundingClientRect !== 'function') return;
  const sRect = stage.getBoundingClientRect();
  if (!sRect || sRect.width <= 0 || sRect.height <= 0 || !Number.isFinite(sRect.left) || !Number.isFinite(sRect.top)) return;
  const measureEl = (el) => {
    if (!el || el.classList?.contains?.('hidden') || typeof el.getBoundingClientRect !== 'function') return null;
    const r = el.getBoundingClientRect();
    if (!r || r.width <= 0 || r.height <= 0 || !Number.isFinite(r.left) || !Number.isFinite(r.top)) return null;
    return {
      xFrac: Math.max(0.1, Math.min(0.95, (r.left + r.width * 0.5 - sRect.left) / sRect.width)),
      yFrac: Math.max(0.15, Math.min(0.92, (r.top + r.height * 0.54 - sRect.top) / sRect.height))
    };
  };
  let measured = 0;
  for (const id of ['fighter-p2', ...CLONE_GHOST_IDS]) {
    const el = $(id);
    if (!el || !el.classList) continue;
    const slot = resolveElementCloneSlot(el);
    if (slot < 0) continue;
    const pt = measureEl(el);
    if (pt) {
      cloneSlotAnchors[slot] = pt;
      measured++;
    }
  }
  if (measured > 0) {
    cloneSlotAnchorsCount = measured;
  }
}

export function resizeVfxCanvas() {
  const canvas = $('vfx-canvas');
  const stage = $('arena-stage');
  if (!canvas || !stage) return;
  const rect = stage.getBoundingClientRect();
  const stageW = Math.max(300, Math.floor(rect.width));
  const stageH = Math.max(180, Math.floor(rect.height));
  const scale = stageW > MAX_VFX_CANVAS_W ? (MAX_VFX_CANVAS_W / stageW) : 1;
  canvas.width = Math.max(300, Math.round(stageW * scale));
  canvas.height = Math.max(180, Math.round(stageH * scale));
  updateCloneSlotAnchors();
}

export function getFighterAnchor(side) {
  const canvas = $('vfx-canvas');
  const w = canvas && canvas.width ? canvas.width : 900;
  const h = canvas && canvas.height ? canvas.height : 320;
  const x = side === 1 ? w * 0.2 : w * 0.8;
  const y = h * 0.64;
  return { x, y };
}

export function getCloneSlotAnchor(slot) {
  const canvas = $('vfx-canvas');
  const w = canvas && canvas.width ? canvas.width : 900;
  const h = canvas && canvas.height ? canvas.height : 320;
  const activeCount = Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(appCtx.battle?.solo?.clone?.count) || 2)));
  const safeSlot = Math.max(0, Math.min(MAX_CLONE_SLOTS - 1, Math.floor(Number(slot) || 0)));
  const cached = cloneSlotAnchorsCount === activeCount ? cloneSlotAnchors[safeSlot] : null;
  const frac = cached || getFallbackCloneAnchor(safeSlot, activeCount);
  return { x: w * frac.xFrac, y: h * frac.yFrac };
}

export function spawnClonePopVfx(slot) {
  const pt = getCloneSlotAnchor(slot);
  vfxEffects.push({
    type: 'shockring',
    x: pt.x,
    y: pt.y - 10,
    maxR: 78,
    lineW: 4.5,
    color: '#e0f2fe',
    life: 1.0,
    decay: 0.065
  });
  for (let i = 0; i < 14 && vfxParticles.length < MAX_VFX_PARTICLES; i++) {
    const angle = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const speed = 2.0 + Math.random() * 4.2;
    vfxParticles.push({
      x: pt.x + (Math.random() - 0.5) * 20,
      y: pt.y - 12 + (Math.random() - 0.5) * 26,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      r: 6.5 + Math.random() * 6,
      color: i % 3 === 0 ? '#bae6fd' : '#f8fafc',
      shape: 'circle',
      gravity: -0.03,
      life: 0.82
    });
  }
  enforceVfxCaps();
}

export function spawnHurtVfx(targetSide, isSuper = false, combo = 1) {
  const pt = getFighterAnchor(targetSide);
  const c = Math.max(1, combo || 1);
  const tierBoost = isSuper ? 1.85 : (1 + Math.min(c - 1, 9) * 0.12);
  // 漫畫放射狀星芒打擊光環
  vfxEffects.push({
    type: 'starburst',
    x: pt.x,
    y: pt.y - 10,
    maxR: Math.round((isSuper ? 108 : 54) * tierBoost),
    spikes: isSuper ? 14 : Math.min(16, 8 + Math.floor(c / 2) * 2),
    color: (isSuper || c >= 6) ? '#fef08a' : '#ffffff',
    edge: (isSuper || c >= 10) ? '#ef4444' : (c >= 4 ? '#f59e0b' : '#fb923c'),
    rot: Math.random() * Math.PI,
    life: 1.0,
    decay: isSuper ? 0.045 : Math.max(0.055, 0.08 - Math.min(c, 10) * 0.0025)
  });
  // 擴散衝擊震波環
  vfxEffects.push({
    type: 'shockring',
    x: pt.x,
    y: pt.y - 8,
    maxR: Math.round((isSuper ? 124 : 62) * tierBoost),
    color: (isSuper || c >= 4) ? '#fde047' : '#ffffff',
    lineW: isSuper ? 8 : Math.min(9, 3.5 + c * 0.55),
    life: 1.0,
    decay: isSuper ? 0.048 : Math.max(0.055, 0.078 - Math.min(c, 10) * 0.002)
  });
  // 高連擊追加第二圈破界震波與交叉斬擊！
  if (!isSuper && c >= 6) {
    vfxEffects.push({
      type: 'crossSlash',
      x: pt.x,
      y: pt.y - 10,
      size: c >= 10 ? 96 : 68,
      color: c >= 10 ? '#fef08a' : '#ffffff',
      edge: c >= 10 ? '#ec4899' : '#f97316',
      life: 0.95,
      decay: 0.052
    });
  }
  if (!isSuper && c >= 10) {
    vfxEffects.push({
      type: 'shockring',
      x: pt.x,
      y: pt.y - 8,
      maxR: 156,
      color: '#f472b6',
      lineW: 7,
      life: 1.0,
      decay: 0.052
    });
  }
  // 速度感飛散火花（隨連擊遞增數量、速度與星形粒子）
  const sparks = isSuper ? 30 : Math.min(28, 10 + c * 2);
  for (let i = 0; i < sparks; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (isSuper ? 6.8 : (3.6 + Math.min(c, 10) * 0.36)) * (0.45 + Math.random());
    vfxParticles.push({
      x: pt.x + (Math.random() - 0.5) * 20,
      y: pt.y - 10 + (Math.random() - 0.5) * 24,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      r: (isSuper ? 5.5 : (3.2 + Math.min(c, 10) * 0.25)) + Math.random() * 3.5,
      color: (c >= 10 && i % 4 === 0) ? '#f472b6' : (i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#fef08a' : '#f97316')),
      shape: (c >= 6 && i % 4 === 0) ? 'star5' : ((c >= 3 && i % 3 === 0) ? 'cross' : 'streak'),
      gravity: 0.14,
      life: 1.0 + Math.min(c, 10) * 0.02
    });
  }
  enforceVfxCaps();
}

export function spawnAttackVfx(fromSide, color, accent, isSuper, heroVfxType = null, combo = 1, superTier = 0, ultEvoTier = 0) {
  const b = appCtx.battle;
  const activeClone = (
    !isSuper && b && !b.ended && b.solo?.isEndless && !b.solo.isDrill
    && b.solo.clone?.active && !b.solo.clone.decoyCleared
  ) ? b.solo.clone : null;
  const cloneCount = activeClone
    ? Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(activeClone.count) || 2)))
    : 1;
  const start = (fromSide === 2 && activeClone)
    ? getCloneSlotAnchor(Math.floor(Math.random() * cloneCount))
    : getFighterAnchor(fromSide);
  const targetSide = fromSide === 1 ? 2 : 1;
  const end = (targetSide === 2 && activeClone)
    ? getCloneSlotAnchor(activeClone.targetSlot)
    : getFighterAnchor(targetSide);
  const dir = end.x >= start.x ? 1 : -1;
  const vfxType = heroVfxType || (b && b.players && b.players[fromSide] && b.players[fromSide].hero ? b.players[fromSide].hero.vfx : 'fire');
  const tier = isSuper ? Math.max(0, Math.min(3, Math.floor(superTier || 0))) : 0;
  const evoTier = isSuper ? Math.max(0, Math.min(3, Math.floor(ultEvoTier || 0))) : 0;

  // ===== 一般普攻：6 英雄專屬超帥元素招式 + 連擊次數不斷升級！ =====
  if (!isSuper) {
    const c = Math.max(1, combo || 1);
    const scale = 1 + Math.min(c - 1, 10) * 0.11;
    const beamColor = c >= 10 ? '#facc15' : color;
    const beamAccent = c >= 6 ? '#ffffff' : accent;

    // 英雄專屬普攻視覺演出（告別單調直線！）
    if (vfxType === 'fire') {
      // 【焰拳赤陽】雙螺旋爆炎衝擊波 + 烈焰月牙氣斬
      vfxEffects.push({
        type: 'helixBeam',
        x1: start.x + dir * 24, y1: start.y - 8,
        x2: end.x - dir * 8, y2: end.y - 8,
        color: beamColor, accent: '#fef08a',
        width: 14 * scale, life: 1.0, decay: 0.068
      });
      vfxEffects.push({
        type: 'crescentSlash',
        x1: start.x + dir * 20, y1: start.y - 10,
        x2: end.x + dir * 8, y2: end.y - 10,
        size: 40 * scale, color: '#f97316',
        speed: 0.19, progress: 0, life: 1.0, decay: 0.065
      });
    } else if (vfxType === 'ice') {
      // 【冰槍蒼雪】多支極速寒冰結晶槍齊射 + 冰刃斜切斬痕
      const lanceCnt = c >= 6 ? 5 : (c >= 3 ? 4 : 3);
      for (let i = 0; i < lanceCnt; i++) {
        const offset = (i - (lanceCnt - 1) / 2) * 20;
        vfxEffects.push({
          type: 'iceLance',
          x1: start.x + dir * 14, y1: start.y - 14 + offset * 0.65,
          x2: end.x + (Math.random() - 0.5) * 18, y2: end.y - 8 + offset * 0.3,
          delay: i * 0.025, progress: 0, life: 1.0, decay: 0.062
        });
      }
      vfxEffects.push({
        type: 'afterimageSlash',
        x: end.x, y: end.y - 10,
        size: 62 * scale, angle: -0.75 * dir,
        color: '#38bdf8', life: 1.0, decay: 0.068
      });
    } else if (vfxType === 'lightning') {
      // 【雷刃迅影】雙重狂雷閃電貫穿 + 雙軌居合疾斬
      const boltCnt = c >= 4 ? 3 : 2;
      for (let i = 0; i < boltCnt; i++) {
        vfxEffects.push({
          type: 'lightningBolt',
          x1: start.x + dir * 20, y1: start.y - 12 + (i - 0.5) * 14,
          x2: end.x, y2: end.y - 8 + (i - 0.5) * 12,
          color: '#ffffff', glow: i === 0 ? '#eab308' : '#38bdf8',
          life: 1.0, decay: 0.072
        });
      }
      vfxEffects.push({
        type: 'afterimageSlash',
        x: end.x, y: end.y - 12,
        size: 72 * scale, angle: 0.65 * dir,
        color: '#facc15', life: 1.0, decay: 0.064
      });
      vfxEffects.push({
        type: 'afterimageSlash',
        x: end.x, y: end.y - 4,
        size: 64 * scale, angle: -0.72 * dir,
        color: '#fef08a', delay: 0.04, life: 1.0, decay: 0.064
      });
    } else if (vfxType === 'leaf') {
      // 【森弓翡翠】翡翠旋風月牙刃 + 高速星辰連箭
      vfxEffects.push({
        type: 'crescentSlash',
        x1: start.x + dir * 22, y1: start.y - 8,
        x2: end.x + dir * 6, y2: end.y - 8,
        size: 42 * scale, color: '#22c55e',
        speed: 0.18, progress: 0, life: 1.0, decay: 0.065
      });
      const arrowCnt = c >= 6 ? 5 : (c >= 3 ? 4 : 3);
      for (let i = 0; i < arrowCnt; i++) {
        const oy = (i - (arrowCnt - 1) / 2) * 16;
        vfxEffects.push({
          type: 'starArrow',
          x1: start.x + dir * 16, y1: start.y - 12 + oy,
          x2: end.x + (Math.random() - 0.5) * 16, y2: end.y - 8 + oy * 0.4,
          delay: i * 0.025, progress: 0, life: 1.0, decay: 0.062
        });
      }
    } else if (vfxType === 'steel') {
      // 【鋼盾鐵壁】霸氣金鋼氣斬波 + 震地衝擊柱
      vfxEffects.push({
        type: 'crescentSlash',
        x1: start.x + dir * 20, y1: start.y - 4,
        x2: end.x + dir * 6, y2: end.y - 4,
        size: 48 * scale, color: '#f59e0b',
        speed: 0.16, progress: 0, life: 1.0, decay: 0.058
      });
      vfxEffects.push({
        type: 'quakeWave',
        x: end.x, y: end.y + 30,
        maxH: 66 * scale, maxW: 44 * scale,
        delay: 0.04, life: 1.0, decay: 0.055
      });
    } else if (vfxType === 'zakk') {
      // 【機神 ZAKK-Ω】黃金雙螺旋電漿束 + 王者光刃斬 + 浮游誘導光彈
      vfxEffects.push({
        type: 'helixBeam',
        x1: start.x + dir * 32, y1: start.y - 12,
        x2: end.x - dir * 6, y2: end.y - 10,
        color: '#facc15', accent: '#38bdf8',
        width: 17 * scale, life: 1.0, decay: 0.064
      });
      vfxEffects.push({
        type: 'crescentSlash',
        x1: start.x + dir * 24, y1: start.y - 10,
        x2: end.x + dir * 10, y2: end.y - 10,
        size: 48 * scale, color: '#facc15',
        speed: 0.19, progress: 0, life: 1.0, decay: 0.062
      });
      const funnelCnt = c >= 4 ? 3 : 2;
      for (let i = 0; i < funnelCnt; i++) {
        vfxEffects.push({
          type: 'cometShot',
          x1: start.x + dir * 20, y1: start.y - 26,
          x2: end.x, y2: end.y - 8,
          arc: (i % 2 === 0 ? 1 : -0.75) * (68 + i * 22),
          r: 10.5 * scale, color: i % 2 === 0 ? '#38bdf8' : '#fef08a',
          speed: 0.16, delay: i * 0.025, progress: 0, life: 1.0, decay: 0.06
        });
      }
    } else {
      // 【星法黎明】雙螺旋星輝光束 + 雙軌弧線流星彗星彈
      vfxEffects.push({
        type: 'helixBeam',
        x1: start.x + dir * 24, y1: start.y - 10,
        x2: end.x - dir * 6, y2: end.y - 10,
        color: '#ec4899', accent: '#fef08a',
        width: 13 * scale, life: 1.0, decay: 0.066
      });
      const cometCnt = c >= 5 ? 3 : 2;
      for (let i = 0; i < cometCnt; i++) {
        vfxEffects.push({
          type: 'cometShot',
          x1: start.x + dir * 16, y1: start.y - 16,
          x2: end.x, y2: end.y - 8,
          arc: (i % 2 === 0 ? 1 : -0.6) * (62 + i * 24),
          r: 10 * scale, color: i % 2 === 0 ? '#ec4899' : '#fde047',
          speed: 0.15, delay: i * 0.03, progress: 0, life: 1.0, decay: 0.06
        });
      }
    }

    // 命中星芒 + 衝擊環（隨連擊不斷升級）
    vfxEffects.push({
      type: 'starburst',
      x: end.x,
      y: end.y - 8,
      maxR: Math.round(46 + Math.min(c, 12) * 7.5),
      spikes: Math.min(16, 8 + c),
      color: beamAccent,
      edge: beamColor,
      rot: Math.random() * Math.PI,
      life: 1.0,
      decay: Math.max(0.052, 0.088 - c * 0.003)
    });
    vfxEffects.push({
      type: 'shockring',
      x: end.x,
      y: end.y - 6,
      maxR: 54 + Math.min(c, 10) * 9,
      lineW: 5 + Math.min(c, 10) * 0.6,
      color: beamColor,
      life: 1.0,
      decay: 0.068
    });

    // 5+ 連擊漫畫速度線；6+ 連擊狂雷加乘；8+ 連擊沖天光柱（全畫布 screenFlash 保留給必殺技）
    if (c >= 5) {
      vfxEffects.push({
        type: 'speedLines',
        color: c >= 10 ? '#fde047' : accent,
        life: c >= 10 ? 0.8 : 0.6,
        decay: c >= 10 ? 0.065 : 0.075
      });
    }
    if (c >= 8) {
      vfxEffects.push({
        type: 'impactPillar',
        x: end.x, y: end.y,
        width: 34 + Math.min(c, 10) * 4,
        color: beamColor, accent: '#fef08a',
        life: 0.9, decay: 0.09
      });
    }
    if (c >= 6) {
      vfxEffects.push({
        type: 'lightningBolt',
        x1: start.x + dir * 26,
        y1: start.y - 10,
        x2: end.x,
        y2: end.y - 8,
        color: '#ffffff',
        glow: c >= 10 ? '#ec4899' : beamColor,
        life: 0.9,
        decay: 0.075
      });
    }

    const pCount = Math.min(24, 12 + c * 2);
    for (let i = 0; i < pCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (3.2 + Math.min(c, 10) * 0.38) * (0.4 + Math.random());
      vfxParticles.push({
        x: end.x + (Math.random() - 0.5) * 24,
        y: end.y - 8 + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.1,
        r: (3.4 + Math.min(c, 10) * 0.28) + Math.random() * 3.8,
        color: (c >= 10 && i % 3 === 0) ? '#fef08a' : (i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? beamColor : beamAccent)),
        shape: (vfxType === 'ice' && i % 2 === 0) ? 'diamond' : ((c >= 5 || vfxType === 'star') && i % 3 === 0 ? 'star5' : 'streak'),
        gravity: 0.12,
        life: 1.0
      });
    }
    enforceVfxCaps();
    return;
  }

  // ===== 必殺技共用：全畫面漫畫集中速度線 + 高光閃屏 + 沖天能量柱 =====
  vfxEffects.push({
    type: 'screenFlash',
    x: end.x, y: end.y - 8,
    color: color, maxAlpha: 0.42,
    life: 1.0, decay: 0.08
  });
  vfxEffects.push({
    type: 'speedLines',
    color: accent,
    life: 1.0,
    decay: 0.021
  });
  vfxEffects.push({
    type: 'impactPillar',
    x: end.x, y: end.y + 8,
    width: 112,
    color: color, accent: '#fef08a',
    delay: 0.1, life: 1.0, decay: 0.028
  });
  for (let sr = 0; sr < 3; sr++) {
    vfxEffects.push({
      type: 'shockring',
      x: end.x, y: end.y - 4,
      maxR: 95 + sr * 48 + tier * 14,
      lineW: 10 - sr * 2,
      color: sr === 0 ? '#ffffff' : (tier >= 2 && sr === 2 ? '#ec4899' : color),
      delay: 0.08 + sr * 0.06,
      life: 1.0, decay: 0.036
    });
  }
  if (tier >= 1) {
    // Lv.2+ 真・奧義：熾金外環與延遲交叉斬擊
    vfxEffects.push({
      type: 'shockring',
      x: end.x, y: end.y - 6,
      maxR: 178 + tier * 12,
      lineW: 7,
      color: '#fef08a',
      delay: 0.14,
      life: 1.0, decay: 0.038
    });
    vfxEffects.push({
      type: 'crossSlash',
      x: end.x, y: end.y - 10,
      size: 112 + tier * 14,
      color: '#ffffff',
      edge: tier >= 2 ? '#ec4899' : '#f59e0b',
      delay: 0.12,
      life: 1.0, decay: 0.042
    });
  }
  if (tier >= 2) {
    // Lv.3+ 極・奧義：二段天降沖天光柱＋稜彩雙震波
    vfxEffects.push({
      type: 'impactPillar',
      x: end.x, y: end.y + 8,
      width: 96,
      color: '#38bdf8', accent: '#fef08a',
      delay: 0.2,
      life: 1.0, decay: 0.034
    });
    vfxEffects.push({
      type: 'shockring',
      x: end.x, y: end.y - 6,
      maxR: 215,
      lineW: 6,
      color: '#38bdf8',
      delay: 0.22,
      life: 1.0, decay: 0.038
    });
  }
  if (tier >= 3) {
    // Lv.4 神・奧義：追加黃金螺旋光束與三層星芒炸裂
    vfxEffects.push({
      type: 'helixBeam',
      x1: start.x + dir * 24, y1: start.y - 16,
      x2: end.x, y2: end.y - 10,
      width: 24,
      color: '#facc15', accent: '#ffffff',
      delay: 0.16,
      life: 1.0, decay: 0.036
    });
    vfxEffects.push({
      type: 'starburst',
      x: end.x, y: end.y - 10,
      maxR: 162, spikes: 16,
      color: '#fef08a', edge: '#ec4899',
      rot: Math.random() * Math.PI,
      delay: 0.24,
      life: 1.0, decay: 0.04
    });
  }

  // ===== 6 英雄專屬差異化超帥必殺技演出 =====
  if (vfxType === 'fire') {
    // 【焰拳赤陽】巨型烈焰超能氣功波 + 三連爆炎月牙氣斬
    vfxEffects.push({
      type: 'megaBeam',
      x1: start.x + dir * 32, y1: start.y - 10,
      x2: end.x + dir * 10, y2: end.y - 10,
      color: '#f97316', core: '#fef08a',
      life: 1.0, decay: 0.02
    });
    for (let k = 0; k < 3; k++) {
      vfxEffects.push({
        type: 'crescentSlash',
        x1: start.x + dir * 24, y1: start.y - 18 + k * 14,
        x2: end.x + dir * 16, y2: end.y - 14 + k * 12,
        size: 72 + k * 10, color: k === 1 ? '#ef4444' : '#f97316',
        delay: k * 0.07, speed: 0.15, progress: 0, life: 1.0, decay: 0.038
      });
    }
    for (let i = 0; i < 64; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4.2 + Math.random() * 7.2;
      vfxParticles.push({
        x: end.x + (Math.random() - 0.5) * 40,
        y: end.y - 10 + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.0,
        r: 5.5 + Math.random() * 6,
        color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#fef08a' : '#ef4444'),
        shape: i % 2 === 0 ? 'streak' : 'circle',
        gravity: 0.07,
        life: 1.2
      });
    }
  } else if (vfxType === 'ice') {
    // 【冰槍蒼雪】16 連發極冰千槍陣 + 十字冰晶破滅斬
    for (let i = 0; i < 16; i++) {
      const spreadY = (i - 7.5) * 14;
      vfxEffects.push({
        type: 'iceLance',
        x1: start.x - dir * 16 + (Math.random() - 0.5) * 36,
        y1: start.y - 42 + spreadY * 0.8,
        x2: end.x + (Math.random() - 0.5) * 40,
        y2: end.y - 12 + spreadY * 0.35,
        delay: i * 0.025, progress: 0, life: 1.0, decay: 0.032
      });
    }
    vfxEffects.push({
      type: 'crossSlash',
      x: end.x, y: end.y - 10,
      size: 112, color: '#e0f2fe', edge: '#0284c7',
      delay: 0.14, life: 1.0, decay: 0.028
    });
    for (let i = 0; i < 56; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3.6 + Math.random() * 6.5;
      vfxParticles.push({
        x: end.x + (Math.random() - 0.5) * 46,
        y: end.y - 10 + (Math.random() - 0.5) * 46,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4,
        r: 5 + Math.random() * 5.5,
        color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#e0f2fe' : '#38bdf8'),
        shape: 'diamond',
        gravity: 0.09,
        life: 1.18
      });
    }
  } else if (vfxType === 'lightning') {
    // 【雷刃迅影】6 道狂雷電網 + 五連殘影居合亂舞十字斬
    for (let i = 0; i < 6; i++) {
      vfxEffects.push({
        type: 'lightningBolt',
        x1: start.x + dir * 18,
        y1: start.y - 24 + (i - 2.5) * 16,
        x2: end.x,
        y2: end.y - 12 + (i - 2.5) * 14,
        color: i % 2 === 0 ? '#fef08a' : '#ffffff',
        glow: i % 3 === 0 ? '#38bdf8' : '#eab308',
        delay: i * 0.02, life: 1.0, decay: 0.032
      });
    }
    [-0.95, 0.95, -0.35, 0.35, 0].forEach((ang, idx) => {
      vfxEffects.push({
        type: 'afterimageSlash',
        x: end.x + (Math.random() - 0.5) * 28,
        y: end.y - 12 + (Math.random() - 0.5) * 28,
        size: 118, angle: ang,
        color: idx % 2 === 0 ? '#facc15' : '#38bdf8',
        delay: idx * 0.045, life: 1.0, decay: 0.034
      });
    });
    vfxEffects.push({
      type: 'crossSlash',
      x: end.x, y: end.y - 12,
      size: 124, color: '#fef08a', edge: '#eab308',
      delay: 0.14, life: 1.0, decay: 0.026
    });
    for (let i = 0; i < 56; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 5.4 + Math.random() * 7.5;
      vfxParticles.push({
        x: end.x + (Math.random() - 0.5) * 32,
        y: end.y - 10 + (Math.random() - 0.5) * 32,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        r: 4.8 + Math.random() * 4.5,
        color: i % 2 === 0 ? '#ffffff' : '#facc15',
        shape: 'streak',
        gravity: 0.05,
        life: 1.1
      });
    }
  } else if (vfxType === 'leaf') {
    // 【森弓翡翠】16 支星辰箭雨傾瀉 + 雙重翡翠旋風月牙
    for (let k = 0; k < 2; k++) {
      vfxEffects.push({
        type: 'crescentSlash',
        x1: start.x + dir * 20, y1: start.y - 16 + k * 20,
        x2: end.x + dir * 10, y2: end.y - 10 + k * 14,
        size: 74, color: k === 0 ? '#22c55e' : '#facc15',
        delay: k * 0.06, speed: 0.16, progress: 0, life: 1.0, decay: 0.04
      });
    }
    for (let i = 0; i < 16; i++) {
      const tx = end.x + (Math.random() - 0.5) * 130;
      const ty = end.y + 18 + (Math.random() - 0.5) * 38;
      vfxEffects.push({
        type: 'starArrow',
        x1: tx - dir * (95 + Math.random() * 75),
        y1: -24 - Math.random() * 68,
        x2: tx, y2: ty,
        delay: i * 0.022, progress: 0, life: 1.0, decay: 0.028
      });
    }
    for (let i = 0; i < 56; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3.0 + Math.random() * 5.8;
      vfxParticles.push({
        x: end.x + (Math.random() - 0.5) * 90,
        y: end.y - 12 + (Math.random() - 0.5) * 52,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        r: 5.2 + Math.random() * 5.2,
        color: i % 3 === 0 ? '#fef08a' : (i % 3 === 1 ? '#4ade80' : '#bbf7d0'),
        shape: i % 2 === 0 ? 'cross' : 'diamond',
        gravity: 0.05,
        life: 1.25
      });
    }
  } else if (vfxType === 'steel') {
    // 【鋼盾鐵壁】8 連裂地震盪波 + 巨大霸氣黃金裂空斬
    vfxEffects.push({
      type: 'crescentSlash',
      x1: start.x + dir * 18, y1: start.y - 6,
      x2: end.x + dir * 12, y2: end.y - 6,
      size: 88, color: '#f59e0b',
      speed: 0.14, progress: 0, life: 1.0, decay: 0.032
    });
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const t = (i + 1) / steps;
      vfxEffects.push({
        type: 'quakeWave',
        x: start.x + (end.x - start.x) * t,
        y: start.y + 34,
        maxH: 84 + t * 104,
        maxW: 40 + t * 30,
        delay: i * 0.045,
        life: 1.0, decay: 0.03
      });
    }
    for (let i = 0; i < 52; i++) {
      vfxParticles.push({
        x: end.x + (Math.random() - 0.5) * 105,
        y: end.y + 24,
        vx: (Math.random() - 0.5) * 9.5,
        vy: -(5.0 + Math.random() * 8.2),
        r: 5.5 + Math.random() * 6.5,
        color: i % 3 === 0 ? '#f59e0b' : (i % 3 === 1 ? '#cbd5e1' : '#475569'),
        shape: 'rock',
        gravity: 0.3,
        life: 1.2
      });
    }
  } else if (vfxType === 'zakk') {
    // 【機神・終極機神殲滅砲】雙肩超電磁軌道雙砲齊射 + 右臂終極聚能加農主砲 + 軌道星隕爆破！
    vfxEffects.push({
      type: 'megaBeam',
      x1: start.x + dir * 42, y1: start.y - 6,
      x2: end.x + dir * 18, y2: end.y - 6,
      color: '#facc15', core: '#38bdf8',
      life: 1.0, decay: 0.017
    });
    // 雙肩重裝巨砲上層青藍電漿軌道砲齊射
    vfxEffects.push({
      type: 'helixBeam',
      x1: start.x + dir * 34, y1: start.y - 44,
      x2: end.x + dir * 8, y2: end.y - 16,
      color: '#38bdf8', accent: '#fef08a',
      width: 28, life: 1.0, decay: 0.02
    });
    vfxEffects.push({
      type: 'helixBeam',
      x1: start.x + dir * 18, y1: start.y - 54,
      x2: end.x + dir * 8, y2: end.y - 24,
      color: '#fef08a', accent: '#ffffff',
      width: 22, delay: 0.03, life: 1.0, decay: 0.021
    });
    for (let k = 0; k < 3; k++) {
      vfxEffects.push({
        type: 'crescentSlash',
        x1: start.x + dir * 28, y1: start.y - 24 + k * 18,
        x2: end.x + dir * 18, y2: end.y - 14 + k * 12,
        size: 84 + k * 12, color: k === 1 ? '#38bdf8' : '#facc15',
        delay: k * 0.055, speed: 0.17, progress: 0, life: 1.0, decay: 0.036
      });
    }
    for (let m = 0; m < 3; m++) {
      vfxEffects.push({
        type: 'starMeteor',
        x1: end.x - dir * (120 + m * 50),
        y1: -34 - m * 24,
        x2: end.x + (m - 1) * 28,
        y2: end.y - 6 + (m - 1) * 10,
        color: m === 1 ? '#38bdf8' : '#facc15',
        core: '#ffffff',
        delay: 0.06 + m * 0.07, life: 1.0, decay: 0.024
      });
    }
    for (let i = 0; i < 72; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4.6 + Math.random() * 8.4;
      vfxParticles.push({
        x: end.x + (Math.random() - 0.5) * 56,
        y: end.y - 12 + (Math.random() - 0.5) * 56,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.0,
        r: 5.5 + Math.random() * 6.5,
        color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#facc15' : '#38bdf8'),
        shape: i % 2 === 0 ? 'star5' : 'streak',
        gravity: 0.05,
        life: 1.32
      });
    }
  } else {
    // 【星法黎明】三連星隕天降轟炸 + 雙螺旋宇宙光束
    vfxEffects.push({
      type: 'helixBeam',
      x1: start.x + dir * 24, y1: start.y - 12,
      x2: end.x, y2: end.y - 10,
      color: '#ec4899', accent: '#fef08a',
      width: 30, life: 1.0, decay: 0.025
    });
    for (let m = 0; m < 3; m++) {
      vfxEffects.push({
        type: 'starMeteor',
        x1: end.x - dir * (130 + m * 55),
        y1: -36 - m * 28,
        x2: end.x + (m - 1) * 32,
        y2: end.y - 8 + (m - 1) * 10,
        color: m === 1 ? '#a855f7' : '#ec4899',
        core: '#fef08a',
        delay: m * 0.09, life: 1.0, decay: 0.022
      });
    }
    for (let i = 0; i < 64; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3.8 + Math.random() * 7.2;
      vfxParticles.push({
        x: end.x + (Math.random() - 0.5) * 52,
        y: end.y - 12 + (Math.random() - 0.5) * 52,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.6,
        r: 5.5 + Math.random() * 6,
        color: i % 3 === 0 ? '#fef08a' : (i % 3 === 1 ? '#f472b6' : '#ffffff'),
        shape: i % 2 === 0 ? 'star5' : 'cross',
        gravity: 0.04,
        life: 1.3
      });
    }
  }
  if (evoTier >= 1) {
    // 10 層覺醒絕招進化：英雄專屬超帥二段終結演出
    if (vfxType === 'fire') {
      vfxEffects.push({
        type: 'helixBeam',
        x1: start.x + dir * 20, y1: start.y - 18,
        x2: end.x + dir * 8, y2: end.y - 10,
        width: 28 + evoTier * 4,
        color: '#38bdf8', accent: '#fef08a',
        delay: 0.14, life: 1.0, decay: 0.028
      });
      vfxEffects.push({
        type: 'crossSlash',
        x: end.x, y: end.y - 12,
        size: 138 + evoTier * 12,
        color: '#fef08a', edge: '#f97316',
        delay: 0.18, life: 1.0, decay: 0.032
      });
    } else if (vfxType === 'ice') {
      vfxEffects.push({
        type: 'impactPillar',
        x: end.x, y: end.y + 8,
        width: 108 + evoTier * 12,
        color: '#38bdf8', accent: '#ffffff',
        delay: 0.15, life: 1.0, decay: 0.028
      });
      vfxEffects.push({
        type: 'starburst',
        x: end.x, y: end.y - 10,
        maxR: 156 + evoTier * 14, spikes: 12,
        color: '#e0f2fe', edge: '#0284c7',
        rot: Math.PI / 6,
        delay: 0.2, life: 1.0, decay: 0.034
      });
    } else if (vfxType === 'lightning') {
      vfxEffects.push({
        type: 'lightningBolt',
        x1: end.x, y1: 0,
        x2: end.x, y2: end.y + 6,
        color: '#ffffff', glow: '#38bdf8',
        delay: 0.15, life: 1.0, decay: 0.028
      });
      vfxEffects.push({
        type: 'starburst',
        x: end.x, y: end.y - 12,
        maxR: 164 + evoTier * 14, spikes: 16,
        color: '#fef08a', edge: '#38bdf8',
        rot: 0,
        delay: 0.18, life: 1.0, decay: 0.032
      });
    } else if (vfxType === 'leaf') {
      vfxEffects.push({
        type: 'starburst',
        x: end.x, y: end.y - 12,
        maxR: 152 + evoTier * 14, spikes: 14,
        color: '#bbf7d0', edge: '#facc15',
        rot: Math.PI / 8,
        delay: 0.16, life: 1.0, decay: 0.032
      });
      vfxEffects.push({
        type: 'crescentSlash',
        x1: start.x + dir * 24, y1: start.y - 22,
        x2: end.x + dir * 16, y2: end.y - 12,
        size: 98, color: '#fef08a',
        delay: 0.18, speed: 0.17, progress: 0, life: 1.0, decay: 0.032
      });
    } else if (vfxType === 'steel') {
      vfxEffects.push({
        type: 'impactPillar',
        x: end.x, y: end.y + 8,
        width: 124 + evoTier * 14,
        color: '#facc15', accent: '#ffffff',
        delay: 0.16, life: 1.0, decay: 0.026
      });
      vfxEffects.push({
        type: 'crossSlash',
        x: end.x, y: end.y - 10,
        size: 146 + evoTier * 12,
        color: '#fef08a', edge: '#f59e0b',
        delay: 0.18, life: 1.0, decay: 0.03
      });
    } else {
      vfxEffects.push({
        type: 'starburst',
        x: end.x, y: end.y - 10,
        maxR: 172 + evoTier * 16, spikes: 18,
        color: '#fef08a', edge: '#38bdf8',
        rot: Math.PI / 10,
        delay: 0.18, life: 1.0, decay: 0.032
      });
      vfxEffects.push({
        type: 'helixBeam',
        x1: start.x + dir * 20, y1: start.y - 16,
        x2: end.x, y2: end.y - 10,
        width: 28 + evoTier * 4,
        color: '#38bdf8', accent: '#fef08a',
        delay: 0.15, life: 1.0, decay: 0.03
      });
    }
    if (evoTier >= 2) {
      vfxEffects.push({
        type: 'shockring',
        x: end.x, y: end.y - 6,
        maxR: 235, lineW: 7,
        color: '#38bdf8',
        delay: 0.24, life: 1.0, decay: 0.034
      });
    }
  }
  enforceVfxCaps();
}

export function spawnHealVfx(side, isCrit = false) {
  const pt = getFighterAnchor(side);
  // 腳下旋轉聖光魔法陣（回血暴擊時擴大為金綠奇蹟大陣）
  vfxEffects.push({
    type: 'magicCircle',
    x: pt.x,
    y: pt.y + 34,
    rx: isCrit ? 102 : 78,
    ry: isCrit ? 28 : 22,
    rot: 0,
    color: isCrit ? '#facc15' : '#4ade80',
    accent: isCrit ? '#ffffff' : '#fef08a',
    life: 1.0,
    decay: isCrit ? 0.014 : 0.017
  });
  // 上升翡翠金色聖光光柱
  vfxEffects.push({
    type: 'healPillar',
    x: pt.x,
    y: pt.y + 34,
    w: isCrit ? 148 : 108,
    color: isCrit ? '#fde047' : '#4ade80',
    accent: '#fef08a',
    life: 1.0,
    decay: isCrit ? 0.015 : 0.019
  });
  if (isCrit) {
    for (let r = 0; r < 2; r++) {
      vfxEffects.push({
        type: 'shockring',
        x: pt.x, y: pt.y + 8,
        maxR: 92 + r * 48, lineW: 9 - r * 2,
        color: r === 0 ? '#fde047' : '#4ade80',
        delay: r * 0.06, life: 1.0, decay: 0.036
      });
    }
  }
  // 閃爍十字星芒上升粒子
  const colors = isCrit
    ? ['#fde047', '#facc15', '#4ade80', '#ffffff', '#bbf7d0']
    : ['#4ade80', '#bbf7d0', '#34d399', '#fef08a', '#ffffff'];
  const count = isCrit ? 64 : 42;
  for (let i = 0; i < count; i++) {
    vfxParticles.push({
      x: pt.x + (Math.random() - 0.5) * (isCrit ? 126 : 96),
      y: pt.y + 30 + (Math.random() - 0.5) * 28,
      vx: (Math.random() - 0.5) * (isCrit ? 2.2 : 1.1),
      vy: -(2.8 + Math.random() * (isCrit ? 5.6 : 4.4)),
      r: (isCrit ? 6 : 5) + Math.random() * 5.5,
      color: colors[i % colors.length],
      shape: isCrit ? (i % 2 === 0 ? 'star5' : 'cross') : (i % 3 === 0 ? 'cross' : 'circle'),
      gravity: -0.02,
      life: isCrit ? 1.4 : 1.25
    });
  }
  enforceVfxCaps();
}

export function spawnPurifyVfx(fromSide, toSide, isCrit = false) {
  const start = getFighterAnchor(fromSide);
  const end = getFighterAnchor(toSide);
  vfxEffects.push({
    type: 'helixBeam',
    x1: start.x, y1: start.y - 10,
    x2: end.x, y2: end.y - 10,
    color: isCrit ? '#fde047' : '#34d399',
    accent: '#fef9c3',
    width: isCrit ? 12 : 9,
    life: 1.0,
    decay: 0.028
  });
  vfxEffects.push({
    type: 'starburst',
    x: end.x, y: end.y - 12,
    maxR: isCrit ? 112 : 84,
    spikes: 10,
    rot: 0.2,
    color: isCrit ? '#fde047' : '#34d399',
    edge: '#fef08a',
    life: 1.0,
    decay: 0.032
  });
  vfxEffects.push({
    type: 'shockring',
    x: end.x, y: end.y - 8,
    maxR: isCrit ? 125 : 94,
    lineW: isCrit ? 8 : 6,
    color: '#fef08a',
    life: 1.0,
    decay: 0.034
  });
  const count = isCrit ? 42 : 28;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 2.6 + Math.random() * 5.2;
    vfxParticles.push({
      x: end.x + (Math.random() - 0.5) * 34,
      y: end.y - 10 + (Math.random() - 0.5) * 34,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 1.2,
      r: 4 + Math.random() * 4.5,
      color: i % 3 === 0 ? '#fde047' : (i % 3 === 1 ? '#34d399' : '#ffffff'),
      shape: i % 2 === 0 ? 'star5' : 'cross',
      gravity: -0.02,
      life: 1.1
    });
  }
  enforceVfxCaps();
}

export function spawnMirrorReflectVfx(fromSide, toSide) {
  const start = getFighterAnchor(fromSide);
  const end = getFighterAnchor(toSide);
  const shieldX = start.x + (fromSide === 2 ? -52 : 52);
  vfxEffects.push({
    type: 'helixBeam',
    x1: shieldX, y1: start.y - 8,
    x2: end.x, y2: end.y - 8,
    color: '#38bdf8',
    accent: '#f472b6',
    width: 10,
    life: 1.0,
    decay: 0.032
  });
  vfxEffects.push({
    type: 'shockring',
    x: shieldX, y: start.y - 8,
    maxR: 88,
    lineW: 7,
    color: '#38bdf8',
    life: 1.0,
    decay: 0.04
  });
  for (let i = 0; i < 24; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 2.5 + Math.random() * 5.0;
    vfxParticles.push({
      x: shieldX + (Math.random() - 0.5) * 18,
      y: start.y - 8 + (Math.random() - 0.5) * 28,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: 3.5 + Math.random() * 4,
      color: i % 2 === 0 ? '#38bdf8' : '#e0f2fe',
      shape: 'diamond',
      gravity: 0.08,
      life: 0.95
    });
  }
  enforceVfxCaps();
}

export function spawnMirrorShatterVfx(side) {
  const pt = getFighterAnchor(side);
  const shieldX = pt.x + (side === 2 ? -52 : 52);
  vfxEffects.push({
    type: 'shockring',
    x: shieldX, y: pt.y - 8,
    maxR: 96,
    lineW: 6,
    color: '#7dd3fc',
    life: 1.0,
    decay: 0.042
  });
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 2.8 + Math.random() * 5.6;
    vfxParticles.push({
      x: shieldX + (Math.random() - 0.5) * 20,
      y: pt.y - 8 + (Math.random() - 0.5) * 44,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 1.0,
      r: 4 + Math.random() * 4.5,
      color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#38bdf8' : '#bae6fd'),
      shape: 'diamond',
      gravity: 0.14,
      life: 1.0
    });
  }
  enforceVfxCaps();
}

export function spawnMirrorBarrierGainVfx(fromSide, toSide) {
  const start = getFighterAnchor(fromSide);
  const end = getFighterAnchor(toSide);
  const shieldX = end.x + (toSide === 2 ? -52 : 52);
  vfxEffects.push({
    type: 'helixBeam',
    x1: start.x, y1: start.y - 8,
    x2: shieldX, y2: end.y - 8,
    color: '#34d399',
    accent: '#38bdf8',
    width: 9,
    life: 1.0,
    decay: 0.034
  });
  vfxEffects.push({
    type: 'shockring',
    x: shieldX, y: end.y - 8,
    maxR: 86,
    lineW: 7,
    color: '#38bdf8',
    life: 1.0,
    decay: 0.04
  });
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 2.2 + Math.random() * 4.4;
    vfxParticles.push({
      x: shieldX + (Math.random() - 0.5) * 18,
      y: end.y - 8 + (Math.random() - 0.5) * 34,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: 3.2 + Math.random() * 3.6,
      color: i % 2 === 0 ? '#34d399' : '#38bdf8',
      shape: 'diamond',
      gravity: 0.06,
      life: 0.9
    });
  }
  enforceVfxCaps();
}

export function spawnMirrorBarrierChipVfx(side) {
  const pt = getFighterAnchor(side);
  const shieldX = pt.x + (side === 2 ? -52 : 52);
  for (let k = 0; k < 8; k++) {
    const a = Math.random() * Math.PI * 2;
    vfxParticles.push({
      x: shieldX + (Math.random() - 0.5) * 16,
      y: pt.y - 6 + (Math.random() - 0.5) * 32,
      vx: Math.cos(a) * (2.2 + Math.random() * 2.4),
      vy: Math.sin(a) * (2.2 + Math.random() * 2.4) - 0.8,
      r: 3 + Math.random() * 2.2,
      color: k % 2 === 0 ? '#38bdf8' : '#e0f2fe',
      shape: 'diamond',
      gravity: 0.14,
      life: 0.58
    });
  }
  enforceVfxCaps();
}

export function spawnDarkAbsorbVfx(side) {
  const pt = getFighterAnchor(side);
  vfxEffects.push({
    type: 'shockring',
    x: pt.x, y: pt.y - 8,
    maxR: 68,
    lineW: 5,
    color: '#a855f7',
    life: 1.0,
    decay: 0.045
  });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    vfxParticles.push({
      x: pt.x + Math.cos(a) * 46,
      y: pt.y - 8 + Math.sin(a) * 34,
      vx: -Math.cos(a) * 2.4,
      vy: -Math.sin(a) * 2.0,
      r: 3 + Math.random() * 2.5,
      color: i % 2 === 0 ? '#c084fc' : '#6b21a8',
      shape: 'circle',
      gravity: 0,
      life: 0.72
    });
  }
  enforceVfxCaps();
}

export function spawnPhaseShiftVfx(targetSide, phase) {
  const pt = getFighterAnchor(targetSide);
  const colorMap = {
    reverse_heal: '#c084fc',
    mirror_stance: '#38bdf8',
    evade_stance: '#e2e8f0',
    berserk_charge: '#f97316'
  };
  const ringColor = colorMap[phase] || '#fde047';
  vfxEffects.push({
    type: 'shockring',
    x: pt.x,
    y: pt.y - 8,
    maxR: 128,
    lineW: 7,
    color: ringColor,
    life: 1.0,
    decay: 0.045
  });
  vfxEffects.push({
    type: 'shockring',
    x: pt.x,
    y: pt.y - 8,
    maxR: 84,
    lineW: 4,
    color: '#ffffff',
    delay: 0.06,
    life: 1.0,
    decay: 0.055
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    vfxParticles.push({
      x: pt.x + Math.cos(a) * 18,
      y: pt.y - 8 + Math.sin(a) * 18,
      vx: Math.cos(a) * (3.2 + Math.random() * 2.2),
      vy: Math.sin(a) * (2.8 + Math.random() * 2.0),
      r: 3 + Math.random() * 2.4,
      color: i % 2 === 0 ? ringColor : '#ffffff',
      shape: 'star5',
      gravity: 0,
      life: 0.82
    });
  }
  enforceVfxCaps();
}

export function spawnSuperTierUpVfx(side, tier = 1) {
  const pt = getFighterAnchor(side);
  const accent = tier >= 3 ? '#ec4899' : (tier >= 2 ? '#38bdf8' : '#fef08a');
  vfxEffects.push({
    type: 'impactPillar',
    x: pt.x,
    y: pt.y + 8,
    width: 72 + tier * 10,
    color: '#facc15',
    accent,
    life: 1.0,
    decay: 0.045
  });
  vfxEffects.push({
    type: 'shockring',
    x: pt.x,
    y: pt.y - 8,
    maxR: 118 + tier * 14,
    lineW: 6,
    color: accent,
    life: 1.0,
    decay: 0.048
  });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    vfxParticles.push({
      x: pt.x + (Math.random() - 0.5) * 24,
      y: pt.y - 6 + (Math.random() - 0.5) * 20,
      vx: Math.cos(a) * (2.6 + Math.random() * 2.8),
      vy: Math.sin(a) * (2.4 + Math.random() * 2.2) - 1.4,
      r: 3.4 + Math.random() * 2.4,
      color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#fde047' : accent),
      shape: 'star5',
      gravity: -0.02,
      life: 0.95
    });
  }
  enforceVfxCaps();
}

export function spawnFloatText(side, text, color, offsetY = 0) {
  const pt = getFighterAnchor(side);
  vfxFloats.push({
    x: pt.x + (Math.random() - 0.5) * 30,
    y: pt.y - 45 + offsetY,
    text,
    color,
    life: 1.0
  });
}

export function drawCrossStar(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

export function drawFiveStar(ctx, x, y, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = (i % 2 === 0 ? outerR : innerR);
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function startVfxLoop() {
  if (vfxRaf !== null) {
    cancelAnimationFrame(vfxRaf);
    vfxRaf = null;
  }
  const canvas = $('vfx-canvas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  let lastFrameTime = 0;
  let ambientStepAccum = 0;
  let idleDrawAccumMs = 0;
  let canvasDirty = true;

  function draw(now) {
    const viewBattle = $('view-battle');
    if (!viewBattle || viewBattle.classList.contains('hidden')) {
      vfxRaf = null;
      return;
    }
    const b = appCtx.battle;
    if (b && b.paused) {
      lastFrameTime = 0;
      idleDrawAccumMs = 0;
      vfxRaf = requestAnimationFrame(draw);
      return;
    }
    const ts = typeof now === 'number' ? now : performance.now();
    const rawDtMs = lastFrameTime > 0 ? Math.min(50, Math.max(1, ts - lastFrameTime)) : 16.6667;
    lastFrameTime = ts;

    // Ambient-only idle throttle (~30fps) cuts full-canvas clear+upload overhead in half on tablets,
    // while immediately resuming full 60Hz/120Hz rendering whenever beams, attack FX, or floats are active.
    const hasActionVfx = vfxEffects.length > 0 || vfxBeams.length > 0 || vfxFloats.length > 0;
    if (!hasActionVfx) {
      idleDrawAccumMs += rawDtMs;
      if (idleDrawAccumMs < 32 && canvasDirty) {
        vfxRaf = requestAnimationFrame(draw);
        return;
      }
    }
    const dtMs = !hasActionVfx
      ? Math.min(64, idleDrawAccumMs || rawDtMs)
      : Math.min(64, rawDtMs + idleDrawAccumMs);
    idleDrawAccumMs = 0;
    const step = dtMs / 16.6667; // 1.0 at 60Hz, 0.5 at 120Hz, ~2.0 on 30fps idle frames
    const prevSteps = Math.floor(ambientStepAccum);
    ambientStepAccum += step;
    const curSteps = Math.floor(ambientStepAccum);
    const crossed = (n) => Math.floor(curSteps / n) > Math.floor(prevSteps / n);

    // 0. Ambient Stage Particles & Demon King Fighting Spirit (魔王鬥氣)
    if (b && !b.paused) {
      const theme = b.stageTheme || 'pvp';
      const p1AuraTier = (b.solo?.isEndless && !b.solo.isDrill && !b.ended)
        ? getEffectiveEndlessAuraTier(b.solo.blessings)
        : 0;
      if (p1AuraTier >= 1) {
        const p1Pt = getFighterAnchor(1);
        const flameInterval = p1AuraTier >= 3 ? 6 : (p1AuraTier === 2 ? 9 : 13);
        if (crossed(flameInterval) && vfxParticles.length < 80) {
          const p1Hero = b.players?.[1]?.hero;
          const baseCol = p1Hero?.color || '#38bdf8';
          const p1Colors = p1AuraTier >= 3
            ? ['#fef08a', '#38bdf8', '#ec4899', '#ffffff', baseCol]
            : (p1AuraTier === 2 ? ['#fef08a', '#facc15', '#fb923c', baseCol] : ['#38bdf8', '#e0f2fe', '#fef08a', baseCol]);
          const spread = (Math.random() - 0.5) * (64 + p1AuraTier * 14);
          vfxParticles.push({
            x: p1Pt.x + spread,
            y: p1Pt.y + 30 + (Math.random() - 0.5) * 14,
            vx: -spread * 0.01 + (Math.random() - 0.5) * 0.5,
            vy: -(2.2 + Math.random() * (2.4 + p1AuraTier * 0.7)),
            r: 3.4 + Math.random() * (2.8 + p1AuraTier * 0.8),
            color: p1Colors[Math.floor(Math.random() * p1Colors.length)],
            shape: Math.random() < 0.65 ? 'streak' : 'circle',
            gravity: -0.04,
            life: 0.85
          });
        }
        if (p1AuraTier >= 2 && crossed(p1AuraTier >= 3 ? 32 : 46)) {
          const a1 = Math.random() * Math.PI * 2;
          const a2 = a1 + (Math.random() * 1.2 + 0.5) * (Math.random() < 0.5 ? 1 : -1);
          const rad1 = 30 + Math.random() * 24;
          const rad2 = 36 + Math.random() * 28;
          vfxEffects.push({
            type: 'lightningBolt',
            x1: p1Pt.x + Math.cos(a1) * rad1,
            y1: p1Pt.y - 10 + Math.sin(a1) * rad1 * 1.1,
            x2: p1Pt.x + Math.cos(a2) * rad2,
            y2: p1Pt.y - 10 + Math.sin(a2) * rad2 * 1.1,
            color: Math.random() < 0.5 ? '#fef08a' : '#e0f2fe',
            glow: p1AuraTier >= 3 ? '#ec4899' : '#38bdf8',
            life: 0.62,
            decay: 0.13
          });
        }
      }
      if (theme === 'ai-hard' && !b.ended) {
        const p2Pt = getFighterAnchor(2);
        // Continuous rising crimson-violet-gold fighting spirit flames around the Demon King
        if (crossed(8) && vfxParticles.length < 90) {
          const auraColors = ['#ef4444', '#dc2626', '#a855f7', '#f97316', '#fef08a'];
          const spread = (Math.random() - 0.5) * 98;
          vfxParticles.push({
            x: p2Pt.x + spread,
            y: p2Pt.y + 34 + (Math.random() - 0.5) * 18,
            vx: -spread * 0.012 + (Math.random() - 0.5) * 0.7,
            vy: -(2.8 + Math.random() * 3.8),
            r: 4.5 + Math.random() * 4.5,
            color: auraColors[Math.floor(Math.random() * auraColors.length)],
            shape: Math.random() < 0.65 ? 'streak' : 'circle',
            gravity: -0.05,
            life: 0.9
          });
        }
        // Sporadic crackling crimson-purple Demon King Ki Lightning arcs around P2
        if (crossed(36)) {
          const a1 = Math.random() * Math.PI * 2;
          const a2 = a1 + (Math.random() * 1.4 + 0.6) * (Math.random() < 0.5 ? 1 : -1);
          const rad1 = 36 + Math.random() * 32;
          const rad2 = 42 + Math.random() * 36;
          vfxEffects.push({
            type: 'lightningBolt',
            x1: p2Pt.x + Math.cos(a1) * rad1,
            y1: p2Pt.y - 12 + Math.sin(a1) * rad1 * 1.15,
            x2: p2Pt.x + Math.cos(a2) * rad2,
            y2: p2Pt.y - 12 + Math.sin(a2) * rad2 * 1.15,
            color: Math.random() < 0.5 ? '#fef08a' : '#f0abfc',
            glow: Math.random() < 0.5 ? '#dc2626' : '#9333ea',
            life: 0.68,
            decay: 0.12
          });
        }
        // Rising volcanic embers across the Demon Citadel stage
        if (crossed(18) && vfxParticles.length < 90) {
          vfxParticles.push({
            x: Math.random() * canvas.width,
            y: canvas.height + 6,
            vx: (Math.random() - 0.5) * 1.1,
            vy: -(1.2 + Math.random() * 2.0),
            r: 2.2 + Math.random() * 2.6,
            color: Math.random() < 0.5 ? '#fb923c' : '#fde047',
            shape: 'circle',
            gravity: -0.01,
            life: 1.25
          });
        }
      } else if (theme === 'ai-normal' && crossed(12) && vfxParticles.length < 90) {
        // Warm golden sunset light motes
        vfxParticles.push({
          x: Math.random() * canvas.width,
          y: canvas.height * (0.35 + Math.random() * 0.65),
          vx: 0.35 + Math.random() * 0.45,
          vy: -(0.45 + Math.random() * 0.8),
          r: 2.2 + Math.random() * 2.2,
          color: Math.random() < 0.5 ? '#fde68a' : '#fbbf24',
          shape: 'cross',
          gravity: 0,
          life: 1.3
        });
      } else if (theme === 'ai-easy' && crossed(14) && vfxParticles.length < 90) {
        // Breezy emerald meadow sparkles
        vfxParticles.push({
          x: -8,
          y: Math.random() * canvas.height * 0.85,
          vx: 1.2 + Math.random() * 1.4,
          vy: (Math.random() - 0.5) * 0.6,
          r: 2.8 + Math.random() * 2.4,
          color: Math.random() < 0.5 ? '#a7f3d0' : '#fef9c3',
          shape: 'diamond',
          gravity: 0.005,
          life: 1.5
        });
      }

      // Stage 3 重傷瀕死（HP <= 30%）角色持續冒出白色喘氣蒸氣與燃魂火花
      if (!b.ended && crossed(10) && vfxParticles.length < 105) {
        [1, 2].forEach(side => {
          const pl = b.players[side];
          if (pl && pl.hp > 0 && pl.hpStage === 3) {
            const pt = getFighterAnchor(side);
            const isSteam = Math.random() < 0.55;
            vfxParticles.push({
              x: pt.x + (Math.random() - 0.5) * 62,
              y: pt.y - 16 + (Math.random() - 0.5) * 30,
              vx: (Math.random() - 0.5) * 0.9,
              vy: -(1.4 + Math.random() * 1.8),
              r: isSteam ? (4.5 + Math.random() * 3.5) : (2.4 + Math.random() * 2.2),
              color: isSteam ? 'rgba(241, 245, 249, 0.72)' : (Math.random() < 0.5 ? '#fb923c' : '#fde047'),
              shape: isSteam ? 'circle' : 'streak',
              gravity: -0.02,
              life: isSteam ? 0.75 : 0.85
            });
          }
        });
      }
    }

    const mirrorBarHp = (b && !b.ended && b.solo?.isEndless && !b.solo.isDrill && b.players?.[2]?.hp > 0)
      ? Math.max(0, Math.floor(b.solo.mirrorBarrierHp || 0))
      : 0;
    const hasPersistentMirror = !!(b && !b.ended && b.solo?.isEndless && ((b.solo.mirrorShieldHp || 0) > 0 || mirrorBarHp > 0) && b.players?.[2]?.hp > 0);
    const activeBossPhase = (b && !b.ended && b.solo?.isEndless && b.solo.bossPhase?.enabled && b.players?.[2]?.hp > 0)
      ? b.solo.bossPhase.activePhase
      : null;
    const hasBossPhaseAura = !!(activeBossPhase && (activeBossPhase !== 'mirror_stance' || !hasPersistentMirror));
    const activeSpec = (b && !b.ended && b.solo?.isEndless && !b.solo.isDrill && b.solo.specialtyId && b.players?.[2]?.hp > 0)
      ? b.solo.specialtyId
      : null;
    const hasSpecialtyAura = !!(
      activeSpec && (
        activeSpec === 'blood_pact'
        || activeSpec === 'tap_rush'
        || activeSpec === 'evade_reflect'
        || activeSpec === 'wind_resonance'
        || activeSpec === 'heal_mirror'
        || activeSpec === 'energy_siphon'
        || activeSpec === 'mist_veil'
        || (activeSpec === 'combo_armor' && (b.solo.armorPlates || 0) > 0)
        || (activeSpec === 'undying_core' && b.solo.undyingCoreIntact)
      )
    );
    const activeClone = (
      b && !b.ended && b.solo?.isEndless && !b.solo.isDrill
      && b.solo.clone?.active && !b.solo.clone.decoyCleared
      && !b.solo.stageAdvancing && b.players?.[2]?.hp > 0
    ) ? b.solo.clone : null;
    const hasCloneReticle = !!activeClone;
    const hasActiveVfx = hasPersistentMirror || hasBossPhaseAura || hasSpecialtyAura || hasCloneReticle || vfxEffects.length > 0 || vfxParticles.length > 0 || vfxBeams.length > 0 || vfxFloats.length > 0;
    if (!hasActiveVfx) {
      if (canvasDirty) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvasDirty = false;
      }
      vfxRaf = requestAnimationFrame(draw);
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvasDirty = true;

    // 0.41 Persistent Shadow-Clone Per-Slot Distinct FX & Target Reticle (zero shadowBlur, high contrast in Dark & Daylight)
    if (hasCloneReticle) {
      const cCount = Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(activeClone.count) || 2)));
      const countScale = cCount >= 5 ? 0.82 : (cCount === 4 ? 0.88 : (cCount === 3 ? 0.94 : 1));
      const slotFxArr = Array.isArray(activeClone.slotFx) ? activeClone.slotFx : [];
      ctx.save();
      for (let s = 0; s < cCount; s++) {
        const pt = getCloneSlotAnchor(s);
        const rawFx = Number(slotFxArr[s]);
        const fx = (Number.isInteger(rawFx) && rawFx >= 0 && rawFx < CLONE_FX_COUNT) ? rawFx : (s % CLONE_FX_COUNT);
        const sx = pt.x;
        const sy = pt.y + 38 * countScale;
        const rx = 38 * countScale;
        const ry = 11 * countScale;
        if (fx === 0) {
          // Cyan solid-core orbital ring
          const ang = ts * 0.0032;
          ctx.beginPath();
          ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
          ctx.stroke();
          for (let k = 0; k < 2; k++) {
            const a = ang + k * Math.PI;
            ctx.beginPath();
            ctx.arc(sx + Math.cos(a) * rx, sy + Math.sin(a) * ry, 3.2 * countScale, 0, Math.PI * 2);
            ctx.fillStyle = '#e0f2fe';
            ctx.fill();
          }
        } else if (fx === 1) {
          // Violet translucent twin ghost wisps
          const drift = Math.sin(ts * 0.0045) * 6 * countScale;
          ctx.beginPath();
          ctx.ellipse(sx, sy, rx * 0.92, ry * 0.9, 0, Math.PI * 0.1, Math.PI * 0.9);
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.82)';
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sx - rx * 0.72, pt.y - 10 * countScale + drift, 3.6 * countScale, 0, Math.PI * 2);
          ctx.arc(sx + rx * 0.72, pt.y - 14 * countScale - drift, 3.6 * countScale, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(192, 132, 252, 0.78)';
          ctx.fill();
        } else if (fx === 2) {
          // Amber phase-flicker diamond ticks
          const rot2 = ts * 0.0038;
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const a = rot2 + (k * Math.PI) / 2;
            const px = sx + Math.cos(a) * rx;
            const py = sy + Math.sin(a) * ry;
            ctx.moveTo(px, py - 4 * countScale);
            ctx.lineTo(px + 4 * countScale, py);
            ctx.lineTo(px, py + 4 * countScale);
            ctx.lineTo(px - 4 * countScale, py);
            ctx.closePath();
          }
          ctx.fillStyle = 'rgba(251, 191, 36, 0.86)';
          ctx.fill();
        } else if (fx === 3) {
          // Emerald mist-veil dual wave rings
          const wave = 0.82 + 0.18 * Math.sin(ts * 0.005);
          ctx.beginPath();
          ctx.ellipse(sx, sy, rx * wave, ry * wave, 0, 0, Math.PI * 2);
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(sx, sy - 6 * countScale, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(110, 231, 183, 0.55)';
          ctx.stroke();
        } else {
          // Crimson solid-surge upward chevrons
          const lift = (ts * 0.025) % (14 * countScale);
          ctx.beginPath();
          ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
          ctx.stroke();
          ctx.beginPath();
          for (let k = -1; k <= 1; k++) {
            const cx2 = sx + k * 18 * countScale;
            const cy2 = sy - 8 * countScale - lift;
            ctx.moveTo(cx2 - 5 * countScale, cy2 + 4 * countScale);
            ctx.lineTo(cx2, cy2);
            ctx.lineTo(cx2 + 5 * countScale, cy2 + 4 * countScale);
          }
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
          ctx.stroke();
        }
      }
      ctx.restore();

      const targetPt = getCloneSlotAnchor(activeClone.targetSlot);
      const pulse = 0.5 + 0.5 * Math.sin(ts * 0.008);
      const r = (34 + pulse * 4) * countScale;
      const cx = targetPt.x;
      const cy = targetPt.y - 12;
      const rot = ts * 0.0022;
      ctx.save();
      // Contrast backing ring
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = 4.6;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.stroke();
      // Rotating golden dashed crosshair ring
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -rot * 18;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#facc15';
      ctx.stroke();
      ctx.setLineDash([]);
      // Four cardinal lock ticks
      ctx.beginPath();
      const tickIn = r - 9;
      const tickOut = r + 7;
      ctx.moveTo(cx, cy - tickOut); ctx.lineTo(cx, cy - tickIn);
      ctx.moveTo(cx, cy + tickIn); ctx.lineTo(cx, cy + tickOut);
      ctx.moveTo(cx - tickOut, cy); ctx.lineTo(cx - tickIn, cy);
      ctx.moveTo(cx + tickIn, cy); ctx.lineTo(cx + tickOut, cy);
      ctx.lineWidth = 4.4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.stroke();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#fef08a';
      ctx.stroke();
      // Bobbing overhead chevron arrow above targeted fighter
      const arrowY = cy - r - 18 + Math.sin(ts * 0.01) * 4;
      ctx.beginPath();
      ctx.moveTo(cx, arrowY + 11);
      ctx.lineTo(cx - 9, arrowY);
      ctx.lineTo(cx + 9, arrowY);
      ctx.closePath();
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
      ctx.restore();
    }

    // 0.42 Persistent Endless Floor Specialty Visual Cues (zero shadowBlur, spoiler-free)
    if (hasSpecialtyAura) {
      const p1Pt = getFighterAnchor(1);
      const p2Pt = getFighterAnchor(2);
      const pulse = 0.5 + 0.5 * Math.sin(ts * 0.0055);
      ctx.save();
      if (activeSpec === 'blood_pact') {
        const burnCost = Math.max(1, b.solo.bloodPactCost || 100);
        const maxOrbs = Math.min(18, Math.max(1, b.solo.bloodPactX || 8));
        const remOrbs = Math.min(maxOrbs, Math.max(0, Math.ceil(Math.max(0, (b.players[1]?.hp || 1) - 1) / burnCost)));
        const y1 = p1Pt.y - 12;
        const y2 = p2Pt.y - 12;
        const cxMid = (p1Pt.x + p2Pt.x) * 0.5;
        const cyMid = Math.min(y1, y2) - 22 - pulse * 6;
        ctx.beginPath();
        ctx.moveTo(p1Pt.x + 28, y1);
        ctx.quadraticCurveTo(cxMid, cyMid, p2Pt.x - 28, y2);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = `rgba(225, 29, 72, ${(0.45 + pulse * 0.25).toFixed(2)})`;
        ctx.stroke();
        // Glowing blood orbs along the tether indicating remaining safe swings
        const span = Math.max(1, maxOrbs);
        ctx.fillStyle = '#fb7185';
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#fff1f2';
        for (let oi = 0; oi < remOrbs; oi++) {
          const t = (oi + 0.5) / span;
          const inv = 1 - t;
          const ox = inv * inv * (p1Pt.x + 28) + 2 * inv * t * cxMid + t * t * (p2Pt.x - 28);
          const oy = inv * inv * y1 + 2 * inv * t * cyMid + t * t * y2;
          ctx.beginPath();
          ctx.arc(ox, oy, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (activeSpec === 'combo_armor') {
        const plates = Math.max(0, Math.min(3, b.solo.armorPlates || 0));
        const rot = ts * 0.0028;
        for (let pi = 0; pi < plates; pi++) {
          const a = rot + (pi / 3) * Math.PI * 2;
          const px = p2Pt.x + Math.cos(a) * 52;
          const py = p2Pt.y - 10 + Math.sin(a) * 28;
          ctx.beginPath();
          for (let s = 0; s < 6; s++) {
            const sa = (s / 6) * Math.PI * 2;
            const vx = px + Math.cos(sa) * 10;
            const vy = py + Math.sin(sa) * 12;
            if (s === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.closePath();
          ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#fef9c3';
          ctx.stroke();
        }
      } else if (activeSpec === 'undying_core') {
        const r = 11 + pulse * 4;
        const cx = p2Pt.x;
        const cy = p2Pt.y - 12;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * 0.78, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r * 0.78, cy);
        ctx.closePath();
        ctx.fillStyle = `rgba(239, 68, 68, ${(0.72 + pulse * 0.24).toFixed(2)})`;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#fef08a';
        ctx.stroke();
      } else if (activeSpec === 'energy_siphon') {
        const filled = Math.max(0, Math.min(3, b.solo.siphonCharge || 0));
        const baseX = p2Pt.x - 66;
        const baseY = p2Pt.y - 38;
        const danger = filled >= 2;
        ctx.fillStyle = 'rgba(15, 10, 36, 0.78)';
        ctx.fillRect(baseX - 4, baseY - 4, 23, 67);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = danger ? `rgba(244, 114, 182, ${(0.55 + pulse * 0.45).toFixed(2)})` : 'rgba(192, 132, 252, 0.55)';
        ctx.strokeRect(baseX - 4, baseY - 4, 23, 67);
        for (let si = 0; si < 3; si++) {
          const sy = baseY + (2 - si) * 21;
          const isLit = si < filled;
          ctx.fillStyle = isLit ? (danger ? '#e879f9' : '#c084fc') : 'rgba(30, 27, 75, 0.85)';
          ctx.fillRect(baseX, sy, 15, 17);
          if (isLit) {
            ctx.fillStyle = '#fae8ff';
            ctx.fillRect(baseX + 4, sy + 4, 7, 9);
          }
          ctx.lineWidth = 2;
          ctx.strokeStyle = isLit
            ? '#ffffff'
            : (danger && si === 2 ? `rgba(244, 114, 182, ${(0.55 + pulse * 0.45).toFixed(2)})` : 'rgba(216, 180, 254, 0.85)');
          ctx.strokeRect(baseX, sy, 15, 17);
        }
      } else if (activeSpec === 'wind_resonance') {
        const rot = ts * 0.008;
        ctx.lineWidth = 3;
        ctx.strokeStyle = `rgba(250, 204, 21, ${(0.58 + pulse * 0.28).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(p2Pt.x, p2Pt.y + 34, 48, 12, 0, rot, rot + Math.PI * 1.35);
        ctx.stroke();
      } else if (activeSpec === 'evade_reflect') {
        const rot = ts * 0.005;
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 + pulse * 0.25).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 8, 50, rot, rot + Math.PI * 0.65);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 8, 50, rot + Math.PI, rot + Math.PI * 1.65);
        ctx.stroke();
        // Twin tiny prism diamonds on arc tips to distinguish evade+reflect from Boss pure evade_stance
        for (const aTip of [rot, rot + Math.PI]) {
          const dx = p2Pt.x + Math.cos(aTip) * 50;
          const dy = p2Pt.y - 8 + Math.sin(aTip) * 50;
          ctx.beginPath();
          ctx.moveTo(dx, dy - 6);
          ctx.lineTo(dx + 5, dy);
          ctx.lineTo(dx, dy + 6);
          ctx.lineTo(dx - 5, dy);
          ctx.closePath();
          ctx.fillStyle = '#e0f2fe';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#38bdf8';
          ctx.stroke();
        }
      } else if (activeSpec === 'heal_mirror') {
        // 4 alternating emerald-cyan crystalline shards with dark contrast outline (distinct from 3-plate combo_armor, zero shadowBlur)
        const rot = ts * 0.0034;
        for (let hi = 0; hi < 4; hi++) {
          const a = rot + (hi / 4) * Math.PI * 2;
          const hx = p2Pt.x + Math.cos(a) * 52;
          const hy = p2Pt.y - 10 + Math.sin(a) * 26;
          ctx.beginPath();
          ctx.moveTo(hx, hy - 11);
          ctx.lineTo(hx + 7, hy);
          ctx.lineTo(hx, hy + 11);
          ctx.lineTo(hx - 7, hy);
          ctx.closePath();
          ctx.lineWidth = 3.6;
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.stroke();
          ctx.fillStyle = hi % 2 === 0 ? 'rgba(52, 211, 153, 0.85)' : 'rgba(56, 189, 248, 0.85)';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#e0f2fe';
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 10, 44 + pulse * 4, rot, rot + Math.PI * 1.15);
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.stroke();
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = `rgba(52, 211, 153, ${(0.58 + pulse * 0.24).toFixed(2)})`;
        ctx.stroke();
      } else if (activeSpec === 'mist_veil') {
        // Subtle pale-blue floating mist band around P2 feet
        const drift = Math.sin(ts * 0.003) * 8;
        ctx.fillStyle = `rgba(186, 230, 253, ${(0.24 + pulse * 0.12).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(p2Pt.x + drift, p2Pt.y + 32, 54, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(p2Pt.x - drift * 0.7, p2Pt.y + 24, 38, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (activeSpec === 'tap_rush') {
        // Electric-amber rapid-strike reticle ring & 4 rotating chevrons around P2 (zero shadowBlur)
        const rot = ts * 0.0042;
        const r = 46 + pulse * 5;
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 10, r, 0, Math.PI * 2);
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.stroke();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = `rgba(250, 204, 21, ${(0.55 + pulse * 0.30).toFixed(2)})`;
        ctx.stroke();
        for (let ti = 0; ti < 4; ti++) {
          const a = rot + (ti * Math.PI) / 2;
          const ox = p2Pt.x + Math.cos(a) * (r + 8);
          const oy = p2Pt.y - 10 + Math.sin(a) * (r + 8);
          const ix = p2Pt.x + Math.cos(a) * (r - 6);
          const iy = p2Pt.y - 10 + Math.sin(a) * (r - 6);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(ix, iy);
          ctx.lineWidth = 3.0;
          ctx.strokeStyle = '#38bdf8';
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 0.45 Persistent Dynamic Boss Phase Visual Cue around P2 (zero shadowBlur, spoiler-free)
    if (hasBossPhaseAura) {
      const p2Pt = getFighterAnchor(2);
      const pulse = 0.5 + 0.5 * Math.sin(ts * 0.0055);
      ctx.save();
      if (activeBossPhase === 'reverse_heal') {
        // Dark violet inward void ring
        const r = 46 + pulse * 6;
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 6, r, 0, Math.PI * 2);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = `rgba(192, 132, 252, ${(0.52 + pulse * 0.28).toFixed(2)})`;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 6, r * 0.72, ts * 0.003, ts * 0.003 + Math.PI * 1.45);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
        ctx.stroke();
      } else if (activeBossPhase === 'mirror_stance') {
        // Subtle light-cyan base ring while Mirror Shield is temporarily shattered
        const r = 46 + pulse * 5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 6, r, 0, Math.PI * 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.38 + pulse * 0.22).toFixed(2)})`;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (activeBossPhase === 'evade_stance') {
        // Twin silver-cyan wind crescent arcs around P2
        const rot = ts * 0.005;
        ctx.lineWidth = 3;
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.58 + pulse * 0.25).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 8, 52, rot, rot + Math.PI * 0.65);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 8, 52, rot + Math.PI, rot + Math.PI * 1.65);
        ctx.stroke();
      } else if (activeBossPhase === 'berserk_charge') {
        // Crimson-amber flaring battle ring
        const r = 48 + pulse * 8;
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 6, r, 0, Math.PI * 2);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = `rgba(249, 115, 22, ${(0.55 + pulse * 0.3).toFixed(2)})`;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p2Pt.x, p2Pt.y - 6, r - 8, 0, Math.PI * 2);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
        ctx.stroke();
      }
      ctx.restore();
    }

    // 0.5 Persistent Boss / Heal-Mirror Shield in front of P2 (zero shadowBlur; numeric HP shown once in #hp-text-p2)
    if (hasPersistentMirror) {
      const p2Pt = getFighterAnchor(2);
      const sx = p2Pt.x - 52;
      const sy = p2Pt.y - 6;
      const pulse = 0.5 + 0.5 * Math.sin(ts * 0.006);
      const rx = 20 + pulse * 3;
      const ry = 54 + pulse * 4;
      ctx.save();
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
        const px = sx + Math.cos(a) * rx;
        const py = sy + Math.sin(a) * ry;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(186, 230, 253, ${(0.34 + pulse * 0.14).toFixed(2)})`;
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.72 + pulse * 0.24).toFixed(2)})`;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.stroke();
      // Inner crystalline prism facet lines
      ctx.beginPath();
      ctx.moveTo(sx, sy - ry * 0.72);
      ctx.lineTo(sx - rx * 0.58, sy);
      ctx.lineTo(sx, sy + ry * 0.72);
      ctx.moveTo(sx - rx * 0.58, sy);
      ctx.lineTo(sx + rx * 0.58, sy);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
      ctx.stroke();
      ctx.restore();
    }

    // 1. Complex Shonen Manga VFX Effects
    enforceVfxCaps();
    for (let i = vfxEffects.length - 1; i >= 0; i--) {
      const e = vfxEffects[i];
      if (e.delay && e.delay > 0) {
        e.delay -= dtMs / 1000;
        continue;
      }
      const alpha = Math.max(0, Math.min(1, e.life));
      ctx.save();

      if (e.type === 'speedLines') {
        const cx = canvas.width * 0.5;
        const cy = canvas.height * 0.54;
        const maxR = Math.hypot(cx, cy) * 1.15;
        const spin = (1 - alpha) * 0.65;
        ctx.globalAlpha = alpha * 0.48;
        ctx.strokeStyle = e.color || '#fef08a';
        // Batched into 2 stroke() calls (thick 4px + thin 2px) instead of 34 per frame
        for (const isThick of [true, false]) {
          ctx.lineWidth = isThick ? 4 : 2;
          ctx.beginPath();
          for (let k = 0; k < 34; k++) {
            if ((k % 4 === 0) !== isThick) continue;
            const a = (k / 34) * Math.PI * 2 + spin;
            const cosA = Math.cos(a);
            const sinA = Math.sin(a);
            const inner = maxR * (0.34 + (k % 3) * 0.08);
            ctx.moveTo(cx + cosA * inner, cy + sinA * inner);
            ctx.lineTo(cx + cosA * maxR, cy + sinA * maxR);
          }
          ctx.stroke();
        }
      } else if (e.type === 'starburst') {
        const t = 1 - alpha;
        const outerR = Math.max(2, e.maxR * (0.45 + t * 0.72));
        const innerR = outerR * 0.36;
        ctx.globalAlpha = alpha;
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rot + t * 0.35);
        ctx.beginPath();
        for (let k = 0; k < e.spikes * 2; k++) {
          const r = k % 2 === 0 ? outerR : innerR;
          const a = (k * Math.PI) / e.spikes;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = e.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = e.edge;
        ctx.stroke();
      } else if (e.type === 'dashTrail') {
        // 方案 A：零 DOM 負擔動漫飛衝殘影氣團＋高速流線（Smear Lines）
        const cnt = e.count || 3;
        const dx = e.x2 - e.x1;
        const dy = e.y2 - e.y1;
        const dir = dx >= 0 ? 1 : -1;
        ctx.save();
        for (let k = 0; k < cnt; k++) {
          const t = (k + 0.35) / (cnt + 0.35);
          const px = e.x1 + dx * t;
          const py = e.y1 + dy * t;
          const fade = alpha * (0.24 + t * 0.42);
          ctx.globalAlpha = fade;
          ctx.fillStyle = k % 2 === 0 ? e.color : e.accent;
          ctx.beginPath();
          ctx.ellipse(px, py - 4, (e.isMecha ? 34 : 24) * (0.65 + t * 0.4), (e.isMecha ? 48 : 34) * (0.65 + t * 0.35), dir * 0.24, 0, Math.PI * 2);
          ctx.fill();
        }
        // 4 條平行高速衝刺殘影線
        ctx.lineCap = 'round';
        for (let s = 0; s < 4; s++) {
          const oy = (s - 1.5) * (e.isMecha ? 18 : 13);
          const startT = 0.06 + s * 0.05;
          const sx = e.x1 + dx * startT;
          const sy = e.y1 + dy * startT + oy;
          const ex = e.x2 - dir * (6 + s * 4);
          const ey = e.y2 + oy * 0.7;
          ctx.globalAlpha = alpha * (0.78 - s * 0.12);
          ctx.strokeStyle = (e.isMecha && s % 2 === 1) ? '#38bdf8' : e.color;
          ctx.lineWidth = (e.isMecha ? 6.5 : 4.5) * alpha;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1, 1.8 * alpha);
          ctx.beginPath();
          ctx.moveTo(sx + dx * 0.15, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
        ctx.restore();
      } else if (e.type === 'shockring') {
        const r = Math.max(2, e.maxR * (1.12 - alpha * 0.78));
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = Math.max(1, e.lineW * alpha);
        ctx.beginPath();
        ctx.ellipse(e.x, e.y, r, r * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === 'magicCircle') {
        e.rot += 0.075 * step;
        ctx.globalAlpha = Math.min(1, alpha * 1.4);
        ctx.translate(e.x, e.y);
        ctx.scale(1, e.ry / e.rx);
        ctx.rotate(e.rot);
        const R = e.rx * (0.92 + Math.sin((1 - alpha) * Math.PI) * 0.14);
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, R), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = e.accent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, R * 0.78), 0, Math.PI * 2);
        ctx.stroke();
        // 旋轉六芒星魔法陣
        for (let tri = 0; tri < 2; tri++) {
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const a = tri * (Math.PI / 3) + (k * Math.PI * 2) / 3;
            const px = Math.cos(a) * R * 0.76;
            const py = Math.sin(a) * R * 0.76;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      } else if (e.type === 'healPillar') {
        const w = Math.max(4, e.w * (0.7 + Math.sin(alpha * Math.PI) * 0.45));
        const grad = ctx.createLinearGradient(e.x, e.y, e.x, 0);
        grad.addColorStop(0, 'rgba(74, 222, 128, 0.75)');
        grad.addColorStop(0.5, 'rgba(254, 240, 138, 0.42)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.globalAlpha = alpha * 0.88;
        ctx.fillStyle = grad;
        ctx.fillRect(e.x - w / 2, 0, w, e.y);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(e.x - w * 0.16, 0, w * 0.32, e.y);
      } else if (e.type === 'megaBeam') {
        // 巨型烈焰超能氣功光束
        const t = 1 - alpha;
        const extend = Math.min(1, t * 5.2);
        const bx = e.x1 + (e.x2 - e.x1) * extend;
        const by = e.y1 + (e.y2 - e.y1) * extend;
        const pulse = 1 + Math.sin(t * 42) * 0.12;
        const beamW = Math.max(4, 62 * alpha * pulse);

        ctx.globalAlpha = Math.min(1, alpha * 1.25);
        ctx.lineCap = 'round';
        ctx.strokeStyle = e.color;
        ctx.lineWidth = beamW;
        ctx.beginPath();
        ctx.moveTo(e.x1, e.y1);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.strokeStyle = e.core;
        ctx.lineWidth = beamW * 0.62;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = beamW * 0.28;
        ctx.stroke();

        // 掌心發射能量球
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 6 * alpha;
        ctx.beginPath();
        ctx.arc(e.x1, e.y1, Math.max(4, 30 * alpha * pulse), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 沿光束滑動的氣壓環
        for (let r = 0; r < 3; r++) {
          const rt = (t * 2.6 + r * 0.33) % 1;
          if (rt <= extend) {
            const rx = e.x1 + (e.x2 - e.x1) * rt;
            const ry = e.y1 + (e.y2 - e.y1) * rt;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 3.5 * alpha;
            ctx.beginPath();
            ctx.ellipse(rx, ry, Math.max(2, 10 * alpha), Math.max(4, beamW * 0.72), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // 命中爆裂巨球
        if (extend >= 0.95) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
          ctx.beginPath();
          ctx.arc(e.x2, e.y2, Math.max(4, 56 * alpha * pulse), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.type === 'iceLance') {
        e.progress = Math.min(1, e.progress + 0.14 * step);
        const px = e.x1 + (e.x2 - e.x1) * e.progress;
        const py = e.y1 + (e.y2 - e.y1) * e.progress;
        const ang = Math.atan2(e.y2 - e.y1, e.x2 - e.x1);
        ctx.globalAlpha = alpha;
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
        ctx.lineWidth = 6 * alpha;
        ctx.beginPath();
        ctx.moveTo(-78, 0);
        ctx.lineTo(0, 0);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(28, 0);
        ctx.lineTo(-10, -9);
        ctx.lineTo(-24, 0);
        ctx.lineTo(-10, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (e.type === 'lightningBolt') {
        ctx.globalAlpha = alpha;
        const segs = 9;
        ctx.beginPath();
        ctx.moveTo(e.x1, e.y1);
        for (let s = 1; s < segs; s++) {
          const ratio = s / segs;
          const jx = e.x1 + (e.x2 - e.x1) * ratio + (Math.random() - 0.5) * 26;
          const jy = e.y1 + (e.y2 - e.y1) * ratio + (Math.random() - 0.5) * 52;
          ctx.lineTo(jx, jy);
        }
        ctx.lineTo(e.x2, e.y2);
        ctx.strokeStyle = e.glow;
        ctx.lineWidth = Math.max(2, 14 * alpha);
        ctx.lineJoin = 'miter';
        ctx.stroke();
        ctx.strokeStyle = e.color;
        ctx.lineWidth = Math.max(1, 5 * alpha);
        ctx.stroke();
      } else if (e.type === 'crossSlash') {
        const s = e.size * (0.75 + (1 - alpha) * 0.45);
        ctx.globalAlpha = alpha;
        ctx.translate(e.x, e.y);
        [-Math.PI / 4, Math.PI / 4].forEach(rot => {
          ctx.save();
          ctx.rotate(rot);
          ctx.fillStyle = e.color;
          ctx.strokeStyle = e.edge;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-s, 0);
          ctx.quadraticCurveTo(0, -14 * alpha, s, 0);
          ctx.quadraticCurveTo(0, 14 * alpha, -s, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
      } else if (e.type === 'starArrow') {
        e.progress = Math.min(1, e.progress + 0.13 * step);
        const px = e.x1 + (e.x2 - e.x1) * e.progress;
        const py = e.y1 + (e.y2 - e.y1) * e.progress;
        const ang = Math.atan2(e.y2 - e.y1, e.x2 - e.x1);
        ctx.globalAlpha = alpha;
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 5 * alpha;
        ctx.beginPath();
        ctx.moveTo(-58, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.4 * alpha;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(4, -7);
        ctx.lineTo(8, 0);
        ctx.lineTo(4, 7);
        ctx.closePath();
        ctx.fill();
      } else if (e.type === 'quakeWave') {
        const h = Math.max(4, e.maxH * Math.sin(alpha * Math.PI));
        const w = Math.max(4, e.maxW * (0.65 + (1 - alpha) * 0.5));
        ctx.globalAlpha = alpha * 0.92;
        const g = ctx.createLinearGradient(e.x, e.y, e.x, e.y - h);
        g.addColorStop(0, '#f59e0b');
        g.addColorStop(0.55, '#fef08a');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(e.x - w / 2, e.y);
        ctx.lineTo(e.x, e.y - h);
        ctx.lineTo(e.x + w / 2, e.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y, w * 0.85, Math.max(2, w * 0.24), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === 'starMeteor') {
        const t = 1 - alpha;
        const travel = Math.min(1, t * 2.4);
        const mx = e.x1 + (e.x2 - e.x1) * travel;
        const my = e.y1 + (e.y2 - e.y1) * travel;
        ctx.globalAlpha = Math.min(1, alpha * 1.3);
        const tail = ctx.createLinearGradient(e.x1, e.y1, mx, my);
        tail.addColorStop(0, 'rgba(236, 72, 153, 0)');
        tail.addColorStop(0.65, 'rgba(236, 72, 153, 0.85)');
        tail.addColorStop(1, '#fef08a');
        ctx.strokeStyle = tail;
        ctx.lineWidth = Math.max(4, 44 * alpha);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(e.x1, e.y1);
        ctx.lineTo(mx, my);
        ctx.stroke();
        ctx.fillStyle = e.core;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 5 * alpha;
        ctx.beginPath();
        ctx.arc(mx, my, Math.max(4, 28 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (travel >= 0.95) {
          const boomR = Math.max(6, 94 * (1 - alpha * 0.55));
          ctx.fillStyle = 'rgba(254, 240, 138, 0.82)';
          drawFiveStar(ctx, e.x2, e.y2, boomR, boomR * 0.42);
          ctx.strokeStyle = '#ec4899';
          ctx.lineWidth = 5 * alpha;
          ctx.stroke();
        }
      } else if (e.type === 'screenFlash') {
        // 動漫命中瞬間高光閃屏（純色矩形＋核心白光，免去每幀全畫布徑向漸層重繪）
        const flashAlpha = alpha * (e.maxAlpha || 0.28);
        ctx.globalAlpha = flashAlpha * 0.55;
        ctx.fillStyle = e.color || '#fde047';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = flashAlpha * 0.72;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(e.x || canvas.width * 0.5, e.y || canvas.height * 0.5, Math.max(canvas.width, canvas.height) * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'crescentSlash') {
        // 飛翔月牙劍氣／烈焰氣斬波（超帥動漫斬擊弧）
        e.progress = Math.min(1, (e.progress || 0) + (e.speed || 0.14) * step);
        const px = e.x1 + (e.x2 - e.x1) * e.progress;
        const py = e.y1 + (e.y2 - e.y1) * e.progress;
        const ang = Math.atan2(e.y2 - e.y1, e.x2 - e.x1);
        const sz = (e.size || 46) * (0.82 + e.progress * 0.45);
        ctx.globalAlpha = Math.min(1, alpha * 1.15);
        ctx.translate(px, py);
        ctx.rotate(ang);
        // 殘影拖尾
        for (let tr = 2; tr >= 1; tr--) {
          ctx.save();
          ctx.translate(-tr * 14, 0);
          ctx.globalAlpha = alpha * (0.28 / tr);
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.moveTo(sz * 0.55, 0);
          ctx.quadraticCurveTo(sz * 0.1, -sz * 0.95, -sz * 0.55, -sz * 0.78);
          ctx.quadraticCurveTo(sz * 0.08, 0, -sz * 0.55, sz * 0.78);
          ctx.quadraticCurveTo(sz * 0.1, sz * 0.95, sz * 0.55, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        // 外層發光月牙氣刃（雙層柔和光暈取代高成本 shadowBlur）
        ctx.fillStyle = e.color;
        ctx.globalAlpha = alpha * 0.32;
        ctx.beginPath();
        ctx.moveTo(sz * 0.74, 0);
        ctx.quadraticCurveTo(sz * 0.14, -sz * 1.18, -sz * 0.66, -sz * 0.96);
        ctx.quadraticCurveTo(sz * 0.14, 0, -sz * 0.66, sz * 0.96);
        ctx.quadraticCurveTo(sz * 0.14, sz * 1.18, sz * 0.74, 0);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = Math.min(1, alpha * 1.15);
        ctx.beginPath();
        ctx.moveTo(sz * 0.65, 0);
        ctx.quadraticCurveTo(sz * 0.12, -sz * 1.05, -sz * 0.58, -sz * 0.85);
        ctx.quadraticCurveTo(sz * 0.16, 0, -sz * 0.58, sz * 0.85);
        ctx.quadraticCurveTo(sz * 0.12, sz * 1.05, sz * 0.65, 0);
        ctx.closePath();
        ctx.fill();
        // 白熱鋒刃核心
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(sz * 0.54, 0);
        ctx.quadraticCurveTo(sz * 0.18, -sz * 0.62, -sz * 0.28, -sz * 0.52);
        ctx.quadraticCurveTo(sz * 0.24, 0, -sz * 0.28, sz * 0.52);
        ctx.quadraticCurveTo(sz * 0.18, sz * 0.62, sz * 0.54, 0);
        ctx.closePath();
        ctx.fill();
      } else if (e.type === 'helixBeam') {
        // 雙螺旋纏繞動漫氣功光束（附帶發射環與核心脈衝）
        const t = 1 - alpha;
        const extend = Math.min(1, t * 6.5 + 0.2);
        const dx = e.x2 - e.x1;
        const dy = e.y2 - e.y1;
        const len = Math.hypot(dx, dy) || 1;
        const ang = Math.atan2(dy, dx);
        const curLen = len * extend;
        const w = Math.max(2, (e.width || 16) * alpha);

        ctx.translate(e.x1, e.y1);
        ctx.rotate(ang);

        // 主光束外暈 + 白熱核心（分層筆劃取代 shadowBlur）
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(curLen, 0);

        ctx.globalAlpha = alpha * 0.3;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = w * 2.2;
        ctx.stroke();

        ctx.globalAlpha = Math.min(1, alpha * 1.2);
        ctx.lineWidth = w * 1.45;
        ctx.stroke();

        ctx.strokeStyle = e.accent || '#fef08a';
        ctx.lineWidth = w * 0.72;
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, w * 0.34);
        ctx.stroke();

        // 雙螺旋纏繞能量絲帶
        const amp = Math.max(6, w * 1.15);
        for (let strand = 0; strand < 2; strand++) {
          ctx.beginPath();
          const steps = 22;
          for (let s = 0; s <= steps; s++) {
            const st = s / steps;
            const sx = curLen * st;
            const env = Math.sin(st * Math.PI);
            const sy = Math.sin(st * Math.PI * 4.5 - t * 22 + strand * Math.PI) * amp * env;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = strand === 0 ? (e.accent || '#fef08a') : '#ffffff';
          ctx.lineWidth = Math.max(1.5, w * 0.24);
          ctx.stroke();
        }

        // 發射口衝擊能量環
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, 3 * alpha);
        ctx.beginPath();
        ctx.ellipse(8, 0, Math.max(2, 7 * alpha), Math.max(4, w * 1.45), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === 'impactPillar') {
        // 命中處沖天能量光柱
        const pw = Math.max(3, (e.width || 68) * Math.sin(alpha * Math.PI * 0.92));
        const ph = e.height || (canvas.height * 0.9);
        const grad = ctx.createLinearGradient(e.x, e.y + 34, e.x, e.y - ph);
        grad.addColorStop(0, e.color);
        grad.addColorStop(0.55, e.accent || '#fef08a');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = alpha * 0.85;
        ctx.fillStyle = grad;
        ctx.fillRect(e.x - pw / 2, e.y - ph, pw, ph + 34);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillRect(e.x - pw * 0.18, e.y - ph * 0.85, pw * 0.36, ph * 0.85 + 34);
      } else if (e.type === 'afterimageSlash') {
        // 高速斜切居合斬痕（帶柔和外暈＋白熱刀光）
        const s = (e.size || 78) * (0.72 + (1 - alpha) * 0.55);
        ctx.translate(e.x, e.y);
        ctx.rotate(e.angle || -0.65);
        ctx.fillStyle = e.color;
        ctx.globalAlpha = alpha * 0.32;
        ctx.beginPath();
        ctx.moveTo(-s * 1.08, 0);
        ctx.quadraticCurveTo(0, -21 * alpha, s * 1.08, 0);
        ctx.quadraticCurveTo(0, 21 * alpha, -s * 1.08, 0);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = Math.min(1, alpha * 1.25);
        ctx.beginPath();
        ctx.moveTo(-s, 0);
        ctx.quadraticCurveTo(0, -13 * alpha, s, 0);
        ctx.quadraticCurveTo(0, 13 * alpha, -s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-s * 0.85, 0);
        ctx.quadraticCurveTo(0, -5.5 * alpha, s * 0.85, 0);
        ctx.quadraticCurveTo(0, 5.5 * alpha, -s * 0.85, 0);
        ctx.closePath();
        ctx.fill();
      } else if (e.type === 'cometShot') {
        // 弧線飛襲星隕／元素彗星彈
        e.progress = Math.min(1, (e.progress || 0) + (e.speed || 0.13) * step);
        const pt = e.progress;
        const inv = 1 - pt;
        const cx = (e.x1 + e.x2) * 0.5;
        const cy = Math.min(e.y1, e.y2) - (e.arc || 75);
        const px = inv * inv * e.x1 + 2 * inv * pt * cx + pt * pt * e.x2;
        const py = inv * inv * e.y1 + 2 * inv * pt * cy + pt * pt * e.y2;
        const prevT = Math.max(0, pt - 0.22);
        const pInv = 1 - prevT;
        const tx = pInv * pInv * e.x1 + 2 * pInv * prevT * cx + prevT * prevT * e.x2;
        const ty = pInv * pInv * e.y1 + 2 * pInv * prevT * cy + prevT * prevT * e.y2;

        ctx.globalAlpha = Math.min(1, alpha * 1.2);
        const tg = ctx.createLinearGradient(tx, ty, px, py);
        tg.addColorStop(0, 'rgba(255,255,255,0)');
        tg.addColorStop(0.6, e.color);
        tg.addColorStop(1, '#ffffff');
        ctx.strokeStyle = tg;
        ctx.lineWidth = Math.max(2, (e.r || 12) * 1.25 * alpha);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();

        const starR = Math.max(4, (e.r || 12) * 1.3);
        ctx.globalAlpha = alpha * 0.42;
        ctx.fillStyle = e.color;
        drawFiveStar(ctx, px, py, starR * 1.55, starR * 0.72);
        ctx.globalAlpha = Math.min(1, alpha * 1.2);
        ctx.fillStyle = '#ffffff';
        drawFiveStar(ctx, px, py, starR, Math.max(2, (e.r || 12) * 0.55));
      }

      ctx.restore();
      e.life -= e.decay * step;
      if (e.life <= 0) vfxEffects.splice(i, 1);
    }

    // 2. Classic Energy Beams (normal attacks scaled by combo & compatibility)
    for (let i = vfxBeams.length - 1; i >= 0; i--) {
      const b = vfxBeams[i];
      const wm = b.widthMult || 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, b.life));
      ctx.strokeStyle = b.color;
      ctx.lineWidth = Math.max(1, (b.isSuper ? 28 : 13 * wm) * b.life);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      ctx.strokeStyle = b.accent;
      ctx.lineWidth = Math.max(1, (b.isSuper ? 12 : 5.5 * wm) * b.life);
      ctx.stroke();
      if (wm >= 1.8) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 2.5 * wm * b.life);
        ctx.stroke();
      }
      ctx.restore();
      b.life -= (b.isSuper ? 0.045 : (wm >= 1.8 ? 0.062 : 0.085)) * step;
      if (b.life <= 0) vfxBeams.splice(i, 1);
    }

    // 3. Multi-Shape Manga Particles (streak, cross, diamond, star5, rock, circle)
    if (vfxParticles.length) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = vfxParticles.length - 1; i >= 0; i--) {
        const p = vfxParticles[i];
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vy += (typeof p.gravity === 'number' ? p.gravity : 0.14) * step;
        p.life -= 0.03 * step;
        if (p.life <= 0) { vfxParticles.splice(i, 1); continue; }
        const r = Math.max(0.6, p.r * Math.min(1, p.life));
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;

        if (p.shape === 'streak') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.5, r * 0.72);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 2.8, p.y - p.vy * 2.8);
          ctx.stroke();
        } else if (p.shape === 'cross') {
          drawCrossStar(ctx, p.x, p.y, r * 1.65);
        } else if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - r * 1.4);
          ctx.lineTo(p.x + r * 0.85, p.y);
          ctx.lineTo(p.x, p.y + r * 1.4);
          ctx.lineTo(p.x - r * 0.85, p.y);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'star5') {
          drawFiveStar(ctx, p.x, p.y, r * 1.5, r * 0.65);
        } else if (p.shape === 'rock') {
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(p.x - r, p.y - r * 0.4);
          ctx.lineTo(p.x + r * 0.4, p.y - r);
          ctx.lineTo(p.x + r, p.y + r * 0.5);
          ctx.lineTo(p.x - r * 0.5, p.y + r);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 4. Floating damage / heal texts (bold manga style, clamped inside canvas bounds)
    if (vfxFloats.length > 0) {
      const isNarrow = canvas.width < 520;
      const floatSize = isNarrow ? 22 : 28;
      const strokeW = isNarrow ? 5 : 6;
      const padX = 12;
      ctx.save();
      ctx.font = `900 ${floatSize}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = strokeW;
      ctx.lineJoin = 'round';
      for (let i = vfxFloats.length - 1; i >= 0; i--) {
        const f = vfxFloats[i];
        f.y -= 1.25 * step;
        f.life -= 0.022 * step;
        if (f.life <= 0) { vfxFloats.splice(i, 1); continue; }
        if (f._measuredFont !== floatSize) {
          f._measuredFont = floatSize;
          f._measuredW = ctx.measureText(f.text).width;
        }
        const halfW = (f._measuredW || 0) * 0.5 + strokeW * 0.5;
        const minX = padX + halfW;
        const maxX = canvas.width - padX - halfW;
        const drawX = minX > maxX ? (canvas.width * 0.5) : Math.max(minX, Math.min(maxX, f.x));
        const drawY = Math.max(floatSize + 8, f.y);
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.4));
        ctx.strokeText(f.text, drawX, drawY);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, drawX, drawY);
      }
      ctx.restore();
    }

    vfxRaf = requestAnimationFrame(draw);
  }
  vfxRaf = requestAnimationFrame(draw);
}
