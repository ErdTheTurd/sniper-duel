import { normalizePlate } from "./soldier.js";

const HEX = {
  k: "#1c1612",
  s: "#e2b48c",
  d: "#b47858",
  a: "#c99878",
  o: "#626c3e",
  p: "#454c2c",
  g: "#8a8e7c",
  f: "#5e6456",
  r: "#8c342c",
  w: "#f3ead8",
  e: "#241c18",
  b: "#4a301c",
  h: "#3a4036",
  m: "#6a4c30",
  n: "#2e3428",
};

function grid() {
  return Array.from({ length: 64 }, () => Array(64).fill(null));
}

function stamp(g, rows, ox, oy) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (!ch || ch === ".") continue;
      const yy = oy + y;
      const xx = ox + x;
      if (yy < 0 || xx < 0 || yy > 63 || xx > 63) continue;
      g[yy][xx] = ch;
    }
  }
}

const COAT_US = [
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
  "kooooooooooooookkooooooooooooooook",
  "kooooooooooooookkooooooooooooooook",
  "koooopppooooookkoooopppoooooooook",
  "koooopppooooookkoooopppoooooooook",
  "kooooooooooooookkooooooooooooooook",
  "kooooooooooooooooooooooooooooooook",
  "kooooooooooooooooooooooooooooooook",
  "kooopppppooooooooooooopppppooook",
  "kooopppppooooooooooooopppppooook",
  "kooooooooooooooooooooooooooooooook",
  "kooooooooooooooooooooooooooooooook",
  "kooooooooooooooooooooooooooooooook",
  "kooooooooooooooooooooooooooooooook",
  "kppppppppppppppppppppppppppppppppk",
  "kppppppppppppppppppppppppppppppppk",
  "kooooooooooooooooooooooooooooooook",
  "kooooooooooooooooooooooooooooooook",
  "kooooooooooooooooooooooooooooooook",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
];

const COAT_DE = [
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
  "kggggggggggggkkkkggggggggggggggk",
  "kgggfggggggggkkkkggggggggfgggggk",
  "kggggggggggggkkkkggggggggggggggk",
  "kggggggggggggkkkkggggggggggggggk",
  "kggggggggggggggggggggggggggggggk",
  "kggggggggggggggggggggggggggggggk",
  "kggffffggggggggggggggggffffgggk",
  "kggffffggggggggggggggggffffgggk",
  "kggggggggggggggggggggggggggggggk",
  "kggggggggggggggggggggggggggggggk",
  "kggggggggggggkkkkggggggggggggggk",
  "kggggggggggggkkkkggggggggggggggk",
  "kffffffffffffkkkkffffffffffffk",
  "kffffffffffffkkkkffffffffffffk",
  "kggggggggggggggggggggggggggggggk",
  "kggggggggggggggggggggggggggggggk",
  "kggggggggggggggggggggggggggggggk",
  "kggggggggggggggggggggggggggggggk",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
];

const HEAD = [
  "......kkkkkkkkkkkkkk......",
  "....kksssssssssssssskk....",
  "....kssssssssssssssssk....",
  "...kssssssssssssssssssk...",
  "...ksssddddddddddsssssk...",
  "...kssdwwksssskwddssssk...",
  "...kssdwwksssskwddssssk...",
  "...kssskkkssssskkkssssk...",
  "...ksssddddddddddsssssk...",
  "...kssssssssssssssssssk...",
  "...kssssssskkkssssssssk...",
  "...ksssssskkkkssssssssk...",
  "...kssssssssssssssssssk...",
  "...kssssddddddddssssssk...",
  "...kssssssssssssssssssk...",
  "...kssssskkkkkksssssssk...",
  "...kssssssssssssssssssk...",
  "....kssssssssssssssssk....",
  "....kksssssssssssssskk....",
  "......kkkkkkkkkkkkkk......",
];

const HEAD_BROAD = [
  "..kkkkkkkkkkkkkkkkkkkkkk..",
  ".kssssssssssssssssssssssk.",
  ".kssssssssssssssssssssssk.",
  "ksssddddddddddddddddssssk",
  "kssdwwksssssssskwddsssssk",
  "kssdwwksssssssskwddsssssk",
  "kssskkkssssssssskkksssssk",
  "ksssddddddddddddddddssssk",
  "ksssssssssssssssssssssssk",
  "ksssssssskksssssssssssssk",
  "kssssssskkkkksssssssssssk",
  "ksssssssssssssssssssssssk",
  "kssssddddddddddddsssssssk",
  "ksssssssssssssssssssssssk",
  "kssssskkkkkkkkksssssssssk",
  "ksssssssssssssssssssssssk",
  ".ksssssssssssssssssssssk.",
  ".kksssssssssssssssssskk.",
  "..kkkkkkkkkkkkkkkkkkkk..",
];

const HEAD_GAUNT = [
  "........kkkkkkkkkk........",
  "......kksssssssssskk......",
  ".....kssssssssssssssk.....",
  ".....ksssdddddddssssk.....",
  ".....kssdwwksskwddssk.....",
  ".....kssskkksskkksssk.....",
  ".....ksssdddddddssssk.....",
  ".....kssssssssssssssk.....",
  ".....ksssssskkssssssk.....",
  ".....kssssskkkssssssk.....",
  ".....kssssssssssssssk.....",
  ".....ksssdddddddssssk.....",
  ".....kssssssssssssssk.....",
  ".....ksssskkkkssssssk.....",
  ".....kssssssssssssssk.....",
  "......kssssssssssssk......",
  "......kksssssssssskk......",
  "........kkkkkkkkkk........",
];

const EYES = [
  ["dwwk", "dkkk"],
  ["dwwwwk", "dkkkkk"],
  ["wwk", "kkk"],
  ["dwwk", "dkdk"],
];

const NOSE = [
  ["kk", "kk", "kk", "k"],
  ["kk", "kk", "k", "kk"],
  ["kkk", "kkk", "kkk", "k"],
  ["kk", "k", "kk", "kk"],
];

const BROWS = [
  "kkkk",
  "kkkkk",
  "kkkkkk",
  "kk.kk",
];

const POT = [
  "..........kkkkkkkkkkkk..........",
  "........kkhhhhhhhhhhhhkk........",
  ".......khhhhhhhhhhhhhhhk.......",
  "......khhhhhhhhhhhhhhhhhk......",
  "......khhhkkhhhhhhkkhhhhk......",
  "......khhhhhhhhhhhhhhhhhk......",
  "......khhhhhhhhhhhhhhhhhk......",
  "....kkhhhhhhhhhhhhhhhhhhkk....",
  "..kkkkkkkkkkkkkkkkkkkkkkkkkk..",
  ".kkkkkkkkkkkkkkkkkkkkkkkkkkkk.",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
];

const POT_NET = [
  "..........kkkkkkkkkkkk..........",
  "........kkhhhhhhhhhhhhkk........",
  ".......khhhkhhhhhhkhhhhk.......",
  "......khhhhhkhhhhkhhhhhhk......",
  "......khhkhhhhhhhhhhkhhhk......",
  "......khhhhhkhhhhkhhhhhhk......",
  "......khhhkhhhhhhkhhhhhhk......",
  "....kkhhhhhhhhhhhhhhhhhhkk....",
  "..kkkkkkkkkkkkkkkkkkkkkkkkkk..",
  ".kkkkkkkkkkkkkkkkkkkkkkkkkkkk.",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
];

const SIDE_CAP = [
  "............kkkkkkkkkk..........",
  "..........kkhhhhhhhhhhkk........",
  ".........khhhhhhhhhhhhhk.......",
  "........khhhhhhhhhhhhhhhk......",
  ".......khhhhhhhhhhhhhhhhhk.....",
  "......kkkkkkkkkkkkkkkkkkkkk....",
  ".....kkkkkkkkkkkkkkkkkkkkkkk...",
];

const FLARE = [
  "...........kkkkkkkkkk...........",
  ".........kkhhhhhhhhhhkk.........",
  "........khhhhhhhhhhhhhk........",
  ".......khhhhhhhhhhhhhhhk.......",
  "......khhhhhhhhhhhhhhhhhk......",
  ".....kkkkkkkkkkkkkkkkkkkkkk.....",
  "....kkkkkkkkkkkkkkkkkkkkkkkk....",
  "...kkkkkkkkkkkkkkkkkkkkkkkkkk...",
  "..kkkkkkkkkkkkkkkkkkkkkkkkkkkk..",
];

const FLARE_COVER = [
  "...........kkkkkkkkkk...........",
  ".........kkppppppppppkk.........",
  "........kpppkpppppkpppk........",
  ".......kppppppppppppppppk.......",
  "......kpppkpppppppppkpppk......",
  ".....kkkkkkkkkkkkkkkkkkkkkk.....",
  "....kkkkkkkkkkkkkkkkkkkkkkkk....",
  "...kkkkkkkkkkkkkkkkkkkkkkkkkk...",
  "..kkkkkkkkkkkkkkkkkkkkkkkkkkkk..",
];

const FIELD_CAP = [
  "..........kkkkkkkkkkkk..........",
  "........kkhhhhhhhhhhhhkk........",
  ".......khhhhhhhhhhhhhhhk.......",
  "......khhhhhhhhhhhhhhhhhk......",
  ".....kkkkkkkkkkkkkkkkkkkkkk.....",
  "....kkkkkkkkkkkkkkhhhhkkkkk....",
];

const BEARD = [
  "...kkkkkkkkkkkkkkkkkk...",
  "..kbbbbbbbbbbbbbbbbbbk..",
  "..kbbbbbbbbbbbbbbbbbbk..",
  "...kbbbbbbbbbbbbbbbbk...",
  "....kbbbbbbbbbbbbbbk....",
  ".....kkbbbbbbbbbbkk.....",
  ".......kkkkkkkkkk.......",
];

const CHIN = [
  ".....kkkkkkkkkk.....",
  "....kbbbbbbbbbbk....",
  "....kbbbbbbbbbbk....",
  ".....kbbbbbbbbk.....",
  "......kkkkkkkk......",
];

const MOUSTACHE = [
  "..kkkkkk....kkkkkk..",
  ".kbbbbbbkkkkbbbbbbk.",
  "..kkkkkk....kkkkkk..",
];

function helmetRows(plate) {
  const german = plate.side === "german";
  if (!german && plate.helmet === 2) return SIDE_CAP;
  if (german && plate.helmet === 2) return FIELD_CAP;
  if (german && plate.helmet === 1) return FLARE_COVER;
  if (german) return FLARE;
  if (plate.helmet === 1) return POT_NET;
  return POT;
}

function faceRows(face) {
  if (face === 1) return HEAD_BROAD;
  if (face === 3) return HEAD_GAUNT;
  return HEAD;
}

function applyEyes(g, face, eyes) {
  const sprite = EYES[eyes] || EYES[0];
  const y = face === 3 ? 22 : face === 1 ? 21 : 22;
  const left = face === 1 ? 18 : face === 3 ? 24 : 22;
  const right = face === 1 ? 36 : face === 3 ? 34 : 34;
  stamp(g, sprite, left, y);
  stamp(g, sprite, right, y);
}

function applyNose(g, face, nose) {
  const sprite = NOSE[nose] || NOSE[0];
  const x = face === 1 ? 30 : face === 3 ? 31 : 31;
  const y = face === 3 ? 26 : 27;
  stamp(g, sprite, x, y);
}

function applyBrows(g, face, brows) {
  const row = BROWS[brows] || BROWS[0];
  const y = face === 1 ? 19 : 20;
  const left = face === 1 ? 18 : face === 3 ? 23 : 21;
  const right = face === 1 ? 35 : face === 3 ? 33 : 33;
  stamp(g, [row], left, y);
  stamp(g, [row], right, y);
}

function toSvg(g) {
  const rects = [];
  for (let y = 0; y < 64; y++) {
    let x = 0;
    while (x < 64) {
      const ch = g[y][x];
      if (!ch) {
        x += 1;
        continue;
      }
      let w = 1;
      while (x + w < 64 && g[y][x + w] === ch) w += 1;
      rects.push(`<rect x="${x}" y="${y}" width="${w}" height="1" fill="${HEX[ch]}"/>`);
      x += w;
    }
  }
  return rects.join("");
}

function svgAttr(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export function portraitSvg(plate, uid = "fig") {
  const p = normalizePlate(plate);
  const g = grid();
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) g[y][x] = "n";
  }
  stamp(g, p.side === "german" ? COAT_DE : COAT_US, 12, 43);
  if (p.cloth === 2) {
    stamp(g, ["kkkkkkkkkkkkkkkkkkkk", "kmmmmmmmmmmmmmmmmmmk"], 22, 46);
  }
  if (p.cloth === 3) {
    stamp(g, ["kkkkk", "krrrk", "krrrk", "kkkkk"], 40, 50);
  }
  const scarfY = 40;
  if (p.scarf === 1) stamp(g, ["kkkkkkkkkkkkkkkkkkkkkk", "krrrrrrrrrrrrrrrrrrrrk", "krrrrrrrrrrrrrrrrrrrrk"], 21, scarfY);
  if (p.scarf === 2) stamp(g, ["kkkkkkkkkkkkkkkkkkkkkk", "kkkkkkkkkkkkkkkkkkkkkk"], 21, scarfY);
  if (p.scarf === 3) stamp(g, ["kwkwkwkwkwkwkwkwkwkwkw", "kkwkwkwkwkwkwkwkwkwkwk"], 21, scarfY);
  const face = faceRows(p.face);
  const fx = p.face === 1 ? 16 : p.face === 3 ? 20 : 18;
  const fy = p.face === 3 ? 16 : 18;
  stamp(g, face, fx, fy);
  applyBrows(g, p.face, p.brows);
  applyEyes(g, p.face, p.eyes);
  applyNose(g, p.face, p.nose);
  if (p.hair === 1) {
    stamp(g, ["kbkbkbkbkbkb"], 26, 36);
  }
  if (p.hair === 2) stamp(g, MOUSTACHE, 22, 34);
  if (p.hair === 3) stamp(g, CHIN, 22, 34);
  if (p.hair === 4) stamp(g, BEARD, 20, 32);
  if (p.scar === 1) stamp(g, ["kk", "kk"], 24, 20);
  if (p.scar === 2) stamp(g, ["k.", ".k", "..k"], 38, 28);
  if (p.scar === 3) stamp(g, ["kkkk"], 30, 30);
  stamp(g, helmetRows(p), p.side === "german" && p.helmet === 0 ? 16 : 16, 6);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" shape-rendering="crispEdges" data-cut="${svgAttr(uid)}" role="img" aria-label="${p.side} soldier">
    ${toSvg(g)}
  </svg>`;
}

export function rifleSvg(plate) {
  const p = normalizePlate(plate);
  const wrap = p.wrap === 1 ? "#8c342c" : p.wrap === 2 ? "#1c1612" : p.wrap === 3 ? "#f3ead8" : "#6a4c30";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 16" shape-rendering="crispEdges" role="img" aria-label="Rifle">
    <rect x="2" y="6" width="28" height="6" fill="#5c4030"/>
    <rect x="4" y="7" width="10" height="2" fill="#3a2818"/>
    <rect x="28" y="5" width="62" height="4" fill="#2a2824"/>
    <rect x="40" y="4" width="16" height="6" fill="${wrap}"/>
    <rect x="86" y="4" width="6" height="6" fill="#1c1612"/>
    <rect x="22" y="10" width="4" height="4" fill="#5c4030"/>
  </svg>`;
}
