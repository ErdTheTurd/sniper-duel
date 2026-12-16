import { GRAVITY } from "./ballistics.js";
import { clamp } from "./util.js";

const STEP = 0.46;

export function aabbOf(item) {
  const block = item.block || (item.solid === false ? "none" : "all");
  if (block === "none") return null;
  if ((item.rx || item.ry || item.rz) && item.shape === "box") return null;
  let min;
  let max;
  if (item.shape === "cyl") {
    const r = item.w;
    min = [item.x - r, item.y - item.h / 2, item.z - r];
    max = [item.x + r, item.y + item.h / 2, item.z + r];
  } else {
    min = [item.x - item.w / 2, item.y - item.h / 2, item.z - item.d / 2];
    max = [item.x + item.w / 2, item.y + item.h / 2, item.z + item.d / 2];
  }
  return { min, max, block };
}

export function terrainY(x) {
  const ax = Math.abs(x);
  if (ax >= 11.15) return 0;
  return -1.5;
}

export function floorAt(x, z, feetY, aabbs) {
  let best = terrainY(x);
  for (let i = 0; i < aabbs.length; i++) {
    const a = aabbs[i];
    if (a.block !== "all") continue;
    if (x < a.min[0] || x > a.max[0] || z < a.min[2] || z > a.max[2]) continue;
    const top = a.max[1];
    if (top <= feetY + STEP && top > best) best = top;
  }
  return best;
}

export function blocked(x, y, z, height, radius, aabbs) {
  const head = y + height;
  const r2 = radius * radius;
  for (let i = 0; i < aabbs.length; i++) {
    const a = aabbs[i];
    if (a.block !== "all") continue;
    if (a.max[1] <= y + STEP) continue;
    if (head <= a.min[1] + 0.02) continue;
    if (y >= a.max[1] - 0.05) continue;
    const cx = clamp(x, a.min[0], a.max[0]);
    const cz = clamp(z, a.min[2], a.max[2]);
    const dx = x - cx;
    const dz = z - cz;
    if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}

export function moveBody(b, dt, aabbs, vx, vz) {
  const stepAxis = (dx, dz) => {
    const ox = b.x;
    const oy = b.y;
    const oz = b.z;
    b.x += dx;
    b.z += dz;
    const fl = floorAt(b.x, b.z, oy, aabbs);
    if (fl > oy + STEP) {
      b.x = ox;
      b.y = oy;
      b.z = oz;
      return false;
    }
    if (fl > oy) b.y = fl;
    if (blocked(b.x, b.y, b.z, b.height, b.radius, aabbs)) {
      b.x = ox;
      b.y = oy;
      b.z = oz;
      return false;
    }
    return true;
  };

  const dx = vx * dt;
  const dz = vz * dt;
  if ((dx || dz) && !stepAxis(dx, dz)) {
    stepAxis(dx, 0);
    stepAxis(0, dz);
  }

  const fl = floorAt(b.x, b.z, b.y, aabbs);
  if (b.y - fl > STEP) b.grounded = false;

  if (!b.grounded) {
    b.vy -= GRAVITY * dt;
    if (b.vy < -28) b.vy = -28;
    const py = b.y;
    b.y += b.vy * dt;
    const landed = floorAt(b.x, b.z, Math.max(b.y, py), aabbs);
    if (b.vy <= 0 && b.y <= landed) {
      b.y = landed;
      b.vy = 0;
      b.grounded = true;
    } else if (blocked(b.x, b.y, b.z, b.height, b.radius, aabbs)) {
      b.y = py;
      b.vy = 0;
    }
  } else {
    b.vy = 0;
    const stick = floorAt(b.x, b.z, b.y, aabbs);
    if (b.y - stick <= STEP && b.y - stick >= -0.05) b.y = stick;
    b.grounded = b.y - floorAt(b.x, b.z, b.y, aabbs) <= 0.08;
  }

  b.x = clamp(b.x, -88, 88);
  b.z = clamp(b.z, -50, 50);
}

export function rayAabb(origin, dir, box, maxT) {
  let tmin = 0;
  let tmax = maxT;
  for (let i = 0; i < 3; i++) {
    const o = origin[i];
    const d = dir[i];
    const min = box.min[i];
    const max = box.max[i];
    if (Math.abs(d) < 1e-8) {
      if (o < min || o > max) return null;
    } else {
      let t1 = (min - o) / d;
      let t2 = (max - o) / d;
      if (t1 > t2) {
        const s = t1;
        t1 = t2;
        t2 = s;
      }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
  }
  if (tmax < 0 || tmin < 0 || tmin > maxT) return null;
  const p = [origin[0] + dir[0] * tmin, origin[1] + dir[1] * tmin, origin[2] + dir[2] * tmin];
  const n = [0, 0, 0];
  const eps = 1e-3;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(p[i] - box.min[i]) < eps) n[i] = -1;
    else if (Math.abs(p[i] - box.max[i]) < eps) n[i] = 1;
  }
  return { t: tmin, point: { x: p[0], y: p[1], z: p[2] }, normal: { x: n[0], y: n[1], z: n[2] } };
}

export function raycast(origin, dir, maxT, aabbs) {
  const o = [origin.x, origin.y, origin.z];
  const d = [dir.x, dir.y, dir.z];
  let best = null;
  for (let i = 0; i < aabbs.length; i++) {
    const hit = rayAabb(o, d, aabbs[i], best ? best.t : maxT);
    if (hit && (!best || hit.t < best.t)) best = hit;
  }
  return best;
}

export function distSegmentSegment(p1, q1, p2, q2) {
  const d1x = q1.x - p1.x;
  const d1y = q1.y - p1.y;
  const d1z = q1.z - p1.z;
  const d2x = q2.x - p2.x;
  const d2y = q2.y - p2.y;
  const d2z = q2.z - p2.z;
  const rx = p1.x - p2.x;
  const ry = p1.y - p2.y;
  const rz = p1.z - p2.z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;
  let s = 0;
  let t = 0;
  const EPS = 1e-8;
  if (a <= EPS && e <= EPS) {
    s = 0;
    t = 0;
  } else if (a <= EPS) {
    s = 0;
    t = clamp(f / e, 0, 1);
  } else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= EPS) {
      t = 0;
      s = clamp(-c / a, 0, 1);
    } else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = a * e - b * b;
      s = denom > EPS ? clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp(-c / a, 0, 1);
      } else if (t > 1) {
        t = 1;
        s = clamp((b - c) / a, 0, 1);
      }
    }
  }
  const cx = p1.x + d1x * s - (p2.x + d2x * t);
  const cy = p1.y + d1y * s - (p2.y + d2y * t);
  const cz = p1.z + d1z * s - (p2.z + d2z * t);
  return { dist: Math.hypot(cx, cy, cz), s, t };
}
