import * as THREE from "three";

const PAL = {
  k: [28, 24, 20],
  r: [150, 64, 46],
  R: [112, 42, 34],
  m: [196, 176, 150],
  p: [214, 198, 168],
  P: [168, 150, 120],
  w: [128, 84, 48],
  W: [92, 58, 34],
  g: [118, 132, 64],
  G: [72, 84, 42],
  d: [96, 72, 48],
  D: [68, 50, 34],
  s: [132, 128, 118],
  S: [88, 86, 80],
  o: [98, 108, 62],
  O: [62, 70, 40],
  f: [132, 134, 122],
  F: [86, 90, 80],
  h: [58, 62, 56],
  H: [36, 40, 36],
  u: [72, 108, 118],
  U: [48, 78, 88],
  a: [224, 196, 160],
  A: [176, 140, 108],
  e: [232, 220, 196],
  n: [186, 176, 150],
  b: [168, 56, 44],
};

function texFromRows(rows) {
  const h = rows.length;
  const w = rows[0].length;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = PAL[rows[y][x]] || PAL.k;
      const i = (y * w + x) * 4;
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const brick = [
  "rrrrrmrrrrrmrrrr",
  "rrrrrmrrrrrmrrrr",
  "rrrrrmrrrrrmrrrr",
  "mmmmmmmmmmmmmmmm",
  "mrrrrrmrrrrrmrrr",
  "mrrrrrmrrrrrmrrr",
  "mrrrrrmrrrrrmrrr",
  "mmmmmmmmmmmmmmmm",
  "rrrrrmrrrrrmrrrr",
  "rrrrrmrrrrrmrrrr",
  "RrrrrRrrrrrRrrrr",
  "mmmmmmmmmmmmmmmm",
  "mrrrrrmrrrrrmrrr",
  "mrrrrrmrrrrrmrrr",
  "mrrrrrmrrrrrmrrr",
  "mmmmmmmmmmmmmmmm",
];

const tile = [
  "RRRRRRRRRRRRRRRR",
  "RrrrrRrrrrRrrrrR",
  "RrrrrRrrrrRrrrrR",
  "RRRRRRRRRRRRRRRR",
  "rRrrrrRrrrrRrrrr",
  "rRrrrrRrrrrRrrrr",
  "RRRRRRRRRRRRRRRR",
  "RrrrrRrrrrRrrrrR",
  "RrrrrRrrrrRrrrrR",
  "RRRRRRRRRRRRRRRR",
  "rRrrrrRrrrrRrrrr",
  "rRrrrrRrrrrRrrrr",
  "RRRRRRRRRRRRRRRR",
  "RrrrrRrrrrRrrrrR",
  "RrrrrRrrrrRrrrrR",
  "RRRRRRRRRRRRRRRR",
];

const plaster = [
  "pppppppppppppppp",
  "pppppppppppppppp",
  "ppPppppppppPpppp",
  "pppppppppppppppp",
  "pppppppppppppppp",
  "ppppppPppppppppp",
  "pppppppppppppppp",
  "pppppppppppppppp",
  "PppppppppppppppP",
  "pppppppppppppppp",
  "pppppppppppppppp",
  "ppppppppPppppppp",
  "pppppppppppppppp",
  "pppppppppppppppp",
  "ppPppppppppppPpp",
  "pppppppppppppppp",
];

const wood = [
  "wWwwwwwWwWwwwwww",
  "wWwwwwwWwWwwwwww",
  "wwwwwwwwwwwwwwww",
  "WwwwwWwWwwwwWwwW",
  "WwwwwWwWwwwwWwwW",
  "wwwwwwwwwwwwwwww",
  "wWwWwwwwwwWwWwww",
  "wWwWwwwwwwWwWwww",
  "wwwwwwwwwwwwwwww",
  "WwwwwwwWwWwwwwwW",
  "WwwwwwwWwWwwwwwW",
  "wwwwwwwwwwwwwwww",
  "wWwwwWwWwwwwwwww",
  "wWwwwWwWwwwwwwww",
  "wwwwwwwwwwwwwwww",
  "WwwWwWwwwwWwwWww",
];

const grass = [
  "GggGgggGggGgggGg",
  "gGgggGgGggggGgGg",
  "ggDgggggDgggggDg",
  "gGgGggGgGggGgGgg",
  "GggggGggggGggggG",
  "ggggDggggggDgggg",
  "gGggGgGgggGgGggg",
  "GgGgggGggGgggGgG",
  "ggggggDgggggggDg",
  "GggGgggGggGgggGg",
  "gGgGggGgGggGgGgg",
  "gggDgggggDgggggg",
  "GgGgggGgGgggGgGg",
  "gGggGgggGgggGggG",
  "gggggDgggggDgggg",
  "GggGgGgggGgGgggG",
];

const mud = [
  "dddddddddddddddd",
  "dddDddddddDddddd",
  "dddddddddddddddd",
  "ddddddDddddddddd",
  "dDddddddddddDddd",
  "dddddddddddddddd",
  "ddddDddddddDdddd",
  "dddddddddddddddd",
  "ddDdddddDddddddd",
  "dddddddddddddddd",
  "dddddddDddddDddd",
  "Dddddddddddddddd",
  "ddddddddDddddddd",
  "ddddDdddddddddDd",
  "dddddddddddddddd",
  "ddDddddddDdddddd",
];

const stone = [
  "ssssmsssssmsssss",
  "ssssmsssssmsssss",
  "ssssmsssssmsssss",
  "mmmmmmmmmmmmmmmm",
  "msssssmsssssmsss",
  "msssssmsssssmsss",
  "mSSSsmSSSssmSSSs",
  "mmmmmmmmmmmmmmmm",
  "ssssmsssssmsssss",
  "ssssmsssssmsssss",
  "ssssmsssssmsssss",
  "mmmmmmmmmmmmmmmm",
  "msssssmsssssmsss",
  "mSSSsmsssssmSSSs",
  "msssssmsssssmsss",
  "mmmmmmmmmmmmmmmm",
];

const hedge = [
  "GGGGgGGGgGGGgGGG",
  "GgGGGgGggGGGgGGg",
  "GGgGGGGGgGGGGGgG",
  "gGGGgGGGgGGGgGGG",
  "GGGgGGGGgGGgGGGg",
  "GgGGgGGGgGGGgGGg",
  "GGGGgGGGGGgGGGGG",
  "gGGgGGGgGGgGGGgG",
  "GGGgGGgGGGgGGGgG",
  "GgGGGGGgGGGgGGGg",
  "GGgGGgGGgGGgGGgG",
  "gGGGgGGGgGGGgGGg",
  "GGGgGGGgGGGgGGGg",
  "GgGGgGGgGGgGGgGG",
  "GGGGgGGGgGGGgGGG",
  "gGGgGGGgGGgGGGgG",
];

const water = [
  "uuuUuuuuuuUuuuuu",
  "uuuuuuuuuuuuuuuu",
  "uUuuuuuUuuuuuUuu",
  "uuuuuuuuuuuuuuuu",
  "uuuuUuuuuuuUuuuu",
  "UuuuuuuUuuuuuuUu",
  "uuuuuuuuuuuuuuuu",
  "uuuUuuuuuuUuuuuu",
  "uuuuuuuuuuuuuuuu",
  "uUuuuuuUuuuuuUuu",
  "uuuuuuuuuuuuuuuu",
  "uuuuUuuuuuuUuuuu",
  "uuuuuuuuuuuuuuuu",
  "UuuuuuUuuuuuuUuu",
  "uuuuuuuuuuuuuuuu",
  "uuuUuuuuuUuuuuuu",
];

const metal = [
  "HHHHHHHHHHHHHHHH",
  "HhhhhhhhhhhhhhhH",
  "HhhhhhhhhhhhhhhH",
  "HHHHHHHHHHHHHHHH",
  "HhhhhhhhhhhhhhhH",
  "HhhHhhhhhhHhhhhH",
  "HhhhhhhhhhhhhhhH",
  "HHHHHHHHHHHHHHHH",
  "HhhhhhhhhhhhhhhH",
  "HhhhhhhHhhhhhhhH",
  "HhhhhhhhhhhhhhhH",
  "HHHHHHHHHHHHHHHH",
  "HhhhhhhhhhhhhhhH",
  "HhhHhhhhhhhhHhhH",
  "HhhhhhhhhhhhhhhH",
  "HHHHHHHHHHHHHHHH",
];

const olive = [
  "oooooooooooooooo",
  "ooOooooooooOoooo",
  "oooooooooooooooo",
  "oooooooooooooooo",
  "oOooooooooooOooo",
  "oooooooooooooooo",
  "ooooOooooooooooo",
  "oooooooooooooooo",
  "oooooooooooooooo",
  "ooOooooooooOoooo",
  "oooooooooooooooo",
  "ooooooooOooooooo",
  "oooooooooooooooo",
  "oOooooooooooOooo",
  "oooooooooooooooo",
  "oooooooooooooooo",
];

const field = [
  "ffffffffffffffff",
  "fffFffffffffFfff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fFffffffffffFfff",
  "ffffffffffffffff",
  "ffffffFfffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffFffffffffFfff",
  "ffffffffffffffff",
  "ffffffffFfffffff",
  "ffffffffffffffff",
  "fFffffffffffFfff",
  "ffffffffffffffff",
  "ffffffffffffffff",
];

const skin = [
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaAaaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaAaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaAaaaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaAaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaAaaaaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaAaaaaa",
  "aaaaaaaaaaaaaaaa",
];

const sky = [
  "nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn",
  "nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn",
  "nnnnnennnnnnnnnnnnnnennnnnnnnnnn",
  "eeeenennneeeennnnnnneneeeennnnnn",
  "eeeeeeeeeeeeennnnnneeeeeeeennnnn",
  "nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn",
  "nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn",
  "nnnnnnnnneeeeeennnnnnnnnnnnnnnnn",
  "nnnnnnneeeeeeeeeennnnnnnnnnnnnnn",
  "nnnnnnnnneeeeeeennnnnnnnnnnnnnnn",
  "nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn",
  "uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu",
  "UUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUU",
  "DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD",
  "dddddddddddddddddddddddddddddddd",
  "gggggggggggggggggggggggggggggggg",
];

const smoke = [
  "..kkkk..",
  ".kkkkk k",
  "kkkkkkk.",
  "kkkkkkkk",
  ".kkkkk k",
  "k kkkk..",
  ".kkkk...",
  "..kk....",
];

function texSmoke() {
  const rows = smoke;
  const h = 8;
  const w = 8;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      const i = (y * w + x) * 4;
      if (ch === ".") {
        data[i + 3] = 0;
      } else {
        data[i] = 186;
        data[i + 1] = 176;
        data[i + 2] = 150;
        data[i + 3] = ch === "k" ? 180 : 90;
      }
    }
  }
  const tex = new THREE.DataTexture(data, w, h);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeTextures() {
  return {
    brick: texFromRows(brick),
    tile: texFromRows(tile),
    plaster: texFromRows(plaster),
    wood: texFromRows(wood),
    grass: texFromRows(grass),
    mud: texFromRows(mud),
    stone: texFromRows(stone),
    hedge: texFromRows(hedge),
    water: texFromRows(water),
    metal: texFromRows(metal),
    olive: texFromRows(olive),
    field: texFromRows(field),
    skin: texFromRows(skin),
    sky: texFromRows(sky),
    smoke: texSmoke(),
    blood: texFromRows([
      "bbbbbbbbbbbbbbbb",
      "bbbbrbbbbbbbbbbb",
      "bbbbbbbbbbbbbbbb",
      "bbbbbbbbbbrbbbbb",
      "bbbbbbbbbbbbbbbb",
      "bbrbbbbbbbbbbbbb",
      "bbbbbbbbbbbbbbbb",
      "bbbbbbbbbbbbbrbb",
      "bbbbbbbbbbbbbbbb",
      "bbbbbbrbbbbbbbbb",
      "bbbbbbbbbbbbbbbb",
      "bbbbbbbbbbbbbbbb",
      "bbbrbbbbbbbbbbbb",
      "bbbbbbbbbbbbbbbb",
      "bbbbbbbbbbbrbbbb",
      "bbbbbbbbbbbbbbbb",
    ]),
  };
}

export const FOG = [186, 176, 150];
