import { createAudio } from "./audio.js";
import {
  aimDelta, crouchToggle, keyAction, movementFromKeys, scopeHeld, steadyBreath,
} from "./input.js";
import { channelName, orderPacket } from "./net.js";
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
let aimHold = false;
let engaged = false;
let everLocked = false;
let skipLook = false;
let aimYaw = 0;
let aimPitch = 0;
let stance = "crouch";
let mouseScope = false;
let scriptBreath = false;
let fireQueued = false;
let reloadQueued = false;
let roundSeen = 0;
let settle = 0;
let leaving = false;
let last = performance.now();
let announced = 0;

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
    engage();
  },
  leave() {
    leaveMatch();
  },
  again() {
    begin(mode);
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
  aimYaw = sim.player.yaw;
  aimPitch = sim.player.pitch;
  stance = sim.player.stance;
  mouseScope = false;
  scriptBreath = false;
  paused = false;
  aimHold = false;
  engaged = false;
  everLocked = false;
  skipLook = true;
  keys.clear();
  roundSeen = sim.round;
  settle = 0;
  announced = 0;
  leaving = false;
  ui.setScreen("play");
  ui.banner(`Round ${sim.round}`, 1600);
  announced = sim.round;
  // The menu click is still the user gesture, so the picture can take the cursor now.
  requestLock();
}

function leaveMatch() {
  leaving = true;
  paused = false;
  aimHold = false;
  engaged = false;
  mouseScope = false;
  keys.clear();
  sim = null;
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  ui.setScreen("menu");
  leaving = false;
}

function engage() {
  if (!sim || ui.screen !== "play" || sim.phase === "matchend") return;
  paused = false;
  aimHold = false;
  engaged = true;
  audio.ensure();
  requestLock();
}

function requestLock() {
  if (!sim || ui.screen !== "play" || sim.phase === "matchend") return;
  let pending = null;
  try {
    pending = canvas.requestPointerLock();
  } catch {
    pending = null;
  }
  const dropped = () => {
    if (!sim || ui.screen !== "play" || leaving || paused) return;
    if (sim.phase === "matchend") return;
    if (document.pointerLockElement === canvas) return;
    aimHold = !engaged;
  };
  if (pending && typeof pending.then === "function") {
    pending.then(() => {
      if (!sim || ui.screen !== "play") return;
      aimHold = false;
      engaged = true;
      everLocked = true;
      skipLook = true;
    }).catch(dropped);
  } else {
    requestAnimationFrame(dropped);
  }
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
  const move = movementFromKeys(keys, aimYaw);
  order.mx = move.mx;
  order.mz = move.mz;
  order.yaw = aimYaw;
  order.pitch = aimPitch;
  order.stance = stance;
  order.scope = scopeHeld(keys, mouseScope) && player.alive;
  order.breath = scriptBreath || steadyBreath(order.scope, player.speed);
  order.jump = false;
  order.fire = fireQueued;
  order.reload = reloadQueued;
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
      audio.whiz();
      renderer.hurt();
      ui.note("Close. The air tore.");
    } else if (ev.t === "down") {
      audio.down();
      if (ev.id === "player") {
        renderer.hurt();
        ui.stampDown();
        ui.note("You are down.");
      } else {
        renderer.punch(0.012);
        ui.note(`${ev.name} is down.`);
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
  return s.side === sim.player.side ? `${name}, ours` : name;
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

function tick(dt, force) {
  if (!sim || ui.screen !== "play") return;
  const locked = document.pointerLockElement === canvas || scriptLock;
  const gate = aimHold && !scriptLock;
  const playing = force || (!paused && !gate && sim.phase !== "matchend" && (locked || engaged || scriptLock));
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
    needsLock: aimHold && !scriptLock,
    lockLabel: everLocked ? "Click to resume" : "Click to aim",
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
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
  keys.add(event.code);
  if (ui.screen !== "play" || !sim || sim.phase === "matchend") return;
  if (event.code === "Escape") {
    paused = true;
    aimHold = false;
    mouseScope = false;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    return;
  }
  if (paused || aimHold) return;
  const action = keyAction(event.code);
  if (action === "crouch") stance = crouchToggle(stance);
  else if (action === "reload") reloadQueued = true;
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

window.addEventListener("blur", () => {
  keys.clear();
  mouseScope = false;
  scriptBreath = false;
});

function onSheet(event) {
  return event.target instanceof Element && !!event.target.closest(".return-sheet");
}

window.addEventListener("mousedown", (event) => {
  if (ui.screen !== "play" || !sim || sim.phase === "matchend") return;
  if (onSheet(event)) return;
  audio.ensure();
  const locked = document.pointerLockElement === canvas;
  if (!locked) {
    if (paused || aimHold || !engaged) {
      engage();
      return;
    }
    requestLock();
  }
  if (paused || aimHold) return;
  if (event.button === 0) fireQueued = true;
  if (event.button === 2) mouseScope = true;
});

window.addEventListener("mouseup", (event) => {
  if (event.button === 2) mouseScope = false;
});

window.addEventListener("contextmenu", (event) => {
  if (ui.screen === "play") event.preventDefault();
});

document.addEventListener("pointerlockchange", () => {
  const locked = document.pointerLockElement === canvas;
  if (locked) {
    aimHold = false;
    engaged = true;
    everLocked = true;
    skipLook = true;
    return;
  }
  mouseScope = false;
  if (!sim || ui.screen !== "play" || leaving || paused || sim.phase === "matchend") return;
  aimHold = true;
});

window.addEventListener("mousemove", (event) => {
  if (!sim || paused || aimHold || ui.screen !== "play") return;
  const locked = document.pointerLockElement === canvas;
  if (!locked && !engaged && !scriptLock) return;
  if (locked && skipLook) {
    skipLook = false;
    return;
  }
  const settings = loadSettings();
  const hip = SENSE_STEPS[settings.sense] ?? 0.002;
  const mul = SCOPE_MUL[settings.scopeSense] ?? 0.5;
  const delta = aimDelta(event.movementX, event.movementY, hip, mul, !!sim.player.scoped, !!settings.invert);
  aimYaw += delta.yaw;
  aimPitch += delta.pitch;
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
  scope(on) { mouseScope = !!on; },
  breath(on) { scriptBreath = !!on; },
  fire() { fireQueued = true; },
  freeze(on) { if (sim) sim.freezeBots = !!on; },
  hold(on) {
    scriptLock = !!on;
    if (on) {
      paused = false;
      aimHold = false;
      engaged = true;
    }
  },
  quiet() { ui.quiet(); },
  room: channelName,
  packet() { return sim ? orderPacket(sim.player, Math.round(sim.time * 60)) : null; },
  step(n = 1, dt = 1 / 60) {
    for (let i = 0; i < n; i++) tick(dt, true);
    if (sim) renderer.render(sim);
  },
};

requestAnimationFrame(frame);
