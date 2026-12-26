// Rendering: 2.5D fabric diorama seen from above-behind. Quilt floor with
// woven texture, hanging cloth wall panels, buttonhole doors, spool pillars,
// a big tailor doll, stitched HUD panels. Palette: indigo / cream / gold,
// one accent — the red thread.

import { VIEW, WORLD, ROOM, PALETTE as C, FLOORS, PATCHES, MONSTERS, MONSTER_ORDER, BOSSES, BOSS_ORDER, ITEMS, BUFFS, BUFF_ORDER, XP_LEVELS, GALLERY_BTN, MAP_FLOOR_TABS, LEVEL_CARDS } from './config.js';
import { floorOf, goldenNeedle, roomCleared, cameraFor, playerStats, liftChecklist } from './world.js';

const DISPLAY = 'Georgia, "Times New Roman", serif';
const BODY = '"Trebuchet MS", Verdana, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function stitchPanel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(23,30,48,0.88)';
  ctx.fill();
  ctx.strokeStyle = C.cloth;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
}
function weave(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 2;
  for (let i = x; i < x + w; i += 10) { ctx.beginPath(); ctx.moveTo(i, y); ctx.lineTo(i, y + h); ctx.stroke(); }
  for (let j = y; j < y + h; j += 10) { ctx.beginPath(); ctx.moveTo(x, j); ctx.lineTo(x + w, j); ctx.stroke(); }
  ctx.restore();
}
function shadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.32, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawGame(ctx, game) {
  const floor = FLOORS[floorOf(game.patch)];
  // fabric backdrop fills the frame at every zoom; HUD stays screen-sized
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const cam = cameraFor(game);
  ctx.save();
  ctx.translate(VIEW.w / 2, VIEW.h / 2);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.cx, -cam.cy);
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake * 14, (Math.random() - 0.5) * game.shake * 10);
  }
  drawRoom(ctx, game, floor);
  drawTrapsAndLoot(ctx, game);
  drawTelegraphs(ctx, game);
  drawThreadLinks(ctx, game);
  const actors = [...game.monsters.filter((m) => !m.dead).map((m) => ({ y: m.y, m })),
    { y: game.player.y, p: true }];
  if (game.boss) actors.push({ y: game.boss.y, boss: true });
  actors.sort((a, b) => a.y - b.y);
  game._labelQueue = [];
  for (const a of actors) {
    if (a.p) drawTailor(ctx, game);
    else if (a.boss) drawBoss(ctx, game);
    else drawMonster(ctx, a.m, game);
  }
  drawNameplates(ctx, game);
  game._labelQueue = null;
  drawParticles(ctx, game);
  drawFloaters(ctx, game);
  ctx.restore();
  drawHud(ctx, game, floor);
  if (game.banner && game.mode === 'play') drawBanner(ctx, game);
  if (game.mode === 'title') drawTitle(ctx, game);
  if (game.mode === 'map') drawPatchMap(ctx, game);
  if (game.mode === 'gallery') drawGallery(ctx, game);
  if (game.mode === 'levelup') drawLevelUp(ctx, game);
  if (game.mode === 'pause') drawCenterCard(ctx, 'PAUSED', 'P resume · R restart · M mute');
  if (game.mode === 'win') drawCenterCard(ctx, 'THE BOX IS MENDED', `Stitches ${game.stats.stitches} · Drags ${game.stats.drags} · R play again`);
  if (game.mode === 'lose') drawCenterCard(ctx, 'UNRAVELLED', 'The thread ran out. R try again');
}

function drawRoom(ctx, game, floor) {
  // extended fabric backdrop so zooming out shows more sewing box, not void
  ctx.fillStyle = floor.wall[0];
  ctx.fillRect(-520, -420, WORLD.w + 1040, WORLD.h + 840);
  weave(ctx, -520, -420, WORLD.w + 1040, ROOM.y0 + 420);
  // lower, thinner hanging cloth wall panels above the wider quilt floor
  for (let i = -4; i < 12; i++) {
    ctx.fillStyle = floor.wall[((i % 2) + 2) % 2];
    ctx.fillRect(i * 160, -420, 160, ROOM.y0 + 420);
  }
  ctx.strokeStyle = 'rgba(232,220,195,0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  for (let i = -3; i < 12; i++) { ctx.beginPath(); ctx.moveTo(i * 160, -420); ctx.lineTo(i * 160, ROOM.y0); ctx.stroke(); }
  ctx.setLineDash([]);
  // quilt floor, widening toward the viewer
  const q = (ROOM.y1 - ROOM.y0) / 4;
  const rows = [ROOM.y0, ROOM.y0 + q, ROOM.y0 + q * 2, ROOM.y0 + q * 3, ROOM.y1];
  const cols = 6;
  for (let r = 0; r < rows.length - 1; r++) {
    const y0 = rows[r], y1 = rows[r + 1];
    const spread0 = (y0 - ROOM.y0) * 0.10, spread1 = (y1 - ROOM.y0) * 0.10;
    for (let c = 0; c < cols; c++) {
      const x00 = ROOM.x0 - spread0 + (c / cols) * (ROOM.x1 - ROOM.x0 + spread0 * 2);
      const x01 = ROOM.x0 - spread0 + ((c + 1) / cols) * (ROOM.x1 - ROOM.x0 + spread0 * 2);
      const x10 = ROOM.x0 - spread1 + (c / cols) * (ROOM.x1 - ROOM.x0 + spread1 * 2);
      const x11 = ROOM.x0 - spread1 + ((c + 1) / cols) * (ROOM.x1 - ROOM.x0 + spread1 * 2);
      ctx.fillStyle = floor.tiles[(r + c) % 2];
      ctx.beginPath();
      ctx.moveTo(x00, y0); ctx.lineTo(x01, y0); ctx.lineTo(x11, y1); ctx.lineTo(x10, y1);
      ctx.closePath(); ctx.fill();
    }
  }
  weave(ctx, -520, ROOM.y0, WORLD.w + 1040, ROOM.y1 - ROOM.y0);
  ctx.strokeStyle = 'rgba(232,220,195,0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([11, 9]);
  for (const y of rows.slice(1, -1)) { ctx.beginPath(); ctx.moveTo(ROOM.x0 - 30, y); ctx.lineTo(ROOM.x1 + 30, y); ctx.stroke(); }
  ctx.setLineDash([]);
  // side darkness + bottom fabric strip
  const grad = ctx.createRadialGradient(480, 336, 330, 480, 336, 860);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.40)');
  ctx.fillStyle = grad;
  ctx.fillRect(-520, -420, WORLD.w + 1040, WORLD.h + 840);
  ctx.fillStyle = C.deep;
  ctx.fillRect(-520, ROOM.y1, WORLD.w + 1040, WORLD.h - ROOM.y1 + 420);
  weave(ctx, -520, ROOM.y1, WORLD.w + 1040, WORLD.h - ROOM.y1 + 420);
  // buttonhole doors on every graph exit side (N/S/E/W), sealed or locked
  for (const exit of PATCHES[game.patch].exits) {
    const pos = { W: [20, 336], E: [940, 336], N: [480, 94], S: [480, 572] }[exit.dir];
    const sealed = exit.seal && !roomCleared(game) && !game.cleared.has(game.patch);
    drawDoor(ctx, pos[0], pos[1], true, !sealed, exit);
  }
  // spool pillars + solid fabric obstacles (seam partitions, button
  // stacks, cushions) — real level geometry, not decoration
  for (const [x, y] of PATCHES[game.patch].pillars) drawSpoolPillar(ctx, x, y);
  for (const ob of PATCHES[game.patch].obstacles || []) drawObstacle(ctx, ob, floor);
}

function drawDoor(ctx, x, y, exists, open, exit = {}) {
  if (!exists) return;
  const horizontal = exit.dir === 'N' || exit.dir === 'S';
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = open ? '#10182b' : '#2c3550';
  ctx.beginPath();
  ctx.ellipse(0, 0, horizontal ? 58 : 24, horizontal ? 20 : 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = C.cloth;
  ctx.lineWidth = 4;
  ctx.setLineDash([9, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (exit.lock) {
    // golden button lock on key/thimble/knot doors
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.goldDark;
    for (const [dx, dy] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (open) {
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(0, horizontal ? 0 : -34, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = C.thread;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(14, 14); ctx.moveTo(14, -14); ctx.lineTo(-14, 14); ctx.stroke();
  }
  if (exit.lift) {
    ctx.fillStyle = C.cream;
    ctx.font = `bold 11px ${BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText('ZIPPER LIFT', x < 100 ? 38 : x > 860 ? -38 : 0, horizontal ? 34 : 82);
  }
  ctx.restore();
}

function drawSpoolPillar(ctx, x, y) {
  shadow(ctx, x, y + 34, 34);
  ctx.fillStyle = C.woodDark;
  rr(ctx, x - 24, y - 58, 48, 92, 9); ctx.fill();
  ctx.fillStyle = C.wood;
  rr(ctx, x - 32, y - 68, 64, 16, 7); ctx.fill();
  rr(ctx, x - 32, y + 24, 64, 16, 7); ctx.fill();
  ctx.strokeStyle = '#8f9bb8';
  ctx.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x - 22, y - 38 + i * 20); ctx.lineTo(x + 22, y - 38 + i * 20); ctx.stroke();
  }
}


// Solid obstacle: a stitched fabric partition (seam wall), a stack of
// giant buttons, or a plump cushion. Drop shadow + top face give height
// so it reads as a wall you walk around, even at 768x480.
function drawObstacle(ctx, [x, y, w, h, kind], floor) {
  // soft rectangular shadow under the whole obstacle
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  rr(ctx, x + 6, y + h - 4, w, 16, 8); ctx.fill();
  if (kind === 'seam') {
    const vertical = h > w;
    // Visual panel is wider than the 28px collision core so the wall
    // reads clearly at judge size; actors stop at the core edge, just
    // clear of the cloth face.
    const vx = vertical ? x - 14 : x, vy = vertical ? y : y - 14;
    const vw = vertical ? w + 28 : w, vh = vertical ? h : h + 28;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, vx + 6, vy + 10, vw, vh, 10); ctx.fill();
    ctx.fillStyle = floor.wall[1];
    rr(ctx, vx, vy, vw, vh, 10); ctx.fill();
    ctx.fillStyle = floor.tiles[0];
    const seg = vertical ? Math.max(2, Math.round(h / 52)) : Math.max(2, Math.round(w / 52));
    for (let i = 0; i < seg; i++) {
      if (i % 2) continue;
      if (vertical) { rr(ctx, vx + 4, vy + (vh / seg) * i + 4, vw - 8, vh / seg - 8, 7); ctx.fill(); }
      else { rr(ctx, vx + (vw / seg) * i + 4, vy + 4, vw / seg - 8, vh - 8, 7); ctx.fill(); }
    }
    // hanging-cloth fold lines
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3;
    for (let i = 1; i < seg; i++) {
      ctx.beginPath();
      if (vertical) { ctx.moveTo(vx + 5, vy + (vh / seg) * i); ctx.lineTo(vx + vw - 5, vy + (vh / seg) * i); }
      else { ctx.moveTo(vx + (vw / seg) * i, vy + 5); ctx.lineTo(vx + (vw / seg) * i, vy + vh - 5); }
      ctx.stroke();
    }
    ctx.strokeStyle = C.cloth; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
    rr(ctx, vx + 5, vy + 5, vw - 10, vh - 10, 8); ctx.stroke(); ctx.setLineDash([]);
    // wooden end posts with brass caps
    ctx.fillStyle = C.wood;
    if (vertical) { rr(ctx, vx - 5, vy - 8, vw + 10, 15, 7); ctx.fill(); rr(ctx, vx - 5, vy + vh - 7, vw + 10, 15, 7); ctx.fill(); }
    else { rr(ctx, vx - 8, vy - 5, 15, vh + 10, 7); ctx.fill(); rr(ctx, vx + vw - 7, vy - 5, 15, vh + 10, 7); ctx.fill(); }
    ctx.fillStyle = C.gold;
    const caps = vertical ? [[vx + vw / 2, vy], [vx + vw / 2, vy + vh]] : [[vx, vy + vh / 2], [vx + vw, vy + vh / 2]];
    for (const [cx, cy] of caps) { ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'buttons') {
    const n = Math.max(3, Math.round(w / 46));
    for (let i = 0; i < n; i++) {
      const cx = x + (w / n) * (i + 0.5), cy = y + h / 2 + (i % 2 ? 5 : -5), r = h * 0.62;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(cx + 4, cy + 8, r, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i % 2 ? C.cloth : C.gold;
      ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = i % 2 ? '#b8a888' : C.goldDark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy, r - 6, (r - 6) * 0.82, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = C.deep;
      for (const [dx, dy] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, x + 5, y + 10, w, h, 18); ctx.fill();
    ctx.fillStyle = '#7a4a63';
    rr(ctx, x, y, w, h, 18); ctx.fill();
    ctx.fillStyle = '#96617e';
    rr(ctx, x + 6, y + 5, w - 12, h - 16, 14); ctx.fill();
    ctx.strokeStyle = C.cloth; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
    rr(ctx, x + 7, y + 7, w - 14, h - 14, 13); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = C.gold;
    const n = Math.max(2, Math.round(w / 52));
    for (let i = 0; i < n; i++) {
      ctx.beginPath(); ctx.arc(x + (w / n) * (i + 0.5), y + h / 2, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawTrapsAndLoot(ctx, game) {
  for (const [x, y] of PATCHES[game.patch].traps) drawPincushion(ctx, x, y);
  for (const item of game.loot) {
    if (item.taken) continue;
    const bob = Math.sin(game.time * 3 + item.bob) * 3;
    shadow(ctx, item.x, item.y + 14, 24);
    ctx.save();
    ctx.translate(item.x, item.y + bob);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, 'rgba(201,164,76,0.55)');
    glow.addColorStop(1, 'rgba(201,164,76,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    if (item.kind === 'thimble') drawThimble(ctx, 0, 0, 1.15);
    else if (item.kind === 'key') drawButtonKey(ctx, 0, 0, 1.15);
    else if (item.kind.startsWith('buff_')) drawBuffIcon(ctx, item.kind.slice(5), 0, 0, 1.15);
    else drawSpoolLoot(ctx, 0, 0, 1.05);
    ctx.restore();
    const label = item.kind.startsWith('buff_') ? BUFFS[item.kind.slice(5)].name : ITEMS[item.kind].name;
    ctx.font = `bold 11.5px ${BODY}`;
    const tw = ctx.measureText(label).width;
    const lx = Math.max(tw / 2 + 10, Math.min(WORLD.w - tw / 2 - 10, item.x));
    ctx.fillStyle = 'rgba(23,30,48,0.86)';
    rr(ctx, lx - tw / 2 - 9, item.y + 22, tw + 18, 19, 7); ctx.fill();
    ctx.fillStyle = C.gold;
    ctx.textAlign = 'center';
    ctx.fillText(label, lx, item.y + 36);
  }
}

function drawPincushion(ctx, x, y) {
  shadow(ctx, x, y + 18, 46);
  ctx.fillStyle = '#b03030';
  ctx.beginPath(); ctx.ellipse(x, y + 6, 46, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.thread;
  ctx.beginPath(); ctx.ellipse(x, y - 2, 46, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9dee8';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const pins = [[-28, -38], [0, -48], [28, -38], [-14, -30], [14, -30]];
  for (const [dx, dy] of pins) {
    ctx.beginPath(); ctx.moveTo(x + dx * 0.6, y - 6); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.fillStyle = C.cloth;
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawThimble(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = C.gold;
  ctx.beginPath();
  ctx.moveTo(-17, 14); ctx.lineTo(-12, -12); ctx.quadraticCurveTo(0, -22, 12, -12); ctx.lineTo(17, 14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.goldDark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-17, 14); ctx.lineTo(17, 14); ctx.stroke();
  ctx.fillStyle = C.goldDark;
  for (const [dx, dy] of [[-7, -4], [5, -6], [0, 5], [-10, 6], [10, 5]]) {
    ctx.beginPath(); ctx.arc(dx, dy, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawButtonKey(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = C.gold;
  ctx.beginPath(); ctx.arc(-6, -4, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.goldDark;
  for (const [dx, dy] of [[-10, -8], [-2, -8], [-10, 0], [-2, 0]]) {
    ctx.beginPath(); ctx.arc(dx, dy, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = C.gold; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(18, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, 12); ctx.lineTo(20, 8); ctx.stroke();
  ctx.restore();
}

function drawSpoolLoot(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = C.woodDark;
  rr(ctx, -13, -16, 26, 34, 5); ctx.fill();
  ctx.fillStyle = C.wood;
  rr(ctx, -17, -20, 34, 8, 4); ctx.fill();
  rr(ctx, -17, 12, 34, 8, 4); ctx.fill();
  ctx.strokeStyle = C.thread; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-12, -8 + i * 9); ctx.lineTo(12, -8 + i * 9); ctx.stroke(); }
  ctx.restore();
}

function drawBuffIcon(ctx, kind, x, y, s = 1) {
  const b = BUFFS[kind];
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#232b42';
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = b.color; ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = b.color;
  ctx.font = `bold 19px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(b.icon, 0, 7);
  ctx.restore();
}

function drawNeedleItem(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.7);
  ctx.fillStyle = C.gold;
  ctx.beginPath();
  ctx.moveTo(-22, -3); ctx.quadraticCurveTo(20, -2, 30, 0); ctx.quadraticCurveTo(20, 2, -22, 3);
  ctx.quadraticCurveTo(-26, 0, -22, -3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.deep;
  ctx.beginPath(); ctx.ellipse(-14, 0, 7, 1.7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = C.thread; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 14, y + 10); ctx.quadraticCurveTo(x - 4, y + 22, x + 8, y + 16); ctx.stroke();
}

function drawScarfItem(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = C.thread; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-18, -8); ctx.quadraticCurveTo(0, 4, 18, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -4); ctx.quadraticCurveTo(20, 10, 14, 22); ctx.stroke();
  ctx.strokeStyle = C.threadLight; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-18, -11); ctx.quadraticCurveTo(0, 1, 18, -11); ctx.stroke();
  ctx.restore();
}

function drawItemIcon(ctx, kind, x, y, s = 1) {
  if (kind === 'thimble') drawThimble(ctx, x, y, s);
  else if (kind === 'key') drawButtonKey(ctx, x, y, s);
  else if (kind === 'needle') drawNeedleItem(ctx, x, y, s);
  else if (kind === 'scarf') drawScarfItem(ctx, x, y, s);
  else if (kind.startsWith('buff_')) drawBuffIcon(ctx, kind.slice(5), x, y, s);
  else drawSpoolLoot(ctx, x, y, s);
}

function drawTelegraphs(ctx, game) {
  const TELE = { beetle: [340, 30, '!'], hornet: [380, 16, '»'], sprite: [300, 22, '✂'],
    eel: [320, 20, '~'], snake: [280, 18, 'S'], crab: [260, 34, '><'], spider: [330, 24, '!'],
    bat: [300, 20, '!'], moth: [300, 22, '○'], slime: [170, 30, '↓'] };
  for (const m of game.monsters) {
    if (m.dead || m.state !== 'telegraph') continue;
    if (m.kind === 'golem') {
      // spool slam: a ring around the golem, not a lane
      ctx.save();
      ctx.fillStyle = 'rgba(214,69,65,0.16)';
      ctx.strokeStyle = 'rgba(214,69,65,0.8)';
      ctx.setLineDash([12, 9]); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(m.x, m.y + 16, 128, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.thread; ctx.font = `bold 26px ${DISPLAY}`; ctx.textAlign = 'center';
      ctx.fillText('!', m.x, m.y - 78 + Math.sin(game.time * 14) * 3);
      ctx.restore();
      continue;
    }
    const [len, halfW, glyph] = TELE[m.kind] || [300, 26, '!'];
    ctx.save();
    ctx.strokeStyle = 'rgba(214,69,65,0.75)';
    ctx.fillStyle = 'rgba(214,69,65,0.16)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 9]);
    const ex = m.x + m.chargeDir.x * len, ey = m.y + m.chargeDir.y * len;
    ctx.beginPath();
    ctx.moveTo(m.x - m.chargeDir.y * halfW, m.y + m.chargeDir.x * halfW);
    ctx.lineTo(ex - m.chargeDir.y * halfW, ey + m.chargeDir.x * halfW);
    ctx.lineTo(ex + m.chargeDir.y * halfW, ey - m.chargeDir.x * halfW);
    ctx.lineTo(m.x + m.chargeDir.y * halfW, m.y - m.chargeDir.x * halfW);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.thread;
    ctx.font = `bold 26px ${DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(glyph, m.x, m.y - 58 + Math.sin(game.time * 14) * 3);
    ctx.restore();
  }
  if (game.boss && game.boss.state === 'telegraph') {
    const b = game.boss;
    ctx.save();
    ctx.fillStyle = 'rgba(214,69,65,0.18)';
    ctx.strokeStyle = 'rgba(214,69,65,0.8)';
    ctx.setLineDash([12, 9]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (b.kind === 'warden') ctx.arc(b.tx, b.ty, 98, 0, Math.PI * 2);
    else if (b.kind === 'titan') ctx.rect(60, b.ty - 74, 840, 148);
    else ctx.ellipse(b.x, b.y + 90, b.phase === 2 ? 245 : 190, 52, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function monsterById(game, id) { return game.monsters.find((m) => m.id === id); }

function drawThreadLinks(ctx, game) {
  for (const link of game.links) {
    const pts = link.map((id) => monsterById(game, id)).filter((m) => m && !m.dead);
    if (pts.length < 2) continue;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 34 - Math.sin(game.time * 6) * 3;
      ctx.lineCap = 'round';
      // dark outline pass so the red thread reads on any fabric
      ctx.strokeStyle = 'rgba(23,30,48,0.92)';
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(a.x, a.y - 14); ctx.quadraticCurveTo(mx, my, b.x, b.y - 14); ctx.stroke();
      ctx.strokeStyle = C.thread;
      ctx.lineWidth = 7.5;
      ctx.beginPath(); ctx.moveTo(a.x, a.y - 14); ctx.quadraticCurveTo(mx, my, b.x, b.y - 14); ctx.stroke();
      ctx.strokeStyle = C.threadLight;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([2, 10]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y - 14); ctx.quadraticCurveTo(mx, my, b.x, b.y - 14); ctx.stroke();
      ctx.setLineDash([]);
      for (const p of [a, b]) {
        ctx.fillStyle = 'rgba(23,30,48,0.92)';
        ctx.beginPath(); ctx.arc(p.x, p.y - 14, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.thread;
        ctx.beginPath(); ctx.arc(p.x, p.y - 14, 7, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (game.selected != null) {
    const m = monsterById(game, game.selected);
    if (m && !m.dead) {
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(m.x, m.y + 8, m.r + 14, (m.r + 14) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(214,69,65,0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(game.player.x + 34 * game.player.face, game.player.y - 44);
      ctx.quadraticCurveTo((game.player.x + m.x) / 2, Math.min(game.player.y, m.y) - 70, m.x, m.y - 14);
      ctx.stroke();
    }
  }
  if (game.boss && game.boss.linked) {
    const b = game.boss;
    const [[ax, ay], [bx, by]] = BOSSES[b.kind].points;
    ctx.lineCap = 'round';
    for (const [col, w] of [['rgba(23,30,48,0.92)', 13], [C.thread, 8.5]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(b.x + ax, b.y + ay);
      ctx.quadraticCurveTo(b.x, b.y + Math.min(ay, by) - 18, b.x + bx, b.y + by);
      ctx.stroke();
    }
  }
}

function drawTailor(ctx, game) {
  const p = game.player;
  const bob = Math.sin(p.walk * 10) * (Math.abs(p.vx) + Math.abs(p.vy) > 4 ? 3 : 0);
  shadow(ctx, p.x, p.y + 38, 34);
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.scale(0.94, 0.94);
  if (p.hurtT > 0 && Math.floor(game.time * 16) % 2 === 0) ctx.globalAlpha = 0.55;
  // apron dress
  ctx.fillStyle = C.cloth;
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(-34, 42); ctx.quadraticCurveTo(0, 52, 34, 42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(-20, 42); ctx.quadraticCurveTo(0, 48, 20, 42);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.thread;
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(-26, 24); ctx.quadraticCurveTo(0, 36, 26, 24); ctx.stroke();
  ctx.setLineDash([]);
  // arms
  ctx.strokeStyle = C.cloth;
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-38, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(38, 12); ctx.stroke();
  ctx.fillStyle = '#d9b48f';
  ctx.beginPath(); ctx.arc(-40, 23, 9, 0, Math.PI * 2); ctx.fill();
  // thimble shield on the left hand from floor II
  if (p.shield) drawThimble(ctx, -42, 20, 1.05);
  // giant needle in the right hand, golden from floor III: a long tapered
  // shaft to a sharp point, the eye a thin elongated slit at the blunt end
  // with red thread trailing through it — never a spoon silhouette
  const poke = p.pokeT > 0 ? 16 : 0;
  const needleCol = goldenNeedle(game) ? C.gold : '#d9dee8';
  ctx.save();
  ctx.translate(40, 14);
  ctx.scale(p.face, 1);
  ctx.rotate(-0.82);
  const tipX = 84 + poke;
  ctx.fillStyle = needleCol;
  ctx.beginPath();
  ctx.moveTo(-24, -3.4);
  ctx.quadraticCurveTo(tipX * 0.55, -2.6, tipX, 0);
  ctx.quadraticCurveTo(tipX * 0.55, 2.6, -24, 3.4);
  ctx.quadraticCurveTo(-29, 0, -24, -3.4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(23,30,48,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // thin centre highlight only, no broad sheen
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-2, -0.8); ctx.lineTo(tipX - 14, -0.3); ctx.stroke();
  // elongated eye slit at the blunt end
  ctx.fillStyle = C.deep;
  ctx.beginPath(); ctx.ellipse(-15, 0, 8.5, 1.9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // red thread trailing from the eye, down past the hand
  ctx.strokeStyle = C.thread;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(40 + 4 * p.face, 30);
  ctx.quadraticCurveTo(40 + 20 * p.face, 48, 40 + 6 * p.face, 62);
  ctx.stroke();
  ctx.fillStyle = '#d9b48f';
  ctx.beginPath(); ctx.arc(40, 14, 9, 0, Math.PI * 2); ctx.fill();
  // head: stitched doll, button eyes, yarn hair
  ctx.fillStyle = '#d9b48f';
  ctx.beginPath(); ctx.arc(0, -46, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.indigo;
  ctx.beginPath(); ctx.arc(0, -56, 30, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-30, -58, 60, 10);
  if (goldenNeedle(game)) {
    // red thread scarf, floor III transformation
    ctx.strokeStyle = C.thread;
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(-24, -22); ctx.quadraticCurveTo(0, -12, 24, -22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -18); ctx.quadraticCurveTo(30, 2, 24, 22); ctx.stroke();
  }
  ctx.fillStyle = C.deep;
  ctx.beginPath(); ctx.arc(-11, -46, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(11, -46, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3b';
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(-10, -32); ctx.quadraticCurveTo(0, -26, 10, -32); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#b03030';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-24, -38); ctx.lineTo(-15, -31); ctx.moveTo(-15, -38); ctx.lineTo(-24, -31); ctx.stroke();
  // button brooch
  ctx.fillStyle = C.thread;
  ctx.beginPath(); ctx.arc(0, -4, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMonster(ctx, m, game) {
  shadow(ctx, m.x, m.y + m.r + 8, m.r + 8);
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.scale(0.94, 0.94);
  if (m.hurtT > 0) ctx.globalAlpha = 0.65;
  if (m.kind === 'mite') {
    // button mite: a living brass button on stub legs
    ctx.strokeStyle = C.goldDark;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const step = Math.sin(game.time * 9 + m.id) * 5;
    ctx.beginPath(); ctx.moveTo(-14, 16); ctx.lineTo(-24, 30 + step); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(24, 30 - step); ctx.stroke();
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.goldDark;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#5c4514';
    for (const [dx, dy] of [[-8, -7], [8, -7], [-8, 7], [8, 7]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 3.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = C.deep;
    ctx.beginPath(); ctx.arc(-9, -16, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -16, 4, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'hornet') {
    // pin hornet: striped abdomen, glass wings, one long pin stinger
    const flap = Math.sin(game.time * 34 + m.id) * 0.5;
    ctx.fillStyle = 'rgba(217,222,232,0.75)';
    for (const side of [-1, 1]) {
      ctx.save(); ctx.rotate(side * (0.7 + flap * 0.4));
      ctx.beginPath(); ctx.ellipse(side * 26, -22, 26, 10, side * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#e8b93c';
    ctx.beginPath(); ctx.ellipse(0, 4, 24, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.ink;
    for (const yy of [-8, 6, 20]) { ctx.beginPath(); ctx.ellipse(0, yy, 23 - Math.abs(yy) * 0.35, 6, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#d9dee8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 58); ctx.stroke();
    ctx.fillStyle = C.thread;
    ctx.beginPath(); ctx.arc(0, 60, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(0, -30, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.thread;
    ctx.beginPath(); ctx.arc(-6, -32, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -32, 4, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'golem') {
    // spool golem: giant thread spool body, wooden arms, button core
    ctx.strokeStyle = C.woodDark; ctx.lineWidth = 15; ctx.lineCap = 'round';
    const swing = Math.sin(game.time * 3 + m.id) * 6;
    ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(-56, 26 + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -8); ctx.lineTo(56, 26 - swing); ctx.stroke();
    ctx.fillStyle = C.woodDark;
    rr(ctx, -34, -44, 68, 88, 10); ctx.fill();
    ctx.fillStyle = C.wood;
    rr(ctx, -44, -56, 88, 18, 8); ctx.fill();
    rr(ctx, -44, 38, 88, 18, 8); ctx.fill();
    ctx.strokeStyle = '#8f9bb8'; ctx.lineWidth = 9;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-32, -26 + i * 19); ctx.lineTo(32, -26 + i * 19); ctx.stroke(); }
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(0, 2, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.goldDark;
    for (const [dx, dy] of [[-5, -3], [5, -3], [-5, 7], [5, 7]]) { ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = C.thread;
    ctx.beginPath(); ctx.arc(-11, -34, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -34, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'sprite') {
    // scissor sprite: two crossed mini blades with ring handles, darting
    const snip = m.state === 'telegraph' ? 0.55 : 0.3 + Math.sin(game.time * 9 + m.id) * 0.14;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.rotate(side * snip);
      ctx.fillStyle = '#d9dee8';
      ctx.beginPath();
      ctx.moveTo(0, 12); ctx.lineTo(side * 7, -52); ctx.lineTo(side * 15, -49); ctx.lineTo(side * 9, 14);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8f9bb8'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = C.thread; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(side * 13, 28, 10, 14, side * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(0, 12, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.thread;
    ctx.beginPath(); ctx.arc(-11, -4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -4, 4, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'eel') {
    // zipper eel: segmented teal body, zipper teeth, pull-tab tail
    ctx.strokeStyle = '#2e7f86'; ctx.lineWidth = 24; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-42, 18);
    ctx.quadraticCurveTo(-14, -16 + Math.sin(game.time * 8 + m.phase) * 8, 16, 2);
    ctx.quadraticCurveTo(34, 12, 44, -8); ctx.stroke();
    ctx.fillStyle = '#d9dee8';
    for (let i = 0; i < 6; i++) { ctx.fillRect(-34 + i * 13, -4 + Math.sin(i * 1.4 + game.time * 8) * 5, 6, 9); }
    ctx.strokeStyle = C.gold; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(-50, 24, 8, 12, 0.6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = C.thread;
    ctx.beginPath(); ctx.arc(42, -14, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'snake') {
    // ribbon snake: pink silk ribbon coils with a forked thread tongue
    ctx.strokeStyle = '#d66ba0'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-44, 24);
    ctx.bezierCurveTo(-20, -18, 8, 30, 30, -6); ctx.stroke();
    ctx.strokeStyle = '#f2a7c3'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-44, 20); ctx.bezierCurveTo(-20, -22, 8, 26, 30, -10); ctx.stroke();
    ctx.fillStyle = '#d66ba0';
    ctx.beginPath(); ctx.ellipse(38, -10, 15, 11, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.thread; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(50, -12); ctx.lineTo(64, -18); ctx.moveTo(50, -12); ctx.lineTo(63, -5); ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(40, -15, 3.6, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'ghost') {
    // chalk ghost: pale triangle of tailor chalk, fading in and out
    ctx.globalAlpha *= 0.55 + 0.4 * Math.abs(Math.sin(game.time * 2.4 + m.phase));
    ctx.fillStyle = '#eef2f7';
    ctx.beginPath();
    ctx.moveTo(0, -44); ctx.lineTo(34, 26);
    ctx.quadraticCurveTo(22, 14, 11, 28); ctx.quadraticCurveTo(0, 15, -11, 28);
    ctx.quadraticCurveTo(-22, 14, -34, 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b9c4de'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = C.deep;
    ctx.beginPath(); ctx.ellipse(-11, -14, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(11, -14, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 4, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'crab') {
    // safety-pin crab: pin body, spring coil, two snap claws
    ctx.strokeStyle = '#d9dee8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(side * 24, 8 + i * 8); ctx.lineTo(side * (46 + i * 4), 24 + i * 7); ctx.stroke();
    }
    ctx.fillStyle = '#c65b4e';
    ctx.beginPath(); ctx.ellipse(0, 2, 34, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9dee8'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 20, 11, 0, Math.PI * 2); ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#e07a63';
      ctx.beginPath(); ctx.ellipse(side * 44, -22, 17, 12, side * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.deep;
      ctx.beginPath(); ctx.moveTo(side * 52, -30); ctx.lineTo(side * 38, -20); ctx.lineTo(side * 54, -14); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(-10, -16, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, -16, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'spider') {
    // yarn spider: wound yarn ball, eight bent legs, loose strand
    ctx.strokeStyle = '#5a4066'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const ly = -16 + i * 13, lift = Math.sin(game.time * 10 + i * 1.7 + m.id) * 4;
      ctx.beginPath(); ctx.moveTo(side * 22, ly); ctx.lineTo(side * 44, ly - 14); ctx.lineTo(side * 56, ly + 16 + lift); ctx.stroke();
    }
    ctx.fillStyle = '#7d5ba6';
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a583c7'; ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(0, i * 4, 28 - Math.abs(i) * 4, 0.3, Math.PI - 0.3); ctx.stroke(); }
    ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(24, 22); ctx.quadraticCurveTo(44, 38, 38, 54); ctx.stroke();
    ctx.fillStyle = C.thread;
    for (const dx of [-12, -4, 4, 12]) { ctx.beginPath(); ctx.arc(dx, -18, 3.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (m.kind === 'bat') {
    // needle bat: dark body, needle-point wings flapping fast
    const flap = Math.sin(game.time * 26 + m.phase) * 16;
    ctx.fillStyle = '#333d5c';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 10, -6); ctx.lineTo(side * 58, -30 - flap); ctx.lineTo(side * 44, 2);
      ctx.lineTo(side * 56, 12); ctx.lineTo(side * 16, 14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d9dee8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(side * 14, -4); ctx.lineTo(side * 56, -28 - flap); ctx.stroke();
    }
    ctx.fillStyle = '#232b42';
    ctx.beginPath(); ctx.ellipse(0, 4, 17, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13, -16); ctx.lineTo(-8, -34); ctx.lineTo(-2, -18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(13, -16); ctx.lineTo(8, -34); ctx.lineTo(2, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.thread;
    ctx.beginPath(); ctx.arc(-6, -10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-3, 13); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(3, 13); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  } else if (m.kind === 'slime') {
    // patch slime: quilt jelly blob, squash and stretch, patch square
    const sq = m.state === 'telegraph' ? 0.72 : m.state === 'charge' ? 1.18 : 1 + Math.sin(game.time * 5 + m.phase) * 0.07;
    ctx.scale(2 - sq, sq);
    ctx.fillStyle = 'rgba(110,190,170,0.92)';
    ctx.beginPath(); ctx.ellipse(0, 8, 34, 30, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(34, 30, 0, 32); ctx.quadraticCurveTo(-34, 30, -34, 8); ctx.fill();
    ctx.fillStyle = '#d66ba0';
    rr(ctx, -24, -6, 20, 18, 3); ctx.fill();
    ctx.strokeStyle = C.cream; ctx.lineWidth = 2.4; ctx.setLineDash([4, 4]);
    rr(ctx, -24, -6, 20, 18, 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = C.deep;
    ctx.beginPath(); ctx.arc(12, -8, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26, -8, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.deep; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(19, 2, 7, 0.2, Math.PI - 0.2); ctx.stroke();
  } else if (m.kind === 'worm') {
    // tape worm: yellow measuring-tape segments; burrowed = dirt mound
    if (m.burrowed) {
      ctx.fillStyle = '#7a4a35';
      ctx.beginPath(); ctx.ellipse(0, 22, 38, 16, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a9714f';
      for (const [dx, dy] of [[-18, 12], [2, 6], [20, 14]]) { ctx.beginPath(); ctx.arc(dx, dy, 6, 0, Math.PI * 2); ctx.fill(); }
    } else {
      for (let i = 4; i >= 0; i--) {
        const sx = -i * 17, sy = Math.sin(game.time * 7 + m.phase + i) * 7 + i * 3;
        ctx.fillStyle = i === 0 ? '#f2c94c' : '#e8b93c';
        rr(ctx, sx - 15, sy - 15, 30, 30, 8); ctx.fill();
        ctx.strokeStyle = '#7a5c1e'; ctx.lineWidth = 2.4;
        for (let t = 0; t < 3; t++) { ctx.beginPath(); ctx.moveTo(sx - 8 + t * 8, sy - 15); ctx.lineTo(sx - 8 + t * 8, sy - 7); ctx.stroke(); }
      }
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(6, -6, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.thread;
      ctx.beginPath(); ctx.arc(14, 6, 5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (m.kind === 'moth') {
    // iron moth: riveted metal wings, fuzzy body, antennae
    const flap = Math.sin(game.time * 18 + m.phase) * 0.35;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.rotate(side * (0.35 + flap));
      ctx.fillStyle = '#8f9bb8';
      ctx.beginPath(); ctx.ellipse(side * 34, -14, 32, 17, side * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6b7894';
      ctx.beginPath(); ctx.ellipse(side * 28, 14, 24, 13, side * -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9dee8';
      for (const [dx, dy] of [[22, -22], [40, -12], [30, 12]]) { ctx.beginPath(); ctx.arc(side * dx, dy, 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    ctx.fillStyle = '#4a4238';
    ctx.beginPath(); ctx.ellipse(0, 4, 14, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -20); ctx.quadraticCurveTo(-22, -38, -32, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -20); ctx.quadraticCurveTo(22, -38, 32, -34); ctx.stroke();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.arc(-6, -14, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -14, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'turtle') {
    // thimble turtle: dimpled thimble shell, head tucked when shelling
    ctx.fillStyle = '#5f7d5a';
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * 34, 26, 13, 9, 0, 0, Math.PI * 2); ctx.fill(); }
    if (!m.shell) {
      ctx.beginPath(); ctx.ellipse(0, -34, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(-5, -38, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(5, -38, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#c9cdd6';
    ctx.beginPath(); ctx.ellipse(0, 6, 40, 34, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(40, 34, 0, 36); ctx.quadraticCurveTo(-40, 34, -40, 6); ctx.fill();
    ctx.fillStyle = '#9aa1b1';
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(-26 + i * 13 + (row % 2) * 6, -14 + row * 15, 4.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = C.goldDark; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-40, 30); ctx.quadraticCurveTo(0, 42, 40, 30); ctx.stroke();
  } else {
    // charger beetle: dark shell, red eyes, stitched wing seam
    const shakeX = m.state === 'telegraph' ? (Math.random() - 0.5) * 4 : 0;
    ctx.translate(shakeX, 0);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const step = Math.sin(game.time * 11 + m.id * 2) * 6;
    ctx.beginPath(); ctx.moveTo(-26, 18); ctx.lineTo(-44, 34 + step); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, 18); ctx.lineTo(44, 34 - step); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-34, 2); ctx.lineTo(-54, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, 2); ctx.lineTo(54, 8); ctx.stroke();
    ctx.fillStyle = C.deep;
    ctx.beginPath(); ctx.ellipse(0, 2, 38, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c3550';
    ctx.beginPath(); ctx.ellipse(-12, -6, 20, 24, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.indigoLight;
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 32); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(0, -34, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-10, -48); ctx.quadraticCurveTo(-28, -66, -42, -64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -48); ctx.quadraticCurveTo(28, -66, 42, -64); ctx.stroke();
    ctx.fillStyle = C.thread;
    ctx.beginPath(); ctx.arc(-8, -36, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -36, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (m.noLabel) return;
  if (game._labelQueue) { game._labelQueue.push(m); return; }
  drawNameplates(ctx, game, [m]);
}

// Nameplates are laid out together after all bodies: each plate tries
// stacked offsets until it overlaps no plate already placed, so crowded
// monsters never bury each other's name/HP (panel REVISI 26/12).
function drawNameplates(ctx, game, only) {
  const placed = [];
  game._plateRects = placed;
  const overlaps = (r) => placed.some((q) =>
    r.x < q.x + q.w + 10 && r.x + r.w + 10 > q.x && r.y < q.y + q.h + 8 && r.y + r.h + 8 > q.y);
  for (const m of only || game._labelQueue || []) {
    const info = MONSTERS[m.kind];
    const label = `Lv${m.monLv || floorOf(game.patch) + 1} ${info.name} · HP ${m.hp}/${m.maxHp} · ATK ${m.atk || 1}`;
    ctx.font = `bold 9.5px ${BODY}`;
    const tw = ctx.measureText(label).width;
    const w = tw + 14, h = 23;
    const baseY = m.y - m.r - 63;
    let chosen = null;
    for (const [dx, dy] of [[0,0],[0,-25],[0,25],[0,-50],[0,50],[-84,-25],[84,-25],[-84,25],[84,25],[0,-75],[0,75]]) {
      const x = Math.max(8, Math.min(WORLD.w - w - 8, m.x + dx - w / 2));
      const y = Math.max(118, Math.min(WORLD.h - h - 8, baseY + dy));
      const r = { x, y, w, h };
      if (!overlaps(r)) { chosen = r; break; }
      chosen = chosen || r;
    }
    placed.push(chosen);
    ctx.fillStyle = 'rgba(23,30,48,0.86)';
    rr(ctx, chosen.x, chosen.y, w, 16, 6); ctx.fill();
    ctx.fillStyle = C.cream;
    ctx.textAlign = 'center';
    ctx.fillText(label, chosen.x + w / 2, chosen.y + 12);
    ctx.fillStyle = 'rgba(23,30,48,0.8)';
    rr(ctx, chosen.x + w / 2 - 24, chosen.y + 17, 48, 6, 3); ctx.fill();
    ctx.fillStyle = C.thread;
    rr(ctx, chosen.x + w / 2 - 22, chosen.y + 18.5, 44 * Math.max(0, m.hp / m.maxHp), 3, 2); ctx.fill();
  }
}

function drawBossFigure(ctx, kind, game, b) {
  const phase2 = b && b.phase === 2;
  if (kind === 'warden') {
    // Buttonhole Warden: giant button gate with two button arms
    ctx.strokeStyle = '#39466b'; ctx.lineWidth = 30; ctx.lineCap = 'round';
    const slam = b && b.state === 'attack' ? 26 : Math.sin(game.time * 2.2) * 7;
    ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(-118, -20 + slam); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(118, -20 + (b && b.state === 'attack' ? 26 : -slam)); ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = C.gold;
      ctx.beginPath(); ctx.arc(side * 118, -20 + (b && b.state === 'attack' ? 26 : side * slam), 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c4514';
      for (const [dx, dy] of [[-8, -7], [8, -7], [-8, 7], [8, 7]]) {
        ctx.beginPath(); ctx.arc(side * 118 + dx, -20 + (b && b.state === 'attack' ? 26 : side * slam) + dy, 3.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#46557f';
    rr(ctx, -78, -92, 156, 184, 26); ctx.fill();
    ctx.strokeStyle = C.cream; ctx.lineWidth = 5; ctx.setLineDash([12, 9]);
    rr(ctx, -64, -78, 128, 156, 20); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = C.deep;
    ctx.beginPath(); ctx.ellipse(0, 6, 17, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.thread; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-17, -34); ctx.lineTo(17, -12); ctx.moveTo(17, -34); ctx.lineTo(-17, -12); ctx.stroke();
    ctx.fillStyle = phase2 ? C.thread : '#f2c94c';
    ctx.beginPath(); ctx.arc(-34, -58, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(34, -58, 8, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'titan') {
    // Thimble Titan: colossal dimpled thimble on spool-chain arms
    ctx.strokeStyle = '#8f9bb8'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 66, 6); ctx.lineTo(side * 128, 10); ctx.stroke();
      ctx.fillStyle = C.wood;
      rr(ctx, side * 128 - 17, -16, 34, 52, 7); ctx.fill();
      ctx.strokeStyle = '#8f9bb8'; ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(side * 128 - 15, -4 + i * 15); ctx.lineTo(side * 128 + 15, -4 + i * 15); ctx.stroke(); }
      ctx.lineWidth = 9;
    }
    ctx.fillStyle = '#c9cdd6';
    ctx.beginPath();
    ctx.moveTo(-76, 78); ctx.quadraticCurveTo(-82, -70, 0, -96);
    ctx.quadraticCurveTo(82, -70, 76, 78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9aa1b1';
    for (let row = 0; row < 5; row++) for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(-52 + i * 21 + (row % 2) * 10, -62 + row * 27, 6.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = C.gold;
    rr(ctx, -80, 62, 160, 22, 9); ctx.fill();
    ctx.fillStyle = phase2 ? C.thread : C.deep;
    ctx.beginPath(); ctx.arc(-26, -34, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26, -34, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.deep; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-24, 26); ctx.lineTo(24, 26); ctx.stroke();
  } else {
    // Grand Scissors
    const open = b && b.state === 'telegraph' ? 0.55 : b && b.linked ? 0.08 : 0.3 + Math.sin(game.time * 2.4) * 0.08;
    const drop = b && b.state === 'attack' ? 66 : 0;
    ctx.translate(0, drop);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * open);
      ctx.fillStyle = '#d9dee8';
      ctx.beginPath();
      ctx.moveTo(0, 30); ctx.lineTo(side * 16, -118); ctx.lineTo(side * 34, -112); ctx.lineTo(side * 20, 34);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8f9bb8'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = phase2 ? C.thread : C.gold; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.ellipse(side * 30, 66, 24, 32, side * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(0, 28, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.goldDark;
    for (const [dx, dy] of [[-6, 22], [6, 22], [-6, 34], [6, 34]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = C.thread;
    ctx.beginPath(); ctx.arc(-26, -6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26, -6, 6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBoss(ctx, game) {
  const b = game.boss;
  shadow(ctx, b.x, b.y + 106, 120);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(0.98, 0.98);
  if (b.hurtT > 0) ctx.globalAlpha = 0.7;
  drawBossFigure(ctx, b.kind, game, b);
  ctx.restore();
  // stitch-point markers so the two click targets always read
  for (const [dx, dy] of BOSSES[b.kind].points) {
    if (b.linked) {
      // linked: a small stitch cross on the single tether, no ring that
      // could read as a second loop (panel note)
      ctx.strokeStyle = C.cream; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x + dx - 11, b.y + dy - 11); ctx.lineTo(b.x + dx + 11, b.y + dy + 11);
      ctx.moveTo(b.x + dx + 11, b.y + dy - 11); ctx.lineTo(b.x + dx - 11, b.y + dy + 11);
      ctx.stroke();
    } else {
      ctx.strokeStyle = C.gold; ctx.lineWidth = 3.4; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.arc(b.x + dx, b.y + dy, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.t / 0.55);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, game) {
  ctx.textAlign = 'center';
  const placed = [...(game._plateRects || [])];
  for (const f of game.floaters) {
    const size = Math.round(f.size * 0.85);
    ctx.globalAlpha = Math.min(1, f.t / 0.5);
    ctx.font = `bold ${size}px ${DISPLAY}`;
    const tw = ctx.measureText(f.text).width;
    const fx = Math.max(tw / 2 + 10, Math.min(WORLD.w - tw / 2 - 10, f.x));
    // keep floaters clear of nameplates and each other (panel note):
    // try the natural spot, then step away until nothing is touched
    let y = f.y - (1.1 - f.t) * 44;
    for (const dy of [0, -34, 34, -68, 68, -102, 102]) {
      const r = { x: fx - tw / 2 - 8, y: y + dy - size - 3, w: tw + 16, h: size + 11 };
      if (!placed.some((q) => r.x < q.x + q.w + 8 && r.x + r.w + 8 > q.x &&
          r.y < q.y + q.h + 8 && r.y + r.h + 8 > q.y)) { y += dy; placed.push(r); break; }
      if (dy === 102) placed.push(r);
    }
    ctx.fillStyle = 'rgba(23,30,48,0.62)';
    rr(ctx, fx - tw / 2 - 8, y - size - 3, tw + 16, size + 11, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,30,48,0.85)';
    ctx.lineWidth = 5;
    ctx.strokeText(f.text, fx, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, fx, y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game, floor) {
  const p = game.player;
  const st = playerStats(game);
  // title + Stitch Lv + XP bar + thread HP, top-left
  stitchPanel(ctx, 8, 6, 204, 50);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 15px ${DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText('MISSTITCH', 17, 24);
  ctx.fillStyle = C.gold;
  ctx.font = `bold 11px ${BODY}`;
  ctx.fillText(`STITCH LV ${game.level}`, 122, 24);
  const cur = XP_LEVELS[game.level - 1];
  const next = XP_LEVELS[game.level];
  const frac = next == null ? 1 : Math.min(1, (game.xp - cur) / (next - cur));
  ctx.fillStyle = '#232b42';
  rr(ctx, 17, 29, 140, 8, 4); ctx.fill();
  ctx.fillStyle = '#9fd8c9';
  if (frac > 0) { rr(ctx, 17, 29, Math.max(8, 140 * frac), 8, 4); ctx.fill(); }
  ctx.fillStyle = '#b9c4de';
  ctx.font = `bold 9px ${BODY}`;
  ctx.fillText(next == null ? `${game.xp} XP` : `${game.xp}/${next} XP`, 161, 36);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 10px ${BODY}`;
  ctx.fillText(`HP ${p.hp}/${p.maxHp}`, 17, 51);
  for (let i = 0; i < p.maxHp; i++) {
    ctx.fillStyle = i < p.hp ? C.thread : '#39466b';
    rr(ctx, 66 + i * 13, 43, 10, 7, 3); ctx.fill();
  }
  // No persistent floor panel: floor/patch/objective is the transient
  // entrance banner. Boss plate sits top-center on its own.
  if (game.boss) {
    const b = game.boss;
    const bossLabel = `${BOSSES[b.kind].name.toUpperCase()} · PHASE ${b.phase}/2`;
    ctx.font = `bold 10.5px ${DISPLAY}`;
    const plateW = Math.ceil(ctx.measureText(bossLabel).width) + 30;
    const plateX = 384 - plateW / 2;
    stitchPanel(ctx, plateX, 6, plateW, 38);
    ctx.fillStyle = C.cream;
    ctx.textAlign = 'center';
    ctx.fillText(bossLabel, 384, 19);
    ctx.fillStyle = '#39466b';
    rr(ctx, plateX + 12, 23, plateW - 24, 12, 5); ctx.fill();
    ctx.fillStyle = b.phase === 2 ? '#ff8a80' : C.thread;
    rr(ctx, plateX + 12, 23, (plateW - 24) * Math.max(0, b.hp / b.maxHp), 12, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,210,0.75)'; ctx.lineWidth = 1.2;
    rr(ctx, plateX + 12, 23, plateW - 24, 12, 5); ctx.stroke();
  }
  // Qualification checklist lives under the HP panel (left HUD), compact
  // and auto-fit — never a big center panel. Current floor always shown;
  // a lift refusal notice replaces the lines in the same spot.
  const notice = game.liftNotice;
  const liftCheck = liftChecklist(game);
  let qTitle, qLines;
  if (notice) { qTitle = notice.title; qLines = notice.lines; }
  else if (liftCheck) {
    qTitle = `LIFT → FLOOR ${liftCheck.req.toFloor + 1}${liftCheck.ready ? ' · READY' : ''}`;
    qLines = liftCheck.lines;
  } else {
    qTitle = 'FINAL · GRAND SCISSORS';
    qLines = [
      { label: 'Stitch both blades', ok: !!(game.boss && game.boss.linked) },
      { label: 'E knot pull to tear', ok: game.cleared.has(11) },
      { label: 'Mend the sewing box', ok: game.cleared.has(11) },
    ];
  }
  ctx.font = `bold 9.5px ${BODY}`;
  const qW = Math.ceil(Math.max(150,
    ctx.measureText(qTitle).width,
    ...qLines.map((l) => ctx.measureText(`${l.ok ? '✓' : '✗'} ${l.label}`).width))) + 22;
  const qH = 18 + qLines.length * 12.5;
  stitchPanel(ctx, 8, 60, qW, qH);
  ctx.textAlign = 'left';
  ctx.fillStyle = qLines.every((l) => l.ok) ? '#9fd8c9' : C.gold;
  ctx.fillText(qTitle, 17, 73);
  qLines.forEach((l, i) => {
    ctx.fillStyle = l.ok ? '#9fd8c9' : '#ff8a80';
    ctx.fillText(`${l.ok ? '✓' : '✗'} ${l.label}`, 17, 86 + i * 12.5);
  });
  // minimap HUD: only the current floor's rooms (3 / 4 / 5 by floor),
  // with explored state, doors between them, lift markers and position
  stitchPanel(ctx, 636, 6, 122, 74);
  const curFloor = floorOf(game.patch);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `bold 8.5px ${BODY}`;
  ctx.textAlign = 'left';
  ctx.fillText(`FLOOR ${curFloor + 1} · ${FLOORS[curFloor].rooms} ROOMS`, 642, 19);
  ctx.fillStyle = '#8f9bb8';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round((game.zoom || 0.8) * 100)}%`, 752, 19);
  ctx.textAlign = 'left';
  const floorPatches = PATCHES.map((_, i) => i).filter((i) => floorOf(i) === curFloor);
  const baseRow = Math.min(...floorPatches.map((i) => PATCHES[i].map[1]));
  const nodePos = (i) => [660 + PATCHES[i].map[0] * 30, 36 + (PATCHES[i].map[1] - baseRow) * 16];
  ctx.lineWidth = 2;
  for (const i of floorPatches) {
    for (const exit of PATCHES[i].exits) {
      if (floorOf(exit.to) !== curFloor) {
        // lift door leaving this floor: gold tick on the room node
        const [ax, ay] = nodePos(i);
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(ax + 11, ay, 3, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      if (exit.to < i) continue;
      const [ax, ay] = nodePos(i), [bx, by] = nodePos(exit.to);
      ctx.strokeStyle = exit.lock ? 'rgba(201,164,76,0.95)' : 'rgba(214,69,65,0.6)';
      ctx.setLineDash(exit.lock ? [3, 3] : []);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const i of floorPatches) {
    const [cx, cy] = nodePos(i);
    ctx.fillStyle = i === game.patch ? C.thread : game.cleared.has(i) ? '#4a6b74' : game.visited.has(i) ? C.indigoLight : '#232b42';
    rr(ctx, cx - 11, cy - 6, 22, 12, 3); ctx.fill();
    ctx.strokeStyle = i === game.patch ? C.cream : 'rgba(232,220,195,0.6)';
    ctx.lineWidth = i === game.patch ? 1.8 : 1.1;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (i === game.patch) {
      ctx.fillStyle = C.cream;
      ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // gallery button under the minimap (clickable, G key too)
  stitchPanel(ctx, GALLERY_BTN.x, GALLERY_BTN.y, GALLERY_BTN.w, GALLERY_BTN.h);
  ctx.fillStyle = C.gold;
  ctx.font = `bold 10px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText('G · GALLERY', GALLERY_BTN.x + GALLERY_BTN.w / 2, GALLERY_BTN.y + 14);
  // RPG stats + timed buffs, bottom-left above inventory. The panel
  // auto-fits its contents: width grows with the active buff count so
  // icons + second timers always stay inside the box (0-5 buffs).
  const activeBuffs = BUFF_ORDER.filter((kind) => game.buffs[kind] > 0);
  const statsLine = `ATK ${st.atk}   DEF ${st.def}   SPD ${st.spd}   CHAIN ${st.chain}`;
  ctx.font = `bold 10px ${BODY}`;
  const statsW = ctx.measureText(statsLine).width;
  const buffSlotW = 72;
  const buffRowW = activeBuffs.length
    ? 41 + activeBuffs.length * buffSlotW
    : 41 + ctx.measureText('none yet — level up!').width;
  const panelW = Math.ceil(Math.max(204, statsW + 18, buffRowW + 18));
  stitchPanel(ctx, 8, 374, panelW, 52);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 10.5px ${BODY}`;
  ctx.textAlign = 'left';
  ctx.fillText(statsLine, 17, 392);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `bold 10px ${BODY}`;
  ctx.fillText('BUFFS', 17, 418);
  let bx = 58;
  for (const kind of activeBuffs) {
    const remain = game.buffs[kind];
    const blink = remain < 8 && Math.sin(game.time * 10) > 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    drawBuffIcon(ctx, kind, bx + 11, 413, 0.58);
    // timer ring: fraction of the buff duration still remaining
    ctx.strokeStyle = remain < 8 ? '#ff8a80' : BUFFS[kind].color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(bx + 11, 413, 11, -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, remain / BUFFS[kind].duration)));
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = remain < 8 ? '#ff8a80' : BUFFS[kind].color;
    ctx.font = `bold 12px ${BODY}`;
    ctx.fillText(`${Math.ceil(remain)}s·${game.buffCharges[kind]}`, bx + 26, 418);
    bx += buffSlotW;
  }
  if (!activeBuffs.length) {
    ctx.fillStyle = '#8f9bb8';
    ctx.font = `10px ${BODY}`;
    ctx.fillText('none yet — level up!', 58, 418);
  }
  // inventory with item names, bottom-left
  stitchPanel(ctx, 8, 430, 204, 44);
  for (let i = 0; i < 3; i++) {
    const x = 15 + i * 64;
    ctx.fillStyle = '#232b42';
    rr(ctx, x, 434, 56, 36, 7); ctx.fill();
    ctx.strokeStyle = C.indigoLight;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const item = game.inventory[i];
    if (item) {
      drawItemIcon(ctx, item, x + 28, 447, 0.52);
      ctx.fillStyle = C.gold;
      ctx.font = `bold 8px ${BODY}`;
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[item].name.replace('Crimson ', '').replace('Brass ', '').replace('Golden ', '').toUpperCase(), x + 28, 465);
    }
    ctx.fillStyle = '#8f9bb8';
    ctx.font = `bold 9px ${BODY}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), x + 4, 444);
  }
  // action hint, bottom-right
  stitchPanel(ctx, 536, 434, 222, 40);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 11px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText(game.boss && game.boss.linked ? 'Press E: knot pull!' : game.links.length ? 'Linked! Drag into a pincushion' : game.selected != null ? 'Now click its partner' : 'Click 2 monsters: stitch them', 647, 450);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `9px ${BODY}`;
  ctx.fillText('WASD · Space poke · E knot · G gallery · Tab map', 647, 465);
}

function drawBanner(ctx, game) {
  const dur = game.banner.dur || game.banner.t;
  const a = Math.min(1, game.banner.t / 0.5, (dur - game.banner.t) / 0.3);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  // auto-fit width, top-center under the boss plate when one is shown;
  // entrance banners fade out and never persist in the HUD
  ctx.font = `bold 13px ${DISPLAY}`;
  const titleW = ctx.measureText(game.banner.text).width;
  ctx.font = `10px ${BODY}`;
  const subW = ctx.measureText(game.banner.sub).width;
  const bw = Math.ceil(Math.max(titleW, subW)) + 36;
  const by = game.boss ? 50 : 10;
  stitchPanel(ctx, 384 - bw / 2, by, bw, 40);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 13px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(game.banner.text, 384, by + 19);
  ctx.fillStyle = C.gold;
  ctx.font = `10px ${BODY}`;
  ctx.fillText(game.banner.sub, 384, by + 34);
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(16,22,38,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  stitchPanel(ctx, 164, 100, 440, 236);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 40px ${DISPLAY}`;
  ctx.fillText('MISSTITCH', 384, 166);
  ctx.strokeStyle = C.thread;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(264, 184); ctx.quadraticCurveTo(384, 162, 504, 184); ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.font = `bold 12px ${BODY}`;
  ctx.fillText('Stitch the monsters together. Let them drag each other down.', 384, 214);
  ctx.fillStyle = '#d9dee8';
  ctx.font = `12px ${BODY}`;
  ctx.fillText('3 floors (3+4+5 rooms) · 12 patches · 15 monsters · 3 bosses', 384, 242);
  ctx.fillText('WASD move · Click two monsters to stitch · Space poke', 384, 266);
  ctx.fillText('G gallery · wheel/+/- zoom · Tab map · buffs on level up', 384, 288);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 15px ${DISPLAY}`;
  ctx.fillText('Press Enter or click to sew', 384, 318);
}

export function drawPatchMap(ctx, game) {
  // One floor at a time: all twelve rooms at once was a dense, unreadable
  // quilt. The map opens on the player's floor; click the FLOOR tabs or
  // press Q/E / Left/Right to look at another floor. Room nodes are large
  // with clear labels, doors, lift stubs, boss/loot markers, explored and
  // mended state, the player's position, and only this floor's lift gate.
  const shown = Math.max(0, Math.min(2, game.mapFloor ?? floorOf(game.patch)));
  const floor = FLOORS[shown];
  const patches = PATCHES.map((_, i) => i).filter((i) => floorOf(i) === shown);
  const baseRow = Math.min(...patches.map((i) => PATCHES[i].map[1]));
  const pos = (i) => [150 + PATCHES[i].map[0] * 234, 168 + (PATCHES[i].map[1] - baseRow) * 148];
  const NODE_W = 198, NODE_H = 96;

  ctx.fillStyle = '#101626';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'left';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 22px ${DISPLAY}`;
  ctx.fillText('MISSTITCH — PATCH MAP', 34, 42);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `11px ${BODY}`;
  ctx.fillText('One floor at a time · one connected dungeon', 34, 62);

  // floor tabs (clickable; Q/E and Left/Right do the same)
  for (const tab of MAP_FLOOR_TABS) {
    const selected = tab.floor === shown;
    ctx.fillStyle = selected ? C.thread : 'rgba(35,43,66,0.92)';
    rr(ctx, tab.x, tab.y, tab.w, tab.h, 9); ctx.fill();
    ctx.strokeStyle = selected ? C.cream : C.cloth;
    ctx.lineWidth = selected ? 2.4 : 1.6;
    ctx.setLineDash([7, 5]);
    rr(ctx, tab.x, tab.y, tab.w, tab.h, 9); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.cream;
    ctx.font = `bold 12px ${BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText(`FLOOR ${tab.floor + 1}`, tab.x + tab.w / 2, tab.y + 21);
    if (tab.floor === floorOf(game.patch)) {
      ctx.fillStyle = C.gold;
      ctx.beginPath(); ctx.arc(tab.x + tab.w / 2, tab.y + tab.h - 5, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = C.cloth;
  ctx.font = `bold 14px ${BODY}`;
  ctx.fillText(`FLOOR ${shown + 1} · ${floor.short} · ${floor.rooms} ROOMS`, 34, 88);
  if (shown === floorOf(game.patch)) {
    ctx.fillStyle = C.threadLight;
    ctx.font = `bold 11px ${BODY}`;
    ctx.fillText('● YOU ARE ON THIS FLOOR', 430, 88);
  }

  // Deduped connections inside this floor, merging lock/lift/seal flags
  // from both directions of a door.
  const edges = new Map();
  const liftStubs = [];
  for (const i of patches) {
    for (const exit of PATCHES[i].exits) {
      if (floorOf(exit.to) !== shown) {
        liftStubs.push({ from: i, exit });
        continue;
      }
      const a = Math.min(i, exit.to), b = Math.max(i, exit.to);
      const key = `${a}-${b}`;
      const edge = edges.get(key) || { a, b, lock: null, seal: false };
      if (exit.lock) edge.lock = exit.lock;
      if (exit.seal) edge.seal = true;
      edges.set(key, edge);
    }
  }
  const edgeLabels = [];
  for (const edge of edges.values()) {
    const [ax, ay] = pos(edge.a), [bx, by] = pos(edge.b);
    ctx.strokeStyle = edge.lock ? C.gold : edge.seal ? C.cloth : C.thread;
    ctx.lineWidth = 5;
    ctx.setLineDash(edge.lock || edge.seal ? [10, 7] : []);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.setLineDash([]);
    if (edge.lock) edgeLabels.push({ text: edge.lock.toUpperCase(), x: (ax + bx) / 2, y: (ay + by) / 2 - 44 });
    else if (edge.seal && !game.cleared.has(edge.a) && !game.cleared.has(edge.b)) {
      edgeLabels.push({ text: 'SEALED', x: (ax + bx) / 2, y: (ay + by) / 2 - 44 });
    }
  }
  // Lift stubs leaving this floor: a short gold dashed thread and arrow
  // off the room node, labelled with where it goes.
  for (const { from, exit } of liftStubs) {
    const [cx, cy] = pos(from);
    const dir = exit.dir === 'W' ? -1 : 1;
    const x0 = cx + dir * (NODE_W / 2), x1 = x0 + dir * 34;
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 6;
    ctx.setLineDash([9, 6]);
    ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.moveTo(x1 + dir * 10, cy);
    ctx.lineTo(x1, cy - 7);
    ctx.lineTo(x1, cy + 7);
    ctx.closePath(); ctx.fill();
    edgeLabels.push({
      text: `LIFT → FLOOR ${floorOf(exit.to) + 1}`,
      x: Math.max(84, Math.min(VIEW.w - 84, cx + dir * (NODE_W / 2 - 34))),
      y: cy + NODE_H / 2 + 24,
    });
  }

  // Room nodes: big fabric patches with title, purpose, state and markers.
  for (const i of patches) {
    const [cx, cy] = pos(i);
    const visited = game.visited.has(i);
    const mended = game.cleared.has(i);
    const here = i === game.patch;
    ctx.fillStyle = !visited ? '#232b42' : PATCHES[i].boss ? '#6b2f3a' : floor.tiles[i % 2];
    rr(ctx, cx - NODE_W / 2, cy - NODE_H / 2, NODE_W, NODE_H, 12); ctx.fill();
    weave(ctx, cx - NODE_W / 2, cy - NODE_H / 2, NODE_W, NODE_H);
    ctx.strokeStyle = here ? C.thread : C.cloth;
    ctx.lineWidth = here ? 5 : 3;
    ctx.setLineDash([9, 7]);
    rr(ctx, cx - NODE_W / 2, cy - NODE_H / 2, NODE_W, NODE_H, 12); ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.cream;
    ctx.font = `bold 15px ${BODY}`;
    ctx.fillText(visited ? PATCHES[i].title : 'Unsewn patch', cx, cy - 26);
    ctx.font = `10px ${BODY}`;
    ctx.fillStyle = '#d9dee8';
    ctx.fillText(visited ? PATCHES[i].purpose : 'Unexplored room', cx, cy - 8);
    ctx.font = `bold 10px ${BODY}`;
    ctx.fillStyle = here ? C.threadLight : mended ? '#9fd8c9' : visited ? '#b9c4de' : '#8f9bb8';
    ctx.fillText(here ? '● YOU ARE HERE' : mended ? '✓ MENDED' : visited ? 'EXPLORED' : 'UNEXPLORED', cx, cy + 10);
    // markers: boss, remaining loot/key/buff, lift gate (explored rooms)
    if (visited) {
      const markers = [];
      if (PATCHES[i].boss) markers.push(`BOSS · ${BOSSES[PATCHES[i].boss].name.split(' ').pop().toUpperCase()}`);
      const lootLeft = PATCHES[i].loot.filter(([kind], lootIndex) => !game.takenLoot.has(`${i}:${lootIndex}`));
      if (lootLeft.some(([kind]) => kind === 'key')) markers.push('KEY');
      if (lootLeft.some(([kind]) => kind.startsWith('buff_'))) markers.push('BUFF');
      if (lootLeft.some(([kind]) => kind === 'thimble')) markers.push('THIMBLE');
      if (lootLeft.some(([kind]) => kind === 'spool')) markers.push('LOOT');
      if (PATCHES[i].exits.some((exit) => exit.lift)) markers.push('LIFT');
      if (markers.length) {
        ctx.font = `bold 9px ${BODY}`;
        const label = markers.join(' · ');
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(23,30,48,0.88)';
        rr(ctx, cx - tw / 2 - 8, cy + 19, tw + 16, 18, 6); ctx.fill();
        ctx.fillStyle = C.gold;
        ctx.fillText(label, cx, cy + 32);
      }
    }
  }
  ctx.textAlign = 'left';

  // Door/lift labels on dark plates, clamped inside the frame.
  for (const label of edgeLabels) {
    ctx.font = `bold 10px ${BODY}`;
    const tw = ctx.measureText(label.text).width;
    const w = tw + 30, h = 20;
    const x = Math.max(8 + w / 2, Math.min(VIEW.w - 8 - w / 2, label.x));
    const y = Math.max(66 + h / 2, Math.min(382 - h / 2, label.y));
    ctx.fillStyle = 'rgba(23,30,48,0.94)';
    rr(ctx, x - w / 2, y - h / 2, w, h, 7); ctx.fill();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const lx = x - w / 2 + 11, ly = y;
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(lx, ly - 2, 4, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = C.gold;
    rr(ctx, lx - 5, ly - 2, 10, 8, 2); ctx.fill();
    ctx.fillStyle = C.deep;
    ctx.beginPath(); ctx.arc(lx, ly + 2, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.gold;
    ctx.textAlign = 'center';
    ctx.fillText(label.text, x + 8, y + 4);
    ctx.textAlign = 'left';
  }

  // Only this floor's lift gate checklist (Floor 3: the final boss).
  stitchPanel(ctx, 34, 392, 700, 54);
  const check = liftChecklist(game, shown);
  ctx.textAlign = 'left';
  if (check) {
    ctx.fillStyle = check.ready ? '#9fd8c9' : C.gold;
    ctx.font = `bold 11px ${BODY}`;
    ctx.fillText(`ZIPPER LIFT FLOOR ${shown + 1} → ${shown + 2}${check.ready ? ' · READY' : ''}`, 50, 412);
    ctx.font = `bold 10px ${BODY}`;
    const colW = 700 / check.lines.length;
    check.lines.forEach((line, idx) => {
      ctx.fillStyle = line.ok ? '#9fd8c9' : '#ff8a80';
      ctx.fillText(`${line.ok ? '✓' : '✗'} ${line.label}`, 50 + idx * colW, 434);
    });
  } else {
    ctx.fillStyle = C.gold;
    ctx.font = `bold 11px ${BODY}`;
    ctx.fillText('FINAL BOSS · GRAND SCISSORS', 50, 412);
    ctx.fillStyle = game.cleared.has(11) ? '#9fd8c9' : '#b9c4de';
    ctx.font = `bold 10px ${BODY}`;
    ctx.fillText(game.cleared.has(11) ? '✓ The sewing box is mended' : 'Stitch both blades, then knot pull (E)', 50, 434);
  }
  ctx.fillStyle = '#b9c4de';
  ctx.font = `10px ${BODY}`;
  ctx.fillText('FLOOR tabs or Q/E switch floor · Tab/Esc close · red = open · gold dashes = locked/lift', 34, 468);
}

function drawCenterCard(ctx, title, sub) {
  ctx.fillStyle = 'rgba(16,22,38,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.font = `bold 26px ${DISPLAY}`;
  const titleW = ctx.measureText(title).width;
  ctx.font = `12px ${BODY}`;
  const subW = ctx.measureText(sub).width;
  const cw = Math.ceil(Math.max(340, titleW + 40, subW + 40));
  stitchPanel(ctx, 384 - cw / 2, 186, cw, 108);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 26px ${DISPLAY}`;
  ctx.fillText(title, 384, 234);
  ctx.fillStyle = C.gold;
  ctx.font = `12px ${BODY}`;
  ctx.fillText(sub, 384, 264);
}


function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 2) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lineH);
      lines++; line = '';
      if (lines >= maxLines) return;
    }
    line += w + ' ';
  }
  if (line.trim() && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lineH);
}

export function drawGallery(ctx, game) {
  ctx.fillStyle = 'rgba(16,22,38,0.97)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'left';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 21px ${DISPLAY}`;
  ctx.fillText('GALLERY — 15 MONSTERS · 3 BOSSES · ITEMS', 30, 36);
  ctx.fillStyle = C.gold;
  ctx.font = `bold 11px ${BODY}`;
  ctx.fillText(`Stitch Lv ${game.level}`, 30, 54);
  // monsters: 5 x 3 grid, portrait + name + stats, all fifteen on one page
  stitchPanel(ctx, 24, 62, 720, 204);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 13px ${DISPLAY}`;
  ctx.fillText('MONSTERS (15)', 40, 82);
  MONSTER_ORDER.forEach((kind, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 36 + col * 143, y = 88 + row * 57;
    const info = MONSTERS[kind];
    ctx.fillStyle = 'rgba(35,43,66,0.65)';
    rr(ctx, x, y, 136, 54, 8); ctx.fill();
    const sc = info.r > 30 ? 0.34 : 0.42;
    ctx.save(); ctx.translate(x + 27, y + 28); ctx.scale(sc, sc);
    drawMonster(ctx, { kind, x: 0, y: 0, r: info.r, hp: info.hp, maxHp: info.hp, hurtT: 0, state: 'roam', id: i + 3, phase: i, noLabel: true }, game);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = C.cream;
    ctx.font = `bold 10px ${BODY}`;
    wrapText(ctx, info.name, x + 52, y + 15, 82, 11, 2);
    ctx.fillStyle = C.gold;
    ctx.font = `bold 9px ${BODY}`;
    ctx.fillText(`HP ${info.hp} · XP ${info.xp}`, x + 52, y + 37);
    ctx.fillStyle = '#b9c4de';
    ctx.font = `9px ${BODY}`;
    wrapText(ctx, info.role, x + 52, y + 49, 82, 10, 1);
  });
  // bosses: one per floor, exactly two phases each
  stitchPanel(ctx, 24, 272, 356, 186);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 13px ${DISPLAY}`;
  ctx.fillText('BOSSES (3) · 2 PHASES EACH', 40, 294);
  BOSS_ORDER.forEach((kind, i) => {
    const x = 36 + i * 118, info = BOSSES[kind];
    ctx.fillStyle = 'rgba(35,43,66,0.65)';
    rr(ctx, x, 302, 110, 144, 8); ctx.fill();
    ctx.save(); ctx.translate(x + 55, 344); ctx.scale(0.30, 0.30);
    drawBossFigure(ctx, kind, game, { phase: 1, state: 'idle', linked: false });
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = C.cream;
    ctx.font = `bold 10px ${BODY}`;
    wrapText(ctx, info.name, x + 55, 394, 104, 12, 2);
    ctx.fillStyle = C.gold;
    ctx.font = `bold 9.5px ${BODY}`;
    ctx.fillText(`F${info.floor} · HP ${info.hp} · XP ${info.xp}`, x + 55, 432);
  });
  // items + timed charge buffs, two compact columns
  stitchPanel(ctx, 388, 272, 356, 186);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 13px ${DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText('ITEMS & BUFFS', 404, 294);
  const rows = [
    ...Object.keys(ITEMS).map((k) => ({ kind: k, name: ITEMS[k].name, sub: '' })),
    ...BUFF_ORDER.map((k) => ({ kind: `buff_${k}`, name: BUFFS[k].name, sub: `${BUFFS[k].duration}s · ${BUFFS[k].charges} ${{velvet:'hits',swift:'patches',long:'links',iron:'blocks',sharp:'pokes'}[k]}` })),
  ];
  rows.forEach((row, i) => {
    const col = Math.floor(i / 5), r = i % 5;
    const x = 404 + col * 178, y = 318 + r * 30;
    drawItemIcon(ctx, row.kind, x + 11, y + (row.sub ? 2 : 0), 0.62);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.cream;
    ctx.font = `bold 11.5px ${BODY}`;
    ctx.fillText(row.name, x + 28, y + (row.sub ? 0 : 7));
    if (row.sub) {
      ctx.fillStyle = '#c7d2e8';
      ctx.font = `bold 11px ${BODY}`;
      ctx.fillText(row.sub, x + 28, y + 14);
    }
  });
  ctx.fillStyle = '#b9c4de';
  ctx.font = `11px ${BODY}`;
  ctx.textAlign = 'left';
  ctx.fillText('Lift F1→2: Warden + Key + Lv2 · F2→3: Titan + Key + Lv4 + Golden Thimble · G/Esc close', 30, 474);
}

export function drawLevelUp(ctx, game) {
  ctx.fillStyle = 'rgba(16,22,38,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.gold;
  ctx.font = `bold 30px ${DISPLAY}`;
  ctx.fillText(`LEVEL UP! STITCH LV ${game.level}`, 384, 108);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 13px ${BODY}`;
  ctx.fillText('Choose 1 buff — click a card or press 1 / 2 / 3', 384, 136);
  const st = playerStats(game);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `11px ${BODY}`;
  ctx.fillText(`HP ${st.hp}/${st.maxHp} · ATK ${st.atk} · DEF ${st.def} · SPD ${st.spd} · CHAIN ${st.chain}`, 384, 160);
  game.levelChoices.forEach((kind, i) => {
    const c = LEVEL_CARDS[i];
    const b = BUFFS[kind];
    stitchPanel(ctx, c.x, c.y, c.w, c.h);
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 3;
    rr(ctx, c.x + 4, c.y + 4, c.w - 8, c.h - 8, 10); ctx.stroke();
    drawBuffIcon(ctx, kind, c.x + c.w / 2, c.y + 44, 1.5);
    ctx.fillStyle = C.cream;
    ctx.font = `bold 15px ${DISPLAY}`;
    ctx.fillText(b.name, c.x + c.w / 2, c.y + 92);
    ctx.fillStyle = b.color;
    ctx.font = `bold 11px ${BODY}`;
    wrapText(ctx, b.desc, c.x + c.w / 2, c.y + 112, c.w - 24, 14, 2);
    ctx.fillStyle = '#8f9bb8';
    ctx.font = `bold 10px ${BODY}`;
    ctx.fillText(`[ ${i + 1} ] · ${b.duration}s · ${b.charges} charges${game.buffs[kind] > 0 ? ' · refresh' : ''}`, c.x + c.w / 2, c.y + c.h - 24);
    ctx.font = `9px ${BODY}`;
    ctx.fillText(b.use, c.x + c.w / 2, c.y + c.h - 11);
  });
}
