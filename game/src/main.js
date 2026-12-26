// MISSTITCH main loop: input, real-time movement, stitch combat where a
// charging beetle drags its stitched partner into pincushions and walls,
// drawer progression, the Grand Scissors boss, pause/restart/mute/map.

import { VIEW, ROOM, PATCHES, ZOOM } from './config.js';
import {
  createGame, loadPatch, drawerOf, maxChain, hasKnotPull, roomCleared,
  addFloater, burst, giveItem, cameraFor, screenToWorld, worldToScreen,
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
  if (k === 'p' || k === 'escape') {
    if (game.mode === 'play') game.mode = 'pause';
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
  if (game.mode !== 'play') return;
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
    announce(`${m.kind} selected. Click its partner to stitch.`);
    return;
  }
  if (game.selected === m.id) { game.selected = null; return; }
  const first = game.monsters.find((mm) => mm.id === game.selected);
  const existing = linkOf(first.id);
  if (existing && existing.includes(m.id)) { game.selected = null; return; }
  if (existing) {
    if (existing.length >= maxChain(game)) {
      addFloater(game, m.x, m.y - 60, drawerOf(game.patch) >= 1 ? 'CHAIN FULL' : 'CHAIN OF THREE IN DRAWER II', '#ffb347', 15);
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
    best.x += (dx / d) * 26; best.y += (dy / d) * 26;
    damageMonster(best, 1, 'POKE');
  } else if (game.boss && Math.hypot(game.boss.x - p.x, game.boss.y - p.y) < 150) {
    addFloater(game, game.boss.x, game.boss.y - 120, 'TOO HARD — STITCH THE BLADES', '#ffb347', 15);
  }
}

function knotPull() {
  if (!hasKnotPull(game)) {
    addFloater(game, game.player.x, game.player.y - 84, 'KNOT PULL IN DRAWER III', '#ffb347', 14);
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
    addFloater(game, game.player.x, game.player.y - 84, '+2 THREAD', '#9fd8c9', 19);
  } else {
    addFloater(game, game.player.x, game.player.y - 84, item === 'key' ? 'BUTTON KEY — EAST LIFT' : 'THIMBLE SHIELD WORN', '#ffb347', 14);
  }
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
  if (p.shield && p.shieldReady !== false) {
    p.shieldReady = false;
    p.shieldT = 6;
    p.hurtT = 0.9;
    sfx.thud();
    addFloater(game, p.x, p.y - 88, 'THIMBLE BLOCK!', '#c9a44c', 18);
    return;
  }
  p.hp -= 1;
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
  game.cleared.add(11);
  game.boss = null;
  game.mode = 'win';
  sfx.win();
  burst(game, 384, 280, '#c9a44c', 36);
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
      (exit.dir === 'W' && p.x <= ROOM.x0 + 32 && Math.abs(p.y - 300) < 72) ||
      (exit.dir === 'E' && p.x >= ROOM.x1 - 32 && Math.abs(p.y - 300) < 72) ||
      (exit.dir === 'N' && p.y <= ROOM.y0 + 42 && Math.abs(p.x - 384) < 80) ||
      (exit.dir === 'S' && p.y >= ROOM.y1 - 24 && Math.abs(p.x - 384) < 80);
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
    const fromDrawer = drawerOf(game.patch);
    loadPatch(game, exit.to, OPPOSITE[exit.dir]);
    sfx.door();
    const toDrawer = drawerOf(exit.to);
    if (toDrawer > fromDrawer) {
      game.banner = {
        text: toDrawer === 1 ? 'DRAWER II — GOLDEN THIMBLE' : 'DRAWER III — GOLDEN NEEDLE',
        sub: toDrawer === 1 ? 'Shield worn · stitch a chain of three · thread HP 7' : 'Red scarf · press E for knot pull',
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
  const speed = 215;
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
      const healsNow = item.kind === 'spool' && p.hp < p.maxHp;
      // Never consume loot that cannot be stored — a button key lost to a
      // full bag would soft-lock the lift now that loot does not respawn.
      if (!healsNow && !game.inventory.includes(null)) {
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
      if (healsNow) {
        p.hp = Math.min(p.maxHp, p.hp + 1);
        addFloater(game, p.x, p.y - 88, '+1 THREAD SPOOL', '#9fd8c9', 17);
      } else {
        giveItem(game, item.kind);
        addFloater(game, p.x, p.y - 88,
          item.kind === 'key' ? 'BUTTON KEY!' : item.kind === 'thimble' ? 'GOLDEN THIMBLE!' : 'SPOOL IN BAG',
          '#c9a44c', 17);
      }
      announce(`Picked up ${item.kind}.`);
    }
  }
}

function updateMonster(m, dt) {
  if (m.dead) return;
  const p = game.player;
  if (m.hurtT > 0) m.hurtT -= dt;
  m.t -= dt;
  const distP = Math.hypot(p.x - m.x, p.y - m.y);
  if (m.kind === 'mite') {
    if (distP > 44) {
      m.x += ((p.x - m.x) / (distP || 1)) * 62 * dt;
      m.y += ((p.y - m.y) / (distP || 1)) * 62 * dt;
    }
  } else if (m.state === 'roam') {
    if (distP < 340 && m.t <= 0) {
      m.state = 'telegraph';
      m.t = 0.75;
      m.chargeDir = { x: (p.x - m.x) / (distP || 1), y: (p.y - m.y) / (distP || 1) };
      sfx.telegraph();
    } else {
      m.x += Math.sin(game.time * 0.9 + m.id * 2.4) * 26 * dt;
      m.y += Math.cos(game.time * 0.7 + m.id * 1.7) * 20 * dt;
    }
  } else if (m.state === 'telegraph') {
    m.chargeDir = { x: (p.x - m.x) / (distP || 1), y: (p.y - m.y) / (distP || 1) };
    if (m.t <= 0) { m.state = 'charge'; m.t = 0.55; sfx.charge(); }
  } else if (m.state === 'charge') {
    const stepX = m.chargeDir.x * 430 * dt;
    const stepY = m.chargeDir.y * 430 * dt;
    m.x += stepX; m.y += stepY;
    // the stitch does its work: partners are dragged along the charge
    const link = linkOf(m.id);
    if (link) {
      for (const id of link) {
        if (id === m.id) continue;
        const partner = game.monsters.find((mm) => mm.id === id);
        if (!partner || partner.dead) continue;
        partner.x += stepX * 1.04;
        partner.y += stepY * 1.04;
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
    if (collidePillars(m, m.r) || clampRoom(m)) {
      m.state = 'stunned'; m.t = 1.1;
      game.shake = Math.max(game.shake, 0.4);
      sfx.thud();
      addFloater(game, m.x, m.y - 70, 'BONK!', '#ffb347', 18);
    } else if (m.t <= 0) {
      m.state = 'roam'; m.t = 1.6 + Math.random();
    }
  } else if (m.state === 'stunned' && m.t <= 0) {
    m.state = 'roam'; m.t = 1.2;
  }
  if (m.dragT > 0) m.dragT -= dt;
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
    game.player.x = 262; game.player.y = 350; game.player.hp = 4;
    game.inventory = ['spool', null, null];
    const beetle = game.monsters.find((m) => m.kind === 'beetle');
    const mite = game.monsters.find((m) => m.kind === 'mite');
    // staged far apart so the red thread spans the frame diagonally
    beetle.x = 428; beetle.y = 254; beetle.state = 'charge'; beetle.t = 0.4;
    beetle.chargeDir = { x: 0.86, y: 0.51 };
    mite.x = 620; mite.y = 366; mite.hp = 1;
    game.links = [[beetle.id, mite.id]];
    game.stats.stitches = 3; game.stats.drags = 1;
    addFloater(game, 596, 296, '-2 PINCUSHION', '#ff8a80', 22);
    addFloater(game, 508, 200, 'STITCHED!', '#ff8a80', 17);
    game.loot = [{ kind: 'spool', x: 238, y: 420, taken: false, bob: 1 }];
  } else if (n === '2') {
    loadPatch(game, 5);
    game.visited = new Set([0, 1, 2, 3, 4, 5]);
    game.cleared = new Set([0, 1, 2, 3, 4]);
    game.mode = 'map';
  } else if (n === '3') {
    loadPatch(game, 8);
    game.visited = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    game.cleared = new Set([0, 1, 2, 3, 4, 5, 6, 7]);
    game.player.x = 330; game.player.y = 360; game.player.hp = 6;
    game.inventory = ['thimble', 'spool', null];
    const [a, b, c] = game.monsters;
    a.x = 520; a.y = 320; a.state = 'telegraph'; a.t = 0.6;
    a.chargeDir = { x: -0.8, y: 0.35 };
    b.x = 250; b.y = 300;
    c.x = 450; c.y = 235;
    game.links = [[a.id, b.id, c.id]];
    addFloater(game, 450, 170, 'CHAIN OF THREE!', '#ff8a80', 19);
    game.loot = [{ kind: 'spool', x: 620, y: 415, taken: false, bob: 2 }];
  } else if (n === '4') {
    loadPatch(game, 11);
    game.visited = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    game.cleared = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    game.player.x = 300; game.player.y = 390; game.player.hp = 5;
    game.inventory = ['thimble', 'spool', null];
    if (game.boss) { game.boss.bladesLinked = true; game.boss.hp = 4; }
    addFloater(game, 384, 150, 'BLADES STITCHED — PRESS E!', '#ff8a80', 19);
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
window.__misstitch = { game, loadPatch, startGame, clickAt, knotPull, poke, roomCleared, setZoom, cameraFor, screenToWorld, worldToScreen };
