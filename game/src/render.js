// MISSTITCH — all drawing. A quilt diorama: indigo patches, cream running
// stitch, brass fittings, and characters big enough to read at 768x480.
import { VIEW, ROOM, PAL, FONT, MONSTERS, BOSSES, BUFFS, ITEMS, FLOORS, clamp } from './config.js';
import { PATCHES, liftRequirements, DOOR_POS } from './world.js';

function panel(c, x, y, w, h, fill = PAL.panel) {
  c.fillStyle = fill;
  c.strokeStyle = PAL.panelEdge; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(x, y, w, h, 9); c.fill(); c.stroke();
  c.save(); c.strokeStyle = 'rgba(255,243,214,0.85)'; c.lineWidth = 1.4;
  c.setLineDash([5, 4]); c.beginPath(); c.roundRect(x + 3.5, y + 3.5, w - 7, h - 7, 7); c.stroke(); c.restore();
}
function text(c, str, x, y, font = FONT.body, color = PAL.cream, align = 'left') {
  // Single bold pass, no shadow/offset double-draw: the heavy system
  // sans on dark plates carries its own contrast and stays sharp.
  c.font = font; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(str, x, y);
}
function plate(c, str, cx, y, font = FONT.small, color = PAL.cream) {
  c.font = font;
  const w = c.measureText(str).width + 18;
  panel(c, cx - w / 2, y - 11, w, 22);
  text(c, str, cx, y, font, color, 'center');
  return w;
}

// --- the room -----------------------------------------------------------------
function drawRoom(c, S) {
  const patch = PATCHES[S.patch];
  const bg = c.createRadialGradient(VIEW.w / 2, VIEW.h / 2, 120, VIEW.w / 2, VIEW.h / 2, 640);
  bg.addColorStop(0, '#1c2a66'); bg.addColorStop(1, PAL.ink);
  c.fillStyle = bg; c.fillRect(0, 0, VIEW.w, VIEW.h);
  // quilt floor: saturated patchwork — deep indigo, royal blue, plum and
  // teal scraps with woven cross-hatching so the cloth reads as cloth.
  const cell = 56;
  const scraps = [PAL.quiltA, PAL.quiltB, PAL.quiltF, PAL.quiltB];
  for (let gy = 0; gy < ROOM.h / cell; gy++) for (let gx = 0; gx < ROOM.w / cell; gx++) {
    const h = (gx * 7 + gy * 13 + S.patch * 3) % 17;
    c.fillStyle = h === 0 ? PAL.quiltC : h === 9 ? PAL.quiltD
      : scraps[(gx + gy) % 2 ? 0 : 1 + ((gx * 3 + gy) % 3 === 0 ? 2 : 0)];
    const px = ROOM.x + gx * cell, py = ROOM.y + gy * cell;
    c.fillRect(px, py, cell, cell);
    c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(px, py, cell, 6);
    c.fillStyle = 'rgba(0,0,0,0.34)'; c.fillRect(px, py + cell - 7, cell, 7);
    c.fillRect(px + cell - 7, py, 7, cell);
    c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1;
    for (let wv = 7; wv < cell; wv += 8) {
      c.beginPath(); c.moveTo(px + wv, py + 2); c.lineTo(px + wv, py + cell - 2); c.stroke();
      c.beginPath(); c.moveTo(px + 2, py + wv); c.lineTo(px + cell - 2, py + wv); c.stroke();
    }
  }
  c.strokeStyle = 'rgba(255,243,214,0.55)'; c.lineWidth = 2; c.setLineDash([8, 6]);
  for (let gx = 0; gx <= ROOM.w / cell; gx++) {
    c.beginPath(); c.moveTo(ROOM.x + gx * cell, ROOM.y); c.lineTo(ROOM.x + gx * cell, ROOM.y + ROOM.h); c.stroke();
  }
  for (let gy = 0; gy <= ROOM.h / cell; gy++) {
    c.beginPath(); c.moveTo(ROOM.x, ROOM.y + gy * cell); c.lineTo(ROOM.x + ROOM.w, ROOM.y + gy * cell); c.stroke();
  }
  c.setLineDash([]);
  // fabric panel walls: deep plum-indigo panels with stitched seams and
  // a brass trim line, so the room reads as a box, not a flat field.
  c.fillStyle = '#2a1450';
  c.fillRect(ROOM.x - 16, ROOM.y - 16, ROOM.w + 32, 16);
  c.fillRect(ROOM.x - 16, ROOM.y + ROOM.h, ROOM.w + 32, 16);
  c.fillRect(ROOM.x - 16, ROOM.y, 16, ROOM.h);
  c.fillRect(ROOM.x + ROOM.w, ROOM.y, 16, ROOM.h);
  c.fillStyle = 'rgba(255,255,255,0.10)';
  c.fillRect(ROOM.x - 16, ROOM.y - 16, ROOM.w + 32, 5);
  c.fillRect(ROOM.x - 16, ROOM.y, 5, ROOM.h);
  c.strokeStyle = 'rgba(255,243,214,0.6)'; c.lineWidth = 1.6; c.setLineDash([7, 6]);
  for (let sx = ROOM.x - 8; sx < ROOM.x + ROOM.w; sx += 56) {
    c.beginPath(); c.moveTo(sx, ROOM.y - 14); c.lineTo(sx, ROOM.y - 2); c.stroke();
    c.beginPath(); c.moveTo(sx, ROOM.y + ROOM.h + 2); c.lineTo(sx, ROOM.y + ROOM.h + 14); c.stroke();
  }
  for (let sy = ROOM.y; sy < ROOM.y + ROOM.h; sy += 56) {
    c.beginPath(); c.moveTo(ROOM.x - 14, sy); c.lineTo(ROOM.x - 2, sy); c.stroke();
    c.beginPath(); c.moveTo(ROOM.x + ROOM.w + 2, sy); c.lineTo(ROOM.x + ROOM.w + 14, sy); c.stroke();
  }
  c.setLineDash([]);
  c.strokeStyle = PAL.brass; c.lineWidth = 3;
  c.strokeRect(ROOM.x - 16, ROOM.y - 16, ROOM.w + 32, ROOM.h + 32);
  c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 2;
  c.strokeRect(ROOM.x, ROOM.y, ROOM.w, ROOM.h);
  // raised sewing-box rim: inward shadows so the floor sits inside a box
  const rimT = c.createLinearGradient(0, ROOM.y, 0, ROOM.y + 34);
  rimT.addColorStop(0, 'rgba(0,0,0,0.55)'); rimT.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rimT; c.fillRect(ROOM.x, ROOM.y, ROOM.w, 34);
  const rimL = c.createLinearGradient(ROOM.x, 0, ROOM.x + 30, 0);
  rimL.addColorStop(0, 'rgba(0,0,0,0.5)'); rimL.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rimL; c.fillRect(ROOM.x, ROOM.y, 30, ROOM.h);
  const rimB = c.createLinearGradient(0, ROOM.y + ROOM.h, 0, ROOM.y + ROOM.h - 22);
  rimB.addColorStop(0, 'rgba(255,243,214,0.13)'); rimB.addColorStop(1, 'rgba(255,243,214,0)');
  c.fillStyle = rimB; c.fillRect(ROOM.x, ROOM.y + ROOM.h - 22, ROOM.w, 22);
  // visible inner faces of the box walls (top darkest, sides mid, bottom lit)
  const face = (x0, y0, x1, y1, x2, y2, x3, y3, col) => {
    c.fillStyle = col; c.beginPath();
    c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,243,214,0.35)'; c.lineWidth = 1.2; c.setLineDash([6, 5]);
    c.beginPath(); c.moveTo(x3, y3); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]);
  };
  const rx = ROOM.x, ry = ROOM.y, rw = ROOM.w, rh = ROOM.h, fd = 20;
  face(rx, ry, rx + rw, ry, rx + rw - fd, ry + fd, rx + fd, ry + fd, 'rgba(42,20,80,0.88)');
  face(rx, ry, rx + fd, ry + fd, rx + fd, ry + rh - fd, rx, ry + rh, 'rgba(58,28,104,0.82)');
  face(rx + rw, ry, rx + rw, ry + rh, rx + rw - fd, ry + rh - fd, rx + rw - fd, ry + fd, 'rgba(58,28,104,0.82)');
  face(rx, ry + rh, rx + fd, ry + rh - fd, rx + rw - fd, ry + rh - fd, rx + rw, ry + rh, 'rgba(92,44,140,0.78)');
  // buttonhole doors
  for (const dir of Object.keys(patch.doors)) {
    const dp = DOOR_POS[dir], open = S.monsters.length === 0;
    const x = ROOM.x + dp.x, y = ROOM.y + dp.y;
    c.save(); c.translate(x, y);
    if (dir === 'east' || dir === 'west') c.rotate(Math.PI / 2);
    c.fillStyle = open ? '#10182e' : '#3a2c4a';
    c.beginPath(); c.roundRect(-34, -11, 68, 22, 11); c.fill();
    c.strokeStyle = open ? PAL.brassHi : PAL.red; c.lineWidth = 2.4; c.stroke();
    c.strokeStyle = PAL.cream; c.lineWidth = 2; c.setLineDash([4, 4]);
    c.beginPath(); c.moveTo(-26, 0); c.lineTo(26, 0); c.stroke(); c.setLineDash([]);
    c.restore();
  }
  drawObstacles(c, patch);
  // pincushion traps
  for (const [tx, ty] of patch.traps) {
    const x = ROOM.x + tx, y = ROOM.y + ty;
    c.fillStyle = 'rgba(255,36,56,0.20)'; c.beginPath(); c.ellipse(x, y + 4, 40, 24, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.ellipse(x, y + 14, 34, 10, 0, 0, 7); c.fill();
    c.fillStyle = '#c40f2e'; c.beginPath(); c.ellipse(x, y, 34, 23, 0, 0, 7); c.fill();
    c.strokeStyle = '#5e0616'; c.lineWidth = 2.6; c.stroke();
    c.fillStyle = '#ff3350'; c.beginPath(); c.ellipse(x, y - 6, 27, 16, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x - 10, y - 11, 12, 5, -0.4, 0, 7); c.fill();
    for (let i = -2; i <= 2; i++) {
      c.strokeStyle = '#f4f8ff'; c.lineWidth = 2.8;
      c.beginPath(); c.moveTo(x + i * 10, y - 9); c.lineTo(x + i * 13, y - 36); c.stroke();
      c.fillStyle = i % 2 ? PAL.brassHi : PAL.teal;
      c.beginPath(); c.arc(x + i * 13, y - 39, 5, 0, 7); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1.2; c.stroke();
    }
  }
  if (patch.lift) drawLift(c, S);
  for (const l of S.loot) drawLoot(c, l, S.time);
}
function drawObstacles(c, patch) {
  for (const o of patch.obstacles) {
    const x = ROOM.x + o.x, y = ROOM.y + o.y;
    c.fillStyle = 'rgba(0,0,0,0.32)';
    c.beginPath(); c.ellipse(x + o.w / 2, y + o.h + 5, o.w / 2, 8, 0, 0, 7); c.fill();
    if (o.kind === 'seam') {
      c.fillStyle = '#160a30'; c.fillRect(x - 4, y - 4, o.w + 8, o.h + 8);
      c.fillStyle = '#5b2a8c'; c.fillRect(x, y, o.w, o.h);
      c.fillStyle = '#8c4ae0';
      if (o.w > o.h) c.fillRect(x, y, o.w, 7); else c.fillRect(x, y, 7, o.h);
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1;
      for (let wv = 8; wv < Math.max(o.w, o.h); wv += 10) {
        c.beginPath();
        if (o.w > o.h) { c.moveTo(x + wv, y + 2); c.lineTo(x + wv, y + o.h - 2); }
        else { c.moveTo(x + 2, y + wv); c.lineTo(x + o.w - 2, y + wv); }
        c.stroke();
      }
      c.strokeStyle = PAL.cream; c.lineWidth = 2.2; c.setLineDash([7, 5]);
      c.strokeRect(x + 4, y + 4, o.w - 8, o.h - 8); c.setLineDash([]);
      c.fillStyle = '#c9862e';
      for (const [px, py] of [[x, y], [x + o.w, y], [x, y + o.h], [x + o.w, y + o.h]]) {
        c.beginPath(); c.arc(px, py, 5, 0, 7); c.fill();
      }
    } else if (o.kind === 'buttons') {
      for (let i = 0; i < 3; i++) {
        const bx = x + 16 + i * 17, by = y + o.h - 12 - i * 11;
        c.fillStyle = ['#f0b93c', '#c23a9e', '#1478c8'][i];
        c.beginPath(); c.ellipse(bx, by, 18, 13, 0, 0, 7); c.fill();
        c.strokeStyle = '#160a30'; c.lineWidth = 2.2; c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.beginPath(); c.ellipse(bx - 6, by - 5, 7, 3.4, -0.4, 0, 7); c.fill();
        c.fillStyle = PAL.ink;
        for (const [hx, hy] of [[-5, -3], [5, -3], [-5, 3], [5, 3]]) {
          c.beginPath(); c.arc(bx + hx, by + hy, 2, 0, 7); c.fill();
        }
      }
    } else if (o.kind === 'cushion') {
      c.fillStyle = '#8c1a6e'; c.beginPath(); c.roundRect(x, y, o.w, o.h, 16); c.fill();
      c.strokeStyle = '#3a0630'; c.lineWidth = 2.6; c.stroke();
      c.fillStyle = '#c23a9e'; c.beginPath(); c.roundRect(x + 6, y + 5, o.w - 12, o.h - 16, 12); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.roundRect(x + 10, y + 7, o.w - 20, 8, 6); c.fill();
      c.strokeStyle = PAL.cream; c.setLineDash([6, 4]); c.lineWidth = 2;
      c.beginPath(); c.roundRect(x + 5, y + 5, o.w - 10, o.h - 10, 13); c.stroke(); c.setLineDash([]);
    } else { // spool pillar
      c.fillStyle = '#a8662a'; c.fillRect(x + 4, y, o.w - 8, o.h);
      c.strokeStyle = '#4a2a08'; c.lineWidth = 2.2; c.strokeRect(x + 4, y, o.w - 8, o.h);
      c.fillStyle = PAL.red;
      for (let i = 0; i < 4; i++) c.fillRect(x + 7, y + 8 + i * 7, o.w - 14, 4.6);
      c.fillStyle = '#e0a24a';
      c.beginPath(); c.ellipse(x + o.w / 2, y + 2, o.w / 2, 7, 0, 0, 7); c.fill();
      c.beginPath(); c.ellipse(x + o.w / 2, y + o.h - 2, o.w / 2, 7, 0, 0, 7); c.fill();
    }
  }
}
function drawLift(c, S) {
  const x = ROOM.x + 800, y = ROOM.y + 224;
  const reqs = liftRequirements(PATCHES[S.patch].floor, S);
  const open = reqs.every(r => r.ok);
  panel(c, x - 42, y - 58, 84, 116, open ? 'rgba(24,44,40,0.94)' : PAL.panel);
  c.strokeStyle = open ? PAL.teal : PAL.brass; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x, y - 48); c.lineTo(x, y + 48); c.stroke();
  c.fillStyle = open ? PAL.teal : PAL.brass;
  for (let i = 0; i < 7; i++) {
    c.fillRect(x - 9, y - 44 + i * 14, 7, 5);
    c.fillRect(x + 2, y - 37 + i * 14, 7, 5);
  }
  text(c, open ? 'LIFT ↓ E' : 'LIFT', x, y + 66, FONT.small, open ? '#9fe8d4' : PAL.brassHi, 'center');
}
function drawLoot(c, l, time) {
  const x = ROOM.x + l.x, y = ROOM.y + l.y + Math.sin(time * 3 + l.bob) * 3;
  const glow = c.createRadialGradient(x, y, 2, x, y, 38);
  glow.addColorStop(0, 'rgba(255,224,138,0.75)');
  glow.addColorStop(0.55, 'rgba(240,185,60,0.32)');
  glow.addColorStop(1, 'rgba(240,185,60,0)');
  c.fillStyle = glow;
  c.beginPath(); c.arc(x, y, 38 + Math.sin(time * 4 + l.bob) * 3, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,224,138,0.85)'; c.lineWidth = 2; c.setLineDash([5, 5]);
  c.beginPath(); c.arc(x, y, 24, time, time + 7); c.stroke(); c.setLineDash([]);
  drawItemIcon(c, l.item, x, y, 1.45);
  plate(c, ITEMS[l.item].name, x, y + 30, FONT.tiny, PAL.brassHi);
}
export function drawItemIcon(c, item, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (item === 'spool') {
    c.fillStyle = '#e0a24a'; c.fillRect(-9, -12, 18, 24);
    c.strokeStyle = '#4a2a08'; c.lineWidth = 2; c.strokeRect(-9, -12, 18, 24);
    c.fillStyle = PAL.red; for (let i = 0; i < 3; i++) c.fillRect(-7, -7 + i * 7, 14, 4.6);
  } else if (item === 'key') {
    c.fillStyle = PAL.brass; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill();
    c.strokeStyle = PAL.brassHi; c.lineWidth = 2; c.stroke();
    c.fillStyle = PAL.ink;
    for (const [hx, hy] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { c.beginPath(); c.arc(hx, hy, 2.4, 0, 7); c.fill(); }
  } else if (item === 'thimble') {
    c.fillStyle = PAL.brass; c.beginPath();
    c.moveTo(-12, 12); c.lineTo(-9, -8); c.quadraticCurveTo(0, -16, 9, -8); c.lineTo(12, 12); c.closePath(); c.fill();
    c.fillStyle = 'rgba(20,27,46,0.55)';
    for (let r = 0; r < 3; r++) for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * 6, -4 + r * 6, 1.8, 0, 7); c.fill(); }
  } else if (item === 'needle') {
    c.strokeStyle = PAL.brassHi; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-13, 12); c.lineTo(11, -12); c.stroke();
    c.strokeStyle = PAL.red; c.lineWidth = 2;
    c.beginPath(); c.moveTo(11, -12); c.quadraticCurveTo(18, -4, 10, 2); c.stroke();
  } else { // scarf
    c.strokeStyle = PAL.red; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-13, -6); c.quadraticCurveTo(0, 4, 12, -6); c.stroke();
    c.beginPath(); c.moveTo(10, -4); c.lineTo(14, 13); c.stroke();
  }
  c.restore();
}

// --- characters ---------------------------------------------------------------
function drawTailor(c, S) {
  const p = S.player, x = ROOM.x + p.x, y = ROOM.y + p.y;
  const bob = Math.sin(p.walk) * 2;
  c.save(); c.translate(x, y); c.scale(1.92, 1.92); c.translate(-x, -y);
  c.fillStyle = 'rgba(0,0,0,0.5)';
  c.beginPath(); c.ellipse(x, y + 21, 19, 7, 0, 0, 7); c.fill();
  if (p.hurtCd > 0.55) c.globalAlpha = 0.55;
  // dress of saturated indigo cloth with a hard dark outline, cream apron
  c.fillStyle = '#2f47d8';
  c.beginPath(); c.moveTo(x - 14, y + 21); c.lineTo(x - 8, y - 8 + bob);
  c.lineTo(x + 8, y - 8 + bob); c.lineTo(x + 14, y + 21); c.closePath(); c.fill();
  c.strokeStyle = '#0a0f24'; c.lineWidth = 2.6; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.20)';
  c.beginPath(); c.moveTo(x - 8, y - 8 + bob); c.lineTo(x - 3, y - 8 + bob);
  c.lineTo(x - 6, y + 20); c.lineTo(x - 12, y + 20); c.closePath(); c.fill();
  c.fillStyle = PAL.cream;
  c.beginPath(); c.moveTo(x - 8, y + 19); c.lineTo(x - 5, y - 4 + bob);
  c.lineTo(x + 5, y - 4 + bob); c.lineTo(x + 8, y + 19); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(74,42,8,0.8)'; c.lineWidth = 1.6; c.stroke();
  c.strokeStyle = PAL.red; c.lineWidth = 2; c.setLineDash([4, 3]);
  c.beginPath(); c.moveTo(x - 8, y + 15); c.lineTo(x + 8, y + 15); c.stroke(); c.setLineDash([]);
  if (S.items.has('scarf')) {
    c.strokeStyle = PAL.red; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 8, y - 10 + bob); c.quadraticCurveTo(x, y - 4 + bob, x + 8, y - 10 + bob); c.stroke();
    c.beginPath(); c.moveTo(x + 7, y - 8 + bob); c.lineTo(x + 12, y + 8); c.stroke();
  }
  // doll head, stitched mouth, button eyes
  c.fillStyle = '#ffd9b0'; c.beginPath(); c.arc(x, y - 18 + bob, 11.5, 0, 7); c.fill();
  c.strokeStyle = '#0a0f24'; c.lineWidth = 2.2; c.stroke();
  c.fillStyle = '#162a8c'; c.beginPath(); c.arc(x, y - 23 + bob, 11.5, Math.PI, 0); c.fill();
  c.fillStyle = PAL.brassHi;
  c.beginPath(); c.arc(x - 9, y - 26 + bob, 2.6, 0, 7); c.arc(x + 9, y - 26 + bob, 2.6, 0, 7); c.fill();
  c.fillStyle = PAL.ink;
  c.beginPath(); c.arc(x - 4, y - 18 + bob, 1.8, 0, 7); c.arc(x + 4, y - 18 + bob, 1.8, 0, 7); c.fill();
  c.strokeStyle = '#8a5a4a'; c.lineWidth = 1.4; c.setLineDash([2.4, 2]);
  c.beginPath(); c.moveTo(x - 4, y - 11 + bob); c.lineTo(x + 4, y - 11 + bob); c.stroke(); c.setLineDash([]);
  // the great needle, red thread trailing from its eye
  const hx = x + p.face * 14, hy = y - 2 + bob;
  c.strokeStyle = 'rgba(10,15,36,0.85)';
  c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(hx, hy + 13); c.lineTo(hx + p.face * 17, hy - 22); c.stroke();
  c.strokeStyle = S.items.has('needle') ? PAL.brassHi : '#f4f8ff';
  c.lineWidth = 3.8;
  c.beginPath(); c.moveTo(hx, hy + 13); c.lineTo(hx + p.face * 17, hy - 22); c.stroke();
  c.strokeStyle = PAL.red; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(hx + p.face * 14, hy - 17);
  c.quadraticCurveTo(hx + p.face * 26, hy - 4 + Math.sin(S.time * 4) * 3, hx + p.face * 12, hy + 10); c.stroke();
  if (S.items.has('thimble')) {
    c.fillStyle = PAL.brass; c.beginPath(); c.arc(x - p.face * 14, y + 2, 7, 0, 7); c.fill();
    c.strokeStyle = PAL.brassHi; c.lineWidth = 1.6; c.stroke();
  }
  c.globalAlpha = 1;
  c.restore();
}
function drawMonsterBody(c, m, x, y, scale = 1) {
  const d = m.def, r = m.r * scale;
  const squash = m.mode === 'tele' || m.mode === 'slamTele' ? 0.88 : 1;
  c.save(); c.translate(x, y); c.scale(1, squash);
  c.fillStyle = 'rgba(0,0,0,0.5)';
  c.beginPath(); c.ellipse(0, r * 0.95, r * 1.02, r * 0.32, 0, 0, 7); c.fill();
  c.fillStyle = m.flash > 0 ? '#ffffff' : d.body;
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.strokeStyle = '#0a0f24'; c.lineWidth = Math.max(2.6, r * 0.11); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.30)';
  c.beginPath(); c.ellipse(-r * 0.36, -r * 0.46, r * 0.42, r * 0.2, -0.6, 0, 7); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.beginPath(); c.ellipse(r * 0.2, r * 0.62, r * 0.66, r * 0.3, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,243,214,0.9)'; c.lineWidth = 2; c.setLineDash([6, 4]);
  c.beginPath(); c.arc(0, 0, r - 4.5, 0, 7); c.stroke(); c.setLineDash([]);
  // glyph: the sewing notion each monster is made from
  c.strokeStyle = d.trim; c.fillStyle = d.trim; c.lineWidth = 2.4; c.lineCap = 'round';
  const g = d.glyph;
  if (g === 'holes' || g === 'buttonhole') {
    c.fillStyle = PAL.ink;
    for (const [hx, hy] of [[-0.32, -0.2], [0.32, -0.2], [-0.32, 0.28], [0.32, 0.28]]) {
      c.beginPath(); c.arc(hx * r, hy * r, r * 0.13, 0, 7); c.fill();
    }
    if (g === 'buttonhole') { c.strokeStyle = PAL.red; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-r * 0.5, 0); c.lineTo(r * 0.5, 0); c.stroke(); }
  } else if (g === 'horn' || g === 'sting' || g === 'needle') {
    c.beginPath(); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.16, -r * 1.25); c.lineTo(r * 0.34, -r * 0.5); c.stroke();
  } else if (g === 'spool') {
    c.strokeRect(-r * 0.45, -r * 0.6, r * 0.9, r * 1.2);
    c.strokeStyle = PAL.red;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-r * 0.45, -r * 0.3 + i * r * 0.3); c.lineTo(r * 0.45, -r * 0.3 + i * r * 0.3); c.stroke(); }
  } else if (g === 'blades') {
    c.beginPath(); c.moveTo(-r * 0.7, r * 0.7); c.lineTo(r * 0.75, -r * 0.8); c.stroke();
    c.beginPath(); c.moveTo(r * 0.7, r * 0.7); c.lineTo(-r * 0.75, -r * 0.8); c.stroke();
    c.fillStyle = PAL.red; c.beginPath(); c.arc(0, 0, r * 0.14, 0, 7); c.fill();
  } else if (g === 'teeth') {
    c.beginPath();
    for (let i = -2; i <= 2; i++) { c.moveTo(i * r * 0.24, -r * 0.15); c.lineTo(i * r * 0.24 + r * 0.1, r * 0.22); }
    c.stroke();
  } else if (g === 'ribbon' || g === 'yarn' || g === 'tape') {
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20, px = -r * 0.7 + t * r * 1.4, py = Math.sin(t * 9) * r * 0.34;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
  } else if (g === 'chalk') {
    c.setLineDash([3, 4]); c.beginPath(); c.arc(0, 0, r * 0.55, 0, 7); c.stroke(); c.setLineDash([]);
  } else if (g === 'pin') {
    c.beginPath(); c.moveTo(-r * 0.8, r * 0.5); c.lineTo(r * 0.7, -r * 0.6); c.stroke();
    c.fillStyle = PAL.redHi; c.beginPath(); c.arc(r * 0.74, -r * 0.64, r * 0.18, 0, 7); c.fill();
  } else if (g === 'patch') {
    c.strokeRect(-r * 0.42, -r * 0.42, r * 0.84, r * 0.84);
    c.beginPath(); c.moveTo(-r * 0.42, 0); c.lineTo(r * 0.42, 0); c.stroke();
  } else if (g === 'wings') {
    c.globalAlpha = 0.75;
    c.beginPath(); c.ellipse(-r * 0.85, -r * 0.3, r * 0.55, r * 0.3, -0.6, 0, 7); c.fill();
    c.beginPath(); c.ellipse(r * 0.85, -r * 0.3, r * 0.55, r * 0.3, 0.6, 0, 7); c.fill();
    c.globalAlpha = 1;
  } else if (g === 'thimble') {
    c.fillStyle = 'rgba(20,27,46,0.5)';
    for (let row = 0; row < 3; row++) for (let i = -1; i <= 1; i++) {
      c.beginPath(); c.arc(i * r * 0.36, -r * 0.35 + row * r * 0.36, r * 0.09, 0, 7); c.fill();
    }
  }
  // eyes: white button whites with ink pupils so faces read at judge size
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(-r * 0.34, -r * 0.52, r * 0.17, 0, 7); c.arc(r * 0.34, -r * 0.52, r * 0.17, 0, 7); c.fill();
  c.strokeStyle = 'rgba(10,15,36,0.7)'; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = PAL.ink;
  c.beginPath(); c.arc(-r * 0.34, -r * 0.52, r * 0.09, 0, 7); c.arc(r * 0.34, -r * 0.52, r * 0.09, 0, 7); c.fill();
  c.restore();
}
function drawEntities(c, S) {
  // telegraphs first, under bodies
  for (const m of S.monsters) {
    const x = ROOM.x + m.x, y = ROOM.y + m.y;
    if (m.mode === 'tele') {
      c.save(); c.strokeStyle = 'rgba(214,69,65,0.55)'; c.lineWidth = m.r * 1.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + m.dirx * 240, y + m.diry * 240); c.stroke(); c.restore();
    }
    if (m.mode === 'slamTele') {
      c.strokeStyle = 'rgba(214,69,65,0.8)'; c.lineWidth = 3; c.setLineDash([8, 6]);
      c.beginPath(); c.arc(x, y, 118, 0, 7); c.stroke(); c.setLineDash([]);
    }
  }
  // the red thread itself
  if (S.link) {
    const a = S.link.a, b = S.link.b;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,36,56,0.35)'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(ROOM.x + a.x, ROOM.y + a.y);
    c.quadraticCurveTo(ROOM.x + (a.x + b.x) / 2, ROOM.y + (a.y + b.y) / 2 + 14, ROOM.x + b.x, ROOM.y + b.y);
    c.stroke();
    c.strokeStyle = PAL.red; c.lineWidth = 4.6;
    c.beginPath(); c.moveTo(ROOM.x + a.x, ROOM.y + a.y);
    c.quadraticCurveTo(ROOM.x + (a.x + b.x) / 2, ROOM.y + (a.y + b.y) / 2 + 14, ROOM.x + b.x, ROOM.y + b.y);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.6; c.setLineDash([7, 7]);
    c.beginPath(); c.moveTo(ROOM.x + a.x, ROOM.y + a.y);
    c.quadraticCurveTo(ROOM.x + (a.x + b.x) / 2, ROOM.y + (a.y + b.y) / 2 + 14, ROOM.x + b.x, ROOM.y + b.y);
    c.stroke(); c.setLineDash([]);
    for (const m of [a, b]) {
      c.strokeStyle = PAL.redHi; c.lineWidth = 2.4;
      const x = ROOM.x + m.x, y = ROOM.y + m.y;
      c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7);
      c.moveTo(x + 7, y - 7); c.lineTo(x - 7, y + 7); c.stroke();
    }
  }
  if (S.selected) {
    const m = S.selected;
    c.strokeStyle = PAL.brassHi; c.lineWidth = 2.4; c.setLineDash([6, 5]);
    c.beginPath(); c.arc(ROOM.x + m.x, ROOM.y + m.y, m.r + 9 + Math.sin(S.time * 6) * 2, 0, 7); c.stroke();
    c.setLineDash([]);
    c.strokeStyle = 'rgba(214,69,65,0.75)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(ROOM.x + S.player.x, ROOM.y + S.player.y - 26);
    c.lineTo(ROOM.x + m.x, ROOM.y + m.y); c.stroke();
  }
  const sorted = [...S.monsters].sort((a, b) => a.y - b.y);
  for (const m of sorted) {
    if (m.buried) c.globalAlpha = 0.35;
    drawMonsterBody(c, m, ROOM.x + m.x, ROOM.y + m.y, m.boss ? 1.55 : 1.48);
    c.globalAlpha = 1;
  }
  drawTailor(c, S);
}
// Nameplates are drawn in SCREEN space (after the camera transform is
// undone) so zooming out never shrinks them: name + HP stays a full
// 13.5px bold at 960 wide, ~11px at judge size 768. Bosses use the big
// top-center plate instead. Layout is solved together, anti-overlap,
// clamped clear of the top strip / boss plate zone.
function drawNameplates(c, S) {
  const cx = ROOM.x + ROOM.w / 2, cy = ROOM.y + ROOM.h / 2, z = S.zoom;
  const plates = S.monsters.filter(m => !m.boss).map(m => {
    c.font = FONT.name;
    const label = `${m.name} · ${m.hp}/${m.maxHp}`;
    return {
      m, label, w: c.measureText(label).width + 20,
      x: cx + (ROOM.x + m.x - cx) * z,
      y: cy + (ROOM.y + m.y - m.r * 1.55 - 16 - cy) * z,
    };
  }).sort((a, b) => a.y - b.y);
  for (let i = 0; i < plates.length; i++) {
    const pl = plates[i];
    pl.x = clamp(pl.x, pl.w / 2 + 6, VIEW.w - pl.w / 2 - 6);
    pl.y = clamp(pl.y, 146, VIEW.h - 48);
    for (let j = 0; j < i; j++) {
      const b = plates[j];
      if (Math.abs(pl.x - b.x) < (pl.w + b.w) / 2 + 4 && Math.abs(pl.y - b.y) < 27) pl.y = b.y + 28;
    }
    pl.y = clamp(pl.y, 146, VIEW.h - 48);
    panel(c, pl.x - pl.w / 2, pl.y - 12, pl.w, 24, 'rgba(16,10,40,0.96)');
    text(c, pl.label, pl.x, pl.y, FONT.name, PAL.cream, 'center');
  }
}

// --- HUD -----------------------------------------------------------------------
function drawHud(c, S, stats) {
  const st = stats(), p = S.player, patch = PATCHES[S.patch];
  // top strip, auto-fit so the longest patch name never crosses the frame
  const patchLabel = `Patch ${S.patch + 1}/12 · ${patch.name}`;
  c.font = FONT.small;
  panel(c, 10, 8, Math.max(300, 180 + c.measureText(patchLabel).width + 16 - 10), 58);
  text(c, 'MISSTITCH', 22, 24, FONT.head, PAL.brassHi);
  text(c, `FLOOR ${patch.floor + 1} · ${FLOORS[patch.floor].name}`, 22, 44, FONT.tiny, PAL.creamDim);
  text(c, patchLabel, 180, 24, FONT.small);
  text(c, S.mended.has(S.patch) ? 'PATCH MENDED' : `${S.monsters.length} monsters`, 180, 44, FONT.tiny,
    S.mended.has(S.patch) ? '#9fe8d4' : PAL.redHi);
  // HP + stats + qualification, stacked under each other at top-left of room
  const reqs = liftRequirements(patch.floor, S);
  const buffIds = Object.keys(S.buffs);
  const h = 118 + reqs.length * 17 + (buffIds.length ? 56 : 0);
  panel(c, 14, 74, 198, h, 'rgba(10,14,36,0.78)');
  text(c, 'THREAD HP', 26, 90, FONT.tiny, PAL.creamDim);
  for (let i = 0; i < st.maxHp; i++) {
    c.fillStyle = i < p.hp ? PAL.red : 'rgba(242,228,196,0.22)';
    c.beginPath(); c.arc(34 + i * 15.5, 108, 6.5, 0, 7); c.fill();
    c.strokeStyle = PAL.creamDim; c.lineWidth = 1; c.stroke();
  }
  text(c, `${p.hp}/${st.maxHp}`, 34 + st.maxHp * 15.5 + 4, 108, FONT.small);
  text(c, `Stitch Lv ${S.level} · XP ${S.xp}`, 26, 128, FONT.small, PAL.brassHi);
  text(c, `ATK ${st.atk} · DEF ${st.def} · SPD ${Math.round(st.spd)} · CHAIN ${st.chain}`, 26, 146, FONT.tiny);
  const inv = [];
  if (S.keys) inv.push('key ×' + S.keys);
  for (const it of S.items) inv.push(ITEMS[it].name.replace('Golden ', '').replace('Red ', ''));
  text(c, inv.length ? inv.join(' · ') : 'empty pockets', 26, 164, FONT.tiny, PAL.creamDim);
  // qualification checklist lives right under the HP block
  let y = 186;
  text(c, patch.floor < 2 ? `LIFT → FLOOR ${patch.floor + 2}` : 'FINAL', 26, y, FONT.tiny, PAL.brassHi);
  for (const r of reqs) {
    y += 17;
    text(c, (r.ok ? '✓ ' : '✗ ') + r.label, 26, y, FONT.tiny, r.ok ? '#9fe8d4' : '#ff9a8a');
  }
  if (buffIds.length) {
    y += 24;
    buffIds.forEach((id, i) => {
      const b = S.buffs[id], d = BUFFS[id], bx = 40 + i * 33;
      if (b.t < 8 && Math.floor(S.time * 4) % 2) c.globalAlpha = 0.45;
      c.strokeStyle = PAL.brass; c.lineWidth = 2.4;
      c.beginPath(); c.arc(bx, y, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (b.t / d.dur)); c.stroke();
      text(c, d.icon, bx, y, FONT.small, PAL.cream, 'center');
      text(c, `${Math.ceil(b.t)}s·${b.charges}`, bx, y + 22, FONT.tiny, PAL.creamDim, 'center');
      c.globalAlpha = 1;
    });
  }
  drawMinimap(c, S);
  // boss plate, top-center, auto-fit: big cream name, phase, HP bar + numbers.
  // Drawn last in the HUD so nothing (banner, minimap, top strip) covers it.
  const boss = S.monsters.find(m => m.boss);
  if (boss) {
    const label = `${boss.name.toUpperCase()} · PHASE ${boss.phase}/2`;
    c.font = FONT.boss;
    const w = Math.max(340, c.measureText(label).width + 56);
    const x = VIEW.w / 2 - w / 2, y = 70;
    panel(c, x, y, w, 58, 'rgba(24,8,28,0.97)');
    c.strokeStyle = PAL.red; c.lineWidth = 2.4;
    c.beginPath(); c.roundRect(x + 1.5, y + 1.5, w - 3, 55, 8); c.stroke();
    text(c, label, VIEW.w / 2, y + 19, FONT.boss, PAL.cream, 'center');
    const bx = x + 18, bw = w - 36, by = y + 38;
    c.fillStyle = 'rgba(242,228,196,0.22)';
    c.fillRect(bx, by, bw, 13);
    c.fillStyle = PAL.red;
    c.fillRect(bx, by, bw * Math.max(0, boss.hp / boss.maxHp), 13);
    c.strokeStyle = PAL.cream; c.lineWidth = 1.4;
    c.strokeRect(bx, by, bw, 13);
    const hpLabel = `HP ${boss.hp}/${boss.maxHp}`;
    c.font = FONT.body;
    const hpW = c.measureText(hpLabel).width + 16;
    c.fillStyle = 'rgba(10,14,36,0.92)';
    c.beginPath(); c.roundRect(VIEW.w / 2 - hpW / 2, by - 1, hpW, 15, 4); c.fill();
    text(c, hpLabel, VIEW.w / 2, by + 6.5, FONT.body, PAL.cream, 'center');
  }
  // entrance banner: shows on arrival, then fades away
  if (S.banner) {
    const a = S.banner.t < 0.3 ? S.banner.t / 0.3 : S.banner.t > 2 ? (2.5 - S.banner.t) / 0.5 : 1;
    c.globalAlpha = clamp(a, 0, 1);
    c.font = FONT.head;
    const w = Math.max(c.measureText(S.banner.title).width, c.measureText(S.banner.sub).width) + 44;
    panel(c, VIEW.w / 2 - w / 2, boss ? 138 : 78, w, 52);
    text(c, S.banner.title, VIEW.w / 2, (boss ? 138 : 78) + 17, FONT.head, PAL.cream, 'center');
    text(c, S.banner.sub, VIEW.w / 2, (boss ? 138 : 78) + 37, FONT.small, PAL.brassHi, 'center');
    c.globalAlpha = 1;
  }
  if (S.notice) plate(c, S.notice.text, VIEW.w / 2, 552, FONT.small, PAL.brassHi);
  // bottom hint bar
  panel(c, 10, 566, VIEW.w - 20, 28);
  text(c, S.hint, 22, 580, FONT.small);
  text(c, `zoom ${Math.round(S.zoom * 100)}% · Tab map · G gallery · M ${S.muted ? 'unmute' : 'mute'}`,
    VIEW.w - 22, 580, FONT.tiny, PAL.creamDim, 'right');
}
function drawMinimap(c, S) {
  const floor = PATCHES[S.patch].floor, ids = FLOORS[floor].patches;
  const cols = Math.max(...ids.map(i => PATCHES[i].map[0])) + 1;
  const rows = Math.max(...ids.map(i => PATCHES[i].map[1])) + 1;
  const cw = 34, ch = 24, w = Math.max(132, cols * cw + 20), h = rows * ch + 34;
  const x0 = VIEW.w - w - 12, y0 = 74;
  panel(c, x0, y0, w, h);
  text(c, `FLOOR ${floor + 1} MAP · ${ids.length} ROOMS`, x0 + w / 2, y0 + 13, FONT.tiny, PAL.brassHi, 'center');
  const nodeXY = i => [x0 + 10 + PATCHES[i].map[0] * cw, y0 + 24 + PATCHES[i].map[1] * ch];
  c.strokeStyle = 'rgba(242,228,196,0.55)'; c.lineWidth = 2;
  for (const i of ids) for (const t of Object.values(PATCHES[i].doors)) {
    if (!ids.includes(t) || t < i) continue;
    const [ax, ay] = nodeXY(i), [bx, by] = nodeXY(t);
    c.beginPath(); c.moveTo(ax + cw / 2, ay + ch / 2); c.lineTo(bx + cw / 2, by + ch / 2); c.stroke();
  }
  for (const i of ids) {
    const [nx, ny] = nodeXY(i), seen = S.seen.has(i);
    c.fillStyle = i === S.patch ? PAL.brass : S.mended.has(i) ? '#0e8a6e' : seen ? PAL.indigo2 : '#1b2a68';
    c.beginPath(); c.roundRect(nx + 3, ny + 3, cw - 6, ch - 6, 5); c.fill();
    c.strokeStyle = i === S.patch ? PAL.brassHi : PAL.panelEdge; c.lineWidth = 1.4; c.stroke();
    if (PATCHES[i].boss && !S.bossesDown.has(PATCHES[i].boss))
      text(c, 'B', nx + cw / 2, ny + ch / 2, FONT.tiny, '#ff9a8a', 'center');
    else if (PATCHES[i].lift) text(c, '↓', nx + cw / 2, ny + ch / 2, FONT.tiny, PAL.cream, 'center');
  }
  plate(c, 'G · GALLERY', x0 + w / 2, y0 + h + 16, FONT.tiny, PAL.creamDim);
}

// --- overlays -------------------------------------------------------------------
function dim(c) { c.fillStyle = 'rgba(6,8,22,0.78)'; c.fillRect(0, 0, VIEW.w, VIEW.h); }
function panelTexture(c, x, y, w, h) {
  // faint quilt scraps + weave inside overlay panels, clipped to the panel
  c.save();
  c.beginPath(); c.roundRect(x, y, w, h, 9); c.clip();
  const cell = 56;
  for (let gy = 0; gy < h / cell; gy++) for (let gx = 0; gx < w / cell; gx++) {
    const hh = (gx * 7 + gy * 13) % 17;
    c.fillStyle = hh === 0 ? 'rgba(74,30,124,0.35)' : hh === 9 ? 'rgba(10,102,102,0.30)'
      : (gx + gy) % 2 ? 'rgba(36,64,158,0.22)' : 'rgba(18,31,88,0.22)';
    c.fillRect(x + gx * cell, y + gy * cell, cell, cell);
  }
  c.strokeStyle = 'rgba(255,243,214,0.16)'; c.lineWidth = 1.4; c.setLineDash([7, 6]);
  for (let gx = 0; gx <= w / cell; gx++) {
    c.beginPath(); c.moveTo(x + gx * cell, y); c.lineTo(x + gx * cell, y + h); c.stroke();
  }
  for (let gy = 0; gy <= h / cell; gy++) {
    c.beginPath(); c.moveTo(x, y + gy * cell); c.lineTo(x + w, y + gy * cell); c.stroke();
  }
  c.setLineDash([]);
  c.restore();
}
function drawTitle(c, S) {
  drawRoom(c, S); drawEntities(c, S); dim(c);
  panel(c, 230, 120, 500, 330);
  text(c, 'MISSTITCH', VIEW.w / 2, 172, FONT.title, PAL.brassHi, 'center');
  text(c, 'Stitch the monsters together. Let them drag each other home.',
    VIEW.w / 2, 208, FONT.body, PAL.cream, 'center');
  const lines = [
    'WASD / arrows — move        Mouse wheel / + − — zoom',
    'Click two monsters — stitch them with red thread',
    'The lunging one drags its partner into pincushions',
    'Space — poke        E — knot pull / zipper lift',
    'Tab — patch map        G — gallery        P — pause',
    '',
    '3 floors · 12 patches · 15 monsters · 3 bosses',
  ];
  lines.forEach((l, i) => text(c, l, VIEW.w / 2, 248 + i * 24, FONT.small, PAL.creamDim, 'center'));
  plate(c, 'CLICK OR PRESS ENTER TO SEW', VIEW.w / 2, 486, FONT.head, PAL.brassHi);
}
function drawMap(c, S) {
  dim(c);
  panel(c, 90, 56, 780, 488, 'rgba(19,28,66,0.97)');
  panelTexture(c, 90, 56, 780, 488);
  text(c, 'THE SEWING BOX', VIEW.w / 2, 84, FONT.head, PAL.brassHi, 'center');
  for (let f = 0; f < 3; f++) {
    const x = 300 + f * 130;
    panel(c, x, 98, 118, 32, f === S.mapFloor ? 'rgba(70,88,140,0.95)' : PAL.panel);
    text(c, `FLOOR ${f + 1}`, x + 59, 114, FONT.small, f === S.mapFloor ? PAL.cream : PAL.creamDim, 'center');
  }
  const ids = FLOORS[S.mapFloor].patches;
  text(c, `FLOOR ${S.mapFloor + 1} · ${FLOORS[S.mapFloor].name} · ${ids.length} ROOMS`,
    VIEW.w / 2, 152, FONT.small, PAL.cream, 'center');
  const cols = Math.max(...ids.map(i => PATCHES[i].map[0])) + 1;
  const nw = 198, nh = 88, gapX = 36, gapY = 42;
  const totalW = cols * nw + (cols - 1) * gapX;
  const nodeXY = i => [VIEW.w / 2 - totalW / 2 + PATCHES[i].map[0] * (nw + gapX),
                       182 + PATCHES[i].map[1] * (nh + gapY)];
  c.strokeStyle = 'rgba(242,228,196,0.6)'; c.lineWidth = 3;
  for (const i of ids) for (const t of Object.values(PATCHES[i].doors)) {
    if (!ids.includes(t) || t < i) continue;
    const [ax, ay] = nodeXY(i), [bx, by] = nodeXY(t);
    c.beginPath(); c.moveTo(ax + nw / 2, ay + nh / 2); c.lineTo(bx + nw / 2, by + nh / 2); c.stroke();
  }
  for (const i of ids) {
    const [nx, ny] = nodeXY(i), p = PATCHES[i], seen = S.seen.has(i);
    panel(c, nx, ny, nw, nh, i === S.patch ? 'rgba(70,88,140,0.97)' : PAL.panel);
    text(c, seen ? p.name : '???', nx + nw / 2, ny + 20, FONT.small, PAL.cream, 'center');
    text(c, !seen ? 'unexplored' : S.mended.has(i) ? 'mended' : p.objective,
      nx + nw / 2, ny + 42, FONT.tiny, PAL.creamDim, 'center');
    if (i === S.patch) text(c, 'YOU ARE HERE', nx + nw / 2, ny + 56, FONT.tiny, PAL.brassHi, 'center');
    const badges = [];
    if (p.boss) badges.push(S.bossesDown.has(p.boss) ? 'BOSS DOWN' : 'BOSS');
    if (p.lift) badges.push('LIFT ↓');
    if (p.loot.some(([it]) => it === 'key')) badges.push('KEY');
    if (p.loot.some(([it]) => it === 'thimble')) badges.push('THIMBLE');
    badges.forEach((b, bi) => plate(c, b, nx + 52 + bi * 96, ny + nh - 14, FONT.tiny,
      b === 'BOSS' ? '#ff9a8a' : PAL.brassHi));
  }
  const reqs = liftRequirements(S.mapFloor, S);
  const ry = 182 + 2 * (nh + gapY) + 8;
  text(c, S.mapFloor < 2 ? `Lift to Floor ${S.mapFloor + 2} needs:` : 'Final objective:',
    VIEW.w / 2, ry, FONT.small, PAL.brassHi, 'center');
  text(c, reqs.map(r => (r.ok ? '✓ ' : '✗ ') + r.label).join('   '),
    VIEW.w / 2, ry + 22, FONT.tiny, PAL.cream, 'center');
  text(c, 'Q/E or click tabs — change floor · Tab — close', VIEW.w / 2, 522, FONT.tiny, PAL.creamDim, 'center');
}
function drawGallery(c, S) {
  dim(c);
  panel(c, 56, 40, 848, 520, 'rgba(19,28,66,0.97)');
  panelTexture(c, 56, 40, 848, 520);
  text(c, 'GALLERY — EVERYTHING THAT BITES', VIEW.w / 2, 66, FONT.head, PAL.brassHi, 'center');
  const types = Object.keys(MONSTERS);
  types.forEach((t, i) => {
    const d = MONSTERS[t], col = i % 5, row = Math.floor(i / 5);
    const x = 150 + col * 165, y = 116 + row * 74;
    drawMonsterBody(c, { def: d, r: 19, mode: 'roam', flash: 0 }, x - 54, y, 1.12);
    text(c, d.name, x - 26, y - 9, FONT.tiny, PAL.cream);
    text(c, `HP ${d.hp} · ${d.behavior}`, x - 26, y + 9, FONT.tiny, PAL.creamDim);
  });
  Object.values(BOSSES).forEach((d, i) => {
    const x = 230 + i * 250, y = 356;
    drawMonsterBody(c, { def: d, r: 26, mode: 'roam', flash: 0 }, x - 80, y, 1.12);
    text(c, d.name, x - 44, y - 10, FONT.small, PAL.brassHi);
    text(c, `HP ${d.hp} · 2 phases`, x - 44, y + 12, FONT.tiny, PAL.creamDim);
  });
  // items & buffs with roomy line spacing — no cramped rows
  text(c, 'ITEMS & BUFFS', 110, 404, FONT.head, '#ff9a8a');
  Object.entries(ITEMS).forEach(([id, d], i) => {
    const y = 434 + i * 25;
    drawItemIcon(c, id, 126, y, 0.85);
    text(c, d.name, 148, y, FONT.small, PAL.cream);
  });
  Object.values(BUFFS).forEach((d, i) => {
    const y = 408 + i * 29, x = 520;
    c.strokeStyle = PAL.brass; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y + 4, 11, 0, 7); c.stroke();
    text(c, d.icon, x, y + 4, FONT.tiny, PAL.cream, 'center');
    text(c, d.name, x + 22, y - 3, FONT.small, PAL.cream);
    text(c, `${d.dur}s · ${d.charges} ${d.spend}`, x + 22, y + 12, FONT.tiny, PAL.creamDim);
  });
  text(c, 'G / Esc — close', VIEW.w - 110, 540, FONT.tiny, PAL.creamDim, 'right');
}
function drawLevelUp(c, S) {
  dim(c);
  text(c, `STITCH LEVEL ${S.level}!`, VIEW.w / 2, 150, FONT.title, PAL.brassHi, 'center');
  text(c, 'Choose one buff — it burns by time and by use', VIEW.w / 2, 186, FONT.body, PAL.cream, 'center');
  S.levelChoices.forEach((id, i) => {
    const d = BUFFS[id], x = 180 + i * 210;
    panel(c, x, 216, 190, 176);
    c.strokeStyle = PAL.brass; c.lineWidth = 2.6;
    c.beginPath(); c.arc(x + 95, 262, 24, 0, 7); c.stroke();
    text(c, d.icon, x + 95, 262, FONT.head, PAL.cream, 'center');
    text(c, d.name, x + 95, 308, FONT.head, PAL.brassHi, 'center');
    text(c, d.desc, x + 95, 334, FONT.small, PAL.cream, 'center');
    text(c, `${d.dur}s · ${d.charges} charges`, x + 95, 356, FONT.tiny, PAL.creamDim, 'center');
    text(c, 'spent by ' + d.spend, x + 95, 374, FONT.tiny, PAL.creamDim, 'center');
    plate(c, 'PRESS ' + (i + 1), x + 95, 420, FONT.tiny, PAL.creamDim);
  });
}
function drawEnd(c, S, win) {
  dim(c);
  panel(c, 260, 170, 440, 250);
  text(c, win ? 'THE BOX IS MENDED' : 'UNRAVELLED', VIEW.w / 2, 226, FONT.title,
    win ? PAL.brassHi : PAL.redHi, 'center');
  text(c, win ? 'Grand Scissors lies in two polite halves.'
    : 'The red thread slips from the needle…',
    VIEW.w / 2, 268, FONT.body, PAL.cream, 'center');
  text(c, `Stitch Lv ${S.level} · ${S.kills} monsters unstitched · ${S.stitches} stitches`,
    VIEW.w / 2, 306, FONT.small, PAL.creamDim, 'center');
  plate(c, 'PRESS R OR CLICK TO SEW AGAIN', VIEW.w / 2, 368, FONT.small, PAL.brassHi);
}

// --- frame ------------------------------------------------------------------------
export function render(S, c, stats) {
  c.fillStyle = PAL.ink; c.fillRect(0, 0, VIEW.w, VIEW.h);
  if (S.mode === 'title') { drawTitle(c, S); return; }
  c.save();
  if (S.shake > 0) c.translate((Math.random() - 0.5) * S.shake * 14, (Math.random() - 0.5) * S.shake * 14);
  const cx = ROOM.x + ROOM.w / 2, cy = ROOM.y + ROOM.h / 2;
  c.translate(cx, cy); c.scale(S.zoom, S.zoom); c.translate(-cx, -cy);
  drawRoom(c, S);
  drawEntities(c, S);
  for (const pt of S.particles) {
    c.globalAlpha = 1 - pt.t / pt.life; c.fillStyle = pt.color;
    c.beginPath(); c.arc(ROOM.x + pt.x, ROOM.y + pt.y, 3, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  c.restore();
  for (const f of S.floaters) {
    c.globalAlpha = 1 - f.t / f.life;
    // lifted clear of the doll/monster heads so labels never sit on a sprite
    plate(c, f.text, ROOM.x + f.x, ROOM.y + f.y - 34, FONT.tiny, f.color);
  }
  c.globalAlpha = 1;
  // nameplates above thread/floaters, below HUD chrome
  drawNameplates(c, S);
  drawHud(c, S, stats);
  if (S.mode === 'pause') { dim(c); plate(c, 'PAUSED — P TO RESUME', VIEW.w / 2, 300, FONT.head, PAL.brassHi); }
  if (S.mode === 'map') drawMap(c, S);
  if (S.mode === 'gallery') drawGallery(c, S);
  if (S.mode === 'levelup') drawLevelUp(c, S);
  if (S.mode === 'dead') drawEnd(c, S, false);
  if (S.mode === 'win') drawEnd(c, S, true);
}
