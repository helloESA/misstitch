// MISSTITCH — game state, input and simulation.
// A tailor doll, one red thread, and a sewing box that bites back.
import { VIEW, ROOM, MONSTERS, BOSSES, BUFFS, ITEMS, LEVELS, SCALING, clamp, dist } from './config.js';
import { PATCHES, liftRequirements, DOOR_POS, OPPOSITE } from './world.js';
import { sfx } from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;

const S = {
  mode: 'title', // title | play | pause | map | gallery | levelup | dead | win
  patch: 0, time: 0, zoom: 0.72, shake: 0,
  player: { x: 140, y: 224, r: 15, hp: 5, face: 1, walk: 0, hurtCd: 0, pokeCd: 0 },
  monsters: [], loot: [], floaters: [], particles: [],
  selected: null, link: null, dragTimer: 2,
  xp: 0, level: 1, keys: 0, items: new Set(), buffs: {},
  mended: new Set(), takenLoot: new Set(), bossesDown: new Set(), seen: new Set([0]),
  banner: null, notice: null, mapFloor: 0, levelChoices: [], pendingLevels: 0,
  kills: 0, stitches: 0, muted: false, hint: '',
};
window.__MS = S;

export function stats() {
  const b = S.buffs;
  return {
    maxHp: 5 + (S.level >= 3 ? 1 : 0) + (S.level >= 5 ? 1 : 0) + (b.velvet ? 2 : 0),
    atk: 1 + (S.items.has('needle') ? 1 : 0) + (b.sharp ? 1 : 0),
    def: (S.items.has('thimble') ? 1 : 0) + (b.iron ? 1 : 0),
    spd: 168 * (b.swift ? 1.18 : 1),
    chain: 1 + (S.items.has('scarf') ? 1 : 0) + (b.thread ? 1 : 0),
  };
}
function floater(x, y, text, color = '#f2e4c4') {
  S.floaters.push({ x, y, text, color, t: 0, life: 1.5 });
}
function burst(x, y, color, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110;
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: 0.5 + Math.random() * 0.4, color });
  }
}
function notice(text) { S.notice = { text, t: 0 }; }

function spawnPatch(idx, entryDir) {
  S.patch = idx; S.seen.add(idx);
  const p = PATCHES[idx], sc = SCALING[p.floor];
  S.selected = null; S.link = null; S.monsters = []; S.loot = [];
  const cleared = S.mended.has(idx);
  if (!cleared) {
    for (const [type, x, y] of p.monsters) S.monsters.push(makeMonster(type, x, y, sc));
    if (p.boss && !S.bossesDown.has(p.boss)) S.monsters.push(makeBoss(p.boss, sc));
  }
  p.loot.forEach(([item, x, y], i) => {
    if (!S.takenLoot.has(idx + ':' + i)) S.loot.push({ item, x, y, idx: i, bob: Math.random() * 6 });
  });
  const entry = entryDir ? DOOR_POS[OPPOSITE[entryDir]] : { x: 140, y: 224 };
  S.player.x = clamp(entry.x, 50, ROOM.w - 50);
  S.player.y = clamp(entry.y, 50, ROOM.h - 50);
  if (entryDir === 'east') S.player.x = ROOM.w - 60;
  if (entryDir === 'west') S.player.x = 60;
  if (entryDir === 'north') S.player.y = 60;
  if (entryDir === 'south') S.player.y = ROOM.h - 60;
  S.banner = { title: `FLOOR ${p.floor + 1} · ${p.name.toUpperCase()}`, sub: cleared ? 'PATCH MENDED' : p.objective, t: 0 };
  spendBuff('swift');
  if (p.boss && S.monsters.some(m => m.boss)) sfx.boss();
}
function makeMonster(type, x, y, sc) {
  const d = MONSTERS[type];
  const hp = Math.max(1, Math.round(d.hp * sc.hp));
  return { type, def: d, name: d.name, x, y, r: d.r, hp, maxHp: hp, atk: d.atk + sc.atk,
    spd: d.spd * sc.spd, xp: d.xp, boss: false, mode: 'roam', t: Math.random() * 2,
    vx: 0, vy: 0, tele: 0, dirx: 1, diry: 0, stun: 0, flash: 0, phase: 1, seed: Math.random() * 9 };
}
function makeBoss(type, sc) {
  const d = BOSSES[type];
  return { type, def: d, name: d.name, x: 620, y: 224, r: d.r, hp: d.hp, maxHp: d.hp,
    atk: d.atk, spd: d.spd, xp: d.xp, boss: true, mode: 'roam', t: 1.2,
    vx: 0, vy: 0, tele: 0, dirx: -1, diry: 0, stun: 0, flash: 0, phase: 1, seed: 3 };
}

// --- collision: circles sliding along fabric rectangles -------------------
function collide(e) {
  e.x = clamp(e.x, e.r + 8, ROOM.w - e.r - 8);
  e.y = clamp(e.y, e.r + 8, ROOM.h - e.r - 8);
  for (const o of PATCHES[S.patch].obstacles) {
    const nx = clamp(e.x, o.x, o.x + o.w), ny = clamp(e.y, o.y, o.y + o.h);
    const dx = e.x - nx, dy = e.y - ny, d2 = dx * dx + dy * dy;
    if (d2 < e.r * e.r) {
      if (d2 > 0.01) { const d = Math.sqrt(d2); e.x = nx + dx / d * e.r; e.y = ny + dy / d * e.r; }
      else e.y = o.y - e.r;
      e.hitObstacle = o;
    }
  }
}
function segmentBlocked(x1, y1, x2, y2) {
  // Only tall seam partitions stop the thread; low buttons/cushions don't.
  for (const o of PATCHES[S.patch].obstacles) {
    if (o.kind !== 'seam') continue;
    for (let t = 0.05; t < 1; t += 0.04) {
      const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      if (x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h) return true;
    }
  }
  return false;
}

// --- buffs: timer and charges, whichever runs out first ------------------
function grantBuff(id) {
  const d = BUFFS[id];
  S.buffs[id] = { t: d.dur, charges: d.charges };
  floater(S.player.x, S.player.y - 34, d.name + '!', '#e8c877');
  if (id === 'velvet') S.player.hp = Math.min(stats().maxHp, S.player.hp + 2);
}
function spendBuff(id) {
  const b = S.buffs[id]; if (!b) return;
  if (--b.charges <= 0) { delete S.buffs[id]; floater(S.player.x, S.player.y - 30, BUFFS[id].name + ' spent', '#cbb98f'); }
}
function tickBuffs(dt) {
  for (const id of Object.keys(S.buffs)) {
    S.buffs[id].t -= dt;
    if (S.buffs[id].t <= 0) { delete S.buffs[id]; floater(S.player.x, S.player.y - 30, BUFFS[id].name + ' faded', '#cbb98f'); }
  }
  S.player.hp = Math.min(S.player.hp, stats().maxHp);
}

// --- damage, XP, death ----------------------------------------------------
function damageMonster(m, amount, why) {
  if (m.hp <= 0) return;
  if (m.def.behavior === 'shell' && m.mode === 'shell' && why === 'poke') {
    floater(m.x, m.y - m.r - 14, 'SHELL!', '#cbb98f'); sfx.bonk(); return;
  }
  m.hp -= amount; m.flash = 0.15;
  floater(m.x, m.y - m.r - 16, '-' + amount, '#ff7a6b');
  burst(m.x, m.y, m.def.trim, 7);
  if (m.boss && m.phase === 1 && m.hp <= m.maxHp / 2 && m.hp > 0) {
    m.phase = 2; m.spd *= 1.25; S.shake = 0.35; sfx.boss();
    floater(m.x, m.y - m.r - 34, 'PHASE 2!', '#ff7a6b');
    notice(m.name + ' changes its stitch!');
  }
  if (m.hp <= 0) killMonster(m);
}
function killMonster(m) {
  S.kills++; burst(m.x, m.y, m.def.body, 18); burst(m.x, m.y, '#d64541', 8);
  floater(m.x, m.y - 20, '+' + m.xp + ' XP', '#e8c877');
  if (S.link && (S.link.a === m || S.link.b === m)) S.link = null;
  if (S.selected === m) S.selected = null;
  S.monsters = S.monsters.filter(x => x !== m);
  if (m.boss) {
    S.bossesDown.add(m.type); S.shake = 0.5;
    notice(m.name + ' unstitched!');
    if (m.type === 'scissors') { S.mode = 'win'; sfx.win(); }
  }
  gainXp(m.xp);
  if (S.monsters.length === 0 && S.mode === 'play') {
    S.mended.add(S.patch); sfx.door();
    notice('PATCH MENDED — doors open');
  }
}
function gainXp(n) {
  S.xp += n;
  while (S.level < 5 && S.xp >= LEVELS[S.level]) { S.level++; S.pendingLevels++; }
  if (S.pendingLevels > 0 && S.mode === 'play') openLevelUp();
}
function openLevelUp() {
  const ids = Object.keys(BUFFS).sort(() => Math.random() - 0.5);
  S.levelChoices = ids.slice(0, 3); S.mode = 'levelup'; sfx.level();
}
function hurtPlayer(amount, fromX, fromY) {
  const p = S.player;
  if (p.hurtCd > 0 || S.mode !== 'play') return;
  if (S.buffs.iron && amount > 0) {
    spendBuff('iron'); p.hurtCd = 0.8;
    floater(p.x, p.y - 32, 'BLOCKED!', '#e8c877'); sfx.bonk(); return;
  }
  const dmg = Math.max(1, amount - stats().def);
  p.hp -= dmg; p.hurtCd = 0.9; S.shake = 0.3; sfx.hurt();
  const d = Math.max(1, Math.hypot(p.x - fromX, p.y - fromY));
  p.x += (p.x - fromX) / d * 26; p.y += (p.y - fromY) / d * 26; collide(p);
  burst(p.x, p.y, '#d64541', 10);
  if (p.hp <= 0) { p.hp = 0; S.mode = 'dead'; }
}

// --- monster behaviour -----------------------------------------------------
function moveToward(m, tx, ty, speed, dt) {
  const d = Math.max(1, Math.hypot(tx - m.x, ty - m.y));
  m.x += (tx - m.x) / d * speed * dt;
  m.y += (ty - m.y) / d * speed * dt;
  m.dirx = (tx - m.x) / d; m.diry = (ty - m.y) / d;
}
function startTelegraph(m, dur, speed) {
  const p = S.player, d = Math.max(1, dist(m, p));
  m.mode = 'tele'; m.tele = dur; m.chargeSpeed = speed;
  m.dirx = (p.x - m.x) / d; m.diry = (p.y - m.y) / d; // locked: sidestep it
}
function updateMonster(m, dt) {
  const p = S.player, d = dist(m, p), b = m.def.behavior;
  m.t -= dt; m.flash = Math.max(0, m.flash - dt);
  if (m.stun > 0) { m.stun -= dt; collide(m); return; }
  if (m.mode === 'tele') {
    m.tele -= dt;
    if (m.tele <= 0) { m.mode = 'charge'; m.t = b === 'titan' ? 0.9 : 0.48; sfx.drag(); }
    return;
  }
  if (m.mode === 'charge') {
    m.x += m.dirx * m.chargeSpeed * dt; m.y += m.diry * m.chargeSpeed * dt;
    const before = { x: m.x, y: m.y }; collide(m);
    if (Math.hypot(m.x - before.x, m.y - before.y) > 2) { // bonk
      m.stun = 0.9; m.mode = 'roam'; m.t = 1.4; sfx.bonk();
      floater(m.x, m.y - m.r - 14, 'BONK!', '#e8c877');
      if (S.link && (S.link.a === m || S.link.b === m)) damageMonster(m, 1, 'bonk');
    }
    if (m.t <= 0) { m.mode = 'roam'; m.t = 1.1 + Math.random(); }
    return;
  }
  if (m.mode === 'slamTele') {
    m.tele -= dt;
    if (m.tele <= 0) {
      m.mode = 'roam'; m.t = m.phase === 2 ? 1.1 : 1.7; S.shake = Math.max(S.shake, 0.25); sfx.bonk();
      burst(m.x, m.y, '#cbb98f', 14);
      if (dist(m, p) < 118) hurtPlayer(m.atk, m.x, m.y);
      if (m.boss && m.phase === 2 && !m.secondSlam) { m.secondSlam = true; m.mode = 'slamTele'; m.tele = 0.45; }
      else m.secondSlam = false;
    }
    return;
  }
  switch (b) {
    case 'weave': {
      const w = Math.sin(S.time * 5 + m.seed) * 0.8;
      moveToward(m, p.x + Math.cos(S.time * 3 + m.seed) * 60, p.y + w * 70, m.spd, dt);
      if (m.t <= 0 && d < 240) { startTelegraph(m, 0.35, 330); m.t = 2.2; }
      break; }
    case 'charge': case 'dash': case 'coil': case 'pounce': case 'swoop':
      moveToward(m, p.x, p.y, m.spd, dt);
      if (m.t <= 0 && d < 300 && d > 60) {
        startTelegraph(m, b === 'coil' ? 0.65 : 0.5, b === 'swoop' ? 400 : 350);
        m.t = 2 + Math.random();
      }
      break;
    case 'slam': case 'warden':
      moveToward(m, p.x, p.y, m.spd, dt);
      if (m.t <= 0 && d < 150) { m.mode = 'slamTele'; m.tele = m.phase === 2 ? 0.55 : 0.8; }
      break;
    case 'titan':
      moveToward(m, p.x, p.y, m.spd, dt);
      if (m.t <= 0 && d < 380) { startTelegraph(m, m.phase === 2 ? 0.55 : 0.75, 330); m.t = 2.4; }
      break;
    case 'scissors':
      moveToward(m, p.x, p.y, m.spd, dt);
      if (m.t <= 0 && d < 340) { startTelegraph(m, 0.5, 390); m.t = m.phase === 2 ? 1.5 : 2.2; }
      break;
    case 'orbit': {
      const a = Math.atan2(m.y - p.y, m.x - p.x) + dt * 1.5;
      moveToward(m, p.x + Math.cos(a) * 135, p.y + Math.sin(a) * 135, m.spd, dt);
      if (m.t <= 0) { startTelegraph(m, 0.4, 360); m.t = 2.6; }
      break; }
    case 'blink':
      moveToward(m, p.x, p.y, m.spd, dt);
      if (m.t <= 0) {
        burst(m.x, m.y, '#e8e4d8', 8);
        const a = Math.random() * Math.PI * 2;
        m.x = clamp(p.x + Math.cos(a) * 120, 50, ROOM.w - 50);
        m.y = clamp(p.y + Math.sin(a) * 120, 50, ROOM.h - 50);
        collide(m); m.t = 2.6;
      }
      break;
    case 'strafe': {
      const a = Math.atan2(m.y - p.y, m.x - p.x) + dt * 0.9;
      moveToward(m, p.x + Math.cos(a) * 150, p.y + Math.sin(a) * 150, m.spd, dt);
      if (m.t <= 0 && d < 280) { startTelegraph(m, 0.45, 320); m.t = 2.4; }
      break; }
    case 'hop':
      if (m.t <= 0) { m.hopT = 0.42; m.t = 1.1; const dd = Math.max(1, d);
        m.vx = (p.x - m.x) / dd * 240; m.vy = (p.y - m.y) / dd * 240; }
      if (m.hopT > 0) { m.hopT -= dt; m.x += m.vx * dt; m.y += m.vy * dt; }
      break;
    case 'burrow':
      m.buried = (S.time + m.seed) % 3 > 1.9;
      moveToward(m, p.x, p.y, m.spd * (m.buried ? 1.7 : 0.8), dt);
      break;
    case 'shell':
      if (m.t <= 0) { m.mode = m.mode === 'shell' ? 'roam' : 'shell'; m.t = m.mode === 'shell' ? 1.6 : 2.2; }
      if (m.mode !== 'shell') moveToward(m, p.x, p.y, m.spd, dt);
      break;
    default: moveToward(m, p.x, p.y, m.spd, dt);
  }
  collide(m);
  if (!m.buried && dist(m, p) < m.r + p.r + 2) hurtPlayer(m.atk, m.x, m.y);
}

// --- the red thread: link constraint and dragging --------------------------
function updateLink(dt) {
  if (!S.link) return;
  const { a, b } = S.link;
  if (a.hp <= 0 || b.hp <= 0) { S.link = null; return; }
  S.dragTimer -= dt;
  if (S.dragTimer <= 0 && a.mode === 'roam' && b.mode === 'roam') {
    // One end lunges; the thread drags its partner behind it.
    const lunger = a.def.behavior === 'charge' ? a : b.def.behavior === 'charge' ? b : (Math.random() < 0.5 ? a : b);
    const away = Math.atan2(lunger.y - S.player.y, lunger.x - S.player.x) + (Math.random() - 0.5);
    lunger.mode = 'tele'; lunger.tele = 0.45; lunger.chargeSpeed = 360;
    lunger.dirx = Math.cos(away); lunger.diry = Math.sin(away);
    S.dragTimer = 2.4; floater(lunger.x, lunger.y - lunger.r - 18, 'DRAG!', '#ff7a6b');
  }
  const maxLen = 175 + stats().chain * 35, d = dist(a, b);
  if (d > maxLen) {
    const pull = (d - maxLen) * Math.min(1, dt * 7);
    const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    const wa = a.boss ? 0.25 : 0.5, wb = b.boss ? 0.25 : 0.5;
    a.x += ux * pull * wa * 2; a.y += uy * pull * wa * 2;
    b.x -= ux * pull * wb * 2; b.y -= uy * pull * wb * 2;
    for (const m of [a, b]) {
      const ox = m.x, oy = m.y; m.hitObstacle = null; collide(m);
      const moved = Math.hypot(m.x - ox, m.y - oy);
      if (m.hitObstacle && moved > 1.5 && !m.dragHurtCd) {
        m.dragHurtCd = 0.8; damageMonster(m, 2, 'drag'); sfx.bonk();
        floater(m.x, m.y - m.r - 18, 'SLAMMED!', '#e8c877');
      }
    }
  }
  for (const m of [a, b]) {
    m.dragHurtCd = Math.max(0, (m.dragHurtCd || 0) - dt);
    for (const [tx, ty] of PATCHES[S.patch].traps) {
      if (Math.hypot(m.x - tx, m.y - ty) < 30 && !m.trapCd) {
        m.trapCd = 1; damageMonster(m, 2, 'pincushion');
        floater(m.x, m.y - m.r - 18, 'PINCUSHION!', '#ff7a6b');
      }
    }
    m.trapCd = Math.max(0, (m.trapCd || 0) - dt);
  }
}
function knotPull() {
  if (!S.link) { notice('Stitch two monsters first'); return; }
  const { a, b } = S.link, dmg = 1 + stats().chain;
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  a.x = mx - 24; b.x = mx + 24; a.y = my; b.y = my;
  collide(a); collide(b); S.shake = 0.3; sfx.drag();
  floater(mx, my - 40, 'KNOT PULL!', '#ff7a6b');
  damageMonster(a, dmg, 'knot'); damageMonster(b, dmg, 'knot');
  S.link = null;
}

// --- player, doors, lift, loot ----------------------------------------------
const keys = {};
function updatePlayer(dt) {
  const p = S.player, st = stats();
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (dx || dy) {
    const d = Math.hypot(dx, dy);
    p.x += dx / d * st.spd * dt; p.y += dy / d * st.spd * dt;
    p.face = dx < 0 ? -1 : dx > 0 ? 1 : p.face; p.walk += dt * 9;
  }
  collide(p);
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  p.pokeCd = Math.max(0, p.pokeCd - dt);
  // loot pickup
  for (const l of [...S.loot]) {
    if (Math.hypot(p.x - l.x, p.y - l.y) < 34) {
      S.loot = S.loot.filter(x => x !== l);
      S.takenLoot.add(S.patch + ':' + l.idx);
      if (l.item === 'key') S.keys++;
      else if (l.item === 'spool') p.hp = Math.min(st.maxHp, p.hp + 2);
      else S.items.add(l.item);
      floater(l.x, l.y - 24, ITEMS[l.item].name, '#e8c877'); sfx.loot();
    }
  }
  // pincushions hurt the tailor too
  for (const [tx, ty] of PATCHES[S.patch].traps)
    if (Math.hypot(p.x - tx, p.y - ty) < 26) hurtPlayer(1, tx, ty);
  // doors
  const patch = PATCHES[S.patch];
  for (const [dir, target] of Object.entries(patch.doors)) {
    const dp = DOOR_POS[dir];
    if (Math.hypot(p.x - dp.x, p.y - dp.y) < 42) {
      if (S.monsters.length > 0) { notice('Doors are stitched shut — mend the patch first'); pushBack(dir); }
      else { sfx.door(); spawnPatch(target, dir); }
      return;
    }
  }
}
function pushBack(dir) {
  const p = S.player;
  if (dir === 'east') p.x -= 30; if (dir === 'west') p.x += 30;
  if (dir === 'north') p.y += 30; if (dir === 'south') p.y -= 30;
}
function tryLift() {
  const patch = PATCHES[S.patch];
  if (!patch.lift) return;
  const reqs = liftRequirements(patch.floor, S);
  const missing = reqs.filter(r => !r.ok);
  if (missing.length) { notice('Lift locked: ' + missing[0].label); sfx.denied(); return; }
  S.keys = Math.max(0, S.keys - 1);
  const next = patch.floor === 0 ? 3 : 7;
  sfx.door(); notice('The zipper lift descends…');
  spawnPatch(next, null);
}
function poke() {
  const p = S.player;
  if (p.pokeCd > 0) return;
  p.pokeCd = 0.38;
  let best = null, bd = 92;
  for (const m of S.monsters) { const d = dist(p, m); if (d < bd) { bd = d; best = m; } }
  if (best) {
    sfx.poke(); spendBuff('sharp');
    damageMonster(best, stats().atk, 'poke');
    best.x += (best.x - p.x) / Math.max(1, bd) * 18;
    best.y += (best.y - p.y) / Math.max(1, bd) * 18; collide(best);
  } else floater(p.x + p.face * 30, p.y - 18, 'poke', '#cbb98f');
}

// --- input ------------------------------------------------------------------
function toRoom(ev) {
  const r = canvas.getBoundingClientRect();
  const sx = (ev.clientX - r.left) / r.width * VIEW.w;
  const sy = (ev.clientY - r.top) / r.height * VIEW.h;
  // inverse of the camera transform in render.js
  const cx = ROOM.x + ROOM.w / 2, cy = ROOM.y + ROOM.h / 2;
  return { x: cx + (sx - cx) / S.zoom - ROOM.x, y: cy + (sy - cy) / S.zoom - ROOM.y, sx, sy };
}
canvas.addEventListener('pointerdown', ev => {
  sfx.unlock();
  const { x, y, sx, sy } = toRoom(ev);
  if (S.mode === 'title') { S.mode = 'play'; spawnPatch(0, null); return; }
  if (S.mode === 'dead' || S.mode === 'win') { restart(); return; }
  if (S.mode === 'levelup') {
    const i = Math.floor((sx - 180) / 210);
    if (i >= 0 && i < 3 && sy > 210 && sy < 400) chooseBuff(i);
    return;
  }
  if (S.mode === 'map') {
    const f = Math.floor((sx - 300) / 130);
    if (f >= 0 && f < 3 && sy > 96 && sy < 132) S.mapFloor = f;
    return;
  }
  if (S.mode !== 'play') return;
  let best = null, bd = 54;
  for (const m of S.monsters) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd + m.r) { bd = d; best = m; } }
  if (!best) { S.selected = null; return; }
  if (!S.selected) { S.selected = best; sfx.stitch(); return; }
  if (S.selected === best) { S.selected = null; return; }
  if (segmentBlocked(S.selected.x, S.selected.y, best.x, best.y)) {
    floater(best.x, best.y - best.r - 20, 'THREAD BLOCKED — MOVE AROUND', '#ff7a6b');
    sfx.denied(); return;
  }
  S.link = { a: S.selected, b: best }; S.selected = null;
  S.dragTimer = 1.6; S.stitches++; spendBuff('thread'); sfx.stitch();
  floater((S.link.a.x + best.x) / 2, (S.link.a.y + best.y) / 2 - 24, 'STITCHED!', '#ff7a6b');
});
canvas.addEventListener('wheel', ev => {
  ev.preventDefault();
  S.zoom = clamp(S.zoom * (ev.deltaY < 0 ? 1.09 : 0.92), 0.55, 1.55);
}, { passive: false });
function chooseBuff(i) {
  grantBuff(S.levelChoices[i]);
  S.pendingLevels--;
  if (S.pendingLevels > 0) openLevelUp(); else S.mode = 'play';
}
window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  keys[k] = true; sfx.unlock();
  if (k === 'tab') { ev.preventDefault();
    if (S.mode === 'play') { S.mode = 'map'; S.mapFloor = PATCHES[S.patch].floor; }
    else if (S.mode === 'map') S.mode = 'play';
  }
  if (S.mode === 'map' && (k === 'q' || k === 'arrowleft')) S.mapFloor = (S.mapFloor + 2) % 3;
  if (S.mode === 'map' && (k === 'e' || k === 'arrowright')) S.mapFloor = (S.mapFloor + 1) % 3;
  if (k === 'g' && (S.mode === 'play' || S.mode === 'gallery')) S.mode = S.mode === 'gallery' ? 'play' : 'gallery';
  if ((k === 'p' || k === 'escape') && (S.mode === 'play' || S.mode === 'pause')) S.mode = S.mode === 'pause' ? 'play' : 'pause';
  if (k === 'm') S.muted = sfx.toggleMute();
  if (k === '+' || k === '=') S.zoom = clamp(S.zoom * 1.1, 0.55, 1.55);
  if (k === '-') S.zoom = clamp(S.zoom * 0.9, 0.55, 1.55);
  if (k === '0') S.zoom = 0.72;
  if (S.mode === 'play' && k === ' ') { ev.preventDefault(); poke(); }
  if (S.mode === 'play' && k === 'e') {
    const patch = PATCHES[S.patch];
    if (patch.lift && Math.hypot(S.player.x - 800, S.player.y - 224) < 90) tryLift();
    else knotPull();
  }
  if (S.mode === 'levelup' && ['1', '2', '3'].includes(k)) chooseBuff(+k - 1);
  if ((S.mode === 'dead' || S.mode === 'win') && k === 'r') restart();
  if (S.mode === 'title' && (k === 'enter' || k === ' ')) { S.mode = 'play'; spawnPatch(0, null); }
});
window.addEventListener('keyup', ev => { keys[ev.key.toLowerCase()] = false; });

function restart() {
  Object.assign(S, { mode: 'play', xp: 0, level: 1, keys: 0, kills: 0, stitches: 0,
    items: new Set(), buffs: {}, mended: new Set(), takenLoot: new Set(),
    bossesDown: new Set(), seen: new Set([0]), pendingLevels: 0 });
  S.player.hp = 5; spawnPatch(0, null);
}

// --- main loop ----------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (S.mode === 'play') {
    S.time += dt; tickBuffs(dt);
    updatePlayer(dt);
    for (const m of [...S.monsters]) updateMonster(m, dt);
    updateLink(dt);
    S.hint = S.link ? 'Linked! Let the drag slam them, or press E: knot pull'
      : S.selected ? 'Now click a second monster to stitch them together'
      : 'Click two monsters to stitch them · Space: poke';
  }
  if (S.banner) { S.banner.t += dt; if (S.banner.t > 2.5) S.banner = null; }
  if (S.notice) { S.notice.t += dt; if (S.notice.t > 2.6) S.notice = null; }
  for (const f of S.floaters) { f.t += dt; f.y -= 26 * dt; }
  S.floaters = S.floaters.filter(f => f.t < f.life);
  for (const pt of S.particles) { pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 160 * dt; }
  S.particles = S.particles.filter(pt => pt.t < pt.life);
  S.shake = Math.max(0, S.shake - dt);
  render(S, ctx, stats);
  requestAnimationFrame(frame);
}
spawnPatch(0, null); S.mode = 'title'; S.banner = null;

// Screenshot staging: ?shot=action|map|gallery|boss builds a clean scene.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  S.mode = 'play'; S.zoom = 0.8;
  if (shot === 'action') {
    spawnPatch(0, null); S.player.x = 300; S.player.y = 300; S.banner = null;
    const [a, b] = S.monsters;
    if (a && b) { a.x = 520; a.y = 170; b.x = 720; b.y = 300; S.link = { a, b }; }
    for (const m of S.monsters) m.stun = 999;
    S.dragTimer = 999;
    grantBuff('swift'); grantBuff('sharp');
  } else if (shot === 'map') {
    S.seen = new Set([0, 1, 2, 3, 4]); S.mended = new Set([0, 1]);
    spawnPatch(2, null); S.mode = 'map'; S.mapFloor = 0; S.banner = null;
  } else if (shot === 'gallery') {
    spawnPatch(0, null); S.mode = 'gallery'; S.banner = null;
    S.items = new Set(['thimble', 'needle', 'scarf']); S.keys = 1;
  } else if (shot.startsWith('boss')) {
    S.level = 5; S.xp = 220; S.items = new Set(['thimble', 'needle', 'scarf']);
    spawnPatch(shot === 'boss1' ? 2 : shot === 'boss2' ? 5 : 10, null);
    S.player.x = 330; S.player.y = 300; S.banner = null;
    const boss = S.monsters.find(m => m.boss);
    if (boss) { boss.x = 640; boss.y = 210; boss.stun = 999; S.link = null; S.selected = boss; }
    grantBuff('velvet'); grantBuff('iron');
  }
}
requestAnimationFrame(frame);
