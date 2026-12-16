// Carved soldiers for the plates. Local space is meters, y up, feet at the origin.
// Drawn as black masses with the knife taken back out, not as stick figures.

export const CHEST = 1.25;

const INK = "#1a1612";
const PAPER = "#f3ead7";
const BLOOD = "#8c2f2a";

function helmet(plate) {
  const german = plate.side === "german";
  if (!german && plate.helmet === 2) {
    return `<path fill="${INK}" d="M-0.34 1.62 L0.22 1.72 L0.36 1.58 L-0.08 1.48 Z"/>
      <path fill="${PAPER}" d="M-0.18 1.64 L0.12 1.68 L0.14 1.6 L-0.12 1.56 Z"/>`;
  }
  if (german && plate.helmet === 2) {
    return `<path fill="${INK}" d="M-0.28 1.66 L0.26 1.64 L0.3 1.52 L-0.22 1.5 Z"/>
      <path fill="${INK}" d="M0.16 1.58 L0.34 1.5 L0.32 1.42 L0.14 1.48 Z"/>
      <path fill="${PAPER}" d="M-0.16 1.6 L0.12 1.6 L0.1 1.54 L-0.14 1.54 Z"/>`;
  }
  if (german) {
    const cover = plate.helmet === 1
      ? `<path fill="${PAPER}" d="M-0.12 1.78 L0.08 1.84 L0.1 1.74 L-0.08 1.7 Z"/>
         <path fill="${PAPER}" d="M-0.02 1.86 L0.16 1.8 L0.12 1.74 L-0.04 1.78 Z"/>`
      : `<path fill="${PAPER}" d="M-0.06 1.82 L0.1 1.78 L0.08 1.72 L-0.08 1.74 Z"/>`;
    return `<path fill="${INK}" d="M-0.22 1.7 L-0.06 1.92 L0.16 1.9 L0.24 1.68 L0.16 1.6 L-0.16 1.62 Z"/>
      <path fill="${INK}" d="M-0.34 1.64 L-0.16 1.74 L0.2 1.72 L0.36 1.6 L0.22 1.54 L-0.28 1.54 Z"/>
      ${cover}`;
  }
  const net = plate.helmet === 1
    ? `<path fill="${PAPER}" d="M-0.08 1.78 L0.06 1.86 L0.1 1.76 L-0.04 1.7 Z"/>
       <path fill="${PAPER}" d="M-0.14 1.72 L0.02 1.8 L0.04 1.7 L-0.12 1.66 Z"/>`
    : `<path fill="${PAPER}" d="M-0.04 1.8 L0.1 1.76 L0.06 1.7 L-0.06 1.72 Z"/>`;
  return `<path fill="${INK}" d="M-0.2 1.66 L-0.08 1.88 L0.14 1.86 L0.22 1.64 L0.08 1.58 L-0.16 1.58 Z"/>
    <path fill="${INK}" d="M-0.32 1.62 L-0.18 1.7 L0.2 1.68 L0.34 1.58 L0.16 1.52 L-0.28 1.52 Z"/>
    ${net}`;
}

function face(plate) {
  const beard = plate.hair >= 3
    ? `<path fill="${INK}" d="M-0.12 1.38 C-0.02 1.32, 0.08 1.32, 0.14 1.4 C0.1 1.22, -0.06 1.2, -0.12 1.3 Z"/>
       <path fill="${PAPER}" d="M-0.04 1.36 C0.02 1.34, 0.06 1.36, 0.04 1.3 C0 1.34, -0.04 1.32, -0.04 1.36 Z"/>`
    : "";
  return `<path fill="${PAPER}" d="M-0.1 1.52 C-0.02 1.58, 0.08 1.56, 0.12 1.48 C0.1 1.28, -0.08 1.26, -0.1 1.52 Z"/>
    <path fill="${INK}" d="M-0.07 1.48 C-0.03 1.46, -0.01 1.44, -0.05 1.4 C-0.08 1.42, -0.08 1.46, -0.07 1.48 Z"/>
    <path fill="${INK}" d="M0.03 1.47 C0.07 1.45, 0.09 1.43, 0.05 1.39 C0.02 1.41, 0.02 1.45, 0.03 1.47 Z"/>
    <path fill="${INK}" d="M-0.01 1.42 C0.03 1.4, 0.05 1.36, 0.02 1.3 C-0.02 1.34, -0.03 1.4, -0.01 1.42 Z"/>
    <path fill="${PAPER}" d="M-0.09 1.46 C-0.04 1.44, -0.02 1.4, -0.08 1.38 C-0.1 1.42, -0.1 1.45, -0.09 1.46 Z"/>
    ${beard}`;
}

export function soldierMarkup(plate) {
  const german = plate.side === "german";
  const scarf = plate.scarf === 1 ? BLOOD : plate.scarf === 2 ? INK : plate.scarf === 3 ? PAPER : null;
  const scarfInk = scarf
    ? `<path fill="${scarf}" transform="translate(-0.03,0.02)" d="M-0.16 1.5 L0.16 1.48 L0.14 1.4 L-0.14 1.42 Z"/>
       <path fill="${INK}" d="M-0.14 1.5 L0.14 1.48 L0.12 1.42 L-0.12 1.44 Z"/>`
    : "";
  const coat = german
    ? `<path fill="${INK}" d="M-0.16 1.08 C-0.22 0.7, -0.26 0.4, -0.16 0.16 L-0.04 0.14 L-0.02 1.02 Z"/>
       <path fill="${INK}" d="M0.04 1.02 L0.08 0.14 L0.2 0.16 C0.28 0.42, 0.24 0.72, 0.18 1.08 Z"/>
       <path fill="${INK}" d="M-0.26 1.46 C-0.3 1.16, -0.22 1.02, 0 1.04 C0.24 1.02, 0.32 1.16, 0.26 1.5 C0.12 1.4, -0.1 1.42, -0.26 1.46 Z"/>
       <path fill="${PAPER}" d="M-0.06 1.3 C0.02 1.26, 0.06 1.28, 0.04 1.16 C-0.02 1.2, -0.08 1.2, -0.06 1.3 Z"/>
       <path fill="${PAPER}" d="M-0.16 1.16 C-0.08 1.12, -0.04 1.14, -0.06 1.06 C-0.14 1.08, -0.18 1.12, -0.16 1.16 Z"/>`
    : `<path fill="${INK}" d="M-0.15 1.1 C-0.22 0.68, -0.24 0.38, -0.14 0.14 L-0.02 0.12 L0 1.04 Z"/>
       <path fill="${INK}" d="M0.04 1.04 L0.08 0.12 L0.2 0.14 C0.28 0.4, 0.24 0.7, 0.18 1.1 Z"/>
       <path fill="${INK}" d="M-0.28 1.44 C-0.32 1.12, -0.2 1.02, 0.02 1.06 C0.26 1.02, 0.34 1.14, 0.28 1.48 C0.1 1.34, -0.1 1.36, -0.28 1.44 Z"/>
       <path fill="${PAPER}" d="M-0.16 1.28 C-0.06 1.22, -0.02 1.24, -0.04 1.14 C-0.14 1.16, -0.2 1.2, -0.16 1.28 Z"/>
       <path fill="${PAPER}" d="M0.06 1.3 C0.16 1.24, 0.2 1.26, 0.16 1.16 C0.08 1.18, 0.02 1.22, 0.06 1.3 Z"/>
       <path fill="${PAPER}" d="M-0.18 0.5 C-0.12 0.46, -0.08 0.48, -0.1 0.4 C-0.18 0.42, -0.2 0.46, -0.18 0.5 Z"/>
       <path fill="${PAPER}" d="M0.1 0.48 C0.18 0.44, 0.2 0.46, 0.16 0.38 C0.1 0.4, 0.08 0.44, 0.1 0.48 Z"/>`;
  const boots = `<path fill="${INK}" d="M-0.26 0.16 L-0.08 0.14 L-0.06 0 L-0.3 0 Z"/>
    <path fill="${INK}" d="M0.08 0.16 L0.28 0.14 L0.32 0 L0.06 0 Z"/>`;
  const halo = `<path fill="${PAPER}" d="M-0.36 0.02 C-0.42 0.7, -0.36 1.5, -0.18 1.82 L0.22 1.8 C0.4 1.48, 0.4 0.66, 0.34 0.02 Z"/>`;
  return `${halo}${coat}${boots}${scarfInk}${face(plate)}${helmet(plate)}`;
}
