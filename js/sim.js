import { updateAI } from "./ai.js";
import { GRAVITY, MUZZLE_SPEED, WIND_ACCEL, directionFromAngles, zeroPitch } from "./ballistics.js";
import { blankOrder, eyeOf, hitParts, stanceHeight } from "./bodies.js";
import { blocked, distSegmentSegment, moveBody, raycast } from "./collide.js";
import { displayName, normalizePlate, randomPlate, takeName } from "./soldier.js";
import { clamp, mulberry32, shuffle } from "./util.js";
import { WORLD } from "./world.js";

const BOLT = 1.16;
const RELOAD = 2.2;
export const WINS_NEEDED = 3;
export const ROUND_SECONDS = 75;
export const CLOSE_SECONDS = 18;

function makeSoldier(sim, plate, bot) {
  const soldier = {
    id: bot ? `b${sim.nextId++}` : "player",
    name: displayName(plate),
    side: plate.side,
    bot,
    plate,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    aimYaw: 0,
    aimPitch: 0,
    stance: "crouch",
    height: stanceHeight("crouch"),
    radius: 0.32,
    grounded: true,
    alive: true,
    downT: 0,
    ammo: 5,
    bolt: 0,
    reload: 0,
    scoped: false,
    breath: 1,
    holding: false,
    swayT: (sim.seed % 17) * 0.37,
    swayE: 0,
    flash: 0,
    suppressed: 0,
    home: "ground",
    speed: 0,
    fireSpread: 0,
    order: blankOrder(),
    ai: null,
  };
  return soldier;
}

function applySpawn(s, spawn) {
  s.x = spawn.x;
  s.y = spawn.y;
  s.z = spawn.z;
  s.vx = 0;
  s.vz = 0;
  s.vy = 0;
  s.yaw = spawn.yaw;
  s.pitch = 0;
  s.aimYaw = spawn.yaw;
  s.aimPitch = 0;
  s.stance = "crouch";
  s.height = stanceHeight("crouch");
  s.grounded = true;
  s.alive = true;
  s.downT = 0;
  s.ammo = 5;
  s.bolt = 0;
  s.reload = 0;
  s.scoped = false;
  s.breath = 1;
  s.holding = false;
  s.flash = 0;
  s.suppressed = 0;
  s.home = spawn.home;
  s.speed = 0;
  s.ai = null;
  s.order = blankOrder(s);
  s.order.yaw = s.yaw;
  s.order.stance = "crouch";
}

export function placeSoldiers(sim) {
  for (const side of ["american", "german"]) {
    const group = shuffle(sim.rng, sim.soldiers.filter((s) => s.side === side));
    const high = WORLD.spawns.find((s) => s.side === side && s.home === "high");
    const grounds = shuffle(sim.rng, WORLD.spawns.filter((s) => s.side === side && s.home === "ground"));
    const useHigh = sim.rng() < (sim.mode === "team" ? 0.85 : 0.45);
    let g = 0;
    group.forEach((s, i) => {
      let spawn = grounds[g % grounds.length];
      if (i === 0 && useHigh && high) spawn = high;
      else g += 1;
      if (!spawn) spawn = grounds[0];
      applySpawn(s, spawn);
    });
  }
  sim.bullets = [];
}

export function createMatch(plate, mode, seed) {
  const sim = {
    mode: mode === "team" ? "team" : "duel",
    seed: seed >>> 0,
    rng: mulberry32(seed >>> 0),
    aabbs: WORLD.aabbs,
    soldiers: [],
    bullets: [],
    impacts: [],
    pings: [],
    events: [],
    wind: { x: 0, z: 0 },
    score: { american: 0, german: 0 },
    round: 1,
    phase: "deploy",
    phaseT: 1.55,
    roundClock: ROUND_SECONDS,
    closing: false,
    roundWinner: null,
    matchWinner: null,
    time: 0,
    freezeBots: false,
    nextId: 1,
    player: null,
  };
  const windAngle = sim.rng() * Math.PI * 2;
  const windSpeed = 1.15 + sim.rng() * 3.3;
  sim.wind.x = Math.cos(windAngle) * windSpeed;
  sim.wind.z = Math.sin(windAngle) * windSpeed;

  const used = new Set();
  const playerPlate = normalizePlate(plate);
  if (!playerPlate.name) playerPlate.name = "Anonymous";
  used.add(playerPlate.name);
  const player = makeSoldier(sim, playerPlate, false);
  sim.player = player;
  sim.soldiers.push(player);
  const count = sim.mode === "team" ? 3 : 1;
  const enemy = playerPlate.side === "american" ? "german" : "american";
  for (let i = 1; i < count; i++) {
    const ally = randomPlate(sim.rng, playerPlate.side);
    ally.name = takeName(sim.rng, playerPlate.side, used);
    sim.soldiers.push(makeSoldier(sim, ally, true));
  }
  for (let i = 0; i < count; i++) {
    const foe = randomPlate(sim.rng, enemy);
    foe.name = takeName(sim.rng, enemy, used);
    sim.soldiers.push(makeSoldier(sim, foe, true));
  }
  placeSoldiers(sim);
  return sim;
}

// Same field as createMatch, but the roster is the room: humans keep the
// plates they brought, empty posts are rifles, and only the local soldier
// is called "player" so the HUD stays the same as a solo match.
export function createSharedMatch({ mode, seed, slots, localId }) {
  const sim = {
    mode: mode === "team" ? "team" : "duel",
    seed: seed >>> 0,
    rng: mulberry32(seed >>> 0),
    aabbs: WORLD.aabbs,
    soldiers: [],
    bullets: [],
    impacts: [],
    pings: [],
    events: [],
    wind: { x: 0, z: 0 },
    score: { american: 0, german: 0 },
    round: 1,
    phase: "deploy",
    phaseT: 1.55,
    roundClock: ROUND_SECONDS,
    closing: false,
    roundWinner: null,
    matchWinner: null,
    time: 0,
    freezeBots: false,
    nextId: 1,
    player: null,
    online: true,
    roomCode: "",
  };
  const windAngle = sim.rng() * Math.PI * 2;
  const windSpeed = 1.15 + sim.rng() * 3.3;
  sim.wind.x = Math.cos(windAngle) * windSpeed;
  sim.wind.z = Math.sin(windAngle) * windSpeed;
  for (const slot of slots || []) {
    const plate = normalizePlate(slot.plate);
    plate.side = slot.side === "german" ? "german" : "american";
    if (!plate.name) plate.name = "Anonymous";
    const mine = slot.id === localId;
    const soldier = makeSoldier(sim, plate, !mine);
    soldier.netId = String(slot.id);
    soldier.bot = !mine && !!slot.bot;
    if (mine) {
      soldier.id = "player";
      soldier.bot = false;
      sim.player = soldier;
    } else {
      soldier.id = String(slot.id);
    }
    sim.soldiers.push(soldier);
  }
  if (!sim.player && sim.soldiers.length) sim.player = sim.soldiers[0];
  placeSoldiers(sim);
  return sim;
}

export function adoptRifle(sim, netId) {
  const soldier = sim.soldiers.find((s) => s.netId === netId);
  if (!soldier || soldier.bot) return false;
  soldier.bot = true;
  soldier.ai = null;
  return true;
}

function swayOf(s, dt) {
  const recover = Math.exp(-dt * 2.5);
  s.swayE = Math.min(1.6, s.swayE * recover + s.speed * dt * 1.35);
  s.swayT += dt * (s.holding ? 0.5 : 1.2);
  if (!s.scoped) return { yaw: 0, pitch: 0 };
  const stance = s.stance === "prone" ? 0.2 : s.stance === "crouch" ? 0.48 : 1;
  let amp = (0.0015 + s.swayE * 0.004) * stance;
  if (s.holding) amp *= 0.15;
  if (s.bot) amp *= 0.2;
  return {
    yaw: Math.sin(s.swayT * 1.7) * amp + Math.sin(s.swayT * 0.43 + 1.1) * amp * 0.5,
    pitch: Math.cos(s.swayT * 2.05) * amp * 0.72,
  };
}

function tryFire(sim, s) {
  if (!s.alive || sim.phase !== "live") return;
  if (s.bolt > 0 || s.reload > 0) return;
  if (s.ammo <= 0) {
    s.reload = RELOAD;
    sim.events.push({ t: "reload", id: s.id });
    return;
  }
  const eye = eyeOf(s);
  let yaw = s.aimYaw;
  let pitch = s.aimPitch;
  const spread = s.bot ? s.fireSpread || 0 : s.scoped ? 0.0015 : 0.055;
  if (spread > 0) {
    const a = sim.rng() * Math.PI * 2;
    const mag = (0.35 + sim.rng() * 0.65) * spread;
    yaw += Math.cos(a) * mag;
    pitch += Math.sin(a) * mag * 0.8;
  }
  const dir = directionFromAngles(yaw, pitch + zeroPitch());
  sim.bullets.push({
    x: eye.x,
    y: eye.y,
    z: eye.z,
    px: eye.x,
    py: eye.y,
    pz: eye.z,
    vx: dir.x * MUZZLE_SPEED,
    vy: dir.y * MUZZLE_SPEED,
    vz: dir.z * MUZZLE_SPEED,
    owner: s.id,
    side: s.side,
    life: 0,
  });
  s.ammo -= 1;
  s.bolt = BOLT;
  s.flash = 0.08;
  sim.pings.push({ x: eye.x, z: eye.z, side: s.side, id: s.id, time: sim.time });
  if (sim.pings.length > 16) sim.pings.shift();
  sim.events.push({ t: "shot", id: s.id, side: s.side, x: eye.x, y: eye.y, z: eye.z, bot: s.bot });
}

export function stepSoldier(sim, s, dt) {
  integrateSoldier(sim, s, dt);
}

function integrateSoldier(sim, s, dt) {
  const o = s.order || blankOrder(s);
  if (!s.bot) {
    s.yaw = o.yaw;
    s.pitch = clamp(o.pitch, -1.15, 1.12);
  } else {
    s.yaw = o.yaw;
    s.pitch = clamp(o.pitch, -0.9, 0.7);
  }
  if (o.stance && o.stance !== s.stance) {
    const h = stanceHeight(o.stance);
    if (!blocked(s.x, s.y, s.z, h, s.radius, sim.aabbs)) {
      s.stance = o.stance;
      s.height = h;
    }
  }
  let speed = s.stance === "prone" ? 0.82 : s.stance === "crouch" ? 1.62 : 3.12;
  if (s.scoped) speed *= 0.58;
  if (s.y < -0.4) speed *= 0.46;
  let mx = o.mx || 0;
  let mz = o.mz || 0;
  const mag = Math.hypot(mx, mz);
  if (mag > 0.001) {
    mx = (mx / mag) * speed;
    mz = (mz / mag) * speed;
  } else {
    mx = 0;
    mz = 0;
  }
  if (o.jump && s.grounded && s.stance !== "prone") {
    s.vy = 4.4;
    s.grounded = false;
  }
  const ox = s.x;
  const oz = s.z;
  moveBody(s, dt, sim.aabbs, mx, mz);
  s.vx = dt > 0 ? (s.x - ox) / dt : 0;
  s.vz = dt > 0 ? (s.z - oz) / dt : 0;
  s.speed = Math.hypot(s.vx, s.vz);

  s.scoped = !!(o.scope && sim.phase !== "matchend");
  if (s.scoped && o.breath && s.breath > 0.05) {
    s.holding = true;
    s.breath = Math.max(0, s.breath - dt * 0.32);
  } else {
    s.holding = false;
    s.breath = Math.min(1, s.breath + dt * (s.scoped ? 0.13 : 0.22));
  }
  const sway = swayOf(s, dt);
  s.aimYaw = s.yaw + sway.yaw;
  s.aimPitch = s.pitch + sway.pitch;

  if (s.bolt > 0) {
    const prev = s.bolt;
    s.bolt -= dt;
    if (prev > 0.15 && s.bolt <= 0.15) sim.events.push({ t: "bolt", id: s.id });
    if (s.bolt <= 0 && s.ammo === 0 && s.reload <= 0) {
      s.reload = RELOAD;
      sim.events.push({ t: "reload", id: s.id });
    }
  }
  if (s.reload > 0) {
    s.reload -= dt;
    if (s.reload <= 0) s.ammo = 5;
  }
  if (o.reload && s.bolt <= 0 && s.reload <= 0 && s.ammo < 5) {
    s.ammo = 0;
    s.reload = RELOAD;
    sim.events.push({ t: "reload", id: s.id });
  }
  if (o.fire) tryFire(sim, s);
  if (s.home === "high" && s.grounded && s.y < 1.4) {
    s.home = "ground";
    if (s.ai) {
      s.ai.post = null;
      s.ai.state = "move";
    }
  }
  if (s.suppressed > 0) s.suppressed = Math.max(0, s.suppressed - dt);
}

function hitOnSoldier(p0, p1, s) {
  const parts = hitParts(s);
  const seg = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z) || 0.0001;
  let best = null;
  const body = distSegmentSegment(p0, p1, parts.bodyA, parts.bodyB);
  if (body.dist <= parts.bodyR) best = { kind: "body", s: body.s, dist: body.s * seg };
  const head = distSegmentSegment(p0, p1, parts.head, parts.head);
  if (head.dist <= parts.headR && (!best || head.s * seg < best.dist)) {
    best = { kind: "head", s: head.s, dist: head.s * seg };
  }
  const near = Math.min(body.dist, head.dist);
  return { best, near };
}

function updateBullets(sim, dt) {
  const next = [];
  for (const b of sim.bullets) {
    const p0 = { x: b.x, y: b.y, z: b.z };
    b.px = p0.x;
    b.py = p0.y;
    b.pz = p0.z;
    b.vy -= GRAVITY * dt;
    b.vx += sim.wind.x * WIND_ACCEL * dt;
    b.vz += sim.wind.z * WIND_ACCEL * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.life += dt;
    const p1 = { x: b.x, y: b.y, z: b.z };
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dz = p1.z - p0.z;
    const travel = Math.hypot(dx, dy, dz);
    if (travel < 0.0001) continue;
    const dir = { x: dx / travel, y: dy / travel, z: dz / travel };
    const world = raycast(p0, dir, travel, sim.aabbs);
    let limit = world ? world.t : travel;
    let struck = world
      ? { type: "world", t: world.t, point: world.point, normal: world.normal }
      : null;
    for (const s of sim.soldiers) {
      if (!s.alive || s.id === b.owner || s.side === b.side) continue;
      const found = hitOnSoldier(p0, p1, s);
      if (found.best && found.best.dist < limit) {
        limit = found.best.dist;
        const u = found.best.s;
        struck = {
          type: found.best.kind,
          t: found.best.dist,
          soldier: s,
          point: { x: p0.x + dx * u, y: p0.y + dy * u, z: p0.z + dz * u },
          normal: { x: 0, y: 1, z: 0 },
        };
      } else if (found.near < 2.15) {
        s.suppressed = Math.max(s.suppressed, 1.15);
        if (!s.bot) sim.events.push({ t: "whiz", id: s.id });
      }
    }
    if (struck) {
      sim.impacts.push({
        x: struck.point.x,
        y: struck.point.y,
        z: struck.point.z,
        nx: struck.normal.x,
        ny: struck.normal.y,
        nz: struck.normal.z,
        life: struck.soldier ? 0.35 : 8,
      });
      if (sim.impacts.length > 28) sim.impacts.shift();
      if (struck.soldier) {
        const s = struck.soldier;
        s.alive = false;
        s.downT = 0;
        s.scoped = false;
        const owner = sim.soldiers.find((o) => o.id === b.owner);
        sim.events.push({
          t: "down",
          id: s.id,
          name: s.name,
          side: s.side,
          by: b.owner,
          byName: owner ? owner.name : "",
          head: struck.type === "head",
        });
      }
      continue;
    }
    if (b.life < 4.2 && b.y > -8 && travel < 80) next.push(b);
  }
  sim.bullets = next;
}

function sideAlive(sim, side) {
  return sim.soldiers.some((s) => s.side === side && s.alive);
}

function sideCount(sim, side) {
  return sim.soldiers.filter((s) => s.side === side && s.alive).length;
}

function finishRound(sim, winner) {
  sim.roundWinner = winner;
  if (winner === "german") sim.score.german += 1;
  else if (winner === "american") sim.score.american += 1;
  sim.events.push({ t: "round", winner, score: { ...sim.score } });
  if (sim.score.american >= WINS_NEEDED || sim.score.german >= WINS_NEEDED) {
    sim.phase = "matchend";
    sim.matchWinner = sim.score.american === sim.score.german
      ? "draw"
      : sim.score.american > sim.score.german
        ? "american"
        : "german";
    sim.events.push({ t: "match", winner: sim.matchWinner, score: { ...sim.score } });
  } else {
    sim.phase = "roundend";
    sim.phaseT = 2.6;
  }
}

function updatePhase(sim, dt) {
  if (sim.phase === "live") {
    sim.roundClock -= dt;
    if (!sim.closing && sim.roundClock <= 0) {
      sim.closing = true;
      sim.roundClock = CLOSE_SECONDS;
      sim.events.push({ t: "closing" });
    }
    const americans = sideAlive(sim, "american");
    const germans = sideAlive(sim, "german");
    if (!americans || !germans) {
      if (!americans && !germans) finishRound(sim, "draw");
      else finishRound(sim, americans ? "american" : "german");
      return;
    }
    if (sim.closing && sim.roundClock <= 0) {
      const west = sideCount(sim, "american");
      const east = sideCount(sim, "german");
      if (west === east) finishRound(sim, "draw");
      else finishRound(sim, west > east ? "american" : "german");
    }
    return;
  }
  if (sim.phase === "deploy" || sim.phase === "roundend") {
    sim.phaseT -= dt;
    if (sim.phaseT <= 0) {
      if (sim.phase === "roundend") {
        sim.round += 1;
        placeSoldiers(sim);
      }
      sim.phase = "live";
      sim.roundWinner = null;
      sim.roundClock = ROUND_SECONDS;
      sim.closing = false;
    }
  }
}

export function updateSim(sim, dt) {
  const step = Math.min(0.05, Math.max(0, dt));
  sim.time += step;
  if (!sim.freezeBots) updateAI(sim, step);
  if (sim.phase !== "live") {
    for (const s of sim.soldiers) {
      if (!s.order) continue;
      s.order.fire = false;
      if (s.bot) {
        s.order.mx = 0;
        s.order.mz = 0;
        s.order.scope = false;
        s.order.jump = false;
      }
    }
  }
  for (const s of sim.soldiers) {
    s.flash = Math.max(0, s.flash - step);
    if (!s.alive) {
      s.downT = Math.min(1, s.downT + step * 1.8);
      s.scoped = false;
      s.speed = 0;
      s.vx = 0;
      s.vz = 0;
      if (!s.bot && s.order) {
        s.yaw = s.order.yaw;
        s.pitch = clamp(s.order.pitch, -1.15, 1.12);
        s.aimYaw = s.yaw;
        s.aimPitch = s.pitch;
      }
      continue;
    }
    integrateSoldier(sim, s, step);
  }
  updateBullets(sim, step);
  for (const mark of sim.impacts) mark.life -= step;
  sim.impacts = sim.impacts.filter((m) => m.life > 0);
  sim.pings = sim.pings.filter((p) => sim.time - p.time < 2.4);
  updatePhase(sim, step);
  for (const s of sim.soldiers) {
    if (!s.order) continue;
    s.order.fire = false;
    s.order.jump = false;
    s.order.reload = false;
  }
}

export function aimedSoldier(sim) {
  const p = sim.player;
  if (!p || !p.alive) return null;
  const eye = eyeOf(p);
  const dir = directionFromAngles(p.aimYaw, p.aimPitch);
  let best = null;
  for (const s of sim.soldiers) {
    if (s === p || !s.alive) continue;
    const e = eyeOf(s);
    const dx = e.x - eye.x;
    const dy = e.y - eye.y;
    const dz = e.z - eye.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.5 || dist > 220) continue;
    const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / dist;
    if (dot < 0.996) continue;
    if (raycast(eye, dir, dist - 0.2, sim.aabbs)) continue;
    if (!best || dist < best.dist) best = { soldier: s, dist };
  }
  return best;
}

export function rangeTo(sim, s) {
  const eye = eyeOf(s);
  const dir = directionFromAngles(s.aimYaw, s.aimPitch);
  const hit = raycast(eye, dir, 280, sim.aabbs);
  if (!hit) return null;
  return hit.t;
}
