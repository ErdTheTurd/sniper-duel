import { normalizePlate } from "./soldier.js";

const INK = "#1a1612";
const PAPER = "#f3ead7";
const BLOOD = "#8c2f2a";

const BROW = [
  `<path fill="${INK}" d="M68 96 L108 86 L104 100 L70 106 Z"/>
   <path fill="${INK}" d="M118 88 L158 96 L150 108 L116 102 Z"/>`,
  `<path fill="${INK}" d="M64 92 L112 78 L108 96 L66 102 Z"/>
   <path fill="${INK}" d="M116 80 L166 94 L154 108 L114 98 Z"/>`,
  `<path fill="${INK}" d="M66 100 L114 92 L110 112 L64 114 Z"/>
   <path fill="${INK}" d="M118 94 L162 102 L154 118 L116 112 Z"/>`,
  `<path fill="${INK}" d="M70 94 L100 88 L96 102 L72 104 Z"/>
   <path fill="${INK}" d="M108 90 L128 100 L120 108 L100 98 Z"/>
   <path fill="${INK}" d="M132 92 L160 98 L152 110 L128 104 Z"/>`,
];

const EYE = [
  `<path fill="${PAPER}" d="M74 112 L102 106 L98 120 L72 122 Z"/>
   <path fill="${INK}" d="M82 112 L94 110 L92 118 L80 118 Z"/>
   <path fill="${PAPER}" d="M124 108 L154 114 L148 126 L122 122 Z"/>
   <path fill="${INK}" d="M132 114 L146 116 L142 122 L130 120 Z"/>`,
  `<path fill="${PAPER}" d="M70 110 L108 100 L104 122 L68 124 Z"/>
   <path fill="${INK}" d="M82 110 L98 106 L96 118 L78 118 Z"/>
   <path fill="${PAPER}" d="M120 104 L160 112 L152 128 L118 122 Z"/>
   <path fill="${INK}" d="M132 112 L148 114 L144 124 L128 120 Z"/>`,
  `<path fill="${PAPER}" d="M72 108 L104 104 L106 122 L74 124 Z"/>
   <path fill="${INK}" d="M84 110 L96 110 L96 118 L84 118 Z"/>
   <path fill="${PAPER}" d="M122 106 L156 108 L154 124 L122 122 Z"/>
   <path fill="${INK}" d="M134 110 L146 110 L146 118 L134 118 Z"/>`,
  `<path fill="${PAPER}" d="M72 114 L104 112 L100 126 L70 124 Z"/>
   <path fill="${INK}" d="M80 116 L96 118 L92 124 L78 122 Z"/>
   <path fill="${PAPER}" d="M122 112 L156 118 L148 130 L120 124 Z"/>
   <path fill="${INK}" d="M130 118 L148 120 L142 126 L128 124 Z"/>`,
];

const NOSE = [
  `<path fill="${INK}" d="M104 112 L118 116 L112 156 L96 162 L88 148 L100 128 Z"/>
   <path fill="${PAPER}" d="M96 128 L108 124 L106 146 L94 148 Z"/>
   <path fill="${PAPER}" d="M90 152 L108 156 L102 164 L88 160 Z"/>`,
  `<path fill="${INK}" d="M108 110 L122 118 L100 158 L84 168 L74 150 L96 124 Z"/>
   <path fill="${PAPER}" d="M92 130 L106 122 L100 150 L86 146 Z"/>
   <path fill="${PAPER}" d="M80 154 L102 160 L94 170 L76 164 Z"/>`,
  `<path fill="${INK}" d="M98 114 L128 118 L124 150 L100 166 L86 154 L92 130 Z"/>
   <path fill="${PAPER}" d="M96 128 L118 126 L114 146 L94 144 Z"/>
   <path fill="${PAPER}" d="M90 152 L122 156 L114 166 L88 162 Z"/>`,
  `<path fill="${INK}" d="M106 112 L116 118 L122 140 L104 158 L92 148 L98 124 Z"/>
   <path fill="${INK}" d="M112 146 L128 154 L116 162 L104 154 Z"/>
   <path fill="${PAPER}" d="M98 126 L110 122 L108 142 L96 140 Z"/>`,
];

const MOUTH = [
  `<path fill="${INK}" d="M88 168 L128 162 L132 172 L96 176 Z"/>
   <path fill="${PAPER}" d="M96 168 L120 166 L118 172 L98 174 Z"/>`,
  `<path fill="${INK}" d="M90 164 L130 168 L124 176 L92 172 Z"/>
   <path fill="${PAPER}" d="M100 168 L122 170 L116 174 L102 172 Z"/>`,
  `<path fill="${INK}" d="M86 166 L132 160 L136 170 L92 176 Z"/>
   <path fill="${PAPER}" d="M98 166 L124 164 L126 170 L100 172 Z"/>`,
  `<path fill="${INK}" d="M92 170 L126 166 L122 178 L90 176 Z"/>
   <path fill="${PAPER}" d="M100 170 L118 168 L116 174 L102 174 Z"/>`,
];

function hair(p) {
  if (p.hair === 0) return "";
  if (p.hair === 1) {
    return `<path fill="${INK}" d="M78 156 L86 160 L84 166 L76 164 Z"/>
      <path fill="${INK}" d="M96 162 L104 160 L106 168 L96 168 Z"/>
      <path fill="${INK}" d="M116 158 L126 162 L122 170 L114 166 Z"/>
      <path fill="${INK}" d="M136 154 L146 158 L142 166 L134 162 Z"/>
      <path fill="${INK}" d="M88 148 L94 146 L96 152 L88 154 Z"/>`;
  }
  if (p.hair === 2) {
    return `<path fill="${INK}" d="M86 160 L132 154 L140 168 L96 176 L84 170 Z"/>
      <path fill="${PAPER}" d="M98 162 L122 160 L120 168 L100 170 Z"/>
      <path fill="${PAPER}" d="M108 166 L128 164 L124 172 L110 172 Z"/>`;
  }
  if (p.hair === 3) {
    return `<path fill="${INK}" d="M96 164 L118 160 L124 196 L108 208 L94 190 Z"/>
      <path fill="${PAPER}" d="M102 176 L114 174 L112 190 L102 188 Z"/>
      <path fill="${PAPER}" d="M106 188 L116 192 L110 202 L102 196 Z"/>`;
  }
  return `<path fill="${INK}" d="M72 152 C90 146, 112 150, 132 146 C150 156, 156 176, 140 200 C124 216, 100 210, 84 192 C70 176, 66 160, 72 152 Z"/>
    <path fill="${PAPER}" d="M88 164 C100 170, 108 166, 104 180 C96 176, 88 172, 86 166 Z"/>
    <path fill="${PAPER}" d="M112 172 C124 178, 132 174, 126 190 C116 186, 110 180, 110 174 Z"/>
    <path fill="${PAPER}" d="M108 196 C118 204, 124 200, 116 210 C108 206, 104 200, 106 196 Z"/>`;
}

function scar(p) {
  if (p.scar === 1) {
    return `<path fill="${PAPER}" d="M76 96 L98 108 L94 114 L72 104 Z"/>
      <path fill="${INK}" d="M80 102 L94 110 L90 114 L78 106 Z"/>`;
  }
  if (p.scar === 2) {
    return `<path fill="${PAPER}" d="M132 132 L156 150 L150 158 L128 140 Z"/>
      <path fill="${INK}" d="M136 138 L150 152 L146 156 L134 142 Z"/>`;
  }
  if (p.scar === 3) {
    return `<path fill="${PAPER}" d="M96 146 L124 140 L128 148 L100 154 Z"/>
      <path fill="${INK}" d="M102 146 L120 142 L118 148 L104 150 Z"/>`;
  }
  return "";
}

function helmet(p) {
  const german = p.side === "german";
  if (!german && p.helmet === 2) {
    return `<path fill="${INK}" d="M58 86 L150 62 L176 84 L160 108 L78 118 Z"/>
      <path fill="${PAPER}" d="M86 84 L140 72 L146 86 L94 96 Z"/>
      <path fill="${INK}" d="M146 70 L188 96 L170 112 L140 90 Z"/>
      <path fill="${PAPER}" d="M156 84 L176 98 L168 104 L152 92 Z"/>`;
  }
  if (german && p.helmet === 2) {
    return `<path fill="${INK}" d="M62 96 L96 70 L150 66 L176 92 L158 112 L78 116 Z"/>
      <path fill="${INK}" d="M150 78 L196 108 L176 122 L142 96 Z"/>
      <path fill="${PAPER}" d="M84 88 L140 78 L148 96 L90 102 Z"/>
      <path fill="${PAPER}" d="M100 92 L132 86 L128 96 L102 100 Z"/>`;
  }
  if (german && p.helmet === 1) {
    return `<path fill="${INK}" d="M78 92 L96 40 L132 28 L160 48 L156 96 L140 112 L86 110 Z"/>
      <path fill="${INK}" d="M46 108 L78 92 L92 124 L70 146 L40 128 Z"/>
      <path fill="${INK}" d="M150 96 L184 112 L176 142 L140 120 Z"/>
      <path fill="${PAPER}" d="M104 46 L136 40 L142 62 L108 66 Z"/>
      <path fill="${PAPER}" d="M112 58 L130 70 L118 78 L104 66 Z"/>
      <path fill="${PAPER}" d="M64 116 L84 108 L80 124 L62 122 Z"/>`;
  }
  if (german) {
    return `<path fill="${INK}" d="M80 94 L98 38 L134 26 L162 52 L156 98 L138 114 L88 112 Z"/>
      <path fill="${INK}" d="M42 112 L76 94 L90 128 L64 150 L36 130 Z"/>
      <path fill="${INK}" d="M148 98 L190 114 L180 146 L138 122 Z"/>
      <path fill="${PAPER}" d="M108 48 L138 42 L140 64 L110 68 Z"/>
      <path fill="${PAPER}" d="M116 62 L134 74 L122 82 L108 70 Z"/>
      <path fill="${PAPER}" d="M58 120 L78 112 L74 128 L56 126 Z"/>
      <path fill="${PAPER}" d="M156 116 L174 124 L166 136 L150 128 Z"/>`;
  }
  if (p.helmet === 1) {
    return `<path fill="${INK}" d="M70 100 L86 46 L124 30 L156 52 L160 100 L142 116 L82 116 Z"/>
      <path fill="${INK}" d="M36 92 L78 108 L92 124 L48 124 L28 108 Z"/>
      <path fill="${INK}" d="M150 96 L196 84 L188 112 L156 116 Z"/>
      <path fill="${PAPER}" d="M102 50 C118 42, 134 48, 138 62 C124 58, 110 60, 100 70 Z"/>
      <path fill="${PAPER}" d="M96 66 C112 74, 124 70, 128 82 C114 80, 102 76, 94 70 Z"/>
      <path fill="${PAPER}" d="M54 108 C66 100, 76 104, 78 114 C66 116, 56 114, 52 110 Z"/>`;
  }
  return `<path fill="${INK}" d="M72 102 L88 48 L126 32 L158 54 L162 102 L144 118 L84 118 Z"/>
    <path fill="${INK}" d="M34 96 L76 110 L90 126 L46 128 L26 110 Z"/>
    <path fill="${INK}" d="M148 100 L198 86 L190 116 L154 120 Z"/>
    <path fill="${PAPER}" d="M102 52 L136 46 L138 70 L104 74 Z"/>
    <path fill="${PAPER}" d="M110 68 L134 84 L120 94 L100 78 Z"/>
    <path fill="${PAPER}" d="M48 110 L76 104 L80 118 L50 120 Z"/>
    <path fill="${PAPER}" d="M158 104 L180 98 L176 112 L156 114 Z"/>`;
}

function jacket(p) {
  const german = p.side === "german";
  const body = german
    ? `<path fill="${INK}" d="M36 176 L24 268 L108 276 L112 168 L92 156 L64 166 Z"/>
       <path fill="${INK}" d="M116 164 L124 274 L204 266 L186 170 L156 152 L132 164 Z"/>
       <path fill="${PAPER}" d="M48 196 L78 188 L82 214 L50 218 Z"/>
       <path fill="${PAPER}" d="M56 224 L84 220 L80 242 L52 244 Z"/>
       <path fill="${PAPER}" d="M138 190 L168 186 L166 210 L136 212 Z"/>
       <path fill="${PAPER}" d="M146 220 L176 218 L172 240 L144 240 Z"/>
       <path fill="${PAPER}" d="M96 214 L124 210 L122 228 L94 230 Z"/>
       <path fill="${PAPER}" d="M86 168 L104 160 L108 176 L88 180 Z"/>
       <path fill="${PAPER}" d="M132 162 L152 156 L154 172 L134 176 Z"/>`
    : `<path fill="${INK}" d="M34 188 L20 270 L108 278 L112 198 L96 176 L62 180 Z"/>
       <path fill="${INK}" d="M118 196 L124 276 L206 268 L188 184 L156 168 L130 184 Z"/>
       <path fill="${PAPER}" d="M102 188 L118 214 L104 220 L92 196 Z"/>
       <path fill="${PAPER}" d="M52 210 L84 204 L86 230 L50 234 Z"/>
       <path fill="${PAPER}" d="M140 214 L174 208 L176 232 L138 236 Z"/>
       <path fill="${PAPER}" d="M60 242 L88 238 L84 258 L56 258 Z"/>
       <path fill="${PAPER}" d="M146 246 L176 242 L172 260 L144 262 Z"/>
       <path fill="${PAPER}" d="M108 236 L114 252 L106 254 L102 238 Z"/>`;
  let cloth = "";
  if (p.cloth === 1) {
    cloth = `<path fill="${PAPER}" d="M58 214 L90 210 L92 236 L56 240 Z"/>
      <path fill="${INK}" d="M64 220 L84 218 L82 228 L66 230 Z"/>
      <path fill="${PAPER}" d="M140 216 L174 212 L176 238 L138 242 Z"/>
      <path fill="${INK}" d="M148 222 L166 220 L164 230 L150 232 Z"/>`;
  } else if (p.cloth === 2) {
    cloth = `<path fill="${PAPER}" d="M44 186 L100 176 L104 192 L48 202 Z"/>
      <path fill="${PAPER}" d="M128 174 L188 184 L184 200 L124 192 Z"/>
      <path fill="${INK}" d="M56 184 L92 178 L90 186 L58 190 Z"/>`;
  } else if (p.cloth === 3) {
    cloth = `<path fill="${BLOOD}" transform="translate(3,-2)" d="M140 204 L172 198 L176 228 L142 232 Z"/>
      <path fill="${BLOOD}" d="M138 206 L168 200 L172 226 L140 230 Z"/>
      <path fill="${INK}" d="M146 210 L164 208 L162 220 L148 222 Z"/>
      <path fill="${PAPER}" d="M64 228 L92 236 L84 248 L60 240 Z"/>`;
  }
  return body + cloth;
}

function scarf(p) {
  if (p.scarf === 0) return "";
  if (p.scarf === 1) {
    return `<path fill="${BLOOD}" transform="translate(-4,3)" d="M58 156 L112 140 L168 154 L160 178 L70 184 Z"/>
      <path fill="${BLOOD}" d="M62 154 L114 142 L166 156 L156 176 L74 180 Z"/>
      <path fill="${INK}" d="M78 160 L108 152 L104 164 L80 168 Z"/>
      <path fill="${INK}" d="M120 154 L150 160 L142 172 L116 168 Z"/>`;
  }
  if (p.scarf === 2) {
    return `<path fill="${INK}" d="M60 156 L116 142 L170 158 L158 180 L72 184 Z"/>
      <path fill="${PAPER}" d="M76 162 L112 154 L108 166 L78 170 Z"/>
      <path fill="${PAPER}" d="M124 158 L154 164 L146 176 L118 170 Z"/>`;
  }
  return `<path fill="${PAPER}" d="M60 154 L116 140 L170 156 L158 180 L70 184 Z"/>
    <path fill="${INK}" d="M72 158 L108 150 L104 166 L74 170 Z"/>
    <path fill="${INK}" d="M122 154 L156 162 L148 176 L116 168 Z"/>
    <path fill="${BLOOD}" transform="translate(3,-2)" d="M128 160 L152 166 L146 176 L124 170 Z"/>`;
}

function ears() {
  return `<path fill="${INK}" d="M62 118 L48 124 L46 146 L60 152 L68 136 Z"/>
    <path fill="${PAPER}" d="M58 128 L50 134 L54 146 L62 140 Z"/>
    <path fill="${INK}" d="M160 116 L176 122 L178 146 L162 152 L154 134 Z"/>
    <path fill="${PAPER}" d="M166 128 L174 136 L168 146 L160 138 Z"/>`;
}

function quirk(p) {
  if (p.quirk === 1) return `<path fill="${INK}" d="M84 132 L90 130 L92 136 L84 138 Z"/>`;
  if (p.quirk === 2) return `<path fill="${PAPER}" d="M96 78 L118 74 L116 82 L94 84 Z"/>`;
  return "";
}

const FACE_OPEN = [
  "M78 108 C96 96, 140 94, 162 112 C170 132, 166 160, 150 178 C132 196, 100 200, 82 182 C66 164, 64 128, 78 108 Z",
  "M64 112 C88 92, 150 90, 176 116 C186 140, 178 168, 156 186 C124 204, 78 198, 58 170 C46 146, 48 122, 64 112 Z",
  "M76 104 C100 92, 146 94, 166 114 C174 136, 170 162, 152 176 C128 192, 92 190, 74 172 C62 154, 62 120, 76 104 Z",
  "M90 96 C110 84, 146 86, 158 108 C164 132, 156 164, 140 188 C120 206, 98 196, 88 172 C78 148, 76 112, 90 96 Z",
];

const SHADOW = [
  `<path fill="${INK}" d="M118 112 C140 108, 160 124, 156 156 C150 178, 132 190, 118 176 C124 156, 122 132, 118 112 Z"/>
   <path fill="${PAPER}" d="M128 124 C142 120, 150 132, 146 144 C138 136, 130 132, 126 140 Z"/>
   <path fill="${PAPER}" d="M124 148 C140 144, 150 156, 144 168 C134 160, 124 158, 122 166 Z"/>`,
  `<path fill="${INK}" d="M112 116 C142 108, 176 128, 170 162 C160 188, 132 198, 112 180 C122 158, 120 136, 112 116 Z"/>
   <path fill="${PAPER}" d="M124 130 C148 122, 162 138, 154 154 C142 144, 128 140, 122 150 Z"/>
   <path fill="${PAPER}" d="M120 158 C146 152, 162 168, 152 184 C138 174, 122 170, 118 180 Z"/>`,
  `<path fill="${INK}" d="M120 108 C146 104, 166 122, 162 152 C154 174, 136 184, 118 170 C126 150, 124 128, 120 108 Z"/>
   <path fill="${PAPER}" d="M130 122 C146 116, 156 130, 150 142 C140 134, 130 130, 128 140 Z"/>
   <path fill="${PAPER}" d="M126 146 C144 142, 154 154, 148 166 C136 158, 126 156, 124 164 Z"/>`,
  `<path fill="${INK}" d="M116 108 C138 100, 158 118, 152 150 C144 176, 128 194, 114 176 C120 154, 118 128, 116 108 Z"/>
   <path fill="${PAPER}" d="M124 120 C138 114, 148 128, 142 142 C132 132, 124 128, 122 138 Z"/>
   <path fill="${PAPER}" d="M120 148 C136 144, 146 158, 138 174 C128 164, 118 160, 118 170 Z"/>`,
];

export function portraitSvg(plate, uid = "fig") {
  const p = normalizePlate(plate);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 280" data-cut="${uid}" role="img" aria-label="${p.side} soldier plate">
    ${jacket(p)}
    ${scarf(p)}
    <path fill="${INK}" d="M96 168 C108 156, 128 158, 132 172 C128 198, 104 202, 96 180 Z"/>
    <path fill="${PAPER}" d="M106 174 C114 168, 122 172, 120 184 C112 182, 106 180, 106 174 Z"/>
    ${ears()}
    ${helmet(p)}
    <path fill="${PAPER}" d="${FACE_OPEN[p.face]}"/>
    ${SHADOW[p.face]}
    ${BROW[p.brows]}
    ${EYE[p.eyes]}
    ${NOSE[p.nose]}
    ${MOUTH[p.face]}
    ${hair(p)}
    ${scar(p)}
    ${quirk(p)}
    <path fill="${INK}" d="M16 248 L34 244 L30 254 L14 256 Z"/>
    <path fill="${INK}" d="M188 34 L206 30 L202 40 L186 42 Z"/>
  </svg>`;
}

export function rifleSvg(plate) {
  const p = normalizePlate(plate);
  const wrap = p.wrap;
  let band = "";
  if (wrap === 1) {
    band = `<path fill="${BLOOD}" transform="translate(-4,3)" d="M258 36 L330 32 L334 54 L262 58 Z"/>
      <path fill="${BLOOD}" d="M262 40 L324 36 L328 54 L266 58 Z"/>
      <path fill="${INK}" d="M280 44 L308 42 L306 50 L278 52 Z"/>`;
  } else if (wrap === 2) {
    band = `<path fill="${INK}" d="M256 40 L332 36 L334 56 L258 60 Z"/>
      <path fill="${PAPER}" d="M268 44 L300 42 L298 50 L270 52 Z"/>
      <path fill="${PAPER}" d="M308 42 L326 42 L324 52 L306 52 Z"/>`;
  } else if (wrap === 3) {
    band = `<path fill="${PAPER}" d="M250 36 L340 32 L344 58 L254 62 Z"/>
      <path fill="${INK}" d="M268 36 L278 36 L276 58 L266 58 Z"/>
      <path fill="${INK}" d="M296 34 L308 34 L306 58 L294 58 Z"/>
      <path fill="${INK}" d="M322 34 L334 34 L332 56 L320 58 Z"/>`;
  } else {
    band = `<path fill="${PAPER}" d="M274 44 L318 40 L314 52 L272 54 Z"/>
      <path fill="${INK}" d="M286 46 L304 44 L302 50 L284 52 Z"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 92" role="img" aria-label="Rifle wrap">
    <path fill="${INK}" d="M16 64 L40 48 L150 40 L176 56 L168 70 L48 78 L20 70 Z"/>
    <path fill="${PAPER}" d="M48 56 L120 50 L116 64 L46 70 Z"/>
    <path fill="${PAPER}" d="M64 60 L96 56 L92 66 L62 68 Z"/>
    <path fill="${INK}" d="M156 46 L176 28 L196 46 L176 52 Z"/>
    <path fill="${INK}" d="M168 48 L458 36 L462 56 L176 68 Z"/>
    <path fill="${PAPER}" d="M360 42 L420 38 L418 50 L358 52 Z"/>
    ${band}
    <path fill="${INK}" d="M430 30 L456 28 L458 52 L432 54 Z"/>
    <path fill="${PAPER}" d="M438 34 L450 34 L448 46 L436 46 Z"/>
  </svg>`;
}
