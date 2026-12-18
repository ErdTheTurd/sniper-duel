import { forwardXZ, rightXZ } from "./bodies.js";

// Bearing to each living foe, relative to where the player faces.
// 0 is dead ahead, +PI/2 is to the right, ±PI is behind. Direction only:
// no range, no position.
export function foeBearings(sim, yaw) {
  const p = sim?.player;
  if (!p) return [];
  const look = yaw ?? p.aimYaw ?? p.yaw ?? 0;
  const f = forwardXZ(look);
  const r = rightXZ(look);
  const out = [];
  for (const s of sim.soldiers || []) {
    if (s === p || !s.alive || s.side === p.side) continue;
    const dx = s.x - p.x;
    const dz = s.z - p.z;
    if (dx * dx + dz * dz < 1e-6) continue;
    out.push(Math.atan2(dx * r.x + dz * r.z, dx * f.x + dz * f.z));
  }
  return out;
}

// Where an arrow sits on a w x h screen: an ellipse just inside the edge.
export function edgeSpot(angle, w, h, inset = 78) {
  const rx = Math.max(10, w / 2 - inset);
  const ry = Math.max(10, h / 2 - inset);
  return { x: w / 2 + Math.sin(angle) * rx, y: h / 2 - Math.cos(angle) * ry };
}
