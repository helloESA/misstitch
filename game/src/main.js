// MISSTITCH main loop: input, real-time movement, stitch combat where a
// charging beetle drags its stitched partner into pincushions and walls,
// floor progression, the Grand Scissors boss, pause/restart/mute/map.

import { VIEW, ROOM, PATCHES, ZOOM, MONSTERS, ITEMS, BUFFS, BUFF_ORDER, PATCH_XP, GALLERY_BTN, LEVEL_CARDS } from './config.js';
import {
  createGame, loadPatch, floorOf, maxChain, hasKnotPull, roomCleared,
  addFloater, burst, giveItem, cameraFor, screenToWorld, worldToScreen,
  levelForXp, playerStats, chainRange, activateBuff, tickBuffs, consumeBuffCharge,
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
  if (k === 'p' || k === 'escape') {
    if (game.mode === 'gallery' && k === 'escape') game.mode = game.galleryReturn;
    else if (game.mode === 'play') game.mode = 'pause';
    else if (game.mode === 'pause') game.mode = 'play';
    return;
  }
  if (k === 'tab') {
    if (game.mode === 'play') game.mode = 'map';
    else if (game.mode === 'map') game.mode = 'play';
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
    if (m.dead) continue;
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
  const left = Math.hypot(x - (b.x - 70), y - (b.y - 70)) < 72;
  const right = Math.hypot(x - (b.x + 70), y - (b.y - 70)) < 72;
  if (!left && !right) return;
  if (game.selected == null) {
    game.selected = left ? 'bladeL' : 'bladeR';
    sfx.select();
    addFloater(game, x, y - 30, 'ONE BLADE…', '#ffb347', 16);
    return;
  }
  if ((game.selected === 'bladeL' && right) || (game.selected === 'bladeR' && left)) {
    b.bladesLinked = true;
    game.selected = null;
    game.stats.stitches++;
    spendBuff('long');
    sfx.stitch();
    addFloater(game, b.x, b.y - 130, 'BLADES STITCHED — PRESS E!', '#ff8a80', 19);
  } else {
    game.selected = left ? 'bladeL' : 'bladeR';
  }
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
    const knock = best.kind === 'golem' ? 8 : 26;
    best.x += (dx / d) * knock; best.y += (dy / d) * knock;
    damageMonster(best, playerStats(game).atk, 'POKE');
    spendBuff('sharp');
  } else if (game.boss && Math.hypot(game.boss.x - p.x, game.boss.y - p.y) < 150) {
    addFloater(game, game.boss.x, game.boss.y - 120, 'TOO HARD — STITCH THE BLADES', '#ffb347', 15);
  }
}

function knotPull() {
  if (!hasKnotPull(game)) {
    addFloater(game, game.player.x, game.player.y - 84, 'KNOT PULL IN FLOOR 3', '#ffb347', 14);
    return;
  }
  if (game.boss && game.boss.bladesLinked) {
    game.boss.bladesLinked = false;
    game.boss.hp -= 2;
    game.boss.hurtT = 0.4;
    game.shake = 0.7;
    sfx.thud(); sfx.snip();
    burst(game, game.boss.x, game.boss.y - 40, '#d64541', 20);
    addFloater(game, game.boss.x, game.boss.y - 140, '-2 KNOT PULL!', '#ff8a80', 24);
    if (game.boss.hp <= 0) winGame();
    else { game.boss.state = 'telegraph'; game.boss.t = 1.1; }
    return;
  }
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
  game.banner = { text: `LEVEL UP! STITCH LV ${game.level}`, sub: 'Choose 1 buff — click or press 1/2/3', t: 3.4 };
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
  if (m.dead) return;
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
      damageMonster(m, 2, 'PINCUSHION');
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

function hurtPlayer(fromX, fromY) {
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
  p.hp -= 1;
  if (p.hp > 0) spendBuff('velvet');
  p.hurtT = 1.0;
  game.shake = 0.55;
  sfx.hurt();
  const dx = p.x - fromX, dy = p.y - fromY, d = Math.hypot(dx, dy) || 1;
  p.x += (dx / d) * 34; p.y += (dy / d) * 34;
  addFloater(game, p.x, p.y - 88, '-1 THREAD', '#ff8a80', 20);
  if (p.hp <= 0) {
    game.mode = 'lose';
    sfx.lose();
    announce('Unravelled. Press R to try again.');
  }
}

function winGame() {
  gainXP(game.boss ? game.boss.xp : 100, 480, 336);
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
      }[blocked];
      addFloater(game, p.x, p.y - 88, msg, '#ffb347', 15);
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
  collidePillars(p, 18);
  clampRoom(p);
  if (p.hurtT > 0) p.hurtT -= dt;
  if (p.pokeT > 0) p.pokeT -= dt;
  if (p.shieldT > 0) { p.shieldT -= dt; if (p.shieldT <= 0) p.shieldReady = true; }
  tryDoors();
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
    const factor = partner.kind === 'golem' ? 0.45 : 1.04;
    partner.x += stepX * factor;
    partner.y += stepY * factor;
    const hitWall = clampRoom(partner) || collidePillars(partner, partner.r);
    if (!checkTrapHit(partner, true) && hitWall && partner.dragT <= 0) {
      partner.dragT = 0.8;
      game.stats.drags++;
      damageMonster(partner, 2, 'DRAGGED');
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
  return collidePillars(m, m.r) || clampRoom(m);
}

function updateMonster(m, dt) {
  if (m.dead) return;
  const p = game.player;
  if (m.hurtT > 0) m.hurtT -= dt;
  if (m.dragT > 0) m.dragT -= dt;
  m.t -= dt;
  const distP = Math.hypot(p.x - m.x, p.y - m.y);
  const toP = { x: (p.x - m.x) / (distP || 1), y: (p.y - m.y) / (distP || 1) };

  if (m.kind === 'mite') {
    // Button Mite: fast little chaser, prime drag bait
    if (distP > 40) { m.x += toP.x * 92 * dt; m.y += toP.y * 92 * dt; }
  } else if (m.kind === 'golem') {
    // Spool Golem: slow tank that lumbers after the tailor
    if (distP > 58) { m.x += toP.x * 36 * dt; m.y += toP.y * 36 * dt; }
  } else if (m.kind === 'hornet') {
    // Pin Hornet: hover at range, pause to lock a line, pin-dash straight
    if (m.state === 'roam') {
      if (distP > 250) { m.x += toP.x * 78 * dt; m.y += toP.y * 78 * dt; }
      else if (distP < 170) { m.x -= toP.x * 60 * dt; m.y -= toP.y * 60 * dt; }
      m.y += Math.sin(game.time * 7 + m.phase) * 22 * dt;
      if (m.t <= 0 && distP < 380) { m.state = 'telegraph'; m.t = 0.65; m.chargeDir = { ...toP }; sfx.telegraph(); }
    } else if (m.state === 'telegraph') {
      m.chargeDir = { ...toP };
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
      m.chargeDir = { ...toP };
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
  if (m.state !== 'charge') { collidePillars(m, m.r); clampRoom(m); }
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
  if (distP < m.r + 24) hurtPlayer(m.x, m.y);
}

function updateBoss(dt) {
  const b = game.boss;
  if (!b) return;
  if (b.hurtT > 0) b.hurtT -= dt;
  b.t -= dt;
  const p = game.player;
  if (b.state === 'idle' && b.t <= 0 && !b.bladesLinked) {
    b.state = 'telegraph'; b.t = 1.0; sfx.telegraph();
  } else if (b.state === 'telegraph' && b.t <= 0) {
    b.state = 'snip'; b.t = 0.45; sfx.snip();
    game.shake = 0.6;
    if (Math.abs(p.x - b.x) < 190 && p.y > b.y + 30 && p.y < b.y + 150) hurtPlayer(b.x, b.y);
  } else if (b.state === 'snip' && b.t <= 0) {
    b.state = 'idle'; b.t = 2.4;
  }
}

function update(dt) {
  game.time += dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 1.6);
  if (game.banner) { game.banner.t -= dt; if (game.banner.t <= 0) game.banner = null; }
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
    loadPatch(game, 2);
    game.visited = new Set([0, 1, 2]);
    game.cleared = new Set([0, 1]);
    game.player.x = 322; game.player.y = 414; game.player.hp = 6; game.player.maxHp = 7;
    game.xp = 132; game.level = 3; game.buffs.swift = 38; game.buffs.sharp = 24; game.buffs.velvet = 52; game.buffs.long = 31; game.buffs.iron = 12;
    game.buffCharges = { velvet: 3, swift: 4, long: 5, iron: 2, sharp: 6 }; game.shieldCharges = 2;
    game.inventory = ['spool', 'key', null];
    const beetle = game.monsters.find((m) => m.kind === 'beetle');
    const mite = game.monsters.find((m) => m.kind === 'mite');
    // staged far apart so the red thread spans the frame diagonally
    beetle.x = 537; beetle.y = 289; beetle.state = 'charge'; beetle.t = 0.4;
    beetle.chargeDir = { x: 0.86, y: 0.51 };
    mite.x = 786; mite.y = 434; mite.hp = 1;
    game.links = [[beetle.id, mite.id]];
    game.stats.stitches = 3; game.stats.drags = 1;
    addFloater(game, 708, 326, '-2 PINCUSHION', '#ff8a80', 20);
    addFloater(game, 640, 219, 'STITCHED!', '#ff8a80', 17);
    game.loot = [{ kind: 'spool', x: 426, y: 507, taken: false, bob: 1 }];
  } else if (n === '2') {
    loadPatch(game, 5);
    game.visited = new Set([0, 1, 2, 3, 4, 5]);
    game.cleared = new Set([0, 1, 2, 3, 4]);
    game.mode = 'map';
  } else if (n === '3') {
    loadPatch(game, 8);
    game.visited = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    game.cleared = new Set([0, 1, 2, 3, 4, 5, 6, 7]);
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
    if (game.boss) { game.boss.bladesLinked = true; game.boss.hp = 4; }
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
window.__misstitch = { game, loadPatch, startGame, clickAt, knotPull, poke, roomCleared, setZoom, cameraFor, screenToWorld, worldToScreen, gainXP, applyBuff, chooseBuff, damageMonster, playerStats, tickBuffs, openLevelUp, update, spendBuff, hurtPlayer };
