// Game state: the tailor, the twelve patches, monsters, thread links, loot,
// floor progression plus RPG hybrid: XP, Stitch Lv 1-5, stats, buffs.

import { PATCHES, FLOORS, ROOM, VIEW, WORLD, ZOOM, MONSTERS, BOSSES, XP_LEVELS, BUFFS, BUFF_ORDER, LIFT_REQUIREMENTS } from './config.js';

// Room counts grow with depth: Floor 1 = patches 0-2 (3 rooms),
// Floor 2 = patches 3-6 (4 rooms), Floor 3 = patches 7-11 (5 rooms).
export function floorOf(patchIndex) { return patchIndex < 3 ? 0 : patchIndex < 7 ? 1 : 2; }

export function createGame() {
  return {
    mode: 'title', // title | play | map | pause | gallery | levelup | win | lose
    patch: 0,
    mapFloor: 0, // floor shown by the Tab map; opening it resets to yours
    visited: new Set([0]),
    cleared: new Set(),
    takenLoot: new Set(), // "patch:lootIndex" — picked-up loot never returns
    time: 0,
    shake: 0,
    player: {
      x: 178, y: 388, vx: 0, vy: 0, r: 22, hp: 5, maxHp: 5,
      face: 1, walk: 0, hurtT: 0, pokeT: 0, shield: false,
    },
    inventory: [null, null, null],
    keys: 0,
    hasThimble: false, // Golden Thimble actually picked up (lift gate)
    liftNotice: null, // { title, lines, t } shown when a lift refuses
    monsters: [],
    loot: [],
    links: [], // arrays of monster ids stitched together
    selected: null,
    floaters: [],
    particles: [],
    banner: null,
    boss: null,
    zoom: ZOOM.def,
    xp: 0, level: 1, pendingLevels: 0, levelChoices: [], galleryReturn: 'play',
    // seconds remaining per timed buff; 0 = inactive. Re-pickup refreshes
    // the timer and refills charges to cap — buffs never stack.
    buffs: { velvet: 0, swift: 0, long: 0, iron: 0, sharp: 0 },
    buffCharges: { velvet: 0, swift: 0, long: 0, iron: 0, sharp: 0 },
    shieldCharges: 0,
    stats: { stitches: 0, drags: 0, patchesCleared: 0 },
  };
}

let nextId = 1;

// Camera over the 960x600 world layer: at default zoom 0.80 the whole
// wider arena sits in frame; zoomed in it follows the tailor, clamped so
// the view never leaves the world. Render and click conversion share
// this, so stitch clicks land right at every zoom.
export function cameraFor(game) {
  const z = Math.max(ZOOM.min, Math.min(ZOOM.max, game.zoom || ZOOM.def));
  const halfW = VIEW.w / 2 / z, halfH = VIEW.h / 2 / z;
  const cx = halfW >= WORLD.w / 2 ? WORLD.w / 2
    : Math.max(halfW, Math.min(WORLD.w - halfW, game.player.x));
  const cy = halfH >= WORLD.h / 2 ? WORLD.h / 2
    : Math.max(halfH, Math.min(WORLD.h - halfH, game.player.y));
  return { cx, cy, z };
}

export function screenToWorld(game, sx, sy) {
  const { cx, cy, z } = cameraFor(game);
  return { x: cx + (sx - VIEW.w / 2) / z, y: cy + (sy - VIEW.h / 2) / z };
}

export function worldToScreen(game, wx, wy) {
  const { cx, cy, z } = cameraFor(game);
  return { x: VIEW.w / 2 + (wx - cx) * z, y: VIEW.h / 2 + (wy - cy) * z };
}

export function loadPatch(game, index, entrySide = 'west') {
  game.patch = index;
  game.visited.add(index);
  game.selected = null;
  game.links = [];
  game.floaters = [];
  const def = PATCHES[index];
  const floor = floorOf(index);
  const mended = game.cleared.has(index);
  // A mended patch stays mended: its monsters never respawn on re-entry,
  // so backtracking through the graph is clean. Unmended patches spawn
  // fresh, and loot only returns if it was never picked up.
  // Deeper = harder: monster HP/SPD/ATK scale per floor (see FLOORS
  // difficulty), and every monster carries its floor level label.
  const diff = FLOORS[floor].difficulty;
  game.monsters = mended ? [] : def.monsters.map(([kind, x, y]) => {
    const scaledHp = Math.ceil(MONSTERS[kind].hp * diff.hpMul);
    return {
      id: nextId++, kind, x, y, vx: 0, vy: 0,
      r: MONSTERS[kind].r, hp: scaledHp, maxHp: scaledHp, baseHp: MONSTERS[kind].hp,
      atk: 1 + diff.atkBonus, spdMul: diff.spdMul, monLv: diff.monLv,
      xp: MONSTERS[kind].xp, xpGiven: false,
      state: 'roam', t: 0.8 + Math.random() * 1.4, hurtT: 0, dragT: 0, dead: false,
      chargeDir: { x: 1, y: 0 }, phase: Math.random() * 6.28,
    };
  });
  game.loot = def.loot.map(([kind, x, y], lootIndex) => ({
    kind, x, y, lootIndex,
    taken: game.takenLoot.has(`${index}:${lootIndex}`),
    bob: Math.random() * 6,
  }));
  // One boss per floor at the lift gate; a defeated boss never respawns
  // because its patch stays in the cleared set.
  game.boss = def.boss && !game.cleared.has(index)
    ? { kind: def.boss, x: 480, y: def.boss === 'titan' ? 330 : 304,
        hp: BOSSES[def.boss].hp, maxHp: BOSSES[def.boss].hp, xp: BOSSES[def.boss].xp,
        phase: 1, state: 'idle', t: 2.2, hurtT: 0, linked: false, bladesLinked: false,
        tx: 480, ty: 420, vx: 0, attacks: 0 }
    : null;
  const p = game.player;
  // spawn just inside the door we came through (graph backtracking included)
  const midX = (ROOM.x0 + ROOM.x1) / 2, midY = (ROOM.y0 + ROOM.y1) / 2;
  if (entrySide === 'E') { p.x = ROOM.x1 - 72; p.y = midY; }
  else if (entrySide === 'N') { p.x = midX; p.y = ROOM.y0 + 64; }
  else if (entrySide === 'S') { p.x = midX; p.y = ROOM.y1 - 58; }
  else { p.x = ROOM.x0 + 72; p.y = midY; }
  p.vx = 0; p.vy = 0;
  applyFloorProgression(game, floor);
  game.banner = {
    text: `${FLOORS[floor].name} · ${def.title}`,
    sub: mended ? 'Patch mended — doors open, no monsters return' : floorHint(game, floor),
    t: 3.2,
  };
}

function floorHint(game, floor) {
  if (floor === 0) return 'Click two monsters to stitch them. Let the beetle drag its partner.';
  if (floor === 1) return 'Golden thimble shield. Now stitch a chain of three.';
  return 'Golden needle. Press E for knot pull. Stitch the scissor blades.';
}

export function applyFloorProgression(game, floor) {
  const p = game.player;
  const wantHp = FLOORS[floor].hp;
  if (p.maxHp < wantHp) { p.maxHp = wantHp; p.hp = Math.min(p.maxHp, p.hp + 2); }
  if (floor >= 1) p.shield = true;
}

export function maxChain(game) { return floorOf(game.patch) >= 1 ? 3 : 2; }
export function buffActive(game, kind) { return game.buffs[kind] > 0; }
export function chainRange(game) { return 600 + (buffActive(game, 'long') ? 130 : 0); }
export function levelForXp(xp) {
  let lv = 1;
  XP_LEVELS.forEach((need, i) => { if (xp >= need) lv = i + 1; });
  return lv;
}
// Derived RPG stats: every HUD number is computed from floor + buffs here,
// and main.js reads the same values for speed, poke damage and defence.
export function playerStats(game) {
  const floor = floorOf(game.patch);
  return {
    hp: game.player.hp, maxHp: game.player.maxHp,
    atk: 1 + (floor >= 2 ? 1 : 0) + (buffActive(game, 'sharp') ? 1 : 0),
    def: (floor >= 1 ? 1 : 0) + (buffActive(game, 'iron') ? 1 : 0),
    spd: 215 + (floor >= 2 ? 10 : 0) + (buffActive(game, 'swift') ? 28 : 0),
    chain: maxChain(game), range: chainRange(game),
  };
}
export function hasKnotPull(game) { return floorOf(game.patch) >= 2; }
export function goldenNeedle(game) { return floorOf(game.patch) >= 2; }

// Explicit upward-lift checklist: boss + key + Stitch level (+ thimble).
export function liftChecklist(game, fromFloor = floorOf(game.patch)) {
  const req = LIFT_REQUIREMENTS.find((r) => r.fromFloor === fromFloor);
  if (!req) return null;
  const lines = [
    { label: `Defeat ${BOSSES[req.boss].name}`, ok: game.cleared.has(req.bossPatch) },
    { label: 'Brass Button Key', ok: game.inventory.includes('key') },
    { label: `Stitch Lv ${req.level} (now Lv ${game.level})`, ok: game.level >= req.level },
  ];
  if (req.thimble) {
    lines.push({ label: 'Golden Thimble equipped',
      ok: game.hasThimble || game.inventory.includes('thimble') });
  }
  return { req, lines, ready: lines.every((l) => l.ok) };
}

export function roomCleared(game) {
  if (game.cleared.has(game.patch)) return true;
  if (game.boss) return false;
  return game.monsters.every((m) => m.dead);
}

export function addFloater(game, x, y, text, color = '#f4ead2', size = 20) {
  game.floaters.push({ x, y, text, color, size, t: 1.1 });
}

export function burst(game, x, y, color, n = 12) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const sp = 40 + Math.random() * 90;
    game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, t: 0.55, color });
  }
}

export function giveItem(game, kind) {
  const slot = game.inventory.indexOf(null);
  if (slot >= 0) game.inventory[slot] = kind;
  return slot >= 0;
}

// Timed + charge buffs: a buff ends when its timer OR its charges hit
// zero. Re-activating refreshes the timer and refills charges up to the
// cap (no stat stacking, no second Velvet heal). Expiry fully reverts
// the stat effect; Velvet expiry clamps HP safely, never kills.
export function activateBuff(game, kind) {
  const wasActive = buffActive(game, kind);
  game.buffs[kind] = BUFFS[kind].duration;
  game.buffCharges[kind] = Math.min(BUFFS[kind].charges,
    game.buffCharges[kind] + BUFFS[kind].charges);
  if (!wasActive && kind === 'velvet') {
    game.player.maxHp += 2;
    game.player.hp = Math.min(game.player.maxHp, game.player.hp + 2);
  }
  if (kind === 'iron') game.shieldCharges = game.buffCharges.iron;
  return { refreshed: wasActive, duration: BUFFS[kind].duration, charges: game.buffCharges[kind] };
}

function expireBuff(game, kind) {
  game.buffs[kind] = 0;
  game.buffCharges[kind] = 0;
  if (kind === 'velvet') {
    game.player.maxHp = Math.max(1, game.player.maxHp - 2);
    if (game.player.hp > game.player.maxHp) game.player.hp = game.player.maxHp;
    if (game.player.hp < 1) game.player.hp = 1;
  }
  if (kind === 'iron') game.shieldCharges = 0;
}

export function tickBuffs(game, dt) {
  const expired = [];
  for (const kind of BUFF_ORDER) {
    if (game.buffs[kind] <= 0) continue;
    game.buffs[kind] -= dt;
    if (game.buffs[kind] > 0) continue;
    expireBuff(game, kind);
    expired.push(kind);
  }
  return expired;
}

// Spend one charge for a real use (poke hit, stitch link, block, hit
// taken, patch entered). Returns true when that spend ended the buff.
export function consumeBuffCharge(game, kind) {
  if (!buffActive(game, kind)) return false;
  game.buffCharges[kind] = Math.max(0, game.buffCharges[kind] - 1);
  if (kind === 'iron') game.shieldCharges = game.buffCharges.iron;
  if (game.buffCharges[kind] > 0) return false;
  expireBuff(game, kind);
  return true;
}
