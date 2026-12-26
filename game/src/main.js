// MISSTITCH main loop: input, real-time movement, stitch combat where a
// charging beetle drags its stitched partner into pincushions and walls,
// floor progression, the Grand Scissors boss, pause/restart/mute/map.

import { VIEW, ROOM, PATCHES, FLOORS, ZOOM, MONSTERS, BOSSES, ITEMS, BUFFS, BUFF_ORDER, PATCH_XP, GALLERY_BTN, MAP_FLOOR_TABS, LEVEL_CARDS } from './config.js';
import {
  createGame, loadPatch, floorOf, maxChain, hasKnotPull, roomCleared,
  addFloater, burst, giveItem, cameraFor, screenToWorld, worldToScreen,
  levelForXp, playerStats, chainRange, activateBuff, tickBuffs, consumeBuffCharge, liftChecklist,
} from './world.js';
import { drawGame } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const game = createGame();
loadPatch(game, 0);
game.mode = 'title';
game.banner = null;

const keys = new Set();
let viewScale = 1, viewOx = 0, viewOy = 0;
const shotMode = new URLSearchParams(location.search).get('shot');

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  viewScale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  viewOx = (canvas.width - VIEW.w * viewScale) / 2;
  viewOy = (canvas.height - VIEW.h * viewScale) / 2;
}
addEventListener('resize', resize);
resize();

function toGame(ev) {
  const rect = canvas.getBoundingClientRect();
  const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - viewOx) / viewScale, y: (py - viewOy) / viewScale };
}

function announce(text) { status.textContent = text; }

function setZoom(z) {
  game.zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, z));
  announce(`Zoom ${Math.round(game.zoom * 100)}%`);
}

function startGame() {
  const fresh = createGame();
  Object.assign(game, fresh);
  loadPatch(game, 0);
  game.mode = 'play';
  announce('MISSTITCH started. Click two monsters to stitch them together.');
}

addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'tab') ev.preventDefault();
  if (game.mode === 'title' && (k === 'enter' || k === ' ')) { startGame(); return; }
  if ((game.mode === 'win' || game.mode === 'lose') && k === 'r') { startGame(); return; }
  if (k === 'm') { setMuted(!isMuted()); announce(isMuted() ? 'Muted' : 'Sound on'); return; }
  if (k === 'r' && game.mode !== 'title') { startGame(); return; }
  if (game.mode === 'levelup' && (k === '1' || k === '2' || k === '3')) { chooseBuff(Number(k) - 1); return; }
  if (k === 'g') {
    if (game.mode === 'gallery') game.mode = game.galleryReturn;
    else if (game.mode === 'play' || game.mode === 'pause' || game.mode === 'map') {
      game.galleryReturn = game.mode; game.mode = 'gallery';
    }
    return;
  }
  if (game.mode === 'map') {
    // One floor at a time: Q/E or Left/Right switch the shown floor.
    // E is knot pull only in play mode, so it never conflicts here.
    if (k === 'tab' || k === 'escape') { game.mode = 'play'; return; }
    if (k === 'q' || k === 'arrowleft') {
      game.mapFloor = (game.mapFloor + 2) % 3;
      announce(`Map showing Floor ${game.mapFloor + 1}.`);
      return;
    }
    if (k === 'e' || k === 'arrowright') {
      game.mapFloor = (game.mapFloor + 1) % 3;
      announce(`Map showing Floor ${game.mapFloor + 1}.`);
      return;
    }
  }
  if (k === 'p' || k === 'escape') {
    if (game.mode === 'gallery' && k === 'escape') game.mode = game.galleryReturn;
    else if (game.mode === 'play') game.mode = 'pause';
    else if (game.mode === 'pause') game.mode = 'play';
    return;
  }
  if (k === 'tab') {
    if (game.mode === 'play') {
      game.mapFloor = floorOf(game.patch); // open on the player's floor
      game.mode = 'map';
    }
    return;
  }
  if (k === '+' || k === '=') { setZoom(game.zoom * 1.15); return; }
  if (k === '-' || k === '_') { setZoom(game.zoom / 1.15); return; }
  if (k === '0') { setZoom(ZOOM.def); return; }
  keys.add(k);
  if (game.mode !== 'play') return;
  if (k === ' ') { ev.preventDefault(); poke(); }
  if (k === 'e') knotPull();
  if (k === '1' || k === '2' || k === '3') useItem(Number(k) - 1);
});
addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));

canvas.addEventListener('pointerdown', (ev) => {
  const pos = toGame(ev);
  if (game.mode === 'title') { startGame(); return; }
  if (game.mode === 'gallery') { game.mode = game.galleryReturn; return; }
  if (game.mode === 'levelup') {
    const i = LEVEL_CARDS.findIndex((c) => pos.x >= c.x && pos.x <= c.x + c.w && pos.y >= c.y && pos.y <= c.y + c.h);
    if (i >= 0) chooseBuff(i);
    return;
  }
  if (game.mode === 'map') {
    const tab = MAP_FLOOR_TABS.find((t) => pos.x >= t.x && pos.x <= t.x + t.w && pos.y >= t.y && pos.y <= t.y + t.h);
    if (tab) {
      game.mapFloor = tab.floor;
      announce(`Map showing Floor ${game.mapFloor + 1}.`);
    }
    return;
  }
  if (game.mode !== 'play') return;
  const gb = GALLERY_BTN;
  if (pos.x >= gb.x && pos.x <= gb.x + gb.w && pos.y >= gb.y && pos.y <= gb.y + gb.h) {
    game.galleryReturn = 'play'; game.mode = 'gallery'; return;
  }
  const world = screenToWorld(game, pos.x, pos.y);
  clickAt(world.x, world.y);
});

canvas.addEventListener('wheel', (ev) => {
  ev.preventDefault();
  if (game.mode !== 'play' && game.mode !== 'pause') return;
  setZoom(game.zoom * Math.exp(-ev.deltaY * 0.0012));
}, { passive: false });

function monsterAt(x, y) {
  let best = null, bestD = 1e9;
  for (const m of game.monsters) {
    if (m.dead || m.burrowed) continue;
    const d = Math.hypot(m.x - x, m.y - 10 - y);
    if (d < m.r + 26 && d < bestD) { best = m; bestD = d; }
  }
  return best;
}

function linkOf(id) { return game.links.find((l) => l.includes(id)); }

function clickAt(x, y) {
  if (game.boss) { clickBoss(x, y); return; }
  const m = monsterAt(x, y);
  if (!m) { game.selected = null; return; }
  if (game.selected == null) {
    game.selected = m.id;
    sfx.select();
    announce(`${MONSTERS[m.kind].name} selected. Click its partner to stitch.`);
    return;
  }
  if (game.selected === m.id) { game.selected = null; return; }
  const first = game.monsters.find((mm) => mm.id === game.selected);
  if (Math.hypot(first.x - m.x, first.y - m.y) > chainRange(game)) {
    addFloater(game, m.x, m.y - 62, 'TOO FAR — LONG THREAD?', '#ffb347', 14);
    game.selected = m.id;
    return;
  }
  if (threadBlocked(first, m)) {
    addFloater(game, m.x, m.y - 62, 'THREAD BLOCKED — MOVE AROUND', '#ffb347', 14);
    announce('A seam partition blocks that stitch. Move around it.');
    return;
  }
  const existing = linkOf(first.id);
  if (existing && existing.includes(m.id)) { game.selected = null; return; }
  if (existing) {
    if (existing.length >= maxChain(game)) {
      addFloater(game, m.x, m.y - 60, floorOf(game.patch) >= 1 ? 'CHAIN FULL' : 'CHAIN OF THREE IN FLOOR 2', '#ffb347', 15);
      game.selected = m.id;
      return;
    }
    existing.push(m.id);
  } else if (linkOf(m.id)) {
    const other = linkOf(m.id);
    if (other.length >= maxChain(game)) { game.selected = m.id; return; }
    other.push(first.id);
  } else {
    game.links.push([first.id, m.id]);
  }
  game.stats.stitches++;
  spendBuff('long');
  game.selected = m.id;
  sfx.stitch();
  burst(game, m.x, m.y - 16, '#d64541', 8);
  addFloater(game, m.x, m.y - 62, 'STITCHED!', '#ff8a80', 17);
  announce('Monsters stitched together with red thread.');
}

function clickBoss(x, y) {
  const b = game.boss;
  const pts = BOSSES[b.kind].points.map(([dx, dy]) => [b.x + dx, b.y + dy]);
  const hit = pts.findIndex(([px, py]) => Math.hypot(x - px, y - py) < 78);
  if (hit < 0) return;
  if (game.selected == null) {
    game.selected = 'boss' + hit;
    sfx.select();
    addFloater(game, x, y - 30, 'ONE POINT…', '#ffb347', 16);
    return;
  }
  if (game.selected === 'boss' + (1 - hit)) {
    b.linked = true; b.bladesLinked = true;
    game.selected = null;
    game.stats.stitches++;
    spendBuff('long');
    sfx.stitch();
    addFloater(game, b.x, b.y - 140, 'STITCHED — POKE TO TEAR!', '#ff8a80', 19);
    announce(`${BOSSES[b.kind].name} stitched. Poke to tear.`);
  } else {
    game.selected = 'boss' + hit;
  }
}

function tearBoss(label) {
  const b = game.boss;
  if (!b || !b.linked) return;
  b.linked = false; b.bladesLinked = false;
  b.hp -= 2;
  b.hurtT = 0.4;
  game.shake = 0.7;
  sfx.thud(); sfx.snip();
  burst(game, b.x, b.y - 40, '#d64541', 20);
  addFloater(game, b.x, b.y - 150, `-2 ${label}!`, '#ff8a80', 24);
  if (b.hp <= 0) { defeatBoss(); return; }
  // exactly two phases: Phase 2 at HP <= 50%, never a Phase 3
  if (b.phase === 1 && b.hp <= b.maxHp / 2) {
    b.phase = 2;
    game.banner = { text: `${BOSSES[b.kind].name.toUpperCase()} — PHASE 2`, sub: 'Its attack changes. Finish the stitch!', t: 3.0, dur: 3.0 };
    sfx.unlock();
    announce(`${BOSSES[b.kind].name} phase 2.`);
  }
  b.state = 'telegraph';
  b.t = b.phase === 2 ? 0.8 : 1.1;
  b.tx = game.player.x; b.ty = game.player.y;
}

function defeatBoss() {
  const b = game.boss;
  const info = BOSSES[b.kind];
  game.boss = null;
  game.cleared.add(game.patch);
  game.stats.patchesCleared++;
  burst(game, b.x, b.y - 20, '#c9a44c', 36);
  gainXP(b.xp, b.x, b.y);
  if (b.kind === 'scissors') { winGame(); return; }
  game.banner = { text: `${info.name.toUpperCase()} MENDED`, sub: 'Boss requirement met — check the lift checklist', t: 3.2, dur: 3.2 };
  sfx.door(); sfx.win();
  announce(`${info.name} defeated. Boss lift requirement met; key and Stitch level still required.`);
}

function poke() {
  const p = game.player;
  p.pokeT = 0.22;
  sfx.poke();
  let best = null, bestD = 96;
  for (const m of game.monsters) {
    if (m.dead) continue;
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < bestD) { best = m; bestD = d; }
  }
  if (best) {
    const dx = best.x - p.x, dy = best.y - p.y, d = Math.hypot(dx, dy) || 1;
    const knock = best.kind === 'golem' || best.kind === 'turtle' ? 8 : 26;
    best.x += (dx / d) * knock; best.y += (dy / d) * knock;
    collideWorld(best, best.r); clampRoom(best);
    if (best.kind === 'turtle' && best.shell) addFloater(game, best.x, best.y - 70, 'SHELL — DRAG IT!', '#ffb347', 15);
    else damageMonster(best, best.kind === 'turtle' ? Math.max(1, playerStats(game).atk - 1) : playerStats(game).atk, 'POKE');
    spendBuff('sharp');
  } else if (game.boss && Math.hypot(game.boss.x - p.x, game.boss.y - p.y) < 220) {
    if (game.boss.linked) tearBoss('POKE TEAR');
    else addFloater(game, game.boss.x, game.boss.y - 130, 'STITCH BOTH POINTS FIRST', '#ffb347', 15);
  }
}

function knotPull() {
  if (!hasKnotPull(game)) {
    addFloater(game, game.player.x, game.player.y - 84, 'KNOT PULL IN FLOOR 3', '#ffb347', 14);
    return;
  }
  if (game.boss && game.boss.linked) { tearBoss('KNOT PULL'); return; }
  let pulled = false;
  for (const link of [...game.links]) {
    const pts = link.map((id) => game.monsters.find((m) => m.id === id)).filter((m) => m && !m.dead);
    if (pts.length < 2) continue;
    pulled = true;
    const mx = pts.reduce((s, m) => s + m.x, 0) / pts.length;
    const my = pts.reduce((s, m) => s + m.y, 0) / pts.length;
    for (const m of pts) {
      m.x += (mx - m.x) * 0.72;
      m.y += (my - m.y) * 0.72;
      collideWorld(m, m.r); clampRoom(m);
      checkTrapHit(m, true);
    }
    burst(game, mx, my - 16, '#d64541', 14);
  }
  if (pulled) { sfx.stitch(); game.shake = Math.max(game.shake, 0.3); }
}

function useItem(slot) {
  const item = game.inventory[slot];
  if (!item) return;
  if (item === 'spool') {
    if (game.player.hp >= game.player.maxHp) {
      addFloater(game, game.player.x, game.player.y - 84, 'THREAD FULL', '#ffb347', 15);
      return;
    }
    game.player.hp = Math.min(game.player.maxHp, game.player.hp + 2);
    game.inventory[slot] = null;
    sfx.pickup();
    addFloater(game, game.player.x, game.player.y - 84, '+2 HP · CRIMSON SPOOL', '#9fd8c9', 16);
  } else {
    addFloater(game, game.player.x, game.player.y - 84, item === 'key' ? 'BRASS BUTTON KEY — ZIPPER LIFT' : 'GOLDEN THIMBLE SHIELD WORN', '#ffb347', 14);
  }
}

function gainXP(amount, x, y) {
  if (!amount) return;
  game.xp += amount;
  addFloater(game, x, y - 108, `+${amount} XP`, '#9fd8c9', 15);
  const lv = levelForXp(game.xp);
  if (lv > game.level) {
    game.pendingLevels += lv - game.level;
    game.level = lv;
    if (game.mode === 'play') openLevelUp();
  }
}

function openLevelUp() {
  // three distinct buff choices shuffled from the pool of five
  const pool = [...BUFF_ORDER];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  game.levelChoices = pool.slice(0, 3);
  game.mode = 'levelup';
  game.banner = { text: `LEVEL UP! STITCH LV ${game.level}`, sub: 'Choose 1 buff — click or press 1/2/3', t: 3.4, dur: 3.4 };
  sfx.unlock();
  announce(`Level up. Stitch level ${game.level}. Choose a buff with 1, 2 or 3.`);
}

function applyBuff(kind, x = game.player.x, y = game.player.y) {
  const { refreshed, duration, charges } = activateBuff(game, kind);
  burst(game, x, y - 30, BUFFS[kind].color, 16);
  addFloater(game, x, y - 88,
    `${BUFFS[kind].name.toUpperCase()}${refreshed ? ' REFRESHED' : ''} ${duration}s · ${charges} charges!`,
    BUFFS[kind].color, 16);
  announce(`Buff ${refreshed ? 'refreshed' : 'gained'}: ${BUFFS[kind].name}, ${duration} seconds, ${charges} charges spent ${BUFFS[kind].use}. ${BUFFS[kind].desc}.`);
}

// Spend a charge for a real use; announce when that spend ends the buff.
function spendBuff(kind) {
  if (consumeBuffCharge(game, kind)) {
    addFloater(game, game.player.x, game.player.y - 88, `${BUFFS[kind].name.toUpperCase()} USED UP`, '#b9c4de', 14);
    announce(`Buff used up: ${BUFFS[kind].name}.`);
  }
}

function chooseBuff(i) {
  const kind = game.levelChoices[i];
  if (!kind) return;
  applyBuff(kind);
  game.pendingLevels = Math.max(0, game.pendingLevels - 1);
  game.levelChoices = [];
  if (game.pendingLevels > 0) openLevelUp();
  else game.mode = 'play';
}

function damageMonster(m, dmg, label) {
  if (m.dead || m.burrowed) return;
  m.hp -= dmg;
  m.hurtT = 0.3;
  sfx.thud();
  burst(game, m.x, m.y - 10, '#d64541', 12);
  addFloater(game, m.x, m.y - 64, `-${dmg} ${label}`, '#ff8a80', 21);
  if (m.hp <= 0) {
    m.dead = true;
    game.links = game.links.map((l) => l.filter((id) => id !== m.id)).filter((l) => l.length > 1);
    if (game.selected === m.id) game.selected = null;
    burst(game, m.x, m.y - 10, '#c9a44c', 20);
    addFloater(game, m.x, m.y - 92, 'UNRAVELLED!', '#c9a44c', 18);
    if (!m.xpGiven) { m.xpGiven = true; gainXP(m.xp, m.x, m.y); }
    checkRoomClear();
  }
}

function checkTrapHit(m, fromDrag) {
  for (const [tx, ty] of PATCHES[game.patch].traps) {
    if (Math.hypot(m.x - tx, m.y - ty) < 52) {
      if (fromDrag) game.stats.drags++;
      damageMonster(m, FLOORS[floorOf(game.patch)].difficulty.trapDmg, 'PINCUSHION');
      game.links = game.links.filter((l) => !l.includes(m.id));
      game.shake = Math.max(game.shake, 0.45);
      return true;
    }
  }
  return false;
}

function checkRoomClear() {
  if (roomCleared(game) && !game.cleared.has(game.patch)) {
    game.cleared.add(game.patch);
    game.stats.patchesCleared++;
    gainXP(PATCH_XP, game.player.x, game.player.y);
    sfx.door();
    game.banner = {
      text: 'PATCH MENDED',
      sub: 'Sealed doors open — explore the branch or push on',
      t: 2.6,
    };
    announce('Patch mended. Sealed doors open.');
  }
}

function hurtPlayer(fromX, fromY, amount = 1) {
  const p = game.player;
  if (p.hurtT > 0 || game.mode !== 'play') return;
  if (game.shieldCharges > 0) {
    p.hurtT = 0.9;
    sfx.thud();
    addFloater(game, p.x, p.y - 88, 'IRON THIMBLE BLOCK!', '#c9a44c', 16);
    spendBuff('iron');
    return;
  }
  if (p.shield && p.shieldReady !== false) {
    p.shieldReady = false;
    p.shieldT = 6;
    p.hurtT = 0.9;
    sfx.thud();
    addFloater(game, p.x, p.y - 88, 'THIMBLE BLOCK!', '#c9a44c', 18);
    return;
  }
  p.hp -= amount;
  if (p.hp > 0) spendBuff('velvet');
  p.hurtT = 1.0;
  game.shake = 0.55;
  sfx.hurt();
  const dx = p.x - fromX, dy = p.y - fromY, d = Math.hypot(dx, dy) || 1;
  p.x += (dx / d) * 34; p.y += (dy / d) * 34;
  collideWorld(p, 18); clampRoom(p);
  addFloater(game, p.x, p.y - 88, `-${amount} THREAD`, '#ff8a80', 20);
  if (p.hp <= 0) {
    game.mode = 'lose';
    sfx.lose();
    announce('Unravelled. Press R to try again.');
  }
}

function winGame() {
  game.pendingLevels = 0; game.levelChoices = [];
  game.cleared.add(11);
  game.boss = null;
  game.mode = 'win';
  sfx.win();
  burst(game, 480, 316, '#c9a44c', 36);
  announce('The sewing box is mended. You win.');
}

function collidePillars(ent, radius) {
  for (const [px, py] of PATCHES[game.patch].pillars) {
    const dx = ent.x - px, dy = ent.y - (py + 6);
    const d = Math.hypot(dx, dy);
    const min = radius + 30;
    if (d > 0 && d < min) {
      ent.x = px + (dx / d) * min;
      ent.y = py + 6 + (dy / d) * min;
      return true;
    }
  }
  return false;
}

// Solid fabric obstacles: seam partitions, button stacks and cushions.
// Circle-vs-rect pushout, so actors slide along walls instead of sticking.
function collideObstacles(ent, radius) {
  let hit = false;
  for (const [x, y, w, h] of PATCHES[game.patch].obstacles || []) {
    const cx = Math.max(x, Math.min(x + w, ent.x));
    const cy = Math.max(y, Math.min(y + h, ent.y));
    const dx = ent.x - cx, dy = ent.y - cy;
    const d = Math.hypot(dx, dy);
    if (d >= radius) continue;
    hit = true;
    if (d > 0.001) {
      ent.x = cx + (dx / d) * radius;
      ent.y = cy + (dy / d) * radius;
    } else {
      // centre inside the rect: leave by the nearest face
      const left = ent.x - x, right = x + w - ent.x;
      const top = ent.y - y, bottom = y + h - ent.y;
      const m = Math.min(left, right, top, bottom);
      if (m === left) ent.x = x - radius;
      else if (m === right) ent.x = x + w + radius;
      else if (m === top) ent.y = y - radius;
      else ent.y = y + h + radius;
    }
  }
  return hit;
}

function collideWorld(ent, radius) {
  const a = collidePillars(ent, radius);
  const b = collideObstacles(ent, radius);
  return a || b;
}

// A red thread cannot be stitched straight through a seam partition;
// button stacks and cushions are low, so thread passes over them.
function threadBlocked(a, b) {
  for (const [x, y, w, h, kind] of PATCHES[game.patch].obstacles || []) {
    if (kind !== 'seam') continue;
    // segment vs rect (slab test), shrunk a touch so grazing a corner is ok
    const pad = 4;
    const x0 = x + pad, x1 = x + w - pad, y0 = y + pad, y1 = y + h - pad;
    let t0 = 0, t1 = 1;
    const dx = b.x - a.x, dy = b.y - a.y;
    let ok = true;
    for (const [p, q] of [[-dx, a.x - x0], [dx, x1 - a.x], [-dy, a.y - y0], [dy, y1 - a.y]]) {
      if (Math.abs(p) < 0.0001) { if (q < 0) { ok = false; break; } }
      else {
        const r = q / p;
        if (p < 0) { if (r > t1) { ok = false; break; } if (r > t0) t0 = r; }
        else { if (r < t0) { ok = false; break; } if (r < t1) t1 = r; }
      }
    }
    if (ok && t0 < t1) return true;
  }
  return false;
}

function clampRoom(ent) {
  let hit = false;
  if (ent.x < ROOM.x0 + 24) { ent.x = ROOM.x0 + 24; hit = true; }
  if (ent.x > ROOM.x1 - 24) { ent.x = ROOM.x1 - 24; hit = true; }
  if (ent.y < ROOM.y0 + 34) { ent.y = ROOM.y0 + 34; hit = true; }
  if (ent.y > ROOM.y1 - 16) { ent.y = ROOM.y1 - 16; hit = true; }
  return hit;
}

const OPPOSITE = { E: 'W', W: 'E', N: 'S', S: 'N' };

function exitOpen(exit) {
  // Upward lifts check the whole checklist, not just the key. The seal
  // (boss patch unmended) still reports first; the HUD checklist shows
  // every unmet requirement either way.
  if (exit.lift && floorOf(exit.to) > floorOf(game.patch)) {
    const check = liftChecklist(game);
    if (check && !check.ready && game.cleared.has(check.req.bossPatch)) return 'lift';
  }
  if (exit.seal && !roomCleared(game) && !game.cleared.has(game.patch)) return 'sealed';
  if (exit.lock === 'key' && !game.inventory.includes('key')) return 'key';
  if (exit.lock === 'thimble' && !game.inventory.includes('thimble') && !game.player.shield) return 'thimble';
  if (exit.lock === 'knot' && !hasKnotPull(game)) return 'knot';
  return null;
}

function tryDoors() {
  const p = game.player;
  for (const exit of PATCHES[game.patch].exits) {
    const atDoor =
      (exit.dir === 'W' && p.x <= ROOM.x0 + 34 && Math.abs(p.y - 336) < 88) ||
      (exit.dir === 'E' && p.x >= ROOM.x1 - 34 && Math.abs(p.y - 336) < 88) ||
      (exit.dir === 'N' && p.y <= ROOM.y0 + 44 && Math.abs(p.x - 480) < 96) ||
      (exit.dir === 'S' && p.y >= ROOM.y1 - 26 && Math.abs(p.x - 480) < 96);
    if (!atDoor) continue;
    const blocked = exitOpen(exit);
    if (blocked) {
      const msg = {
        sealed: 'SEALED — MEND THIS PATCH',
        key: 'LOCKED — BUTTON KEY',
        thimble: 'PIN CURTAIN — GOLDEN THIMBLE',
        knot: 'SEAM DOOR — KNOT PULL',
        lift: 'LIFT LOCKED — REQUIREMENTS UNMET',
      }[blocked];
      addFloater(game, p.x, p.y - 88, msg, '#ffb347', 15);
      if (blocked === 'lift' || blocked === 'sealed' && exit.lift) {
        const check = liftChecklist(game);
        if (check) {
          game.liftNotice = {
            title: `LIFT → FLOOR ${check.req.toFloor + 1} · LOCKED`,
            lines: check.lines, t: 4.5,
          };
          const unmet = check.lines.filter((l) => !l.ok).map((l) => l.label).join('; ');
          announce(`Lift locked. Still needed: ${unmet}.`);
        }
      }
      if (exit.dir === 'E') p.x = ROOM.x1 - 52;
      if (exit.dir === 'W') p.x = ROOM.x0 + 52;
      if (exit.dir === 'N') p.y = ROOM.y0 + 62;
      if (exit.dir === 'S') p.y = ROOM.y1 - 44;
      return;
    }
    if (exit.lock === 'key') {
      game.inventory[game.inventory.indexOf('key')] = null;
      sfx.unlock();
    }
    const fromFloor = floorOf(game.patch);
    game.liftNotice = null;
    loadPatch(game, exit.to, OPPOSITE[exit.dir]);
    spendBuff('swift');
    sfx.door();
    const toFloor = floorOf(exit.to);
    if (toFloor > fromFloor) {
      game.banner = {
        text: toFloor === 1 ? 'FLOOR 2 — GOLDEN THIMBLE' : 'FLOOR 3 — GOLDEN NEEDLE',
        sub: toFloor === 1 ? 'Golden Thimble DEF+1 · CHAIN 3 · Max HP 7' : 'Golden Needle ATK+1 · Red Scarf SPD+10 · E knot pull',
        t: 3.4,
      };
      sfx.unlock();
    }
    announce(`Entered ${PATCHES[exit.to].title}.`);
    return;
  }
}

function updatePlayer(dt) {
  const p = game.player;
  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  const len = Math.hypot(mx, my) || 1;
  const speed = playerStats(game).spd;
  p.vx = (mx / len) * speed * (mx || my ? 1 : 0);
  p.vy = (my / len) * speed * (mx || my ? 1 : 0);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (mx) p.face = mx > 0 ? 1 : -1;
  if (mx || my) p.walk += dt;
  collideWorld(p, 18);
  clampRoom(p);
  if (p.hurtT > 0) p.hurtT -= dt;
  if (p.pokeT > 0) p.pokeT -= dt;
  if (p.shieldT > 0) { p.shieldT -= dt; if (p.shieldT <= 0) p.shieldReady = true; }
  tryDoors();
  // pincushions bite the tailor too, harder on deeper floors
  for (const [tx, ty] of PATCHES[game.patch].traps) {
    if (Math.hypot(p.x - tx, p.y - ty) < 38) {
      hurtPlayer(tx, ty, FLOORS[floorOf(game.patch)].difficulty.trapPlayerDmg);
      break;
    }
  }
  // loot pickup: walk over it, it lands in the inventory where it belongs
  for (const item of game.loot) {
    if (item.taken) continue;
    if (item.warnT > 0) item.warnT -= dt;
    if (Math.hypot(item.x - p.x, item.y - p.y) < 42) {
      const isBuff = item.kind.startsWith('buff_');
      const healsNow = item.kind === 'spool' && p.hp < p.maxHp;
      // Never consume loot that cannot be stored — a button key lost to a
      // full bag would soft-lock the lift now that loot does not respawn.
      if (!healsNow && !isBuff && !game.inventory.includes(null)) {
        if (!(item.warnT > 0)) {
          item.warnT = 1.6;
          addFloater(game, p.x, p.y - 88, 'BAG FULL — USE A SPOOL (1/2/3)', '#ffb347', 14);
        }
        continue;
      }
      item.taken = true;
      if (item.lootIndex != null) game.takenLoot.add(`${game.patch}:${item.lootIndex}`);
      sfx.pickup();
      burst(game, item.x, item.y, '#c9a44c', 12);
      if (isBuff) {
        applyBuff(item.kind.slice(5), item.x, item.y + 30);
      } else if (healsNow) {
        p.hp = Math.min(p.maxHp, p.hp + 1);
        addFloater(game, p.x, p.y - 88, '+1 HP · CRIMSON SPOOL', '#9fd8c9', 15);
      } else {
        giveItem(game, item.kind);
        if (item.kind === 'thimble') game.hasThimble = true;
        addFloater(game, p.x, p.y - 88, `${ITEMS[item.kind].name.toUpperCase()}!`, '#c9a44c', 15);
      }
      announce(isBuff ? `Buff loot: ${BUFFS[item.kind.slice(5)].name}` : `Picked up ${ITEMS[item.kind].name}.`);
    }
  }
}

// Drag stitched partners along a charger's step. The Spool Golem is an
// anchor: it only drags half as far, so use it to sling lighter partners.
function dragPartners(m, stepX, stepY) {
  const link = linkOf(m.id);
  if (!link) return;
  for (const id of link) {
    if (id === m.id) continue;
    const partner = game.monsters.find((mm) => mm.id === id);
    if (!partner || partner.dead) continue;
    const factor = partner.kind === 'turtle' ? 0.3 : partner.kind === 'golem' ? 0.45 : 1.04;
    partner.x += stepX * factor;
    partner.y += stepY * factor;
    const hitWall = clampRoom(partner) || collideWorld(partner, partner.r);
    if (!checkTrapHit(partner, true) && hitWall && partner.dragT <= 0) {
      partner.dragT = 0.8;
      game.stats.drags++;
      damageMonster(partner, FLOORS[floorOf(game.patch)].difficulty.trapDmg, 'DRAGGED');
      game.links = game.links.filter((l) => !l.includes(partner.id));
      game.shake = Math.max(game.shake, 0.45);
    }
  }
}

function dashStep(m, dt, speed) {
  const stepX = m.chargeDir.x * speed * dt;
  const stepY = m.chargeDir.y * speed * dt;
  m.x += stepX; m.y += stepY;
  dragPartners(m, stepX, stepY);
  return collideWorld(m, m.r) || clampRoom(m);
}

function updateMonster(m, dt) {
  if (m.dead) return;
  dt = dt * (m.spdMul || 1); // deeper floors: faster monsters, shorter telegraphs
  const p = game.player;
  if (m.hurtT > 0) m.hurtT -= dt;
  if (m.dragT > 0) m.dragT -= dt;
  m.t -= dt;
  const distP = Math.hypot(p.x - m.x, p.y - m.y);
  const toP = { x: (p.x - m.x) / (distP || 1), y: (p.y - m.y) / (distP || 1) };

  if (m.kind === 'mite') {
    // Button Mite: zigzag-weaving chaser; lunges in a burst when close
    const weave = Math.sin(game.time * 9 + m.phase) * 0.65;
    const burst = distP < 150 ? 1.55 : 1;
    if (distP > 40) {
      m.x += (toP.x - toP.y * weave) * 96 * burst * dt;
      m.y += (toP.y + toP.x * weave) * 96 * burst * dt;
    }
  } else if (m.kind === 'golem') {
    // Spool Golem: slow tank; when the tailor is close it plants itself,
    // telegraphs a slam ring, then slams (dodge out of the ring).
    if (m.state === 'telegraph') {
      if (m.t <= 0) {
        m.state = 'stunned'; m.t = 1.0; game.shake = Math.max(game.shake, 0.5);
        sfx.thud(); burst(game, m.x, m.y + 30, '#a9714f', 16);
        addFloater(game, m.x, m.y - 84, 'SPOOL SLAM!', '#ffb347', 16);
        if (distP < 128) hurtPlayer(m.x, m.y, m.atk || 1);
      }
    } else if (m.state === 'stunned') {
      if (m.t <= 0) { m.state = 'roam'; m.t = 2.6 + Math.random(); }
    } else {
      if (distP > 58) { m.x += toP.x * 36 * dt; m.y += toP.y * 36 * dt; }
      if (m.t <= 0 && distP < 205) { m.state = 'telegraph'; m.t = 0.8; sfx.telegraph(); }
    }
  } else if (m.kind === 'hornet') {
    // Pin Hornet: hover at range, pause to lock a line, pin-dash straight
    if (m.state === 'roam') {
      if (distP > 250) { m.x += toP.x * 78 * dt; m.y += toP.y * 78 * dt; }
      else if (distP < 170) { m.x -= toP.x * 60 * dt; m.y -= toP.y * 60 * dt; }
      m.y += Math.sin(game.time * 7 + m.phase) * 22 * dt;
      if (m.t <= 0 && distP < 380) { m.state = 'telegraph'; m.t = 0.65; m.chargeDir = { ...toP }; sfx.telegraph(); }
    } else if (m.state === 'telegraph') {
      // line locked at telegraph start: sidestep to dodge the pin
      if (m.t <= 0) { m.state = 'charge'; m.t = 0.42; sfx.charge(); }
    } else if (m.state === 'charge') {
      if (dashStep(m, dt, 540)) { m.state = 'stunned'; m.t = 0.9; sfx.thud(); addFloater(game, m.x, m.y - 64, 'PINNED!', '#ffb347', 16); }
      else if (m.t <= 0) { m.state = 'roam'; m.t = 1.5 + Math.random(); }
    } else if (m.state === 'stunned' && m.t <= 0) { m.state = 'roam'; m.t = 1.1; }
  } else if (m.kind === 'sprite') {
    // Scissor Sprite: strafes sideways, then snip-dashes across the path
    if (m.state === 'roam') {
      const side = Math.sin(game.time * 2.2 + m.phase) > 0 ? 1 : -1;
      m.x += (-toP.y * side * 105 + toP.x * (distP > 240 ? 55 : -20)) * dt;
      m.y += (toP.x * side * 105 + toP.y * (distP > 240 ? 55 : -20)) * dt;
      if (m.t <= 0 && distP < 360) {
        m.state = 'telegraph'; m.t = 0.55;
        m.chargeDir = { x: toP.x * 0.7 - toP.y * side * 0.7, y: toP.y * 0.7 + toP.x * side * 0.7 };
        const d = Math.hypot(m.chargeDir.x, m.chargeDir.y) || 1;
        m.chargeDir.x /= d; m.chargeDir.y /= d;
        sfx.telegraph();
      }
    } else if (m.state === 'telegraph') {
      if (m.t <= 0) { m.state = 'charge'; m.t = 0.38; sfx.snip(); }
    } else if (m.state === 'charge') {
      if (dashStep(m, dt, 500)) { m.state = 'stunned'; m.t = 0.8; sfx.thud(); addFloater(game, m.x, m.y - 64, 'SNIP-BONK!', '#ffb347', 15); }
      else if (m.t <= 0) { m.state = 'roam'; m.t = 1.3 + Math.random(); }
    } else if (m.state === 'stunned' && m.t <= 0) { m.state = 'roam'; m.t = 1.0; }
  } else if (['eel','snake','ghost','crab','spider','bat','slime','worm','moth','turtle'].includes(m.kind)) {
    // ten more species, parametric archetypes with a distinct twist each
    const perp = { x: -toP.y, y: toP.x };
    const wave = Math.sin(game.time * 6 + m.phase);
    if (m.state === 'telegraph') {
      if (m.kind === 'snake') { /* coiled: strike line locked */ }
      else if (m.kind === 'crab') m.chargeDir = { x: perp.x * (wave > 0 ? 1 : -1), y: perp.y * (wave > 0 ? 1 : -1) };
      else if (m.kind !== 'slime') m.chargeDir = { ...toP };
      if (m.t <= 0) { m.state = 'charge'; m.t = m.kind === 'slime' ? 0.34 : 0.4; sfx.charge(); }
    } else if (m.state === 'charge') {
      const speed = { eel: 470, crab: 430, spider: 490, bat: 520, moth: 500, slime: 270, snake: 460 }[m.kind] || 430;
      if (dashStep(m, dt, speed)) { m.state = 'stunned'; m.t = 0.8; sfx.thud(); }
      else if (m.t <= 0) { m.state = 'roam'; m.t = 1.2 + Math.random(); }
    } else if (m.state === 'stunned') {
      if (m.t <= 0) { m.state = 'roam'; m.t = 1 + Math.random(); }
    } else if (m.kind === 'eel') {
      m.x += (toP.x * 88 + perp.x * wave * 95) * dt;
      m.y += (toP.y * 88 + perp.y * wave * 95) * dt;
      if (m.t <= 0 && distP < 380) { m.state = 'telegraph'; m.t = 0.45; sfx.telegraph(); }
    } else if (m.kind === 'snake') {
      // slithers in, then coils (telegraph) and strikes in a straight dash
      m.x += (toP.x * 80 + perp.x * Math.sin(game.time * 8 + m.phase) * 78) * dt;
      m.y += (toP.y * 80 + perp.y * Math.sin(game.time * 8 + m.phase) * 78) * dt;
      if (m.t <= 0 && distP < 320) { m.state = 'telegraph'; m.t = 0.55; m.chargeDir = { ...toP }; sfx.telegraph(); }
    } else if (m.kind === 'ghost') {
      m.x += toP.x * 44 * dt; m.y += (toP.y * 44 + Math.sin(game.time * 3 + m.phase) * 26) * dt;
      if (m.t <= 0) { // chalk blink closer
        burst(game, m.x, m.y - 10, '#e8dcc3', 8);
        m.x += toP.x * 125; m.y += toP.y * 125;
        collideWorld(m, m.r); clampRoom(m);
        burst(game, m.x, m.y - 10, '#e8dcc3', 8);
        m.t = 2.8;
      }
    } else if (m.kind === 'crab') {
      const side = Math.sin(game.time * 1.8 + m.phase) > 0 ? 1 : -1;
      m.x += (perp.x * side * 100 + toP.x * (distP > 230 ? 42 : -12)) * dt;
      m.y += (perp.y * side * 100 + toP.y * (distP > 230 ? 42 : -12)) * dt;
      if (m.t <= 0 && distP < 330) { m.state = 'telegraph'; m.t = 0.5; sfx.telegraph(); }
    } else if (m.kind === 'spider') {
      if (distP > 250) { m.x += toP.x * 66 * dt; m.y += toP.y * 66 * dt; }
      else if (distP < 180) { m.x -= toP.x * 50 * dt; m.y -= toP.y * 50 * dt; }
      if (m.t <= 0 && distP < 390) { m.state = 'telegraph'; m.t = 0.55; sfx.telegraph(); }
    } else if (m.kind === 'bat') {
      m.x += (toP.x * 112 + perp.x * Math.sin(game.time * 11 + m.phase) * 130) * dt;
      m.y += (toP.y * 112 + perp.y * Math.sin(game.time * 11 + m.phase) * 130) * dt;
      if (m.t <= 0 && distP < 350) { m.state = 'telegraph'; m.t = 0.4; sfx.telegraph(); }
    } else if (m.kind === 'slime') {
      if (m.t <= 0) { m.state = 'telegraph'; m.t = 0.42; m.chargeDir = { ...toP }; }
    } else if (m.kind === 'worm') {
      if (m.burrowed) {
        m.burrowT -= dt;
        if (m.burrowT <= 0) {
          m.burrowed = false;
          const a = Math.random() * Math.PI * 2;
          m.x = p.x + Math.cos(a) * 135; m.y = p.y + Math.sin(a) * 110;
          collideWorld(m, m.r); clampRoom(m);
          burst(game, m.x, m.y, '#c9a44c', 12);
          m.state = 'stunned'; m.t = 0.6;
        }
      } else {
        m.x += toP.x * 34 * dt; m.y += toP.y * 34 * dt;
        if (m.t <= 0) { m.burrowed = true; m.burrowT = 1.1; m.t = 3.2; burst(game, m.x, m.y, '#a9714f', 10); }
      }
    } else if (m.kind === 'moth') {
      const orbit = distP > 195 ? 55 : distP < 150 ? -55 : 0;
      m.x += (perp.x * 128 + toP.x * orbit) * dt;
      m.y += (perp.y * 128 + toP.y * orbit) * dt;
      if (m.t <= 0 && distP < 330) { m.state = 'telegraph'; m.t = 0.5; sfx.telegraph(); }
    } else if (m.kind === 'turtle') {
      m.shellT = (m.shellT == null ? 3.4 : m.shellT) - dt;
      if (m.shellT <= 0) { m.shell = !m.shell; m.shellT = m.shell ? 1.25 : 3.4; }
      if (!m.shell && distP > 52) { m.x += toP.x * 27 * dt; m.y += toP.y * 27 * dt; }
    }
  } else {
    // Charge Beetle: roam, telegraph, charge (the original drag engine)
    if (m.state === 'roam') {
      if (distP < 340 && m.t <= 0) {
        m.state = 'telegraph'; m.t = 0.75; m.chargeDir = { ...toP }; sfx.telegraph();
      } else {
        m.x += Math.sin(game.time * 0.9 + m.id * 2.4) * 26 * dt;
        m.y += Math.cos(game.time * 0.7 + m.id * 1.7) * 20 * dt;
      }
    } else if (m.state === 'telegraph') {
      // pawing the cloth, line locked: step aside, or stitch it first
      if (m.t <= 0) { m.state = 'charge'; m.t = 0.55; sfx.charge(); }
    } else if (m.state === 'charge') {
      if (dashStep(m, dt, 430)) {
        m.state = 'stunned'; m.t = 1.1;
        game.shake = Math.max(game.shake, 0.4);
        sfx.thud();
        addFloater(game, m.x, m.y - 70, 'BONK!', '#ffb347', 18);
      } else if (m.t <= 0) { m.state = 'roam'; m.t = 1.6 + Math.random(); }
    } else if (m.state === 'stunned' && m.t <= 0) { m.state = 'roam'; m.t = 1.2; }
  }
  if (m.state !== 'charge') { collideWorld(m, m.r); clampRoom(m); }
  // gentle thread tension keeps partners from wandering apart
  const link = linkOf(m.id);
  if (link && m.state !== 'charge') {
    for (const id of link) {
      const other = game.monsters.find((mm) => mm.id === id);
      if (!other || other.dead || other.state === 'charge') continue;
      const d = Math.hypot(other.x - m.x, other.y - m.y);
      if (d > 270) {
        m.x += ((other.x - m.x) / d) * 46 * dt;
        m.y += ((other.y - m.y) / d) * 46 * dt;
      }
    }
  }
  collideWorld(m, m.r); clampRoom(m);
  if (!m.burrowed && distP < m.r + 24) hurtPlayer(m.x, m.y, m.atk || 1);
}

function updateBoss(dt) {
  const b = game.boss;
  if (!b) return;
  if (b.hurtT > 0) b.hurtT -= dt;
  b.t -= dt;
  const p = game.player;
  const fast = b.phase === 2;
  if (b.kind === 'warden') {
    // Buttonhole Warden: telegraphed button slam on your position;
    // Phase 2 slams twice in a row, faster.
    if (b.state === 'idle' && b.t <= 0 && !b.linked) {
      b.state = 'telegraph'; b.t = fast ? 0.65 : 0.95; b.tx = p.x; b.ty = p.y; b.attacks = fast ? 2 : 1; sfx.telegraph();
    } else if (b.state === 'telegraph') {
      if (!fast && b.attacks === 1) { b.tx = p.x; b.ty = p.y; } // phase 2: both slams lock early, dodge the ring
      if (b.t <= 0) {
        b.state = 'attack'; b.t = 0.35; game.shake = 0.55; sfx.thud();
        burst(game, b.tx, b.ty, '#c9a44c', 16);
        if (Math.hypot(p.x - b.tx, p.y - b.ty) < 98) hurtPlayer(b.tx, b.ty - 40);
      }
    } else if (b.state === 'attack' && b.t <= 0) {
      b.attacks--;
      if (b.attacks > 0) { b.state = 'telegraph'; b.t = 0.55; b.tx = p.x; b.ty = p.y; sfx.telegraph(); }
      else { b.state = 'idle'; b.t = fast ? 1.7 : 2.4; }
    }
  } else if (b.kind === 'titan') {
    // Thimble Titan: telegraphs a lane, then rolls across it;
    // Phase 2 rolls faster and bounces back for a second pass.
    if (b.state === 'idle') {
      b.x += (480 - b.x) * Math.min(1, dt * 1.6);
      if (b.t <= 0 && !b.linked) {
        b.state = 'telegraph'; b.t = fast ? 0.6 : 0.85; b.ty = p.y;
        b.vx = (p.x >= b.x ? 1 : -1) * (fast ? 540 : 410);
        b.attacks = fast ? 2 : 1; sfx.telegraph();
      }
    } else if (b.state === 'telegraph' && b.t <= 0) {
      b.state = 'attack'; b.y = b.ty; sfx.charge();
    } else if (b.state === 'attack') {
      b.x += b.vx * dt;
      if (collideObstacles(b, 52)) {
        b.attacks--;
        sfx.thud(); game.shake = Math.max(game.shake, 0.45);
        addFloater(game, b.x, b.y - 110, 'BONK!', '#ffb347', 18);
        if (b.attacks > 0) { b.vx = -b.vx; b.ty = p.y; b.y = b.ty; }
        else { b.state = 'idle'; b.t = fast ? 1.6 : 2.3; }
      }
      game.shake = Math.max(game.shake, 0.18);
      if (Math.abs(p.y - b.y) < 74 && Math.abs(p.x - b.x) < 98) hurtPlayer(b.x, b.y);
      if (b.x < 150 || b.x > 810) {
        b.x = Math.max(150, Math.min(810, b.x));
        b.attacks--;
        if (b.attacks > 0) { b.vx = -b.vx; b.ty = p.y; b.y = b.ty; sfx.thud(); }
        else { b.state = 'idle'; b.t = fast ? 1.6 : 2.3; }
      }
    }
  } else {
    // Grand Scissors: snip zone below the blades; Phase 2 wider,
    // faster, and snips twice.
    if (b.state === 'idle' && b.t <= 0 && !b.linked) {
      b.state = 'telegraph'; b.t = fast ? 0.7 : 1.0; b.attacks = fast ? 2 : 1; sfx.telegraph();
    } else if (b.state === 'telegraph' && b.t <= 0) {
      b.state = 'attack'; b.t = 0.45; sfx.snip(); game.shake = 0.6;
      const halfW = fast ? 245 : 190;
      if (Math.abs(p.x - b.x) < halfW && p.y > b.y + 30 && p.y < b.y + (fast ? 175 : 150)) hurtPlayer(b.x, b.y);
    } else if (b.state === 'attack' && b.t <= 0) {
      b.attacks--;
      if (b.attacks > 0) { b.state = 'telegraph'; b.t = 0.55; sfx.telegraph(); }
      else { b.state = 'idle'; b.t = fast ? 1.7 : 2.4; }
    }
  }
}

function update(dt) {
  game.time += dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 1.6);
  if (game.banner) { game.banner.t -= dt; if (game.banner.t <= 0) game.banner = null; }
  if (game.liftNotice) { game.liftNotice.t -= dt; if (game.liftNotice.t <= 0) game.liftNotice = null; }
  for (const f of game.floaters) f.t -= dt;
  game.floaters = game.floaters.filter((f) => f.t > 0);
  for (const pt of game.particles) {
    pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 160 * dt;
  }
  game.particles = game.particles.filter((pt) => pt.t > 0);
  if (game.mode !== 'play') return;
  for (const kind of tickBuffs(game, dt)) {
    addFloater(game, game.player.x, game.player.y - 88, `${BUFFS[kind].name.toUpperCase()} EXPIRED`, '#b9c4de', 14);
    announce(`Buff expired: ${BUFFS[kind].name}.`);
  }
  updatePlayer(dt);
  for (const m of game.monsters) updateMonster(m, dt);
  updateBoss(dt);
}

// ---- deterministic staged scenes for the four screenshots (real renders) ----
function stageShot(n) {
  game.mode = 'play';
  game.banner = null;
  if (n === '1') {
    // Boss-free vault: the stitched pair and red thread span the frame
    // with nothing covering them; loot sits clear of the HUD.
    loadPatch(game, 1);
    game.visited = new Set([0, 1]);
    game.cleared = new Set([0]);
    game.player.x = 372; game.player.y = 446; game.player.hp = 6; game.player.maxHp = 7;
    game.xp = 132; game.level = 3; game.buffs.swift = 38; game.buffs.sharp = 24; game.buffs.velvet = 52; game.buffs.long = 31; game.buffs.iron = 12;
    game.buffCharges = { velvet: 3, swift: 4, long: 5, iron: 2, sharp: 6 }; game.shieldCharges = 2;
    game.inventory = ['spool', 'key', null];
    const beetle = game.monsters.find((m) => m.kind === 'beetle');
    const crab = game.monsters.find((m) => m.kind === 'crab');
    const eel = game.monsters.find((m) => m.kind === 'eel');
    beetle.x = 232; beetle.y = 268; beetle.state = 'charge'; beetle.t = 0.4;
    beetle.chargeDir = { x: 0.94, y: 0.34 };
    crab.x = 692; crab.y = 408; crab.hp = 2;
    eel.x = 486; eel.y = 238;
    game.links = [[beetle.id, crab.id]];
    game.stats.stitches = 3; game.stats.drags = 1;
    addFloater(game, 692, 298, '-2 PINCUSHION', '#ff8a80', 20);
    addFloater(game, 462, 330, 'STITCHED!', '#ff8a80', 17);
    game.loot = [{ kind: 'spool', x: 560, y: 502, taken: false, bob: 1 }];
  } else if (n === '2') {
    loadPatch(game, 4);
    game.visited = new Set([0, 1, 2, 3, 4, 5, 6]);
    game.cleared = new Set([0, 1, 2, 3]);
    game.xp = 132; game.level = 3; game.inventory = ['thimble', null, null]; game.hasThimble = true;
    game.mapFloor = 1; // one floor at a time: Floor 2, the player's floor
    game.mode = 'map';
  } else if (n === '3') {
    loadPatch(game, 7);
    game.visited = new Set([0, 1, 2, 3, 4, 5, 6, 7]);
    game.cleared = new Set([0, 1, 2, 3, 4, 5, 6]);
    game.xp = 205; game.level = 4;
    game.buffs = { velvet: 52, swift: 38, long: 31, iron: 12, sharp: 24 };
    game.buffCharges = { velvet: 3, swift: 4, long: 5, iron: 2, sharp: 6 };
    game.mode = 'gallery';
  } else if (n === '4') {
    loadPatch(game, 11);
    game.visited = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    game.cleared = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    game.player.x = 371; game.player.y = 466; game.player.hp = 7; game.player.maxHp = 9;
    game.xp = 310; game.level = 5; game.buffs.velvet = 44; game.buffs.iron = 19; game.buffCharges.velvet = 2; game.buffCharges.iron = 1; game.shieldCharges = 1;
    game.inventory = ['thimble', 'spool', null];
    if (game.boss) { game.boss.linked = true; game.boss.bladesLinked = true; game.boss.hp = 4; game.boss.phase = 2; }
    addFloater(game, 480, 150, 'BLADES STITCHED — PRESS E!', '#ff8a80', 19);
  }
  game.banner = null;
}
if (shotMode) stageShot(shotMode);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) update(dt);
  else game.time += dt;
  ctx.fillStyle = '#171e30';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(viewOx, viewOy);
  ctx.scale(viewScale, viewScale);
  drawGame(ctx, game);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// hooks for automated playthrough verification
window.__misstitch = { game, loadPatch, startGame, clickAt, knotPull, poke, roomCleared, setZoom, cameraFor, screenToWorld, worldToScreen, gainXP, applyBuff, chooseBuff, damageMonster, playerStats, tickBuffs, openLevelUp, update, spendBuff, hurtPlayer, tearBoss, defeatBoss, liftChecklist, exitOpen };
