// MISSTITCH — shared tuning, roster, buffs and palette.
// Everything in the sewing box is fabric: indigo quilt, cream stitching,
// brass fittings and one red thread that does the fighting.
export const VIEW = { w: 960, h: 600 };
export const ROOM = { x: 28, y: 76, w: 904, h: 448 };
export const PAL = {
  ink: '#141b2e', deep: '#1d2745', indigo: '#2c3a63', indigo2: '#39497a',
  quiltA: '#33436e', quiltB: '#2a3860', quiltC: '#3d4f80',
  cream: '#f2e4c4', creamDim: '#cbb98f', brass: '#c9a44c', brassHi: '#e8c877',
  red: '#d64541', redHi: '#ff7a6b', teal: '#4fae9b', plum: '#7a4a72',
  panel: 'rgba(18,24,44,0.92)', panelEdge: '#8d7a4e',
};
export const FONT = {
  title: '700 30px Georgia, "Times New Roman", serif',
  head: '700 15px Georgia, serif',
  body: '12px Georgia, serif',
  small: '11px Georgia, serif',
  tiny: '10px Georgia, serif',
};

// Fifteen monsters, each with its own way of ruining your day.
// behavior drives the AI in main.js; glyph is drawn on the body.
export const MONSTERS = {
  mite:    { name: 'Button Mite',     hp: 2, spd: 62,  atk: 1, xp: 8,  r: 15, behavior: 'weave',  body: '#8a6d3b', trim: '#e8c877', glyph: 'holes' },
  beetle:  { name: 'Charge Beetle',   hp: 3, spd: 54,  atk: 1, xp: 12, r: 19, behavior: 'charge', body: '#5d7a4a', trim: '#cfe0a8', glyph: 'horn' },
  hornet:  { name: 'Pin Hornet',      hp: 2, spd: 86,  atk: 1, xp: 12, r: 14, behavior: 'charge', body: '#c9a44c', trim: '#2c3a63', glyph: 'sting' },
  golem:   { name: 'Spool Golem',     hp: 7, spd: 30,  atk: 2, xp: 26, r: 26, behavior: 'slam',   body: '#7a5a3a', trim: '#f2e4c4', glyph: 'spool' },
  sprite:  { name: 'Scissor Sprite',  hp: 3, spd: 74,  atk: 1, xp: 16, r: 15, behavior: 'orbit',  body: '#9db4c8', trim: '#d64541', glyph: 'blades' },
  eel:     { name: 'Zipper Eel',      hp: 3, spd: 70,  atk: 1, xp: 16, r: 16, behavior: 'dash',   body: '#4a6d8a', trim: '#e8c877', glyph: 'teeth' },
  snake:   { name: 'Ribbon Snake',    hp: 3, spd: 58,  atk: 1, xp: 16, r: 16, behavior: 'coil',   body: '#7a4a72', trim: '#e8a8c8', glyph: 'ribbon' },
  ghost:   { name: 'Chalk Ghost',     hp: 3, spd: 48,  atk: 1, xp: 18, r: 17, behavior: 'blink',  body: '#e8e4d8', trim: '#9db4c8', glyph: 'chalk' },
  crab:    { name: 'Safety-Pin Crab', hp: 4, spd: 46,  atk: 1, xp: 18, r: 19, behavior: 'strafe', body: '#b85a4a', trim: '#f2e4c4', glyph: 'pin' },
  spider:  { name: 'Yarn Spider',     hp: 3, spd: 66,  atk: 1, xp: 18, r: 16, behavior: 'pounce', body: '#4a3a5e', trim: '#c8a8e8', glyph: 'yarn' },
  bat:     { name: 'Needle Bat',      hp: 2, spd: 92,  atk: 1, xp: 16, r: 14, behavior: 'swoop',  body: '#3a3a55', trim: '#9db4c8', glyph: 'needle' },
  slime:   { name: 'Patch Slime',     hp: 4, spd: 40,  atk: 1, xp: 16, r: 18, behavior: 'hop',    body: '#4fae9b', trim: '#d8f2e4', glyph: 'patch' },
  worm:    { name: 'Tape Worm',       hp: 3, spd: 52,  atk: 1, xp: 18, r: 15, behavior: 'burrow', body: '#c8b88a', trim: '#7a5a3a', glyph: 'tape' },
  moth:    { name: 'Iron Moth',       hp: 3, spd: 72,  atk: 1, xp: 20, r: 16, behavior: 'orbit',  body: '#6d6d7d', trim: '#e8c877', glyph: 'wings' },
  turtle:  { name: 'Thimble Turtle',  hp: 6, spd: 34,  atk: 1, xp: 24, r: 21, behavior: 'shell',  body: '#8a8d94', trim: '#c9a44c', glyph: 'thimble' },
};

export const BOSSES = {
  warden:   { name: 'Buttonhole Warden', hp: 8,  spd: 44, atk: 1, xp: 60,  r: 30, behavior: 'warden',   body: '#5e4a7a', trim: '#e8c877', glyph: 'buttonhole' },
  titan:    { name: 'Thimble Titan',     hp: 10, spd: 40, atk: 2, xp: 90,  r: 34, behavior: 'titan',    body: '#8a8d94', trim: '#c9a44c', glyph: 'thimble' },
  scissors: { name: 'Grand Scissors',    hp: 8,  spd: 52, atk: 2, xp: 140, r: 32, behavior: 'scissors', body: '#9db4c8', trim: '#d64541', glyph: 'blades' },
};

// Buffs burn down two ways at once: a timer and a charge count spent by
// the action each buff helps with. Whichever hits zero first ends it.
export const BUFFS = {
  velvet: { name: 'Velvet Patch',  icon: '♥', dur: 60, charges: 3, spend: 'hits taken',   desc: '+2 max HP, heal 2' },
  swift:  { name: 'Swift Stitch',  icon: '»', dur: 45, charges: 5, spend: 'patches',      desc: '+18% move speed' },
  thread: { name: 'Long Thread',   icon: '∞', dur: 45, charges: 5, spend: 'links made',   desc: '+1 CHAIN, longer drag' },
  iron:   { name: 'Iron Thimble',  icon: '⛨', dur: 45, charges: 2, spend: 'blocks',       desc: '+1 DEF, blocks a hit' },
  sharp:  { name: 'Sharp Needle',  icon: '†', dur: 45, charges: 8, spend: 'pokes landed', desc: '+1 ATK on poke' },
};

export const ITEMS = {
  spool:  { name: 'Crimson Spool',    desc: 'Heal 2 thread HP' },
  key:    { name: 'Brass Button Key', desc: 'Opens the zipper lift' },
  thimble:{ name: 'Golden Thimble',   desc: '+1 DEF, shield hand' },
  needle: { name: 'Golden Needle',    desc: '+1 ATK, brighter thread' },
  scarf:  { name: 'Red Scarf',        desc: '+1 CHAIN, knot pull hurts' },
};

export const LEVELS = [0, 40, 90, 140, 190]; // XP to reach Lv2..Lv5
export const FLOORS = [
  { name: 'PATCHWORK ENTRY', patches: [0, 1, 2] },
  { name: 'SPOOL GALLERY',   patches: [3, 4, 5, 6] },
  { name: 'VELVET DEEP',     patches: [7, 8, 9, 10, 11] },
];
// Difficulty creeps up as you descend; the game never prints these numbers.
export const SCALING = [
  { hp: 1.0,  spd: 1.0,  atk: 0, traps: 2 },
  { hp: 1.25, spd: 1.12, atk: 0, traps: 3 },
  { hp: 1.5,  spd: 1.22, atk: 1, traps: 4 },
];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a, b, t) => a + (b - a) * t;
