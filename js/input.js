import { forwardXZ, rightXZ } from "./bodies.js";

// One event can report a huge delta the moment the cursor is captured.
// Real flicks stay. The wild spike does not.
export const LOOK_SPIKE = 720;

export const CONTROL_SPEC = [
  ["W A S D", "Move"],
  ["Mouse", "Aim"],
  ["Left click", "Fire"],
  ["Right click", "Scope"],
  ["Shift or E", "Scope. Same as the right button."],
  ["C", "Crouch. Press again to stand."],
  ["R", "Reload. Five rounds."],
  ["Esc", "Pause"],
];

export const CONTROL_HINTS = [
  ["WASD", "Move"],
  ["Mouse", "Aim"],
  ["LMB", "Fire"],
  ["RMB / Shift / E", "Scope"],
  ["C", "Crouch"],
  ["R", "Reload"],
  ["Esc", "Pause"],
];

const SCOPE_KEYS = ["ShiftLeft", "ShiftRight", "KeyE"];

export function movementFromKeys(codes, yaw) {
  const f = forwardXZ(yaw);
  const r = rightXZ(yaw);
  let mx = 0;
  let mz = 0;
  if (codes.has("KeyW")) { mx += f.x; mz += f.z; }
  if (codes.has("KeyS")) { mx -= f.x; mz -= f.z; }
  if (codes.has("KeyD")) { mx += r.x; mz += r.z; }
  if (codes.has("KeyA")) { mx -= r.x; mz -= r.z; }
  return { mx, mz };
}

export function scopeHeld(codes, mouseRight) {
  if (mouseRight) return true;
  for (const code of SCOPE_KEYS) {
    if (codes.has(code)) return true;
  }
  return false;
}

export function crouchToggle(stance) {
  return stance === "crouch" ? "stand" : "crouch";
}

export function keyAction(code) {
  if (code === "KeyC") return "crouch";
  if (code === "KeyR") return "reload";
  if (code === "Escape") return "pause";
  return "";
}

export function aimDelta(movementX, movementY, hip, scopeMul, scoped, invert) {
  const mx = clampAxis(movementX);
  const my = clampAxis(movementY);
  const sens = scoped ? hip * scopeMul : hip;
  const dir = invert ? -1 : 1;
  return { yaw: -mx * sens, pitch: -my * sens * dir };
}

export function steadyBreath(scoped, speed) {
  return !!(scoped && speed < 0.45);
}

function clampAxis(v) {
  const n = Number.isFinite(v) ? v : 0;
  if (n > LOOK_SPIKE) return LOOK_SPIKE;
  if (n < -LOOK_SPIKE) return -LOOK_SPIKE;
  return n;
}
