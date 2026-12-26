// Rendering: 2.5D fabric diorama seen from above-behind. Quilt floor with
// woven texture, hanging cloth wall panels, buttonhole doors, spool pillars,
// a big tailor doll, stitched HUD panels. Palette: indigo / cream / gold,
// one accent — the red thread.

import { VIEW, ROOM, PALETTE as C, DRAWERS, PATCHES } from './config.js';
import { drawerOf, goldenNeedle, roomCleared } from './world.js';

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
  const drawer = DRAWERS[drawerOf(game.patch)];
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake * 14, (Math.random() - 0.5) * game.shake * 10);
  }
  drawRoom(ctx, game, drawer);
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
  drawHud(ctx, game, drawer);
  if (game.banner && game.mode === 'play') drawBanner(ctx, game);
  if (game.mode === 'title') drawTitle(ctx, game);
  if (game.mode === 'map') drawPatchMap(ctx, game);
  if (game.mode === 'pause') drawCenterCard(ctx, 'PAUSED', 'P resume · R restart · M mute');
  if (game.mode === 'win') drawCenterCard(ctx, 'THE BOX IS MENDED', `Stitches ${game.stats.stitches} · Drags ${game.stats.drags} · R play again`);
  if (game.mode === 'lose') drawCenterCard(ctx, 'UNRAVELLED', 'The thread ran out. R try again');
}

function drawRoom(ctx, game, drawer) {
  // hanging cloth wall panels
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = drawer.wall[i % 2];
    ctx.fillRect(i * 128, 0, 128, ROOM.y0);
  }
  weave(ctx, 0, 0, VIEW.w, ROOM.y0);
  ctx.strokeStyle = 'rgba(232,220,195,0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 128, 0); ctx.lineTo(i * 128, ROOM.y0); ctx.stroke(); }
  ctx.setLineDash([]);
  // quilt floor, widening toward the viewer
  const rows = [ROOM.y0, 232, 306, 380, ROOM.y1];
  const cols = 6;
  for (let r = 0; r < rows.length - 1; r++) {
    const y0 = rows[r], y1 = rows[r + 1];
    const spread0 = (y0 - ROOM.y0) * 0.12, spread1 = (y1 - ROOM.y0) * 0.12;
    for (let c = 0; c < cols; c++) {
      const x00 = ROOM.x0 - spread0 + (c / cols) * (ROOM.x1 - ROOM.x0 + spread0 * 2);
      const x01 = ROOM.x0 - spread0 + ((c + 1) / cols) * (ROOM.x1 - ROOM.x0 + spread0 * 2);
      const x10 = ROOM.x0 - spread1 + (c / cols) * (ROOM.x1 - ROOM.x0 + spread1 * 2);
      const x11 = ROOM.x0 - spread1 + ((c + 1) / cols) * (ROOM.x1 - ROOM.x0 + spread1 * 2);
      ctx.fillStyle = drawer.floor[(r + c) % 2];
      ctx.beginPath();
      ctx.moveTo(x00, y0); ctx.lineTo(x01, y0); ctx.lineTo(x11, y1); ctx.lineTo(x10, y1);
      ctx.closePath(); ctx.fill();
    }
  }
  weave(ctx, 0, ROOM.y0, VIEW.w, ROOM.y1 - ROOM.y0);
  ctx.strokeStyle = 'rgba(232,220,195,0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([11, 9]);
  for (const y of rows.slice(1, -1)) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(748, y); ctx.stroke(); }
  ctx.setLineDash([]);
  // side darkness + bottom fabric strip
  const grad = ctx.createRadialGradient(384, 300, 220, 384, 300, 560);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = C.deep;
  ctx.fillRect(0, ROOM.y1, VIEW.w, VIEW.h - ROOM.y1);
  weave(ctx, 0, ROOM.y1, VIEW.w, VIEW.h - ROOM.y1);
  // buttonhole doors on every graph exit side (N/S/E/W), sealed or locked
  for (const exit of PATCHES[game.patch].exits) {
    const pos = { W: [34, 300], E: [734, 300], N: [384, 132], S: [384, 452] }[exit.dir];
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
    ctx.fillText('ZIPPER LIFT', x < 100 ? 34 : x > 668 ? -34 : 0, horizontal ? 34 : 82);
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
    else drawSpoolLoot(ctx, 0, 0, 1.05);
    ctx.restore();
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
  shadow(ctx, p.x, p.y + 40, 36);
  ctx.save();
  ctx.translate(p.x, p.y + bob);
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
  // thimble shield on the left hand from drawer II
  if (p.shield) drawThimble(ctx, -42, 20, 1.05);
  // giant needle in the right hand, golden from drawer III: a long tapered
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
    // red thread scarf, drawer III transformation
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
  if (m.hp < m.maxHp) {
    ctx.fillStyle = 'rgba(23,30,48,0.8)';
    rr(ctx, m.x - 22, m.y - m.r - 34, 44, 8, 4); ctx.fill();
    ctx.fillStyle = C.thread;
    rr(ctx, m.x - 20, m.y - m.r - 32, 40 * (m.hp / m.maxHp), 4, 2); ctx.fill();
  }
}

function drawBoss(ctx, game) {
  const b = game.boss;
  shadow(ctx, b.x, b.y + 96, 110);
  ctx.save();
  ctx.translate(b.x, b.y);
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
  // boss hp as thread segments
  stitchPanel(ctx, 284, 84, 200, 34);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 13px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('GRAND SCISSORS', 384, 100);
  for (let i = 0; i < b.maxHp; i++) {
    ctx.fillStyle = i < b.hp ? C.thread : '#39466b';
    rr(ctx, 306 + i * 26, 106, 20, 7, 3); ctx.fill();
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
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.min(1, f.t / 0.5);
    ctx.font = `bold ${f.size}px ${DISPLAY}`;
    const y = f.y - (1.1 - f.t) * 44;
    // dark plate behind the words so they read on bright or busy fabric
    const tw = ctx.measureText(f.text).width;
    ctx.fillStyle = 'rgba(23,30,48,0.62)';
    rr(ctx, f.x - tw / 2 - 9, y - f.size - 4, tw + 18, f.size + 13, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,30,48,0.85)';
    ctx.lineWidth = 5;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game, drawer) {
  const p = game.player;
  // title + thread HP, top-left
  stitchPanel(ctx, 14, 12, 252, 66);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 25px ${DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText('MISSTITCH', 30, 42);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 12px ${BODY}`;
  ctx.fillText('THREAD HP', 30, 66);
  for (let i = 0; i < p.maxHp; i++) {
    ctx.fillStyle = i < p.hp ? C.thread : '#39466b';
    rr(ctx, 104 + i * 21, 55, 17, 11, 3); ctx.fill();
  }
  // drawer + patch + objective, top-center
  stitchPanel(ctx, 278, 12, 212, 66);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 14px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(drawer.short, 384, 36);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `13px ${BODY}`;
  ctx.fillText(`Patch ${game.patch + 1}/12 · ${PATCHES[game.patch].title}`, 384, 56);
  ctx.fillStyle = C.gold;
  ctx.font = `bold 12px ${BODY}`;
  const alive = game.monsters.filter((m) => !m.dead).length;
  ctx.fillText(game.boss ? 'Stitch both blades, then E' : alive ? `${alive} monster${alive > 1 ? 's' : ''} loose` : 'Patch clear — east door open', 384, 72);
  // patch map minimap, top-right: the branching graph, explored vs unsewn,
  // connection threads, locked-door ticks and the player's position
  stitchPanel(ctx, 612, 12, 142, 104);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `bold 11px ${BODY}`;
  ctx.textAlign = 'left';
  ctx.fillText('PATCH MAP', 626, 30);
  const nodePos = (i) => [640 + PATCHES[i].map[0] * 34, 46 + PATCHES[i].map[1] * 12.5];
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    for (const exit of PATCHES[i].exits) {
      if (exit.to < i) continue;
      const [ax, ay] = nodePos(i), [bx, by] = nodePos(exit.to);
      ctx.strokeStyle = exit.lock ? 'rgba(201,164,76,0.9)' : 'rgba(214,69,65,0.65)';
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }
  }
  for (let i = 0; i < 12; i++) {
    const [cx, cy] = nodePos(i);
    ctx.fillStyle = i === game.patch ? C.thread : game.cleared.has(i) ? '#4a6b74' : game.visited.has(i) ? C.indigoLight : '#232b42';
    rr(ctx, cx - 11, cy - 6, 22, 12, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(232,220,195,0.65)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (i === game.patch) {
      ctx.fillStyle = C.cream;
      ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // inventory, bottom-left
  stitchPanel(ctx, 14, 404, 188, 62);
  for (let i = 0; i < 3; i++) {
    const x = 26 + i * 58;
    ctx.fillStyle = '#232b42';
    rr(ctx, x, 414, 50, 42, 8); ctx.fill();
    ctx.strokeStyle = C.indigoLight;
    ctx.lineWidth = 2;
    ctx.stroke();
    const item = game.inventory[i];
    if (item === 'thimble') drawThimble(ctx, x + 25, 436, 0.95);
    else if (item === 'key') drawButtonKey(ctx, x + 25, 434, 1);
    else if (item === 'spool') drawSpoolLoot(ctx, x + 25, 436, 0.85);
    ctx.fillStyle = '#8f9bb8';
    ctx.font = `bold 10px ${BODY}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), x + 5, 426);
  }
  // action hint, bottom-right
  stitchPanel(ctx, 500, 414, 254, 52);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 14px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText(game.selected != null ? 'Now click its partner' : 'Click 2 monsters: stitch them', 627, 437);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `11px ${BODY}`;
  ctx.fillText('WASD move · Space poke · Tab map · P pause', 627, 455);
}

function drawBanner(ctx, game) {
  const a = Math.min(1, game.banner.t / 0.6, (3.2 - game.banner.t) / 0.4 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  stitchPanel(ctx, 184, 92, 400, 56);
  ctx.fillStyle = C.cream;
  ctx.font = `bold 19px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(game.banner.text, 384, 118);
  ctx.fillStyle = C.gold;
  ctx.font = `13px ${BODY}`;
  ctx.fillText(game.banner.sub, 384, 138);
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(16,22,38,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  stitchPanel(ctx, 154, 108, 460, 252);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 58px ${DISPLAY}`;
  ctx.fillText('MISSTITCH', 384, 182);
  ctx.strokeStyle = C.thread;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(244, 202); ctx.quadraticCurveTo(384, 176, 524, 202); ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.font = `bold 17px ${BODY}`;
  ctx.fillText('Stitch the monsters together. Let them drag each other down.', 384, 234);
  ctx.fillStyle = '#d9dee8';
  ctx.font = `15px ${BODY}`;
  ctx.fillText('3 drawers · 12 patches · 3 fabric zones · 1 scissor boss', 384, 264);
  ctx.fillText('WASD move · Click two monsters to stitch · Space poke', 384, 292);
  ctx.fillStyle = C.threadLight;
  ctx.font = `bold 19px ${DISPLAY}`;
  ctx.fillText('Press Enter or click to sew', 384, 332);
}

export function drawPatchMap(ctx, game) {
  ctx.fillStyle = 'rgba(16,22,38,0.97)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'left';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 29px ${DISPLAY}`;
  ctx.fillText('MISSTITCH — THE SEWING BOX', 34, 46);
  ctx.fillStyle = '#b9c4de';
  ctx.font = `14px ${BODY}`;
  ctx.fillText('One connected dungeon: hubs, loot branches, loops, locked doors, zipper lifts', 34, 70);
  // graph node positions from each patch's map coordinates
  const pos = (i) => [120 + PATCHES[i].map[0] * 205, 118 + PATCHES[i].map[1] * 56];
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
    ctx.fillText(DRAWERS[d].short, 34, 118 + d * 112 - 34);
  }
  for (let i = 0; i < 12; i++) {
    const [cx, cy] = pos(i);
    const d = drawerOf(i);
    ctx.fillStyle = i === 11 ? '#6b2f3a' : DRAWERS[d].floor[i % 2];
    if (!game.visited.has(i)) ctx.fillStyle = '#232b42';
    rr(ctx, cx - 82, cy - 24, 164, 48, 10); ctx.fill();
    weave(ctx, cx - 82, cy - 24, 164, 48);
    ctx.strokeStyle = i === game.patch ? C.thread : C.cloth;
    ctx.lineWidth = i === game.patch ? 5 : 3;
    ctx.setLineDash([9, 7]);
    rr(ctx, cx - 82, cy - 24, 164, 48, 10); ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.cream;
    ctx.font = `bold 13px ${BODY}`;
    ctx.fillText(game.visited.has(i) ? PATCHES[i].title : 'Unsewn patch', cx, cy - 2);
    ctx.font = `11px ${BODY}`;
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
  ctx.font = `13px ${BODY}`;
  ctx.fillText('Tab close map · red thread = open door · gold dashes = locked door', 34, 474);
}

function drawCenterCard(ctx, title, sub) {
  ctx.fillStyle = 'rgba(16,22,38,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  stitchPanel(ctx, 184, 176, 400, 128);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.cream;
  ctx.font = `bold 34px ${DISPLAY}`;
  ctx.fillText(title, 384, 232);
  ctx.fillStyle = C.gold;
  ctx.font = `15px ${BODY}`;
  ctx.fillText(sub, 384, 268);
}
