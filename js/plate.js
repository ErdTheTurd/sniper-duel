const INK = "#1a1612";
const PAPER = "#f3ead7";
const BLOOD = "#8c2f2a";

export function villagePlate() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 700" role="img" aria-label="Woodcut of Viremont">
    <circle cx="404" cy="96" r="50" fill="${BLOOD}"/>
    <circle cx="392" cy="108" r="40" fill="${PAPER}"/>
    <path d="M352 96 H392 M430 70 H468 M448 128 H486 M360 140 H392" stroke="${INK}" stroke-width="6"/>
    <path fill="${INK}" d="M0 250 C80 236,140 262,210 244 L230 268 C150 286,70 270,0 286 Z"/>
    <path fill="${INK}" fill-rule="evenodd" d="M78 168 L70 392 L168 400 L184 176 L136 142 Z M104 214 h28 v40 h-28 Z M108 270 h22 v36 h-22 Z M98 322 h44 v52 h-44 Z"/>
    <path fill="${INK}" d="M62 168 H196 L168 148 H86 Z"/>
    <path fill="${INK}" d="M196 250 L286 242 L292 300 L188 312 Z"/>
    <path fill="${PAPER}" d="M214 262 h28 v22 h-28 Z"/>
    <path fill="${INK}" d="M300 236 L392 228 L398 292 L292 304 Z"/>
    <path fill="${INK}" d="M334 228 L366 196 L392 230 Z"/>
    <path fill="${INK}" d="M24 430 L214 446 L200 498 L16 478 Z"/>
    <path fill="${INK}" d="M292 438 L506 422 L516 476 L304 492 Z"/>
    <path fill="${INK}" d="M196 470 L248 528 L266 512 L214 458 Z"/>
    <path d="M18 524 H150 M40 544 H210 M12 566 H180 M70 586 H240" stroke="${INK}" stroke-width="3"/>
    <path d="M250 530 H470 M280 552 H500 M240 574 H460" stroke="${INK}" stroke-width="3"/>
    <path d="M300 548 H360" stroke="${BLOOD}" stroke-width="5"/>
    <path fill="${INK}" fill-rule="evenodd" d="M0 590 C40 560,70 610,120 578 C170 548,200 600,250 572 C310 540,340 610,400 574 C450 546,480 600,520 578 L520 700 L0 700 Z M46 640 l34 -18 l8 16 l-30 10 Z M180 648 l40 -16 l6 14 l-36 8 Z M360 636 l28 -12 l10 16 l-30 6 Z"/>
    <path d="M24 24 H70 M24 24 V70 M496 24 H450 M496 24 V70 M24 676 H70 M24 676 V630 M496 676 H450 M496 676 V630" stroke="${INK}" stroke-width="2"/>
  </svg>`;
}
