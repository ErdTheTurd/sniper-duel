import { createAudio } from "./audio.js";
import { forwardXZ, rightXZ } from "./bodies.js";
import { createOnline } from "./online.js";
import { channelName, isRoomCode, normalizeRoom, orderPacket } from "./net.js";
import { createRenderer } from "./render.js";
import { aimedSoldier, createMatch, rangeTo, updateSim } from "./sim.js";
import {
  VOLUME_STEPS, SENSE_STEPS, SCOPE_MUL,
  displayName, loadPlate, loadSettings, savePlate, saveSettings,
} from "./soldier.js";
import { createUI } from "./ui.js";

const canvas = document.getElementById("view");
const hud = document.getElementById("hud");
const scope = document.getElementById("scope");
const stage = document.getElementById("stage");

const audio = createAudio();
const renderer = createRenderer(canvas);
const keys = new Set();

let sim = null;
let scriptLock = false;
let mode = "duel";
let paused = false;
let aimYaw = 0;
let aimPitch = 0;
let stance = "crouch";
let scoping = false;
let breathing = false;
let fireQueued = false;
let jumpQueued = false;
let reloadQueued = false;
let roundSeen = 0;
let settle = 0;
let leaving = false;
let last = performance.now();
let announced = 0;
let online = null;

const ui = createUI(stage, hud, scope, {
  loadPlate,
  loadSettings,
  savePlate(plate) {
    const saved = savePlate(plate);
    return saved;
  },
  saveSettings,
  onVolume(index) {
    audio.setVolume(VOLUME_STEPS[index] ?? 0.78);
  },
  startMatch(nextMode) {
    begin(nextMode);
  },
  onArm() {
    audio.wind(2.4);
  },
  resume() {
    if (!sim || sim.phase === "matchend") return;
    paused = false;
    requestLock();
  },
  leave() {
    if (sim && sim.online && online) {
      if (sim.phase === "matchend") online.backToRoom();
      else online.leaveField();
      return;
    }
    leaveMatch();
  },
  again() {
    if (sim && sim.online && online) online.rematch();
    else begin(mode);
  },
  createRoom() { online?.createRoom(); },
  joinRoom(code) { online?.joinRoom(code); },
  setSide(side) { online?.setSide(side); },
  setMode(next) { online?.setMode(next); },
  setArrows(on) { online?.setArrows(on); },
  soloArrows() {
    if (!sim || sim.online) return null;
    return sim.arrows !== false;
  },
  toggleArrows() {
    if (!sim || sim.online) return;
    sim.arrows = sim.arrows === false;
    saveSettings({ ...loadSettings(), arrows: sim.arrows });
  },
  startOnline() { online?.startMatch(); },
  leaveRoom() {
    leaving = true;
    online?.leaveRoom();
    leaving = false;
  },
  copyCode() { return online?.copyCode(); },
  copyLink() { return online?.copyLink(); },
  fieldNote() {
    return sim && sim.online ? "Your rifle is down. The other bank does not wait." : "";
  },
  hosting() {
    if (!sim || !sim.online || !online) return true;
    return online.isHost();
  },
});

online = createOnline({
  plate: loadPlate,
  note: (text) => ui.note(text),
  banner: (text, ms) => ui.banner(text, ms),
  screen: (name) => ui.setScreen(name),
  screenName: () => ui.screen,
  lobby: (model) => ui.updateLobby(model),
  error: (text) => ui.setWireError(text),
  drain,
  sim: () => sim,
  attach(next) {
    sim = next;
    aimYaw = next.player.yaw;
    aimPitch = next.player.pitch;
    stance = next.player.stance;
    scoping = false;
    breathing = false;
    paused = false;
    roundSeen = next.round;
    announced = next.round;
    settle = 0;
    leaving = false;
    ui.setScreen("play");
    ui.banner(`Round ${next.round}`, 1600);
  },
  detach() {
    sim = null;
    paused = false;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  },
  resetAim(yaw, pitch, nextStance) {
    aimYaw = yaw;
    aimPitch = pitch;
    if (nextStance) stance = nextStance;
    if (sim) roundSeen = sim.round;
  },
  unlock() {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  },
});

audio.setVolume(VOLUME_STEPS[loadSettings().volume] ?? 0.78);

function begin(nextMode) {
  const plate = loadPlate();
  if (!plate) {
    ui.setScreen("create");
    return;
  }
  mode = nextMode === "team" ? "team" : "duel";
  sim = createMatch(plate, mode, (Math.random() * 0x7fffffff) >>> 0);
  sim.arrows = loadSettings().arrows !== false;
  aimYaw = sim.player.yaw;
  aimPitch = sim.player.pitch;
  stance = sim.player.stance;
  scoping = false;
  breathing = false;
  paused = false;
  roundSeen = sim.round;
  settle = 0;
  announced = 0;
  leaving = false;
  ui.setScreen("play");
  ui.banner(`Round ${sim.round}`, 1600);
  announced = sim.round;
}

function leaveMatch() {
  leaving = true;
  paused = false;
  sim = null;
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  ui.setScreen("menu");
  leaving = false;
}

function requestLock() {
  if (!sim || ui.screen !== "play" || sim.phase === "matchend") return;
  const lock = canvas.requestPointerLock();
  if (lock && typeof lock.catch === "function") lock.catch(() => {});
}

function applyOrder() {
  const player = sim.player;
  if (sim.round !== roundSeen) {
    roundSeen = sim.round;
    aimYaw = player.yaw;
    aimPitch = player.pitch;
    stance = player.stance;
  }
  const order = player.order;
  const f = forwardXZ(aimYaw);
  const r = rightXZ(aimYaw);
  let mx = 0;
  let mz = 0;
  if (keys.has("KeyW")) { mx += f.x; mz += f.z; }
  if (keys.has("KeyS")) { mx -= f.x; mz -= f.z; }
  if (keys.has("KeyD")) { mx += r.x; mz += r.z; }
  if (keys.has("KeyA")) { mx -= r.x; mz -= r.z; }
  order.mx = mx;
  order.mz = mz;
  order.yaw = aimYaw;
  order.pitch = aimPitch;
  order.stance = stance;
  order.scope = scoping && player.alive;
  order.breath = breathing;
  order.jump = jumpQueued;
  order.fire = fireQueued;
  if (
    fireQueued && sim.online && online && !online.isHost()
    && player.alive && player.ammo > 0 && player.bolt <= 0 && player.reload <= 0 && sim.phase === "live"
  ) {
    audio.shot(false);
    player.flash = 0.08;
  }
  order.reload = reloadQueued;
  jumpQueued = false;
  fireQueued = false;
  reloadQueued = false;
}

function drain(events) {
  for (const ev of events) {
    if (ev.t === "shot") {
      const mine = ev.id === "player";
      audio.shot(!mine);
      if (mine) renderer.punch(0.034);
      else renderer.punch(0.008);
      if (!mine) ui.note("A rifle, across the water.");
    } else if (ev.t === "bolt" && ev.id === "player") audio.bolt();
    else if (ev.t === "whiz") {
      if (!ev.id || ev.id === "player") {
        audio.whiz();
        renderer.hurt();
        ui.note("Close. The air tore.");
      }
    } else if (ev.t === "down") {
      audio.down();
      const fell = ev.byName ? `${ev.name} is down. ${ev.byName}.` : `${ev.name} is down.`;
      if (ev.id === "player") {
        renderer.hurt();
        ui.stampDown();
        ui.note("You are down.");
      } else {
        renderer.punch(0.012);
        ui.note(fell);
      }
    } else if (ev.t === "closing") {
      ui.banner("The banks close.", 2200);
    } else if (ev.t === "round") {
      const text = ev.winner === "draw"
        ? "Blank round."
        : ev.winner === "american"
          ? "The round goes to the Americans."
          : "The round goes to the Germans.";
      ui.banner(text, 2400);
    } else if (ev.t === "match") {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      settle = 50;
    }
  }
  events.length = 0;
}

function lookText() {
  const hit = aimedSoldier(sim);
  if (!hit) return "";
  const s = hit.soldier;
  const name = displayName(s.plate);
  const rifle = sim.online && s.bot ? " · rifle" : "";
  return s.side === sim.player.side ? `${name}, ours${rifle}` : `${name}${rifle}`;
}

function rangeText() {
  if (!sim.player.scoped) return "";
  const dist = rangeTo(sim, sim.player);
  if (dist == null) return "far";
  return `${Math.round(dist)} m`;
}

function driftText() {
  const yaw = sim.player.aimYaw;
  const wind = sim.wind.x * Math.cos(yaw) + sim.wind.z * -Math.sin(yaw);
  if (wind > 0.35) return "Holds right";
  if (wind < -0.35) return "Holds left";
  return "Holds quiet";
}

function idleMotion() {
  if (!sim) return;
  const order = sim.player.order;
  order.mx = 0;
  order.mz = 0;
  order.scope = false;
  order.breath = false;
  order.fire = false;
  order.jump = false;
  order.reload = false;
  order.yaw = aimYaw;
  order.pitch = aimPitch;
  order.stance = stance;
}

function tick(dt, force) {
  if (!sim || ui.screen !== "play") return;
  if (online && online.inMatch() && sim.online) {
    const locked = document.pointerLockElement === canvas || scriptLock;
    const playing = !paused && sim.phase !== "matchend" && (locked || force);
    if (playing) applyOrder();
    else idleMotion();
    const roundBefore = sim.round;
    online.step(dt);
    if (sim && sim.round !== roundBefore) {
      aimYaw = sim.player.yaw;
      aimPitch = sim.player.pitch;
      stance = sim.player.stance;
      roundSeen = sim.round;
    }
    if (sim.phase === "matchend" && settle > 0) settle -= 1;
    audio.wind(Math.hypot(sim.wind.x, sim.wind.z));
    if (sim.phase === "live" && announced !== sim.round) {
      ui.banner(`Round ${sim.round}`, 1400);
      announced = sim.round;
    }
    ui.sync(sim, {
      paused,
      locked: locked || force,
      needsLock: !locked && !paused,
      lookText: lookText(),
      rangeText: rangeText(),
      driftText: driftText(),
    });
    return;
  }
  const locked = document.pointerLockElement === canvas || scriptLock;
  const playing = !paused && sim.phase !== "matchend" && (locked || force);
  if (playing) applyOrder();
  const settling = sim.phase === "matchend" && settle > 0;
  if (playing || settling) {
    updateSim(sim, dt);
    if (settling) settle -= 1;
    audio.wind(Math.hypot(sim.wind.x, sim.wind.z));
    drain(sim.events);
    if (sim.phase === "live" && announced !== sim.round) {
      ui.banner(`Round ${sim.round}`, 1400);
      announced = sim.round;
    }
  }
  ui.sync(sim, {
    paused,
    locked: locked || force,
    needsLock: !locked && !paused,
    lookText: lookText(),
    rangeText: rangeText(),
    driftText: driftText(),
  });
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tick(dt, false);
  if (sim && ui.screen === "play") renderer.render(sim);
  else if (ui.screen === "menu") renderer.renderMenu((now || 0) / 1000);
  requestAnimationFrame(frame);
}

window.addEventListener("resize", () => {
  renderer.resize();
  ui.rebuildScope();
});

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.target instanceof HTMLInputElement) return;
  keys.add(event.code);
  if (ui.screen !== "play" || !sim) return;
  if (event.code === "Escape") {
    paused = true;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  } else if (event.code === "ControlLeft" || event.code === "ControlRight") {
    stance = stance === "crouch" ? "stand" : "crouch";
  } else if (event.code === "KeyC") {
    stance = stance === "prone" ? "stand" : "prone";
  } else if (event.code === "Space") {
    jumpQueued = true;
    event.preventDefault();
  } else if (event.code === "KeyR") reloadQueued = true;
  else if (event.code === "ShiftLeft" || event.code === "ShiftRight") breathing = true;
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
  if (event.code === "ShiftLeft" || event.code === "ShiftRight") breathing = false;
});

window.addEventListener("blur", () => {
  keys.clear();
  breathing = false;
  scoping = false;
});

canvas.addEventListener("mousedown", (event) => {
  if (ui.screen !== "play" || !sim) return;
  audio.ensure();
  if (document.pointerLockElement !== canvas) {
    if (!paused && sim.phase !== "matchend") requestLock();
    return;
  }
  if (event.button === 0) fireQueued = true;
  if (event.button === 2) scoping = true;
});

window.addEventListener("mouseup", (event) => {
  if (event.button === 2) scoping = false;
});

canvas.addEventListener("contextmenu", (event) => event.preventDefault());

document.addEventListener("pointerlockchange", () => {
  const locked = document.pointerLockElement === canvas;
  if (!locked) scoping = false;
  if (!locked && sim && ui.screen === "play" && !leaving && sim.phase !== "matchend" && !paused) {
    paused = true;
  }
});

window.addEventListener("mousemove", (event) => {
  if (document.pointerLockElement !== canvas || !sim || paused) return;
  const settings = loadSettings();
  const hip = SENSE_STEPS[settings.sense] ?? 0.002;
  const sens = sim.player.scoped ? hip * (SCOPE_MUL[settings.scopeSense] ?? 0.5) : hip;
  const invert = settings.invert ? -1 : 1;
  aimYaw -= event.movementX * sens;
  aimPitch -= event.movementY * sens * invert;
  aimPitch = Math.max(-1.15, Math.min(1.12, aimPitch));
});

window.__duel = {
  get sim() { return sim; },
  get screen() { return ui.screen; },
  start(next) { begin(next || "duel"); },
  menu() { leaveMatch(); },
  open(name) { ui.setScreen(name); },
  pose(x, y, z, yaw = aimYaw, pitch = 0) {
    if (!sim) return;
    const p = sim.player;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vy = 0;
    aimYaw = yaw;
    aimPitch = pitch;
    p.yaw = yaw;
    p.pitch = pitch;
    p.aimYaw = yaw;
    p.aimPitch = pitch;
    p.order.yaw = yaw;
    p.order.pitch = pitch;
  },
  stance(next) { stance = next; },
  scope(on) { scoping = !!on; },
  breath(on) { breathing = !!on; },
  fire() { fireQueued = true; },
  freeze(on) { if (sim) sim.freezeBots = !!on; },
  hold(on) { scriptLock = !!on; if (on) paused = false; },
  quiet() { ui.quiet(); },
  room: channelName,
  packet() { return sim ? orderPacket(sim.player, Math.round(sim.time * 60)) : null; },
  online() { return online ? online.debug() : null; },
  createRoom() { return online.createRoom(); },
  joinRoom(code) { return online.joinRoom(code); },
  startOnline() { return online.startMatch(); },
  step(n = 1, dt = 1 / 60) {
    for (let i = 0; i < n; i++) tick(dt, true);
    if (sim) renderer.render(sim);
  },
};

const bootRoom = normalizeRoom(new URLSearchParams(location.search).get("room"));
if (isRoomCode(bootRoom)) ui.queueRoom(bootRoom);

requestAnimationFrame(frame);
