import { MUZZLE_SPEED, WIND_ACCEL, solveSightPitch, yawToward } from "./ballistics.js";
import { blankOrder, eyeOf } from "./bodies.js";
import { blocked, raycast } from "./collide.js";
import { angleDelta, approachAngle, clamp } from "./util.js";
import { WORLD } from "./world.js";

function postsFor(s) {
  return WORLD.posts.filter((p) => p.side === s.side && p.home === s.home);
}

function lineClear(from, to, aabbs) {
  const o = { x: from.x, y: from.y + 1.55, z: from.z };
  const ty = to.eyeY != null ? to.eyeY : to.y + 1.4;
  const dx = to.x - o.x;
  const dy = ty - o.y;
  const dz = to.z - o.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.8) return true;
  return !raycast(o, { x: dx / dist, y: dy / dist, z: dz / dist }, dist - 0.35, aabbs);
}

function choosePost(s, sim, avoidId) {
  let list = postsFor(s).filter((p) => p.id !== avoidId);
  if (!list.length) list = postsFor(s);
  if (!list.length) return null;
  if (sim.closing) {
    const ranked = list.slice().sort((a, b) => Math.abs(a.peek.x) - Math.abs(b.peek.x));
    const near = ranked.slice(0, Math.max(1, Math.ceil(ranked.length / 2)));
    return near[Math.floor(sim.rng() * near.length)];
  }
  const known = s.ai && s.ai.known;
  if (known) {
    const good = list.filter((p) => lineClear(p.peek, known, sim.aabbs));
    if (good.length) return good[Math.floor(sim.rng() * good.length)];
  }
  return list[Math.floor(sim.rng() * list.length)];
}

function canSee(s, other, sim) {
  const a = eyeOf(s);
  const b = eyeOf(other);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.4 || dist > 185) return false;
  const yawTo = Math.atan2(-dx, -dz);
  const fov = s.scoped ? 0.48 : 1.2;
  if (Math.abs(angleDelta(s.yaw, yawTo)) > fov) return false;
  const dir = { x: dx / dist, y: dy / dist, z: dz / dist };
  if (!raycast(a, dir, dist - 0.3, sim.aabbs)) return true;
  const chestY = other.y + (other.stance === "prone" ? 0.3 : other.stance === "crouch" ? 0.85 : 1.0);
  const cx = other.x - a.x;
  const cy = chestY - a.y;
  const cz = other.z - a.z;
  const cd = Math.hypot(cx, cy, cz);
  return !raycast(a, { x: cx / cd, y: cy / cd, z: cz / cd }, cd - 0.3, sim.aabbs);
}

function aimingNear(other, self) {
  const dx = self.x - other.x;
  const dz = self.z - other.z;
  const yawTo = Math.atan2(-dx, -dz);
  return Math.abs(angleDelta(other.aimYaw, yawTo)) < 0.28;
}

function faceKnown(s, ai) {
  if (!ai.known) return s.side === "american" ? -Math.PI / 2 : Math.PI / 2;
  return yawToward(ai.known.x - s.x, ai.known.z - s.z);
}

function aimSolution(s, ai, sim) {
  if (!ai.known) {
    return { yaw: faceKnown(s, ai), pitch: -0.02 };
  }
  const eye = eyeOf(s);
  const roughT = Math.max(0.05, Math.hypot(ai.known.x - eye.x, ai.known.z - eye.z) / MUZZLE_SPEED);
  const tx = ai.known.x + (ai.known.vx || 0) * roughT;
  const tz = ai.known.z + (ai.known.vz || 0) * roughT;
  const ty = (ai.known.eyeY || ai.known.y + 1.45) - 0.42;
  const dist = Math.max(0.5, Math.hypot(tx - eye.x, tz - eye.z));
  const t = dist / MUZZLE_SPEED;
  const ax = tx - 0.5 * sim.wind.x * WIND_ACCEL * t * t;
  const az = tz - 0.5 * sim.wind.z * WIND_ACCEL * t * t;
  const dx = ax - eye.x;
  const dz = az - eye.z;
  const range = Math.max(0.5, Math.hypot(dx, dz));
  return { yaw: yawToward(dx, dz), pitch: solveSightPitch(range, ty - eye.y) };
}

function spreadFor(s, target, ai, sim) {
  const dist = Math.hypot(target.x - s.x, target.z - s.z);
  const settled = clamp((ai.settle - ai.react) / 0.8, 0, 1);
  let spread = (0.02 - settled * 0.015) + dist * 0.00002;
  if (sim.rng() < 0.38) spread += 0.012 + sim.rng() * 0.02;
  if (target.speed > 2.2) spread += 0.008;
  if (target.stance === "prone") spread += 0.006;
  if (target.stance === "crouch") spread += 0.002;
  return spread;
}

function steer(s, dest, sim) {
  let dx = dest.x - s.x;
  let dz = dest.z - s.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.48) return { x: 0, z: 0, arrived: true };
  dx /= d;
  dz /= d;
  const angles = [0, 0.65, -0.65, 1.25, -1.25, 2.1, -2.1];
  for (const a of angles) {
    const ox = dx * Math.cos(a) - dz * Math.sin(a);
    const oz = dx * Math.sin(a) + dz * Math.cos(a);
    if (!blocked(s.x + ox * 0.75, s.y, s.z + oz * 0.75, s.height, s.radius, sim.aabbs)) {
      return { x: ox, z: oz, arrived: false };
    }
  }
  return { x: dx, z: dz, arrived: false };
}

function freshAI(s, sim) {
  const ai = {
    state: "hide",
    timer: 0.1 + sim.rng() * 0.22,
    post: null,
    targetId: null,
    known: null,
    aware: 0,
    settle: 0,
    react: 0.28 + sim.rng() * 0.28,
    stuck: 0,
    lost: 0,
    hold: 0,
  };
  s.ai = ai;
  ai.post = choosePost(s, sim, null);
  return ai;
}

function think(s, sim, dt) {
  const ai = s.ai;
  let seen = null;
  for (const other of sim.soldiers) {
    if (!other.alive || other.side === s.side) continue;
    if (!canSee(s, other, sim)) continue;
    const glint = other.scoped && aimingNear(other, s) ? 2.6 : 1;
    const posture = other.stance === "prone" ? 0.42 : other.stance === "crouch" ? 0.8 : 1;
    const moving = other.speed > 1.4 ? 1.4 : 0.8;
    ai.aware = Math.min(2.4, ai.aware + dt * 1.35 * glint * posture * moving);
    const eye = eyeOf(other);
    ai.known = { x: other.x, y: other.y, z: other.z, eyeY: eye.y, vx: other.vx, vz: other.vz };
    ai.targetId = other.id;
    ai.lost = 0;
    seen = other;
  }
  if (!seen) ai.aware *= Math.exp(-dt * 0.4);

  for (const ping of sim.pings) {
    if (sim.time - ping.time > 0.4 || ping.side === s.side || ping.id === s.id) continue;
    const d = Math.hypot(ping.x - s.x, ping.z - s.z);
    if (d > 155) continue;
    const err = d < 75 ? 1.4 : 3.6;
    ai.known = {
      x: ping.x + (sim.rng() - 0.5) * err,
      y: 0,
      z: ping.z + (sim.rng() - 0.5) * err,
      eyeY: 1.5,
      vx: 0,
      vz: 0,
    };
    ai.aware = Math.max(ai.aware, d < 100 ? 1.05 : 0.72);
    ai.targetId = ping.id;
    ai.lost = 0;
  }

  if (s.suppressed > 0.15 && ai.state === "aim" && !sim.closing && sim.rng() < 0.45) {
    ai.state = "hide";
    ai.timer = 0.18 + sim.rng() * 0.16;
  }

  const target = ai.targetId ? sim.soldiers.find((o) => o.id === ai.targetId && o.alive) : null;
  if (!ai.post) ai.post = choosePost(s, sim, null);

  const order = blankOrder(s);
  order.yaw = s.yaw;
  order.pitch = s.pitch;
  order.stance = s.stance;
  const visibleNow = target && canSee(s, target, sim);
  if (ai.state === "move") ai.hold = 0;
  else ai.hold = (ai.hold || 0) + dt;
  const restless = sim.closing ? 2.2 : 5.4;
  if (ai.hold > restless && ai.state !== "move" && !(ai.state === "aim" && visibleNow)) {
    ai.post = choosePost(s, sim, ai.post && ai.post.id);
    ai.state = "move";
    ai.hold = 0;
    ai.timer = 0;
  }

  if (sim.phase !== "live") {
    order.mx = 0;
    order.mz = 0;
    order.stance = "crouch";
    order.scope = false;
    order.yaw = s.side === "american" ? -Math.PI / 2 : Math.PI / 2;
    s.order = order;
    return;
  }

  if (ai.state === "move") {
    const dest = (sim.closing && ai.post ? ai.post.peek : ai.post ? ai.post.safe : { x: s.x, z: s.z });
    const step = steer(s, dest, sim);
    order.mx = step.x;
    order.mz = step.z;
    order.stance = step.arrived ? "crouch" : "stand";
    order.yaw = step.arrived ? faceKnown(s, ai) : yawToward(step.x, step.z);
    if (step.arrived) {
      ai.state = sim.closing ? "peek" : "hide";
      ai.timer = sim.closing ? 0.05 : 0.12 + sim.rng() * 0.2;
      ai.stuck = 0;
    } else if (s.speed < 0.18) {
      ai.stuck += dt;
      if (ai.stuck > 1.2) {
        ai.post = choosePost(s, sim, ai.post && ai.post.id);
        ai.state = "move";
        ai.stuck = 0;
      }
    } else ai.stuck = 0;
  } else if (ai.state === "hide") {
    order.stance = s.suppressed > 0 ? "prone" : "crouch";
    order.yaw = faceKnown(s, ai);
    ai.timer -= dt;
    if (ai.timer <= 0) {
      const leave = sim.closing ? 0.28 : 0.64;
      if (ai.aware > 0.9 && !sim.closing) ai.state = "peek";
      else if (sim.rng() < leave) {
        ai.post = choosePost(s, sim, ai.post && ai.post.id);
        ai.state = "move";
      } else ai.state = "peek";
    }
  } else if (ai.state === "peek") {
    const dest = ai.post ? ai.post.peek : { x: s.x, z: s.z };
    const step = steer(s, dest, sim);
    order.mx = step.x;
    order.mz = step.z;
    order.stance = "stand";
    order.yaw = faceKnown(s, ai);
    if (step.arrived) {
      ai.state = "aim";
      ai.settle = 0;
    }
  } else if (ai.state === "aim") {
    order.stance = "stand";
    order.scope = true;
    order.breath = s.breath > 0.3;
    const aim = aimSolution(s, ai, sim);
    order.yaw = approachAngle(s.yaw, aim.yaw, 3.1 * dt);
    order.pitch = s.pitch + clamp(aim.pitch - s.pitch, -2 * dt, 2 * dt);
    ai.settle += dt;
    const aligned = Math.abs(angleDelta(s.yaw, aim.yaw)) < 0.06 && Math.abs(aim.pitch - s.pitch) < 0.05;
    const visible = target && canSee(s, target, sim);
    if (!visible) ai.lost += dt;
    else ai.lost = 0;
    if (ai.lost > (sim.closing ? 0.4 : 0.7)) {
      ai.post = choosePost(s, sim, ai.post && ai.post.id);
      ai.state = "move";
      ai.hold = 0;
    } else if (visible && aligned && ai.settle > ai.react) {
      s.fireSpread = spreadFor(s, target, ai, sim);
      order.fire = true;
      ai.state = "recover";
      ai.timer = sim.closing ? 0.12 : 0.16 + sim.rng() * 0.22;
    } else if (ai.settle > (sim.closing ? 1.05 : 1.55)) {
      ai.post = choosePost(s, sim, ai.post && ai.post.id);
      ai.state = "move";
      ai.hold = 0;
    }
  } else if (ai.state === "recover") {
    order.stance = "crouch";
    order.scope = false;
    order.yaw = s.yaw;
    ai.timer -= dt;
    if (ai.timer <= 0) {
      ai.post = choosePost(s, sim, sim.closing ? null : ai.post && ai.post.id);
      ai.state = sim.rng() < 0.35 ? "peek" : "move";
      ai.settle = 0;
      ai.hold = 0;
    }
  }

  s.order = order;
}

export function updateAI(sim, dt) {
  for (const s of sim.soldiers) {
    if (!s.bot || !s.alive) continue;
    if (!s.ai) freshAI(s, sim);
    think(s, sim, dt);
  }
}
