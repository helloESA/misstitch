// MISSTITCH — shared tuning, roster, buffs and palette.
// Everything in the sewing box is fabric: indigo quilt, cream stitching,
// brass fittings and one red thread that does the fighting.
export const VIEW = { w: 960, h: 600 };
export const ROOM = { x: 28, y: 76, w: 904, h: 448 };
export const PAL = {
  ink: '#0a0f24', deep: '#131c42', indigo: '#22357c', indigo2: '#2f47a3',
  quiltA: '#24409e', quiltB: '#121f58', quiltC: '#4a1e7c',
  quiltD: '#0a6666', quiltE: '#7c1a4a', quiltF: '#1a2f7c',
  cream: '#fff3d6', creamDim: '#f7e3b8', brass: '#f0b93c', brassHi: '#ffe08a',
  red: '#ff2438', redHi: '#ff8a70', teal: '#14d8b0', plum: '#c23a9e',
  panel: 'rgba(10,14,36,0.94)', panelEdge: '#d9a83c',
};
// Bold system sans everywhere: heavy strokes stay crisp at judge size
// (768x480) with no shadow pass. Offline-safe stack, no webfont fetch.
const SANS = '"Trebuchet MS", Verdana, system-ui, "Segoe UI", Arial, sans-serif';
export const FONT = {
  title: `800 30px ${SANS}`,
  boss: `800 20px ${SANS}`,
  name: `800 13.5px ${SANS}`,
  head: `800 15px ${SANS}`,
  body: `700 12.5px ${SANS}`,
  small: `700 11.5px ${SANS}`,
  tiny: `700 10.5px ${SANS}`,
};

// Fifteen monsters, each with its own way of ruining your day.
// behavior drives the AI in main.js; glyph is drawn on the body.
export const MONSTERS = {
  mite:    { name: 'Button Mite',     hp: 2, spd: 62,  atk: 1, xp: 8,  r: 15, behavior: 'weave',  body: '#d99a26', trim: '#ffe08a', glyph: 'holes' },
  beetle:  { name: 'Charge Beetle',   hp: 3, spd: 54,  atk: 1, xp: 12, r: 19, behavior: 'charge', body: '#3fae2e', trim: '#eaffb0', glyph: 'horn' },
  hornet:  { name: 'Pin Hornet',      hp: 2, spd: 86,  atk: 1, xp: 12, r: 14, behavior: 'charge', body: '#ffb400', trim: '#1b2a68', glyph: 'sting' },
  golem:   { name: 'Spool Golem',     hp: 7, spd: 30,  atk: 2, xp: 26, r: 26, behavior: 'slam',   body: '#a8662a', trim: '#fff3d6', glyph: 'spool' },
  sprite:  { name: 'Scissor Sprite',  hp: 3, spd: 74,  atk: 1, xp: 16, r: 15, behavior: 'orbit',  body: '#bfe0ff', trim: '#ff2438', glyph: 'blades' },
  eel:     { name: 'Zipper Eel',      hp: 3, spd: 70,  atk: 1, xp: 16, r: 16, behavior: 'dash',   body: '#1478c8', trim: '#ffe08a', glyph: 'teeth' },
  snake:   { name: 'Ribbon Snake',    hp: 3, spd: 58,  atk: 1, xp: 16, r: 16, behavior: 'coil',   body: '#c23a9e', trim: '#ffd0ec', glyph: 'ribbon' },
  ghost:   { name: 'Chalk Ghost',     hp: 3, spd: 48,  atk: 1, xp: 18, r: 17, behavior: 'blink',  body: '#ffffff', trim: '#7ab8ff', glyph: 'chalk' },
  crab:    { name: 'Safety-Pin Crab', hp: 4, spd: 46,  atk: 1, xp: 18, r: 19, behavior: 'strafe', body: '#f04a2a', trim: '#fff3d6', glyph: 'pin' },
  spider:  { name: 'Yarn Spider',     hp: 3, spd: 66,  atk: 1, xp: 18, r: 16, behavior: 'pounce', body: '#6a2ac8', trim: '#e0c0ff', glyph: 'yarn' },
  bat:     { name: 'Needle Bat',      hp: 2, spd: 92,  atk: 1, xp: 16, r: 14, behavior: 'swoop',  body: '#2a2a6e', trim: '#bfe0ff', glyph: 'needle' },
  slime:   { name: 'Patch Slime',     hp: 4, spd: 40,  atk: 1, xp: 16, r: 18, behavior: 'hop',    body: '#12c896', trim: '#eafff4', glyph: 'patch' },
  worm:    { name: 'Tape Worm',       hp: 3, spd: 52,  atk: 1, xp: 18, r: 15, behavior: 'burrow', body: '#f0d060', trim: '#a8662a', glyph: 'tape' },
  moth:    { name: 'Iron Moth',       hp: 3, spd: 72,  atk: 1, xp: 20, r: 16, behavior: 'orbit',  body: '#8a94b8', trim: '#ffe08a', glyph: 'wings' },
  turtle:  { name: 'Thimble Turtle',  hp: 6, spd: 34,  atk: 1, xp: 24, r: 21, behavior: 'shell',  body: '#c8d2e8', trim: '#f0b93c', glyph: 'thimble' },
};

export const BOSSES = {
  warden:   { name: 'Buttonhole Warden', hp: 8,  spd: 44, atk: 1, xp: 60,  r: 30, behavior: 'warden',   body: '#7a2ac8', trim: '#ffe08a', glyph: 'buttonhole' },
  titan:    { name: 'Thimble Titan',     hp: 10, spd: 40, atk: 2, xp: 90,  r: 34, behavior: 'titan',    body: '#d8e2f4', trim: '#f0b93c', glyph: 'thimble' },
  scissors: { name: 'Grand Scissors',    hp: 8,  spd: 52, atk: 2, xp: 140, r: 32, behavior: 'scissors', body: '#d8ecff', trim: '#ff2438', glyph: 'blades' },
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
