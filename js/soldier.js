import { clamp, mulberry32, pick } from "./util.js";

export const PLATE_KEY = "sniper-duel.plate.v1";
export const SETTINGS_KEY = "sniper-duel.settings.v1";

export const FACES = ["Long", "Broad", "Block", "Gaunt"];
export const NOSES = ["Straight", "Hook", "Broad", "Broken"];
export const EYES = ["Narrow", "Heavy", "Round", "Tired"];
export const BROWS = ["Low", "Arched", "Thick", "Split"];
export const HAIR = ["Bare", "Stubble", "Moustache", "Chin beard", "Full beard"];
export const SCARS = ["None", "Brow", "Cheek", "Nose"];
export const CLOTH = ["Plain", "Pockets", "Straps", "Patch"];
export const SCARVES = ["None", "Oxblood", "Ink", "Striped"];
export const WRAPS = ["Bare wood", "Oxblood rag", "Ink tape", "Bandage"];

export const HELMETS = {
  american: ["Pot", "Netted pot", "Side cap"],
  german: ["Flare helm", "Covered flare", "Field cap"],
};

const AMERICAN_NAMES = ["Ellis", "Morrow", "Peck", "Hale", "Quinn", "Briggs", "Calder", "Walsh", "Hobbs", "Lane", "Porter", "Eddings"];
const GERMAN_NAMES = ["Keller", "Vogel", "Neumann", "Fischer", "Weber", "Krause", "Berger", "Lehmann", "Otto", "Kruger", "Hofmann", "Sommer"];

export function defaultPlate() {
  return {
    name: "",
    side: "american",
    face: 0,
    nose: 0,
    eyes: 0,
    brows: 0,
    hair: 0,
    scar: 0,
    helmet: 0,
    cloth: 0,
    scarf: 1,
    wrap: 0,
    quirk: 0,
  };
}

export function defaultSettings() {
  return {
    sense: 2,
    scopeSense: 2,
    invert: false,
    volume: 3,
    arrows: true,
  };
}

export const SENSE_STEPS = [0.0009, 0.0014, 0.002, 0.0026, 0.0034, 0.0042, 0.0052];
export const SCOPE_MUL = [0.22, 0.35, 0.5, 0.68, 0.85, 1];
export const VOLUME_STEPS = [0, 0.22, 0.5, 0.78, 1];

function cleanName(name) {
  return String(name || "")
    .replace(/[^\p{L}\p{N} '\-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 18);
}

export function normalizePlate(input) {
  const base = defaultPlate();
  const src = input || {};
  const plate = {
    ...base,
    name: cleanName(src.name),
    side: src.side === "german" ? "german" : "american",
    face: clamp(src.face | 0, 0, FACES.length - 1),
    nose: clamp(src.nose | 0, 0, NOSES.length - 1),
    eyes: clamp(src.eyes | 0, 0, EYES.length - 1),
    brows: clamp(src.brows | 0, 0, BROWS.length - 1),
    hair: clamp(src.hair | 0, 0, HAIR.length - 1),
    scar: clamp(src.scar | 0, 0, SCARS.length - 1),
    helmet: clamp(src.helmet | 0, 0, 2),
    cloth: clamp(src.cloth | 0, 0, CLOTH.length - 1),
    scarf: clamp(src.scarf | 0, 0, SCARVES.length - 1),
    wrap: clamp(src.wrap | 0, 0, WRAPS.length - 1),
    quirk: clamp(src.quirk | 0, 0, 2),
  };
  return plate;
}

export function displayName(plate) {
  return plate.name || "Anonymous";
}

export function normalizeSettings(input) {
  const base = defaultSettings();
  const src = input || {};
  return {
    sense: clamp(src.sense | 0, 0, SENSE_STEPS.length - 1),
    scopeSense: clamp(src.scopeSense === undefined ? 2 : src.scopeSense | 0, 0, SCOPE_MUL.length - 1),
    invert: !!src.invert,
    volume: clamp(src.volume | 0, 0, VOLUME_STEPS.length - 1),
    arrows: src.arrows !== false,
  };
}

export function loadPlate() {
  try {
    const raw = localStorage.getItem(PLATE_KEY);
    if (!raw) return null;
    return normalizePlate(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function savePlate(plate) {
  const next = normalizePlate(plate);
  if (!next.name) next.name = "Anonymous";
  localStorage.setItem(PLATE_KEY, JSON.stringify(next));
  return next;
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings) {
  const next = normalizeSettings(settings);
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  return next;
}

export function randomPlate(rng, side) {
  const plate = defaultPlate();
  plate.side = side || (rng() < 0.5 ? "american" : "german");
  plate.face = Math.floor(rng() * FACES.length);
  plate.nose = Math.floor(rng() * NOSES.length);
  plate.eyes = Math.floor(rng() * EYES.length);
  plate.brows = Math.floor(rng() * BROWS.length);
  plate.hair = Math.floor(rng() * HAIR.length);
  plate.scar = Math.floor(rng() * SCARS.length);
  plate.helmet = Math.floor(rng() * 3);
  plate.cloth = Math.floor(rng() * CLOTH.length);
  plate.scarf = Math.floor(rng() * SCARVES.length);
  plate.wrap = Math.floor(rng() * WRAPS.length);
  plate.quirk = Math.floor(rng() * 3);
  return plate;
}

export function namePool(side) {
  return side === "german" ? GERMAN_NAMES : AMERICAN_NAMES;
}

export function takeName(rng, side, used) {
  const pool = namePool(side).filter((n) => !used.has(n));
  const name = pool.length ? pick(rng, pool) : `Rifle ${used.size + 1}`;
  used.add(name);
  return name;
}

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function previewRng(seed) {
  return mulberry32(seed || 1);
}
