// Rendering: 2.5D fabric diorama seen from above-behind. Quilt floor with
// woven texture, hanging cloth wall panels, buttonhole doors, spool pillars,
// a big tailor doll, stitched HUD panels. Palette: indigo / cream / gold,
// one accent — the red thread.

import { VIEW, WORLD, ROOM, PALETTE as C, FLOORS, PATCHES, MONSTERS, ITEMS, BUFFS, BUFF_ORDER, XP_LEVELS, GALLERY_BTN, LEVEL_CARDS } from './config.js';
import { floorOf, goldenNeedle, roomCleared, cameraFor, playerStats } from './world.js';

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
  for (const a of actors) {
    if (a.p) drawTailor(ctx, game);
    else if (a.boss) drawBoss(ctx, game);
    else drawMonster(ctx, a.m, game);
  }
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
  // spool pillars
  for (const [x, y] of PATCHES[game.patch].pillars) drawSpoolPillar(ctx, x, y);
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
    ctx.font = `bold 10px ${BODY}`;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(23,30,48,0.78)';
    rr(ctx, item.x - tw / 2 - 6, item.y + 20, tw + 12, 15, 6); ctx.fill();
    ctx.fillStyle = C.gold;
    ctx.textAlign = 'center';
    ctx.fillText(label, item.x, item.y + 31);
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
  for (const m of game.monsters) {
    if (m.dead || m.state !== 'telegraph') continue;
    const len = 300;
    ctx.save();
    ctx.strokeStyle = 'rgba(214,69,65,0.75)';
    ctx.fillStyle = 'rgba(214,69,65,0.16)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 9]);
    const ex = m.x + m.chargeDir.x * len, ey = m.y + m.chargeDir.y * len;
    ctx.beginPath();
    ctx.moveTo(m.x - m.chargeDir.y * 26, m.y + m.chargeDir.x * 26);
    ctx.lineTo(ex - m.chargeDir.y * 26, ey + m.chargeDir.x * 26);
    ctx.lineTo(ex + m.chargeDir.y * 26, ey - m.chargeDir.x * 26);
    ctx.lineTo(m.x + m.chargeDir.y * 26, m.y - m.chargeDir.x * 26);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.thread;
    ctx.font = `bold 26px ${DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('!', m.x, m.y - 58 + Math.sin(game.time * 14) * 3);
    ctx.restore();
  }
  if (game.boss && game.boss.state === 'telegraph') {
    ctx.save();
    ctx.fillStyle = 'rgba(214,69,65,0.18)';
    ctx.strokeStyle = 'rgba(214,69,65,0.8)';
    ctx.setLineDash([12, 9]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(game.boss.x, game.boss.y + 90, 190, 52, 0, 0, Math.PI * 2);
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
  if (game.boss && game.boss.bladesLinked) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(23,30,48,0.92)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(game.boss.x - 92, game.boss.y - 66);
    ctx.quadraticCurveTo(game.boss.x, game.boss.y - 118, game.boss.x + 92, game.boss.y - 66);
    ctx.stroke();
    ctx.strokeStyle = C.thread;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(game.boss.x - 92, game.boss.y - 66);
    ctx.quadraticCurveTo(game.boss.x, game.boss.y - 118, game.boss.x + 92, game.boss.y - 66);
    ctx.stroke();
  }
}

function drawTailor(ctx, game) {
  const p = game.player;
  const bob = Math.sin(p.walk * 10) * (Math.abs(p.vx) + Math.abs(p.vy) > 4 ? 3 : 0);
  shadow(ctx, p.x, p.y + 45, 40);
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.scale(1.12, 1.12);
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
  ctx.scale(1.12, 1.12);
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
  // name + HP plate: the RPG identity of every monster, always readable
  const info = MONSTERS[m.kind];
  const label = `${info.name} · HP ${m.hp}/${m.maxHp}`;
  ctx.font = `bold 11px ${BODY}`;
  const tw = ctx.measureText(label).width;
  const ly = m.y - m.r - 52;
  ctx.fillStyle = 'rgba(23,30,48,0.82)';
  rr(ctx, m.x - tw / 2 - 7, ly - 11, tw + 14, 16, 6); ctx.fill();
  ctx.fillStyle = C.cream;
  ctx.textAlign = 'center';
  ctx.fillText(label, m.x, ly + 1);
  ctx.fillStyle = 'rgba(23,30,48,0.8)';
  rr(ctx, m.x - 24, ly + 7, 48, 7, 3); ctx.fill();
  ctx.fillStyle = C.thread;
  rr(ctx, m.x - 22, ly + 9, 44 * Math.max(0, m.hp / m.maxHp), 3, 2); ctx.fill();
}

function drawBoss(ctx, game) {
  const b = game.boss;
  shadow(ctx, b.x, b.y + 106, 120);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(1.10, 1.10);
  if (b.hurtT > 0) ctx.globalAlpha = 0.7;
  const open = b.state === 'telegraph' ? 0.55 : b.bladesLinked ? 0.08 : 0.3 + Math.sin(game.time * 2.4) * 0.08;
  const drop = b.state === 'snip' ? 66 : 0;
  ctx.translate(0, drop);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * open);
    // blade
    ctx.fillStyle = '#d9dee8';
    ctx.beginPath();
    ctx.moveTo(0, 30); ctx.lineTo(side * 16, -118); ctx.lineTo(side * 34, -112); ctx.lineTo(side * 20, 34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8f9bb8';
    ctx.lineWidth = 3;
    ctx.stroke();
    // handle ring
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.ellipse(side * 30, 66, 24, 32, side * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // pivot button + eyes
  ctx.fillStyle = C.gold;
  ctx.beginPath(); ctx.arc(0, 28, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.goldDark;
  for (const [dx, dy] of [[-6, 22], [6, 22], [-6, 34], [6, 34]]) {
    ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = C.thread;
  ctx.beginPath(); ctx.arc(-26, -6, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(26, -6, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // boss hp panel lives in the screen-space HUD (drawHud), not the zoomed world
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
  for (const f of game.floaters) {
    const size = Math.round(f.size * 0.85);
    ctx.globalAlpha = Math.min(1, f.t / 0.5);
    ctx.font = `bold ${size}px ${DISPLAY}`;
    const y = f.y - (1.1 - f.t) * 44;
    // dark plate behind the words so they read on bright or busy fabric
    const tw = ctx.measureText(f.text).width;
    ctx.fillStyle = 'rgba(23,30,48,0.62)';
    rr(ctx, f.x - tw / 2 - 8, y - size - 3, tw + 16, size + 11, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,30,48,0.85)';
    ctx.lineWidth = 5;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game, floor) {
  const p = game.player;
  const st = playerStats(game);
  // title + Stitch Lv + XP bar + thread HP, top-left
  stitchPanel(ctx, 8, 6, 204, 50);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 16px ${DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText('MISSTITCH', 17, 24);
  ctx.fillStyle = C.gold;
  ctx.font = `bold 12px ${BODY}`;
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
  // floor + patch + objective, top-center
  stitchPanel(ctx, 252, 6, 224, 42);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 12px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(`FLOOR ${floorOf(game.patch) + 1} · ${floor.short}`, 364, 21);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `11px ${BODY}`;
  ctx.fillText(`Patch ${game.patch + 1}/12 · ${PATCHES[game.patch].title}`, 364, 33);
  ctx.fillStyle = C.gold;
  ctx.font = `bold 10px ${BODY}`;
  const alive = game.monsters.filter((m) => !m.dead).length;
  ctx.fillText(game.boss ? 'BOSS: stitch both blades, then E'
    : alive ? `${alive} monster${alive > 1 ? 's' : ''} loose`
    : game.cleared.has(game.patch) ? '0 monsters loose · PATCH MENDED'
    : '0 monsters loose · patch clear', 364, 44);
  if (game.boss) {
    const b = game.boss;
    stitchPanel(ctx, 298, 51, 132, 25);
    ctx.fillStyle = C.cream;
    ctx.font = `bold 10px ${DISPLAY}`;
    ctx.fillText('GRAND SCISSORS · BOSS', 364, 62);
    for (let i = 0; i < b.maxHp; i++) {
      ctx.fillStyle = i < b.hp ? C.thread : '#39466b';
      rr(ctx, 312 + i * 18, 67, 14, 5, 3); ctx.fill();
    }
  }
  // patch map minimap, top-right
  stitchPanel(ctx, 650, 6, 108, 72);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `bold 9px ${BODY}`;
  ctx.textAlign = 'left';
  ctx.fillText('PATCH MAP', 659, 18);
  ctx.fillStyle = '#8f9bb8';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round((game.zoom || 0.8) * 100)}%`, 749, 18);
  ctx.textAlign = 'left';
  const nodePos = (i) => [672 + PATCHES[i].map[0] * 27, 29 + PATCHES[i].map[1] * 9];
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    for (const exit of PATCHES[i].exits) {
      if (exit.to < i) continue;
      const [ax, ay] = nodePos(i), [bx, by] = nodePos(exit.to);
      ctx.strokeStyle = exit.lock ? 'rgba(201,164,76,0.95)' : 'rgba(214,69,65,0.6)';
      ctx.setLineDash(exit.lock ? [3, 3] : []);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (let i = 0; i < 12; i++) {
    const [cx, cy] = nodePos(i);
    ctx.fillStyle = i === game.patch ? C.thread : game.cleared.has(i) ? '#4a6b74' : game.visited.has(i) ? C.indigoLight : '#232b42';
    rr(ctx, cx - 9, cy - 4, 18, 8, 3); ctx.fill();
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
  ctx.font = `bold 11px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText('G · GALLERY', GALLERY_BTN.x + GALLERY_BTN.w / 2, GALLERY_BTN.y + 14);
  // RPG stats + timed buffs, bottom-left above inventory. The panel
  // auto-fits its contents: width grows with the active buff count so
  // icons + second timers always stay inside the box (0-5 buffs).
  const activeBuffs = BUFF_ORDER.filter((kind) => game.buffs[kind] > 0);
  const statsLine = `ATK ${st.atk}   DEF ${st.def}   SPD ${st.spd}   CHAIN ${st.chain}`;
  ctx.font = `bold 11px ${BODY}`;
  const statsW = ctx.measureText(statsLine).width;
  const buffSlotW = 56;
  const buffRowW = activeBuffs.length
    ? 41 + activeBuffs.length * buffSlotW
    : 41 + ctx.measureText('none yet — level up!').width;
  const panelW = Math.ceil(Math.max(204, statsW + 18, buffRowW + 18));
  stitchPanel(ctx, 8, 388, panelW, 38);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 11px ${BODY}`;
  ctx.textAlign = 'left';
  ctx.fillText(statsLine, 17, 404);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `bold 9px ${BODY}`;
  ctx.fillText('BUFFS', 17, 420);
  let bx = 58;
  for (const kind of activeBuffs) {
    const remain = game.buffs[kind];
    const blink = remain < 8 && Math.sin(game.time * 10) > 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    drawBuffIcon(ctx, kind, bx + 9, 415, 0.56);
    // timer ring: fraction of the buff duration still remaining
    ctx.strokeStyle = remain < 8 ? '#ff8a80' : BUFFS[kind].color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(bx + 9, 415, 11, -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, remain / BUFFS[kind].duration)));
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = remain < 8 ? '#ff8a80' : BUFFS[kind].color;
    ctx.font = `bold 10px ${BODY}`;
    ctx.fillText(`${Math.ceil(remain)}s·${game.buffCharges[kind]}`, bx + 23, 419);
    bx += buffSlotW;
  }
  if (!activeBuffs.length) {
    ctx.fillStyle = '#8f9bb8';
    ctx.font = `10px ${BODY}`;
    ctx.fillText('none yet — level up!', 58, 420);
  }
  // inventory with item names, bottom-left
  stitchPanel(ctx, 8, 430, 204, 44);
  for (let i = 0; i < 3; i++) {
    const x = 15 + i * 64;
    ctx.fillStyle = '#232b42';
    rr(ctx, x, 435, 56, 34, 7); ctx.fill();
    ctx.strokeStyle = C.indigoLight;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const item = game.inventory[i];
    if (item) {
      drawItemIcon(ctx, item, x + 28, 449, 0.58);
      ctx.fillStyle = C.gold;
      ctx.font = `bold 8px ${BODY}`;
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[item].name.replace('Crimson ', '').replace('Brass ', '').replace('Golden ', '').toUpperCase(), x + 28, 466);
    }
    ctx.fillStyle = '#8f9bb8';
    ctx.font = `bold 9px ${BODY}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), x + 4, 444);
  }
  // action hint, bottom-right
  stitchPanel(ctx, 536, 434, 222, 40);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 12px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText(game.selected != null ? 'Now click its partner' : 'Click 2 monsters: stitch them', 647, 450);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `10px ${BODY}`;
  ctx.fillText('WASD · Space poke · E knot · G gallery · Tab map', 647, 465);
}

function drawBanner(ctx, game) {
  const a = Math.min(1, game.banner.t / 0.6, (3.2 - game.banner.t) / 0.4 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  stitchPanel(ctx, 232, 54, 304, 40);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 16px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(game.banner.text, 384, 73);
  ctx.fillStyle = C.gold;
  ctx.font = `11px ${BODY}`;
  ctx.fillText(game.banner.sub, 384, 88);
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(16,22,38,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  stitchPanel(ctx, 184, 100, 400, 236);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 44px ${DISPLAY}`;
  ctx.fillText('MISSTITCH', 384, 166);
  ctx.strokeStyle = C.thread;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(264, 184); ctx.quadraticCurveTo(384, 162, 504, 184); ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.font = `bold 14px ${BODY}`;
  ctx.fillText('Stitch the monsters together. Let them drag each other down.', 384, 214);
  ctx.fillStyle = '#d9dee8';
  ctx.font = `13px ${BODY}`;
  ctx.fillText('3 floors · 12 patches total · 5 monsters + boss · XP Lv 1-5', 384, 242);
  ctx.fillText('WASD move · Click two monsters to stitch · Space poke', 384, 266);
  ctx.fillText('G gallery · wheel/+/- zoom · Tab map · buffs on level up', 384, 288);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 16px ${DISPLAY}`;
  ctx.fillText('Press Enter or click to sew', 384, 318);
}

export function drawPatchMap(ctx, game) {
  ctx.fillStyle = 'rgba(16,22,38,0.97)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'left';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 24px ${DISPLAY}`;
  ctx.fillText('MISSTITCH — THE SEWING BOX', 34, 42);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `12px ${BODY}`;
  ctx.fillText('One connected dungeon: hubs, loot branches, loops, locked doors, zipper lifts', 34, 62);
  // graph node positions from each patch's map coordinates
  const pos = (i) => [118 + PATCHES[i].map[0] * 206, 112 + PATCHES[i].map[1] * 55];
  // connection threads first, under the nodes; lock/lift labels are
  // collected and drawn after the nodes so nothing clips them
  const edgeLabels = [];
  for (let i = 0; i < 12; i++) {
    for (const exit of PATCHES[i].exits) {
      if (exit.to < i) continue;
      const [ax, ay] = pos(i), [bx, by] = pos(exit.to);
      ctx.strokeStyle = exit.lock ? C.gold : C.thread;
      ctx.lineWidth = exit.lift ? 6 : 4;
      ctx.setLineDash(exit.lock ? [9, 7] : []);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.setLineDash([]);
      if (exit.lock || exit.lift) {
        // long diagonal lifts: park the label in the right-hand gap
        // between node columns, on the thread, clear of node titles
        let lx = (ax + bx) / 2, ly = (ay + by) / 2;
        if (exit.lift && Math.abs(bx - ax) > 300) {
          lx = 427;
          ly = ay + (by - ay) * ((lx - ax) / (bx - ax));
        }
        edgeLabels.push({
          text: exit.lift ? 'LIFT·KEY' : exit.lock.toUpperCase(),
          x: lx, y: ly,
        });
      }
    }
  }
  for (let d = 0; d < 3; d++) {
    ctx.fillStyle = C.cloth;
    ctx.font = `bold 12px ${BODY}`;
    ctx.fillText(`FLOOR ${d + 1} ${FLOORS[d].short}`, 34, 80 + d * 110);
  }
  for (let i = 0; i < 12; i++) {
    const [cx, cy] = pos(i);
    const d = floorOf(i);
    ctx.fillStyle = i === 11 ? '#6b2f3a' : FLOORS[d].tiles[i % 2];
    if (!game.visited.has(i)) ctx.fillStyle = '#232b42';
    rr(ctx, cx - 78, cy - 22, 156, 44, 10); ctx.fill();
    weave(ctx, cx - 78, cy - 22, 156, 44);
    ctx.strokeStyle = i === game.patch ? C.thread : C.cloth;
    ctx.lineWidth = i === game.patch ? 5 : 3;
    ctx.setLineDash([9, 7]);
    rr(ctx, cx - 78, cy - 22, 156, 44, 10); ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.cream;
    ctx.font = `bold 12px ${BODY}`;
    ctx.fillText(game.visited.has(i) ? PATCHES[i].title : 'Unsewn patch', cx, cy - 2);
    ctx.font = `10px ${BODY}`;
    ctx.fillStyle = i === game.patch ? C.threadLight : game.cleared.has(i) ? '#9fd8c9' : '#b9c4de';
    ctx.fillText(i === game.patch ? 'YOU ARE HERE' : game.cleared.has(i) ? 'MENDED' : game.visited.has(i) ? PATCHES[i].purpose : 'UNEXPLORED', cx, cy + 15);
    ctx.textAlign = 'left';
  }
  // locked-route labels on top: dark plate, padlock icon, clamped in bounds
  for (const label of edgeLabels) {
    ctx.font = `bold 11px ${BODY}`;
    const tw = ctx.measureText(label.text).width;
    const w = tw + 30, h = 20;
    const x = Math.max(8 + w / 2, Math.min(VIEW.w - 8 - w / 2, label.x));
    const y = Math.max(88 + h / 2, Math.min(458 - h / 2, label.y));
    ctx.fillStyle = 'rgba(23,30,48,0.94)';
    rr(ctx, x - w / 2, y - h / 2, w, h, 7); ctx.fill();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // padlock: shackle + body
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
  ctx.fillStyle = '#b9c4de';
  ctx.font = `11px ${BODY}`;
  ctx.fillText('Tab close map · red thread = open door · gold dashes = locked door · wheel/+/- zoom room', 34, 472);
}

function drawCenterCard(ctx, title, sub) {
  ctx.fillStyle = 'rgba(16,22,38,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  stitchPanel(ctx, 214, 186, 340, 108);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 28px ${DISPLAY}`;
  ctx.fillText(title, 384, 234);
  ctx.fillStyle = C.gold;
  ctx.font = `13px ${BODY}`;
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
  ctx.font = `bold 23px ${DISPLAY}`;
  ctx.fillText('GALLERY — MONSTERS & ITEMS', 30, 38);
  ctx.fillStyle = C.gold;
  ctx.font = `bold 11px ${BODY}`;
  ctx.fillText(`Stitch Lv ${game.level} · ${game.xp} XP · 3 floors · 12 patches total`, 30, 56);
  // left column: monsters
  stitchPanel(ctx, 24, 66, 348, 382);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 14px ${DISPLAY}`;
  ctx.fillText('MONSTERS', 40, 90);
  const kinds = ['mite', 'beetle', 'hornet', 'golem', 'sprite', 'boss'];
  kinds.forEach((kind, i) => {
    const y = 122 + i * 56;
    const info = MONSTERS[kind];
    if (kind === 'boss') drawBossMini(ctx, 76, y);
    else {
      const sc = kind === 'golem' ? 0.4 : kind === 'sprite' ? 0.38 : 0.58;
      ctx.save(); ctx.translate(76, y - 2); ctx.scale(sc, sc);
      drawMonster(ctx, { kind, x: 0, y: 0, r: info.r, hp: info.hp, maxHp: info.hp, hurtT: 0, state: 'roam', id: i + 3, noLabel: true }, game);
      ctx.restore();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = C.cream;
    ctx.font = `bold 13px ${BODY}`;
    ctx.fillText(info.name, 122, y - 12);
    ctx.fillStyle = C.gold;
    ctx.font = `bold 10px ${BODY}`;
    ctx.fillText(`HP ${info.hp} · XP ${info.xp} · ${info.role}`, 122, y + 2);
    ctx.fillStyle = '#b9c4de';
    ctx.font = `10px ${BODY}`;
    wrapText(ctx, info.desc, 122, y + 16, 238, 12, 2);
  });
  // right column: items + buffs
  stitchPanel(ctx, 388, 66, 356, 382);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 14px ${DISPLAY}`;
  ctx.fillText('ITEMS & BUFFS', 404, 90);
  const rows = [
    ...Object.keys(ITEMS).map((k) => ({ kind: k, name: ITEMS[k].name, desc: ITEMS[k].desc })),
    ...BUFF_ORDER.map((k) => ({ kind: `buff_${k}`, name: `${BUFFS[k].name} (buff)`, desc: `${BUFFS[k].desc} · ${BUFFS[k].duration}s, spent ${BUFFS[k].use}` })),
  ];
  rows.forEach((row, i) => {
    const y = 116 + i * 34;
    drawItemIcon(ctx, row.kind, 430, y, 0.82);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.cream;
    ctx.font = `bold 12px ${BODY}`;
    ctx.fillText(row.name, 462, y - 2);
    ctx.fillStyle = '#b9c4de';
    ctx.font = `10px ${BODY}`;
    wrapText(ctx, row.desc, 462, y + 11, 268, 11, 1);
  });
  ctx.fillStyle = '#b9c4de';
  ctx.font = `11px ${BODY}`;
  ctx.textAlign = 'left';
  ctx.fillText('G / Esc / click close · XP from monsters + mended patches · level up = choose 1 of 3 buffs', 30, 468);
}

function drawBossMini(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.34, 0.34);
  for (const side of [-1, 1]) {
    ctx.save(); ctx.rotate(side * 0.3);
    ctx.fillStyle = '#d9dee8';
    ctx.beginPath();
    ctx.moveTo(0, 30); ctx.lineTo(side * 16, -118); ctx.lineTo(side * 34, -112); ctx.lineTo(side * 20, 34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.ellipse(side * 30, 66, 24, 32, side * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = C.gold;
  ctx.beginPath(); ctx.arc(0, 28, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.thread;
  ctx.beginPath(); ctx.arc(-26, -6, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(26, -6, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawLevelUp(ctx, game) {
  ctx.fillStyle = 'rgba(16,22,38,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.gold;
  ctx.font = `bold 34px ${DISPLAY}`;
  ctx.fillText(`LEVEL UP! STITCH LV ${game.level}`, 384, 108);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 14px ${BODY}`;
  ctx.fillText('Choose 1 buff — click a card or press 1 / 2 / 3', 384, 136);
  const st = playerStats(game);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `12px ${BODY}`;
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
    ctx.font = `bold 16px ${DISPLAY}`;
    ctx.fillText(b.name, c.x + c.w / 2, c.y + 92);
    ctx.fillStyle = b.color;
    ctx.font = `bold 12px ${BODY}`;
    wrapText(ctx, b.desc, c.x + c.w / 2, c.y + 112, c.w - 24, 14, 2);
    ctx.fillStyle = '#8f9bb8';
    ctx.font = `bold 11px ${BODY}`;
    ctx.fillText(`[ ${i + 1} ] · ${b.duration}s · ${b.charges} charges ${b.use}${game.buffs[kind] > 0 ? ' · refresh' : ''}`, c.x + c.w / 2, c.y + c.h - 12);
  });
}
