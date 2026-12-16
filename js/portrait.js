import { normalizePlate } from "./soldier.js";

const INK = "#1a1612";
const PAPER = "#f3ead7";
const BLOOD = "#8c2f2a";

const FACE = [
  "M108 54 C144 57 158 90 152 122 C147 152 132 172 114 178 C90 182 70 160 66 126 C62 90 76 52 108 54 Z",
  "M110 66 C154 68 170 100 164 128 C156 160 138 174 110 176 C78 174 56 154 54 122 C52 88 70 62 110 66 Z",
  "M112 62 C148 66 162 88 158 116 L154 148 C148 170 128 178 110 176 C86 178 68 166 64 144 L60 112 C62 84 80 60 112 62 Z",
  "M112 48 C138 52 148 82 144 114 C140 144 126 168 114 180 C98 172 82 152 78 118 C74 84 88 48 112 48 Z",
];

const FACE_RIM = [
  "M100 46 C150 48 170 86 164 126 C158 162 136 186 112 192 C84 196 58 168 56 126 C52 80 68 42 100 46 Z",
  "M104 56 C162 58 182 98 174 132 C164 170 140 188 108 190 C70 188 42 160 44 120 C46 78 62 50 104 56 Z",
  "M104 50 C156 54 176 82 170 118 L166 156 C158 184 128 194 108 190 C76 194 52 176 50 148 L46 108 C48 72 70 46 104 50 Z",
  "M106 38 C146 40 160 74 156 112 C150 150 132 180 112 194 C92 184 70 160 66 118 C62 74 80 36 106 38 Z",
];

function eye(x, y, kind) {
  const lid = `<path d="M${x + 2} ${y + 7} C${x + 10} ${y + 11},${x + 20} ${y + 10},${x + 27} ${y + 6}" stroke="${INK}" stroke-width="1.5" fill="none"/>`;
  if (kind === 1) {
    return `<path fill="${INK}" d="M${x} ${y + 2} C${x + 6} ${y - 6},${x + 22} ${y - 5},${x + 28} ${y + 3} C${x + 20} ${y + 8},${x + 8} ${y + 7},${x} ${y + 2} Z"/>
      <circle cx="${x + 15}" cy="${y + 2}" r="2.3" fill="${PAPER}"/>${lid}`;
  }
  if (kind === 2) {
    return `<path fill="${INK}" d="M${x + 2} ${y} C${x + 8} ${y - 8},${x + 22} ${y - 7},${x + 26} ${y + 1} C${x + 18} ${y + 6},${x + 8} ${y + 5},${x + 2} ${y} Z"/>
      <circle cx="${x + 14}" cy="${y + 1}" r="3.1" fill="${PAPER}"/>
      <circle cx="${x + 15}" cy="${y + 1}" r="1.2" fill="${INK}"/>${lid}`;
  }
  if (kind === 3) {
    return `<path fill="${INK}" d="M${x} ${y + 1} C${x + 8} ${y - 3},${x + 24} ${y - 2},${x + 30} ${y + 2} C${x + 22} ${y + 6},${x + 8} ${y + 7},${x} ${y + 1} Z"/>
      <path fill="${PAPER}" d="M${x + 8} ${y + 1} h12 v2.2 h-12 Z"/>${lid}`;
  }
  return `<path fill="${INK}" d="M${x + 1} ${y + 2} C${x + 8} ${y - 2},${x + 20} ${y - 1},${x + 26} ${y + 3} C${x + 18} ${y + 6},${x + 8} ${y + 6},${x + 1} ${y + 2} Z"/>
    <path fill="${PAPER}" d="M${x + 10} ${y + 2} h6 v1.6 h-6 Z"/>${lid}`;
}

function brow(x, y, kind) {
  if (kind === 1) {
    return `<path fill="${INK}" d="M${x} ${y + 4} C${x + 10} ${y - 6},${x + 24} ${y - 4},${x + 30} ${y + 2} C${x + 20} ${y + 1},${x + 10} ${y + 2},${x} ${y + 4} Z"/>`;
  }
  if (kind === 2) {
    return `<path fill="${INK}" d="M${x - 1} ${y + 2} C${x + 8} ${y - 2},${x + 22} ${y - 1},${x + 32} ${y + 3} L${x + 30} ${y + 8} C${x + 18} ${y + 4},${x + 6} ${y + 6},${x - 1} ${y + 2} Z"/>`;
  }
  if (kind === 3) {
    return `<path fill="${INK}" d="M${x} ${y + 3} L${x + 12} ${y - 1} L${x + 14} ${y + 3} L${x + 28} ${y} L${x + 27} ${y + 5} L${x + 13} ${y + 6} L${x + 11} ${y + 3} Z"/>`;
  }
  return `<path fill="${INK}" d="M${x} ${y + 3} C${x + 12} ${y - 1},${x + 24} ${y},${x + 30} ${y + 4} C${x + 20} ${y + 5},${x + 8} ${y + 6},${x} ${y + 3} Z"/>`;
}

function nose(kind, y) {
  if (kind === 1) {
    return `<path fill="${INK}" d="M104 ${y} C100 ${y + 16},94 ${y + 30},86 ${y + 38} C96 ${y + 44},114 ${y + 44},126 ${y + 36} C116 ${y + 32},112 ${y + 18},114 ${y + 4} C110 ${y + 8},106 ${y + 6},104 ${y} Z"/>
      <path fill="${PAPER}" d="M96 ${y + 34} c4 3 8 2 10-1 c-4 1-8 0-10 1 Z"/>`;
  }
  if (kind === 2) {
    return `<path fill="${INK}" d="M100 ${y + 2} C98 ${y + 18},92 ${y + 28},84 ${y + 34} C98 ${y + 44},128 ${y + 42},132 ${y + 32} C120 ${y + 30},116 ${y + 16},114 ${y + 2} C108 ${y + 10},102 ${y + 8},100 ${y + 2} Z"/>`;
  }
  if (kind === 3) {
    return `<path fill="${INK}" d="M106 ${y} L102 ${y + 28} L92 ${y + 36} L100 ${y + 40} L118 ${y + 34} L112 ${y + 22} L116 ${y + 2} Z"/>
      <path fill="${PAPER}" d="M100 ${y + 30} l8 4 l-2 3 l-8-3 Z"/>`;
  }
  return `<path fill="${INK}" d="M106 ${y + 2} C104 ${y + 16},100 ${y + 28},94 ${y + 36} C104 ${y + 40},120 ${y + 38},122 ${y + 32} C114 ${y + 30},112 ${y + 16},114 ${y + 4} Z"/>`;
}

function mouth(kind, y) {
  if (kind === 1) {
    return `<path fill="${INK}" d="M88 ${y} C102 ${y + 8},124 ${y + 7},136 ${y - 1} C122 ${y + 4},102 ${y + 4},88 ${y} Z"/>`;
  }
  if (kind === 2) {
    return `<path fill="${INK}" d="M92 ${y + 2} C104 ${y - 2},122 ${y - 1},132 ${y + 3} C120 ${y + 6},104 ${y + 5},92 ${y + 2} Z"/>`;
  }
  if (kind === 3) {
    return `<path fill="${INK}" d="M90 ${y} L128 ${y + 2} L126 ${y + 6} L96 ${y + 7} L108 ${y + 4} Z"/>`;
  }
  return `<path fill="${INK}" d="M94 ${y + 1} C106 ${y + 6},122 ${y + 5},130 ${y} C120 ${y + 4},106 ${y + 4},94 ${y + 1} Z"/>`;
}

function facialHair(p, y, uid, beardOnly = false) {
  if (p.hair === 0) return "";
  if (beardOnly) {
    if (p.hair < 3) return "";
    const beard = p.hair === 3
      ? `M98 ${y + 16} C102 ${y + 36},110 ${y + 46},118 ${y + 34} C126 ${y + 22},122 ${y + 12},112 ${y + 18} C106 ${y + 14},100 ${y + 14},98 ${y + 16} Z`
      : `M76 ${y + 8} C82 ${y + 34},94 ${y + 58},112 ${y + 66} C132 ${y + 58},146 ${y + 32},152 ${y + 6} C134 ${y + 20},112 ${y + 28},94 ${y + 18} C86 ${y + 22},80 ${y + 14},76 ${y + 8} Z`;
    const cut = p.hair === 4
      ? `<path d="M90 ${y + 22} l10 18 M108 ${y + 16} l2 24 M126 ${y + 20} l-8 16" stroke="${PAPER}" stroke-width="1.7" fill="none"/>`
      : "";
    return `<path fill="${INK}" d="${beard}"/>${cut}`;
  }
  if (p.hair === 1) {
    const dots = [
      [78, 18], [92, 24], [108, 28], [124, 24], [138, 16],
      [84, 34], [100, 40], [118, 38], [132, 30],
      [96, 12], [116, 14],
    ];
    return dots.map(([dx, dy]) => `<rect x="${70 + dx}" y="${y + dy}" width="2.2" height="2.2" fill="${INK}"/>`).join("");
  }
  return `<path fill="${INK}" d="M86 ${y + 2} C100 ${y + 12},124 ${y + 11},140 ${y + 1} C128 ${y + 8},104 ${y + 9},86 ${y + 2} Z"/>`;
}

function scar(p, y) {
  if (p.scar === 1) return `<path d="M78 ${y - 16} L98 ${y - 2}" stroke="${INK}" stroke-width="2.4" fill="none"/>`;
  if (p.scar === 2) return `<path d="M136 ${y + 6} C144 ${y + 16},146 ${y + 28},140 ${y + 36}" stroke="${INK}" stroke-width="2.2" fill="none"/>`;
  if (p.scar === 3) return `<path d="M98 ${y + 30} L120 ${y + 26}" stroke="${INK}" stroke-width="2.4" fill="none"/>`;
  return "";
}

function gouges(y, uid) {
  const lines = [6, 14, 22, 31, 40].map((dy, i) => {
    const yy = y + dy;
    const bend = i % 2 ? 4 : -3;
    return `M136 ${yy} C148 ${yy + bend},158 ${yy - bend},170 ${yy + 1}`;
  }).join(" ");
  return `<g clip-path="url(#${uid}-face)"><path d="${lines}" stroke="${INK}" stroke-width="1.7" fill="none"/></g>`;
}

function cheekBlock(p, y, uid) {
  const blocks = [
    `<path fill="${INK}" d="M66 ${y + 2} C74 ${y + 24},92 ${y + 22},96 ${y + 4} C84 ${y + 12},72 ${y + 10},66 ${y + 2} Z"/>
      <path d="M74 ${y + 8} C84 ${y + 16},92 ${y + 12},94 ${y + 6}" stroke="${PAPER}" stroke-width="1.6" fill="none"/>`,
    `<path fill="${INK}" d="M148 ${y} C158 ${y + 18},172 ${y + 16},174 ${y + 2} C164 ${y + 10},154 ${y + 8},148 ${y} Z"/>
      <path d="M154 ${y + 6} l12 8 M160 ${y + 4} l4 12" stroke="${PAPER}" stroke-width="1.4"/>`,
    `<path fill="${INK}" d="M64 ${y + 8} L78 ${y + 6} L84 ${y + 22} L68 ${y + 26} Z"/>
      <path d="M70 ${y + 12} l10 6" stroke="${PAPER}" stroke-width="1.5"/>`,
    `<path fill="${INK}" d="M70 ${y + 10} C78 ${y + 28},96 ${y + 18},92 ${y + 6} Z"/>
      <path d="M150 ${y + 12} C158 ${y + 24},168 ${y + 16},164 ${y + 8}" stroke="${INK}" stroke-width="2.2" fill="none"/>`,
  ];
  const browLine = `<path d="M78 ${y - 26} C100 ${y - 34},132 ${y - 30},154 ${y - 22}" stroke="${INK}" stroke-width="1.5" fill="none"/>
    <path d="M84 ${y - 18} C108 ${y - 24},136 ${y - 20},150 ${y - 16}" stroke="${INK}" stroke-width="1.2" fill="none"/>`;
  const under = `<path d="M68 ${y + 8} C82 ${y + 16},98 ${y + 14},106 ${y + 6}" stroke="${INK}" stroke-width="1.5" fill="none"/>
    <path d="M122 ${y + 8} C136 ${y + 15},150 ${y + 12},158 ${y + 6}" stroke="${INK}" stroke-width="1.4" fill="none"/>
    <path d="M108 ${y + 38} L112 ${y + 48}" stroke="${INK}" stroke-width="1.6"/>`;
  return `<g clip-path="url(#${uid}-face)">${blocks[p.face] || blocks[0]}${browLine}${under}</g>`;
}

function jawLine(p, y) {
  const paths = [
    `M64 ${y + 28} C86 ${y + 62},140 ${y + 64},164 ${y + 26}`,
    `M58 ${y + 22} C84 ${y + 58},150 ${y + 60},176 ${y + 20}`,
    `M60 ${y + 30} L92 ${y + 58} L140 ${y + 56} L168 ${y + 28}`,
    `M66 ${y + 18} C90 ${y + 64},132 ${y + 70},160 ${y + 22}`,
  ];
  return `<path d="${paths[p.face]}" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="square"/>
    <path d="${paths[p.face]}" stroke="${BLOOD}" stroke-width="1.1" fill="none" transform="translate(1.6 -1.2)"/>`;
}

function helmet(p) {
  const german = p.side === "german";
  if (!german && p.helmet === 2) {
    return `<path fill="${INK}" d="M62 78 L154 58 L184 74 L168 92 L78 100 Z"/>
      <path fill="${PAPER}" d="M86 76 L146 64 L150 72 L92 82 Z"/>
      <path fill="${INK}" d="M150 66 L196 86 L182 98 L146 80 Z"/>`;
  }
  if (german && p.helmet === 2) {
    return `<path fill="${INK}" d="M58 86 C78 62,150 60,176 78 C158 96,74 100,58 86 Z"/>
      <path fill="${INK}" d="M154 74 L196 96 L180 108 L146 86 Z"/>
      <path fill="${PAPER}" d="M74 82 C104 72,146 74,166 84 C140 80,96 82,74 82 Z"/>`;
  }
  const skirt = `<path fill="${INK}" fill-rule="evenodd" d="M34 108 C48 84,76 76,112 78 C150 76,178 84,190 108 C174 136,156 140,144 112 C134 98,90 98,80 112 C66 140,48 136,34 108 Z M82 104 C96 94,132 94,144 104 C132 112,92 112,82 104 Z"/>`;
  if (german && p.helmet === 1) {
    return `<path fill="${INK}" fill-rule="evenodd" d="M78 86 C70 46,92 16,114 14 C146 16,166 46,156 86 C148 98,80 98,78 86 Z M94 44 C110 28,134 28,146 46 C128 38,106 40,94 44 Z"/>
      ${skirt}
      <path fill="${PAPER}" d="M86 28 C104 18,132 18,146 32 L140 48 C124 36,100 36,90 48 Z"/>
      <path d="M98 34 L120 52 M128 30 L108 58" stroke="${INK}" stroke-width="1.6" fill="none"/>`;
  }
  if (german) {
    return `<path fill="${INK}" fill-rule="evenodd" d="M76 88 C66 44,90 14,114 12 C146 14,168 44,158 88 C150 100,82 100,76 88 Z M92 42 C110 26,136 26,148 44 C130 34,104 36,92 42 Z"/>
      ${skirt}
      <path d="M64 108 h4 M158 106 h4" stroke="${PAPER}" stroke-width="2"/>`;
  }
  const net = p.helmet === 1
    ? `<path d="M84 34 L128 68 M94 30 L106 74 M122 32 L96 70 M108 28 L118 72" stroke="${PAPER}" stroke-width="1.7" fill="none"/>`
    : `<path d="M78 92 C100 100,132 100,150 90" stroke="${PAPER}" stroke-width="2.4" fill="none"/>
       <path d="M96 40 L104 78 M124 36 L112 76" stroke="${PAPER}" stroke-width="1.3" fill="none"/>`;
  const chip = `<path fill="${PAPER}" d="M34 78 L48 72 L42 88 Z"/>`;
  return `<path fill="${INK}" fill-rule="evenodd" d="M68 90 C62 48,82 18,112 14 C146 18,162 48,156 90 C148 98,76 98,68 90 Z M86 48 C104 30,132 28,142 50 C124 40,100 42,86 48 Z"/>
    <path fill="${INK}" d="M26 74 C48 90,78 96,112 94 C150 96,176 88,196 72 C158 86,62 88,26 74 Z"/>
    ${chip}
    ${net}`;
}

function jacket(p) {
  const german = p.side === "german";
  const left = german
    ? "M34 188 L24 266 L104 272 L108 176 L92 162 L70 170 L48 180 Z"
    : "M36 198 L22 268 L104 274 L108 214 L96 188 L70 180 L48 194 Z";
  const right = german
    ? "M116 174 L122 270 L202 264 L188 186 L156 164 L132 174 Z"
    : "M118 210 L122 272 L200 266 L186 192 L154 176 L128 190 Z";
  let extra = "";
  if (german) {
    extra += `<path fill="${PAPER}" d="M86 198 h16 v18 h-16 Z"/>
      <path fill="${PAPER}" d="M128 196 h15 v16 h-15 Z"/>
      <path d="M88 204 h12 M130 202 h11" stroke="${INK}" stroke-width="1.3"/>
      <path fill="${PAPER}" d="M96 232 h30 v9 h-30 Z"/>
      <path fill="${INK}" d="M106 233 h10 v7 h-10 Z"/>
      <path d="M78 186 h18 M128 184 h16" stroke="${PAPER}" stroke-width="4"/>
      <path d="M70 214 C92 206,108 210,112 224" stroke="${PAPER}" stroke-width="1.6" fill="none"/>
      <path d="M132 210 C150 204,170 208,176 220" stroke="${PAPER}" stroke-width="1.6" fill="none"/>`;
  } else {
    extra += `<path fill="${PAPER}" d="M102 196 L112 220 L122 196 L116 192 L112 206 L108 192 Z"/>
      <path fill="${PAPER}" d="M58 218 h24 v16 h-24 Z"/>
      <path fill="${PAPER}" d="M142 220 h22 v14 h-22 Z"/>
      <path d="M60 224 h20 M144 226 h16" stroke="${INK}" stroke-width="1.4"/>
      <path d="M112 228 h3 v4 h-3 Z M112 244 h3 v4 h-3 Z" fill="${PAPER}"/>
      <path d="M36 252 h30 M158 250 h28" stroke="${PAPER}" stroke-width="3.2"/>
      <path d="M48 206 C72 196,92 202,108 220" stroke="${PAPER}" stroke-width="1.8" fill="none"/>
      <path d="M120 218 C136 198,158 192,184 204" stroke="${PAPER}" stroke-width="1.8" fill="none"/>`;
  }
  if (p.cloth === 1) {
    extra += `<rect x="58" y="214" width="28" height="22" fill="${PAPER}"/><rect x="136" y="218" width="30" height="20" fill="${PAPER}"/>
      <path d="M58 214 H86 M136 218 H166" stroke="${INK}" stroke-width="2"/>`;
  } else if (p.cloth === 2) {
    extra += `<path d="M48 186 H100 M124 184 H176" stroke="${PAPER}" stroke-width="7"/>
      <path d="M48 186 H100 M124 184 H176" stroke="${INK}" stroke-width="1.4"/>`;
  } else if (p.cloth === 3) {
    extra += `<path fill="${BLOOD}" d="M138 206 l26 4 l-4 22 l-24 -2 Z"/>
      <path d="M142 214 l16 2 M140 222 l18 2" stroke="${INK}" stroke-width="1.3"/>
      <path d="M70 230 l18 16" stroke="${PAPER}" stroke-width="3"/>`;
  }
  return `<path fill="${INK}" d="${left}"/><path fill="${INK}" d="${right}"/>${extra}`;
}

function scarf(p) {
  if (p.scarf === 0) return "";
  const fill = p.scarf === 1 ? BLOOD : p.scarf === 2 ? INK : PAPER;
  let band = `<path fill="${fill}" d="M62 166 C80 150,146 148,170 168 C152 188,78 190,62 166 Z"/>`;
  if (p.scarf === 2) band += `<path d="M70 170 C100 160,140 162,164 174" stroke="${PAPER}" stroke-width="2" fill="none"/>`;
  if (p.scarf === 3) {
    band += `<path fill="${INK}" d="M74 162 C102 154,140 156,160 170 L152 178 C128 166,96 166,78 176 Z"/>`;
  }
  band += `<path d="M72 174 C104 164,138 166,162 176" stroke="${INK}" stroke-width="1.6" fill="none"/>`;
  return band;
}

function ears() {
  return `<path fill="${PAPER}" stroke="${INK}" stroke-width="3" d="M58 112 C46 116,44 140,58 146 C62 132,62 120,58 112 Z"/>
    <path d="M54 122 C58 128,58 136,52 142" stroke="${INK}" stroke-width="1.4" fill="none"/>
    <path fill="${PAPER}" stroke="${INK}" stroke-width="3" d="M166 110 C180 114,182 138,166 146 C162 130,162 118,166 110 Z"/>
    <path d="M170 120 C166 128,168 136,174 142" stroke="${INK}" stroke-width="1.4" fill="none"/>`;
}

function toolMarks(p) {
  const a = 14 + p.face * 4;
  const b = 188 - p.nose * 6;
  return `<path d="M${a} 28 l8 2 M${a + 2} 36 l5 -1 M${b} 26 l10 -3 M16 ${96 + p.scar * 8} l5 7 M198 ${120 + p.brows * 4} l-6 3" stroke="${INK}" stroke-width="1.15" fill="none"/>`;
}

export function portraitSvg(plate, uid = "fig") {
  const p = normalizePlate(plate);
  const yFace = [0, 8, 4, -4][p.face];
  const eyeY = 112 + yFace;
  const quirk = p.quirk === 1
    ? `<circle cx="92" cy="${eyeY + 22}" r="2.1" fill="${INK}"/>`
    : p.quirk === 2
      ? `<path d="M96 ${eyeY - 28} l18 4" stroke="${INK}" stroke-width="2" fill="none"/>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 280" role="img" aria-label="${p.side} soldier plate">
    <path fill="${INK}" d="${FACE_RIM[p.face]}"/>
    ${jacket(p)}
    ${scarf(p)}
    <path fill="${PAPER}" d="M96 156 C104 168,122 170,130 156 L126 188 L98 190 Z"/>
    ${ears()}
    <clipPath id="${uid}-face"><path d="${FACE[p.face]}"/></clipPath>
    <path fill="${PAPER}" d="${FACE[p.face]}"/>
    ${gouges(eyeY, uid)}
    ${cheekBlock(p, eyeY, uid)}
    ${jawLine(p, eyeY)}
    ${brow(64, eyeY - 16, p.brows)}
    ${brow(124, eyeY - 15, p.brows)}
    ${eye(66, eyeY, p.eyes)}
    ${eye(122, eyeY + (p.eyes === 3 ? 2 : 0), p.eyes)}
    ${nose(p.nose, eyeY + 6)}
    ${mouth(p.face, eyeY + 52)}
    ${facialHair(p, eyeY + 48, uid)}
    ${scar(p, eyeY)}
    ${quirk}
    ${helmet(p)}
    ${toolMarks(p)}
    ${facialHair(p, eyeY + 48, uid, true)}
    ${p.hair >= 3 ? mouth(p.face, eyeY + 52) : ""}
  </svg>`;
}

export function rifleSvg(plate) {
  const p = normalizePlate(plate);
  const wrap = p.wrap;
  let band = "";
  if (wrap === 1) band = `<path fill="${BLOOD}" d="M262 40 h58 l2 16 h-62 Z"/>`;
  else if (wrap === 2) band = `<path fill="${INK}" d="M258 41 h70 l1 14 h-72 Z"/><path d="M258 44 h70 M258 52 h70" stroke="${PAPER}" stroke-width="1"/>`;
  else if (wrap === 3) {
    band = `<path fill="${PAPER}" stroke="${INK}" stroke-width="2" d="M250 38 h84 v20 h-86 Z"/>
      <path d="M268 38 v20 M292 38 v20 M316 38 v20" stroke="${INK}" stroke-width="3"/>`;
  } else {
    band = `<path d="M270 46 h40 M274 50 h28" stroke="${INK}" stroke-width="1.4"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 92" role="img" aria-label="Rifle wrap">
    <path fill="${PAPER}" stroke="${INK}" stroke-width="3" stroke-linejoin="miter" d="M16 58 L34 70 L154 66 L170 52 L248 50 L246 40 L164 42 L146 30 L38 36 L16 50 Z"/>
    <path fill="${INK}" d="M236 44 L462 40 L462 50 L244 54 Z"/>
    <path fill="${INK}" d="M168 36 c8 -10 18 -8 20 2 c-8 2 -16 4 -20 -2 Z"/>
    <path d="M40 48 h90 M48 54 h70" stroke="${INK}" stroke-width="1.5"/>
    ${band}
    <path fill="${INK}" d="M430 36 h18 v18 h-18 Z"/>
  </svg>`;
}
