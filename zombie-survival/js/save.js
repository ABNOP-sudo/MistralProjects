import { TILE, SAVE_KEY } from './config.js';
import { World } from './world.js';
import { resetSid } from './structures.js';
import { Survivor, setIdCounter } from './survivor.js';

const PREFIX = 'ZSAVE1:';

function bytesToB64(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function jsonToB64(obj) {
  return bytesToB64(new TextEncoder().encode(JSON.stringify(obj)));
}


function b64ToJson(b64) {
  return JSON.parse(new TextDecoder().decode(b64ToBytes(b64)));
}

export function encodeSave(obj) {
  const b64 = jsonToB64(obj);
  const lines = [];
  for (let i = 0; i < b64.length; i += 80) lines.push(b64.slice(i, i + 80));
  return PREFIX + '\n' + lines.join('\n');
}

export function decodeSave(text) {
  const clean = text.replace(/\s+/g, '');
  if (!clean.startsWith('ZSAVE1:')) throw new Error('Это не код сохранения Последнего Рассвета');
  return b64ToJson(clean.slice('ZSAVE1:'.length));
}

export function storageGet() {
  try { return localStorage.getItem(SAVE_KEY); } catch { return null; }
}

export function storageSet(code) {
  try { localStorage.setItem(SAVE_KEY, code); return true; } catch { return false; }
}

export function storageClear() {
  try { localStorage.removeItem(SAVE_KEY); } catch { }
}

export function serialize(game) {
  return {
    v: 1,
    seed: game.world.seed,
    day: game.day,
    time: game.time,
    night: game.night,
    res: { ...game.res },
    player: { x: game.player.x, y: game.player.y, hp: game.player.hp },
    diffs: (() => {
      const p = game.world.pristine;
      const out = [];
      for (let i = 0; i < game.world.grid.length; i++) {
        if (game.world.grid[i] !== p[i]) out.push(i, game.world.grid[i]);
      }
      return out;
    })(),
    damage: [...game.world.damage],
    crates: game.world.crates.map((c) => ({ tx: c.tx, ty: c.ty })),
    structures: game.structures.list.map((s) => ({
      id: s.id, type: s.type, tx: s.tx, ty: s.ty, hp: s.hp,
      farmState: s.farmState, growth: s.growth, occ: s.occupantId,
      store: s.store && Object.keys(s.store).length ? s.store : undefined,
    })),
    survivors: game.survivors.map((s) => ({ id: s.id, name: s.name, x: s.x, y: s.y, state: s.state })),
    jobs: game.colony.residents
      .filter((r) => r.job)
      .map((r) => ({ id: r.id, job: { type: r.job.type, id: r.job.id } })),
  };
}

export function applySave(game, data) {
  if (!data || data.v !== 1) throw new Error('Неверная версия сохранения');

  const world = new World(data.seed);
  if (data.diffs) {
    for (let k = 0; k < data.diffs.length; k += 2) {
      world.grid[data.diffs[k]] = data.diffs[k + 1];
    }
  }
  world.pristine = world.grid.slice();
  world.damage = new Map(data.damage);
  const crateSpots = new Set(data.crates.map((c) => `${c.tx},${c.ty}`));
  world.crates = world.crates.filter((c) => crateSpots.has(`${c.tx},${c.ty}`));
  world.buildObstacles();
  world.rebuildMinimap();
  game.world = world;

  const defs = game.buildStatic.STRUCTS;
  resetSid(0);
  game.structures.list = data.structures.map((s) => {
    const def = defs[s.type] || defs.wall;
    return {
      id: s.id, type: s.type, tx: s.tx, ty: s.ty, w: def.w, h: def.h,
      hp: s.hp, maxHp: def.hp,
      farmState: s.farmState, growth: s.growth, occupantId: null,
      store: s.store || {},
      x: s.tx * TILE, y: s.ty * TILE,
      cx: s.tx * TILE + (def.w * TILE) / 2,
      cy: s.ty * TILE + (def.h * TILE) / 2,
    };
  });
  const maxSid = game.structures.list.reduce((m, s) => Math.max(m, s.id), 0);
  resetSid(maxSid);

  setIdCounter(0);
  const recByOldId = new Map();
  game.survivors = [];
  for (const sv of data.survivors) {
    const rec = new Survivor(sv.x, sv.y, sv.name);
    rec.state = sv.state;
    recByOldId.set(sv.id, rec);
    game.survivors.push(rec);
  }
  for (const s of game.structures.list) {
    if (s.occ) {
      const rec = recByOldId.get(s.occ);
      if (rec) {
        rec.bed = s;
        s.occupantId = rec.id;
      }
    }
  }

  game.colony.residents = game.survivors.filter((s) => s.state === 'resident');
  for (const r of game.colony.residents) r.job = null;
  for (const j of data.jobs) {
    const rec = recByOldId.get(j.id);
    const st = game.structures.list.find((s) => s.id === j.job.id);
    if (rec && st) rec.job = { type: j.job.type, id: st.id };
  }

  game.res = { ...game.res, ...data.res };
  game.player.x = data.player.x;
  game.player.y = data.player.y;
  game.player.hp = data.player.hp;
  game.day = data.day;
  game.time = data.time;
  game.night = data.night;
  game.zombies = [];
  game.bullets = [];
  game.spawnT = 0;
}

export function autoSave(game) {
  try {
    storageSet(encodeSave(serialize(game)));
    return true;
  } catch {
    return false;
  }
}

export function hasAutoSave() {
  return !!storageGet();
}
