import { flightY, solveSightPitch } from "../js/ballistics.js";
import { stanceHeight } from "../js/bodies.js";
import { blocked, moveBody, raycast } from "../js/collide.js";
import {
  CONTROL_HINTS, CONTROL_SPEC, LOOK_SPIKE,
  aimDelta, crouchToggle, keyAction, movementFromKeys, scopeHeld, steadyBreath,
} from "../js/input.js";
import { channelName, orderPacket } from "../js/net.js";
import { createMatch, updateSim } from "../js/sim.js";
import { WORLD } from "../js/world.js";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function near(a, b, eps, msg) {
  if (Math.abs(a - b) > eps) throw new Error(`${msg}: ${a} vs ${b}`);
}

const y80 = flightY(80, solveSightPitch(80, 0));
near(y80, 0, 0.05, "zero at 80m");
const y140 = flightY(140, solveSightPitch(140, 0.4));
near(y140, 0.4, 0.08, "solve 140m");
const low = flightY(150, 0);
assert(low < -0.35, `expected drop at 150m, got ${low}`);

function body(x, y, z) {
  return { x, y, z, vy: 0, radius: 0.32, height: 1.74, grounded: true };
}

for (const spawn of WORLD.spawns) {
  const b = body(spawn.x, spawn.y, spawn.z);
  b.height = stanceHeight("crouch");
  assert(!blocked(b.x, b.y, b.z, b.height, b.radius, WORLD.aabbs), `spawn blocked ${spawn.side} ${spawn.home} ${spawn.x},${spawn.z}`);
  if (spawn.home === "ground") assert(spawn.y < 1.2 && spawn.y > -0.2, `ground spawn height ${spawn.y} at ${spawn.x},${spawn.z}`);
  if (spawn.home === "high") assert(spawn.y > 2.4, `high spawn height ${spawn.y} at ${spawn.x},${spawn.z}`);
}

const postProblems = [];
for (const post of WORLD.posts) {
  for (const point of [post.safe, post.peek]) {
    if (blocked(point.x, point.y, point.z, 1.74, 0.32, WORLD.aabbs)) {
      postProblems.push(`post ${post.id} blocked ${point.x},${point.z} y=${point.y.toFixed(2)}`);
    }
    if (post.home === "high" && point.y <= 2.4) postProblems.push(`post ${post.id} not high (${point.y})`);
    if (post.home !== "high" && point.y >= 1.2) postProblems.push(`post ${post.id} left the ground (${point.y})`);
  }
  const o = { x: post.safe.x, y: post.safe.y + 1.2, z: post.safe.z };
  const dx = post.peek.x - post.safe.x;
  const dz = post.peek.z - post.safe.z;
  const dist = Math.hypot(dx, dz) || 1;
  const hit = raycast(o, { x: dx / dist, y: 0, z: dz / dist }, dist, WORLD.aabbs);
  if (hit && hit.t < dist - 0.3) postProblems.push(`post ${post.id} peek is walled off (${hit.t.toFixed(2)})`);
}
assert(postProblems.length === 0, postProblems.join("\n"));

let lane = raycast(
  { x: -32, y: 1.6, z: 0 },
  { x: 1, y: 0, z: 0 },
  64,
  WORLD.aabbs,
);
assert(!lane || lane.t > 60, `road lane blocked at ${lane && lane.t}`);

function climbUntil(startX, z, dir, pred) {
  const b = body(startX, 0, z);
  for (let i = 0; i < 700; i++) {
    moveBody(b, 0.016, WORLD.aabbs, dir * 3.1, 0);
    if (pred(b)) return b;
  }
  return b;
}

const tower = climbUntil(-69.3, 4, 1, (b) => b.y > 5.6 && b.x > -58);
assert(tower.y > 5.6 && tower.x > -58, `tower stairs ended at x=${tower.x.toFixed(2)} y=${tower.y.toFixed(2)}`);
const eye = { x: tower.x, y: tower.y + 1.6, z: tower.z };
const view = raycast(eye, { x: 1, y: 0, z: 0 }, 80, WORLD.aabbs);
assert(!view || view.t > 30, `tower window blocked at ${view && view.t}`);

const loft = climbUntil(70.4, -6, -1, (b) => b.y > 2.9 && b.x < 60);
assert(loft.y > 2.9 && loft.x < 60, `barn stairs ended at x=${loft.x.toFixed(2)} y=${loft.y.toFixed(2)}`);

const westPosts = WORLD.posts.filter((p) => p.side === "american" && p.home === "ground");
const eastPosts = WORLD.posts.filter((p) => p.side === "german" && p.home === "ground");
let lanes = 0;
for (const a of westPosts) {
  for (const b of eastPosts) {
    if (lineOf(a.peek, b.peek)) lanes += 1;
  }
}
assert(lanes >= 2, `only ${lanes} ground sightlines`);

function lineOf(a, b) {
  const o = { x: a.x, y: a.y + 1.6, z: a.z };
  const dx = b.x - a.x;
  const dy = b.y + 1.4 - o.y;
  const dz = b.z - a.z;
  const dist = Math.hypot(dx, dy, dz);
  return !raycast(o, { x: dx / dist, y: dy / dist, z: dz / dist }, dist - 0.4, WORLD.aabbs);
}

const sim = createMatch({ name: "Merritt", side: "american", scarf: 1, helmet: 0 }, "duel", 11);
assert(sim.soldiers.length === 2, "duel headcount");
const team = createMatch({ name: "Merritt", side: "german", helmet: 1 }, "team", 12);
assert(team.soldiers.length === 6, "team headcount");
assert(team.soldiers.filter((s) => s.side === "german").length === 3, "german side");
assert(team.player.side === "german", "player side");

sim.phase = "live";
sim.freezeBots = true;
sim.wind.x = 0;
sim.wind.z = 0;
const player = sim.player;
const foe = sim.soldiers.find((s) => s.bot);
player.x = -30;
player.y = 0;
player.z = 0;
player.stance = "stand";
player.height = 1.74;
player.alive = true;
foe.x = 30;
foe.y = 0;
foe.z = 0;
foe.stance = "stand";
foe.height = 1.74;
foe.alive = true;
const dx = foe.x - player.x;
const dz = foe.z - player.z;
const dist = Math.hypot(dx, dz);
const yaw = Math.atan2(-dx, -dz);
const pitch = solveSightPitch(dist, foe.y + 0.9 - (player.y + 1.6));
player.order.yaw = yaw;
player.order.pitch = pitch;
player.order.scope = true;
player.order.breath = true;
player.order.stance = "stand";
player.order.fire = true;
for (let i = 0; i < 50; i++) {
  updateSim(sim, 0.016);
  player.order.scope = true;
  player.order.breath = true;
  player.order.fire = false;
  player.order.yaw = yaw;
  player.order.pitch = pitch;
}
assert(!foe.alive, "aimed shot should down the other rifle");
assert(sim.score.american === 1, `round score ${sim.score.american}`);
assert(sim.phase === "roundend" || sim.phase === "deploy" || sim.phase === "live", sim.phase);

const fight = createMatch({ name: "Ellis", side: "american" }, "duel", 99);
fight.wind.x = 0;
fight.wind.z = 0;
fight.phase = "live";
const shooter = fight.soldiers.find((s) => s.bot);
const victim = fight.player;
shooter.x = 22;
shooter.y = 0;
shooter.z = 2;
shooter.stance = "stand";
shooter.height = 1.74;
shooter.yaw = Math.PI / 2;
shooter.home = "ground";
shooter.ai = {
  state: "aim",
  timer: 0,
  post: { id: "hold", safe: { x: 22, y: 0, z: 2 }, peek: { x: 22, y: 0, z: 2 } },
  targetId: null,
  known: null,
  aware: 0,
  settle: 0,
  react: 0.25,
  stuck: 0,
  lost: 0,
};
victim.x = -22;
victim.y = 0;
victim.z = 2;
victim.stance = "stand";
victim.height = 1.74;
victim.order.yaw = -Math.PI / 2;
victim.order.pitch = 0;
victim.order.stance = "stand";
victim.order.mx = 0;
victim.order.mz = 0;
let fired = false;
for (let i = 0; i < 400; i++) {
  victim.order.yaw = -Math.PI / 2;
  victim.order.pitch = 0;
  victim.order.stance = "stand";
  victim.order.mx = 0;
  victim.order.mz = 0;
  updateSim(fight, 0.016);
  if (fight.events.some((e) => e.t === "shot" && e.id === shooter.id)) fired = true;
  if (fired) break;
}
assert(
  fired,
  `bot never fired (state=${shooter.ai.state} aware=${shooter.ai.aware.toFixed(2)} yaw=${shooter.yaw.toFixed(2)} ammo=${shooter.ammo} pos=${shooter.x.toFixed(1)},${shooter.z.toFixed(1)})`,
);

const stall = createMatch({ name: "Ellis", side: "american" }, "team", 4);
stall.phase = "live";
stall.freezeBots = true;
stall.roundClock = 0.02;
stall.closing = false;
updateSim(stall, 0.05);
assert(stall.closing === true && stall.phase === "live", `closing should start, phase=${stall.phase}`);
assert(stall.events.some((e) => e.t === "closing"), "closing event");
stall.roundClock = 0.01;
updateSim(stall, 0.05);
assert(stall.phase === "roundend", `close should end the round, phase=${stall.phase}`);
assert(stall.roundWinner === "draw", `even banks should blank, winner=${stall.roundWinner}`);
assert(stall.score.american === 0 && stall.score.german === 0, "blank close scores nothing");

assert(channelName("east-bank") === "sniper-duel:east-bank", "channel name");
assert(channelName("bad room!") === "sniper-duel:badroom", "channel cleaned");
const packet = orderPacket({
  id: "player",
  order: { mx: 1, mz: 0, jump: false, stance: "crouch", yaw: 0.2, pitch: 0, scope: true, breath: false, fire: false, reload: false },
}, 4);
assert(packet.kind === "order" && packet.scope === true && packet.seq === 4 && packet.id === "player", "order packet");

const scheme = [...CONTROL_SPEC, ...CONTROL_HINTS].map((row) => row.join(" ")).join("\n");
assert(/W A S D/.test(scheme) && /WASD/.test(scheme), "move keys are listed");
assert(/Left click/.test(scheme) && /LMB/.test(scheme), "fire is listed");
assert(/Right click/.test(scheme) && /Shift or E/.test(scheme), "scope keys are listed");
assert(/RMB \/ Shift \/ E/.test(scheme), "hint shows the scope fallback");
assert(/\bC\b/.test(scheme) && /Crouch/.test(scheme), "crouch is listed");
assert(!/ctrl|prone|jump|space|breath/i.test(scheme), "obscure keys are gone");
assert(keyAction("KeyC") === "crouch" && keyAction("KeyR") === "reload" && keyAction("Escape") === "pause", "key actions");
assert(keyAction("ControlLeft") === "" && keyAction("Space") === "" && keyAction("KeyC") !== "prone", "ctrl, jump, and prone are not bound");
assert(crouchToggle("crouch") === "stand" && crouchToggle("stand") === "crouch" && crouchToggle("prone") === "crouch", "c toggles crouch");
assert(!scopeHeld(new Set(["ControlLeft", "Space", "KeyC"]), false), "old keys do not scope");
assert(scopeHeld(new Set(["ShiftLeft"]), false) && scopeHeld(new Set(["ShiftRight"]), false), "shift scopes");
assert(scopeHeld(new Set(["KeyE"]), false) && scopeHeld(new Set(), true), "e and the right button scope");
assert(!scopeHeld(new Set(), false), "nothing held is not scoped");
const ahead = movementFromKeys(new Set(["KeyW"]), 0);
near(ahead.mx, 0, 1e-6, "w x");
near(ahead.mz, -1, 1e-6, "w z");
const cancel = movementFromKeys(new Set(["KeyW", "KeyS"]), 0);
near(cancel.mx, 0, 1e-6, "cancel x");
near(cancel.mz, 0, 1e-6, "cancel z");
const strafe = movementFromKeys(new Set(["KeyD"]), 0);
near(strafe.mx, 1, 1e-6, "d x");
near(strafe.mz, 0, 1e-6, "d z");
const hip = 0.002;
const openLook = aimDelta(100, -40, hip, 0.5, false, false);
const glassLook = aimDelta(100, -40, hip, 0.5, true, false);
assert(openLook.yaw === -0.2 && openLook.pitch === 0.08, "unscoped look is direct");
assert(Math.abs(glassLook.yaw) === Math.abs(openLook.yaw) * 0.5, "scope look is steadier");
const tiny = aimDelta(1, -1, hip, 0.5, false, false);
assert(tiny.yaw !== 0 && tiny.pitch !== 0, "no dead zone");
const spiked = aimDelta(LOOK_SPIKE * 8, 0, hip, 0.5, false, false);
const capped = aimDelta(LOOK_SPIKE, 0, hip, 0.5, false, false);
assert(spiked.yaw === capped.yaw, "look spike is capped");
const flipped = aimDelta(0, 10, hip, 0.5, false, true);
assert(flipped.pitch === -aimDelta(0, 10, hip, 0.5, false, false).pitch, "invert flips pitch");
assert(steadyBreath(true, 0) && steadyBreath(true, 0.4) && !steadyBreath(true, 2) && !steadyBreath(false, 0), "still glass steadies");

console.log("logic tests passed");
console.log("tower", tower.x.toFixed(2), tower.y.toFixed(2), "loft", loft.x.toFixed(2), loft.y.toFixed(2), "lanes", lanes);
