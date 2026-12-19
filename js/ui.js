import { CONTROL_HINTS, CONTROL_SPEC } from "./input.js";
import { drawLogo } from "./logo.js";
import { portraitSvg, rifleSvg } from "./portrait.js";
import {
  HELMETS, FACES, NOSES, EYES, BROWS, HAIR, SCARS, CLOTH, SCARVES, WRAPS,
  displayName, normalizePlate, randomPlate, defaultPlate,
} from "./soldier.js";
import { holdover } from "./ballistics.js";
import { foeBearings, edgeSpot } from "./arrows.js";

function el(html) {
  const node = document.createElement("div");
  node.innerHTML = html.trim();
  return node.firstElementChild;
}

function tally(n) {
  const marks = n ? [0, 1, 2].slice(0, n).map(() => `<i class="cut"></i>`).join("") : "0";
  return `<span class="tally">${marks}</span>`;
}

export function createUI(stage, hud, scope, hooks) {
  let screen = "menu";
  let draft = null;
  let bannerUntil = 0;
  let bannerText = "";
  let downUntil = 0;
  let cardKind = "";
  let wireError = "";
  let prefillCode = "";
  let lobbyModel = null;
  let intent = null;
  const lines = [];

  function setScreen(name) {
    screen = name;
    cardKind = "";
    const playing = name === "play";
    document.body.classList.toggle("is-play", playing);
    document.body.classList.toggle("is-menu", name === "menu");
    if (!playing) document.body.classList.remove("is-scoped");
    hud.hidden = !playing;
    scope.hidden = true;
    paint();
    hooks.onScreen?.(name);
  }

  function paint() {
    if (screen === "menu") stage.replaceChildren(menuNode());
    else if (screen === "create") stage.replaceChildren(creatorNode());
    else if (screen === "controls") stage.replaceChildren(controlsNode());
    else if (screen === "online") stage.replaceChildren(onlineNode());
    else if (screen === "lobby") stage.replaceChildren(lobbyNode());
    else stage.replaceChildren();
  }

  const MENU = [
    { id: "duel", label: "Duel 1v1" },
    { id: "team", label: "Team 3v3" },
    { id: "online", label: "Online" },
    { id: "create", label: "Soldier" },
    { id: "controls", label: "Controls" },
  ];
  let menuIndex = 0;

  function goMenu(id) {
    hooks.onArm?.();
    if (id === "create") {
      draft = hooks.loadPlate() || defaultPlate();
      setScreen("create");
      return;
    }
    if (id === "controls") {
      setScreen("controls");
      return;
    }
    if (id === "online") {
      if (!hooks.loadPlate()) {
        intent = "online";
        draft = defaultPlate();
        setScreen("create");
        return;
      }
      setScreen("online");
      return;
    }
    if (!hooks.loadPlate()) {
      draft = defaultPlate();
      setScreen("create");
      return;
    }
    hooks.startMatch(id);
  }

  function menuNode() {
    const plate = hooks.loadPlate();
    const saved = plate
      ? `<aside class="front-tag">${portraitSvg(plate, "menu-face")}<p>${displayName(plate)}</p><p>${plate.side === "german" ? "German" : "American"}</p></aside>`
      : "";
    const buttons = MENU.map((item, i) =>
      `<button type="button" data-go="${item.id}" class="${i === menuIndex ? "on" : ""}"><span>${item.label}</span></button>`).join("");
    const node = el(`<section class="front">
      <div class="front-scrim"></div>
      <div class="front-copy">
        <canvas class="logo" width="8" height="8" aria-label="Sniper Duel"></canvas>
        <p class="front-line">One shot. First to three.</p>
        <nav class="main-menu">${buttons}</nav>
      </div>
      ${saved}
    </section>`);
    const logo = node.querySelector(".logo");
    drawLogo(logo);
    node.querySelectorAll("[data-go]").forEach((btn, i) => {
      btn.addEventListener("mouseenter", () => {
        menuIndex = i;
        node.querySelectorAll("[data-go]").forEach((other, n) => other.classList.toggle("on", n === i));
      });
      btn.addEventListener("click", () => goMenu(btn.dataset.go));
    });
    return node;
  }

  window.addEventListener("keydown", (event) => {
    if (screen !== "menu") return;
    if (event.target instanceof HTMLInputElement) return;
    if (event.code === "ArrowDown" || event.code === "KeyS") {
      menuIndex = (menuIndex + 1) % MENU.length;
      paint();
      event.preventDefault();
    } else if (event.code === "ArrowUp" || event.code === "KeyW") {
      menuIndex = (menuIndex - 1 + MENU.length) % MENU.length;
      paint();
      event.preventDefault();
    } else if (event.code === "Enter" || event.code === "Space") {
      goMenu(MENU[menuIndex].id);
      event.preventDefault();
    }
  });

  function onlineNode() {
    const node = el(`<section class="sheet online">
      <p class="kicker">Field wire</p>
      <h2>Online</h2>
      <p class="note">A short code. The same river. Empty posts can be rifles.</p>
      <div class="online-grid">
        <div>
          <h3>Open a room</h3>
          <p>You host. Pick a bank, send the code, start when you like.</p>
          <div class="orders">
            <button type="button" data-act="create"><b>I</b><span>Create room</span></button>
          </div>
        </div>
        <div>
          <h3>Join a room</h3>
          <label class="field"><span>Room code</span>
            <input id="room-code" maxlength="6" value="${escapeAttr(prefillCode)}" autocomplete="off" spellcheck="false">
          </label>
          <div class="orders">
            <button type="button" data-act="join"><b>II</b><span>Join room</span></button>
          </div>
        </div>
      </div>
      <p class="note" id="wire-error">${escapeAttr(wireError)}</p>
      <div class="orders foot">
        <button type="button" data-act="back"><b>C</b><span>Back</span></button>
      </div>
    </section>`);
    const input = node.querySelector("#room-code");
    input.addEventListener("input", () => {
      const clean = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      if (clean !== input.value) input.value = clean;
      prefillCode = clean;
    });
    input.addEventListener("keydown", (event) => {
      if (event.code === "Enter") {
        event.preventDefault();
        hooks.joinRoom(input.value);
      }
    });
    node.querySelector('[data-act="create"]').addEventListener("click", () => hooks.createRoom());
    node.querySelector('[data-act="join"]').addEventListener("click", () => hooks.joinRoom(input.value));
    node.querySelector('[data-act="back"]').addEventListener("click", () => setScreen("menu"));
    return node;
  }

  function rosterSide(side, title) {
    const model = lobbyModel;
    if (!model) return "";
    const cap = model.facts?.cap || 1;
    const people = (model.members || []).filter((m) => m.side === side && (model.facts?.seated || []).includes(m.id));
    const rows = people.map((m) => {
      const plate = normalizePlate({ ...m, side });
      const tags = [];
      if (m.id === model.hostPeer) tags.push("Host");
      else tags.push("Ready");
      if (m.field) tags.push("On the field");
      if (m.id && m.id === model.selfId) tags.push("You");
      const safeId = String(m.id || "x").replace(/[^a-zA-Z0-9]/g, "").slice(0, 16) || "x";
      return `<div class="roster-row">${portraitSvg(plate, `room-${side}-${safeId}`)}<span><b>${escapeAttr(m.name || "Anonymous")}</b><small>${tags.join(" · ")}</small></span></div>`;
    }).join("");
    const open = Math.max(0, cap - people.length);
    const holes = Array.from({ length: open }, () => `<div class="roster-row empty"><span><b>Open post</b><small>A rifle, if you start short</small></span></div>`).join("");
    return `<div class="bank"><h3>${title}</h3>${rows}${holes}</div>`;
  }

  function lobbyNode() {
    const model = lobbyModel || {
      code: "····",
      link: "Calling the wire…",
      message: "",
      host: false,
      mode: "duel",
      side: "american",
      facts: { cap: 1, west: 0, east: 0, holes: 2, selfSeated: true, waiting: [], seated: [], startable: false },
      members: [],
      hostPeer: "",
    };
    const mode = model.mode === "team" ? "team" : "duel";
    const waiting = (model.members || []).filter((m) => (model.facts?.waiting || []).includes(m.id));
    const waitLine = waiting.length
      ? `<p class="note">Sitting out: ${waiting.map((m) => escapeAttr(m.name || "Anonymous")).join(", ")}. That bank is full.</p>`
      : "";
    const start = model.host
      ? `<button type="button" data-act="start"><b>III</b><span>Take the field</span></button>`
      : `<p class="note">The host starts the match.</p>`;
    const arrowsOn = model.arrows !== false;
    const arrowRow = model.host
      ? `<div class="mode-row arrow-row"><span class="row-label">Foe arrows</span>
          <button type="button" class="opt${arrowsOn ? " on" : ""}" data-arrows="1">On</button>
          <button type="button" class="opt${arrowsOn ? "" : " on"}" data-arrows="0">Off</button></div>`
      : `<p class="note">Foe arrows: ${arrowsOn ? "on" : "off"}. The host decides.</p>`;
    const node = el(`<section class="sheet lobby">
      <p class="kicker">Field wire</p>
      <h2 id="room-title" data-room="${escapeAttr(model.code || "")}">${escapeAttr(model.code || "")}</h2>
      <p class="wire" id="wire-status">${escapeAttr(model.link || "")}</p>
      <p class="note" id="lobby-note">${escapeAttr(model.message || "")}</p>
      <div class="orders">
        <button type="button" data-act="copy-code"><b>I</b><span>Copy code</span></button>
        <button type="button" data-act="copy-link"><b>II</b><span>Copy link</span></button>
      </div>
      <div class="mode-row">
        <button type="button" class="opt${mode === "duel" ? " on" : ""}" data-mode="duel">Duel 1v1</button>
        <button type="button" class="opt${mode === "team" ? " on" : ""}" data-mode="team">Team 3v3</button>
      </div>
      <div class="orders side-row">
        <button type="button" class="${model.side === "american" ? "on" : ""}" data-side="american"><b>W</b><span>Americans<small>west bank</small></span></button>
        <button type="button" class="${model.side === "german" ? "on" : ""}" data-side="german"><b>E</b><span>Germans<small>east bank</small></span></button>
      </div>
      ${arrowRow}
      <p class="note">Neither side is the villain. Humans keep the face they cut. Open posts are rifles.</p>
      <div class="bank-grid" id="roster">
        ${rosterSide("american", "West bank")}
        ${rosterSide("german", "East bank")}
      </div>
      ${waitLine}
      <div class="orders foot">
        ${start}
        <button type="button" data-act="leave"><b>IV</b><span>Leave the room</span></button>
      </div>
    </section>`);
    node.querySelector('[data-act="copy-code"]').addEventListener("click", () => hooks.copyCode());
    node.querySelector('[data-act="copy-link"]').addEventListener("click", () => hooks.copyLink());
    node.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => hooks.setMode(btn.dataset.mode));
    });
    node.querySelectorAll("[data-side]").forEach((btn) => {
      btn.addEventListener("click", () => hooks.setSide(btn.dataset.side));
    });
    node.querySelectorAll("[data-arrows]").forEach((btn) => {
      btn.addEventListener("click", () => hooks.setArrows?.(btn.dataset.arrows === "1"));
    });
    const startBtn = node.querySelector('[data-act="start"]');
    if (startBtn) startBtn.addEventListener("click", () => hooks.startOnline());
    node.querySelector('[data-act="leave"]').addEventListener("click", () => hooks.leaveRoom());
    return node;
  }

  function optionRow(title, key, labels) {
    const buttons = labels.map((label, i) =>
      `<button type="button" class="opt${draft[key] === i ? " on" : ""}" data-key="${key}" data-i="${i}">${label}</button>`).join("");
    return `<div class="opt-group"><h3>${title}</h3><div class="opt-row">${buttons}</div></div>`;
  }

  function creatorNode() {
    const plate = normalizePlate(draft);
    const node = el(`<section class="sheet creator">
      <p class="kicker">Dog tag</p>
      <h2>Soldier</h2>
      <div class="creator-grid">
        <div>
          <label class="field"><span>Name</span>
            <input id="soldier-name" maxlength="18" value="${escapeAttr(plate.name)}" autocomplete="off">
          </label>
          <div class="orders">
            <button type="button" class="${plate.side === "american" ? "on" : ""}" data-side="american"><b>W</b><span>American<small>west bank</small></span></button>
            <button type="button" class="${plate.side === "german" ? "on" : ""}" data-side="german"><b>E</b><span>German<small>east bank</small></span></button>
          </div>
          <p class="note">Neither side is the villain.</p>
        </div>
        <div class="proof">
          <div class="portrait">${portraitSvg(plate, "proof")}</div>
          <p class="plate-name">${displayName(plate)}</p>
          <p class="plate-side">${plate.side === "german" ? "German" : "American"} rifle</p>
          <div class="rifle">${rifleSvg(plate)}</div>
        </div>
        <div>
          ${optionRow("Helmet", "helmet", HELMETS[plate.side])}
          ${optionRow("Face", "face", FACES)}
          ${optionRow("Nose", "nose", NOSES)}
          ${optionRow("Eyes", "eyes", EYES)}
          ${optionRow("Brows", "brows", BROWS)}
          ${optionRow("Hair", "hair", HAIR)}
          ${optionRow("Scar", "scar", SCARS)}
          ${optionRow("Coat", "cloth", CLOTH)}
          ${optionRow("Scarf", "scarf", SCARVES)}
          ${optionRow("Rifle wrap", "wrap", WRAPS)}
        </div>
      </div>
      <div class="orders foot">
        <button data-act="proof"><b>A</b><span>Random</span></button>
        <button data-act="keep"><b>B</b><span>Save</span></button>
        <button data-act="back"><b>C</b><span>Back</span></button>
      </div>
    </section>`);
    const input = node.querySelector("#soldier-name");
    input.addEventListener("input", () => {
      draft.name = input.value;
      const name = node.querySelector(".plate-name");
      if (name) name.textContent = displayName(normalizePlate(draft));
    });
    node.querySelectorAll("[data-side]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft.side = btn.dataset.side;
        draft.helmet = Math.min(draft.helmet, HELMETS[draft.side].length - 1);
        paint();
      });
    });
    node.querySelectorAll("[data-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft[btn.dataset.key] = Number(btn.dataset.i);
        paint();
      });
    });
    node.querySelector('[data-act="proof"]').addEventListener("click", () => {
      const name = draft.name;
      draft = randomPlate(Math.random, draft.side);
      if (name.trim()) draft.name = name;
      paint();
    });
    node.querySelector('[data-act="keep"]').addEventListener("click", () => {
      hooks.savePlate(normalizePlate(draft));
      const next = intent;
      intent = null;
      if (next === "room" && prefillCode) hooks.joinRoom(prefillCode);
      else if (next === "online") setScreen("online");
      else setScreen("menu");
    });
    node.querySelector('[data-act="back"]').addEventListener("click", () => {
      intent = null;
      setScreen("menu");
    });
    return node;
  }

  function controlsNode() {
    const settings = hooks.loadSettings();
    const sense = [0, 1, 2, 3, 4, 5, 6].map((i) =>
      `<button type="button" class="tick${settings.sense === i ? " on" : ""}" data-sense="${i}">${i + 1}</button>`).join("");
    const glass = [0, 1, 2, 3, 4, 5].map((i) =>
      `<button type="button" class="tick${settings.scopeSense === i ? " on" : ""}" data-glass="${i}">${i + 1}</button>`).join("");
    const vol = [0, 1, 2, 3, 4].map((i) =>
      `<button type="button" class="tick${settings.volume === i ? " on" : ""}" data-vol="${i}">${i + 1}</button>`).join("");
    const spec = CONTROL_SPEC.map(([key, act]) => `<b>${key}</b><span>${act}</span>`).join("");
    const node = el(`<section class="sheet controls">
      <p class="kicker">Field manual</p>
      <h2>Controls</h2>
      <div class="spec">
        ${spec}
      </div>
      <p class="note">Click the picture to aim. If the right button will not catch, hold Shift or E. Stand still in the glass and the rifle steadies until the breath runs out.</p>
      <p>Look, from the hip</p>
      <div class="ticks" data-kind="sense">${sense}</div>
      <p>Look, through the glass</p>
      <div class="ticks" data-kind="glass">${glass}</div>
      <p>Sound</p>
      <div class="ticks" data-kind="vol">${vol}</div>
      <div class="orders foot">
        <button data-invert="${settings.invert ? "1" : "0"}"><b>${settings.invert ? "Inv" : "Y"}</b><span>${settings.invert ? "Inverted" : "Normal look"}</span></button>
        <button data-act="back"><b>II</b><span>Back</span></button>
      </div>
      <p class="note">Best of five. A round ends when a side is down, or when the clock closes. An even close scores nothing.</p>
    </section>`);
    node.querySelectorAll("[data-sense]").forEach((btn) => {
      btn.addEventListener("click", () => {
        hooks.saveSettings({ ...hooks.loadSettings(), sense: Number(btn.dataset.sense) });
        paint();
      });
    });
    node.querySelectorAll("[data-glass]").forEach((btn) => {
      btn.addEventListener("click", () => {
        hooks.saveSettings({ ...hooks.loadSettings(), scopeSense: Number(btn.dataset.glass) });
        paint();
      });
    });
    node.querySelectorAll("[data-vol]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = { ...hooks.loadSettings(), volume: Number(btn.dataset.vol) };
        hooks.saveSettings(next);
        hooks.onVolume?.(next.volume);
        paint();
      });
    });
    node.querySelector("[data-invert]").addEventListener("click", () => {
      const cur = hooks.loadSettings();
      hooks.saveSettings({ ...cur, invert: !cur.invert });
      paint();
    });
    node.querySelector('[data-act="back"]').addEventListener("click", () => setScreen("menu"));
    return node;
  }

  function escapeAttr(value) {
    return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function buildScope() {
    const iw = 320;
    const ih = 200;
    const canvas = document.createElement("canvas");
    canvas.width = iw;
    canvas.height = ih;
    canvas.className = "scope-pixels";
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#141210";
    g.fillRect(0, 0, iw, ih);
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#fff";
    g.beginPath();
    const cx = 160;
    const cy = 96;
    const r = 70;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r * r) g.fillRect(x, y, 1, 1);
      }
    }
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#1c1612";
    g.fillRect(cx - 28, cy, 16, 1);
    g.fillRect(cx + 12, cy, 16, 1);
    g.fillRect(cx, cy - 28, 1, 16);
    g.fillRect(cx, cy + 12, 1, 16);
    const fov = 13.5 * Math.PI / 180;
    g.fillStyle = "#d6c6a0";
    [100, 130, 160, 200].forEach((range, i) => {
      const ang = holdover(range).angle;
      const py = Math.round(cy + (ang / fov) * ih);
      g.fillRect(cx - 16, py, 6 + (i % 2), 1);
    });
    const read = document.createElement("div");
    read.className = "scope-read";
    read.innerHTML = `<strong id="scope-range"></strong><span id="scope-drift"></span>`;
    scope.replaceChildren(canvas, read);
  }

  function note(text) {
    lines.unshift({ text, t: performance.now() + 4200 });
    if (lines.length > 4) lines.pop();
  }

  function banner(text, ms = 2200) {
    bannerText = text;
    bannerUntil = performance.now() + ms;
  }

  function sync(sim, state) {
    const playing = screen === "play";
    hud.hidden = !playing;
    document.body.classList.toggle("is-play", playing);
    const glass = !!sim?.player?.scoped && !state.needsLock && !state.paused && sim.phase !== "matchend";
    document.body.classList.toggle("is-scoped", playing && glass);
    if (!playing || !sim) return;
    if (glass) {
      if (!scope.dataset.built) {
        buildScope();
        scope.dataset.built = "1";
      }
      scope.hidden = false;
      const range = document.getElementById("scope-range");
      const drift = document.getElementById("scope-drift");
      if (range) range.textContent = state.rangeText;
      if (drift) drift.textContent = state.driftText;
    } else scope.hidden = true;

    const score = sim.score;
    const roomTag = hud.querySelector(".roomtag");
    if (roomTag) {
      roomTag.hidden = !sim.roomCode;
      if (sim.roomCode) roomTag.textContent = `Room ${sim.roomCode}`;
    }
    hud.querySelector(".scoreline").innerHTML =
      `<span>West ${tally(score.american)}</span><span>East ${tally(score.german)}</span>`;
    const clock = hud.querySelector(".clock");
    if (sim.phase === "live") {
      const secs = Math.max(0, Math.ceil(sim.roundClock));
      if (sim.closing) clock.textContent = `Closing ${secs}`;
      else clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
      clock.classList.toggle("closing", !!sim.closing);
    } else {
      clock.textContent = "";
      clock.classList.remove("closing");
    }

    const compass = hud.querySelector(".compass");
    const width = compass.clientWidth || 320;
    const yaw = sim.player.aimYaw;
    compass.querySelectorAll("i, b, .ping").forEach((n) => n.remove());
    const marks = [["N", 0], ["E", -Math.PI / 2], ["S", Math.PI], ["W", Math.PI / 2]];
    for (const [label, ang] of marks) {
      let delta = ang - yaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      const x = width / 2 + delta * 90;
      if (x < -10 || x > width + 10) continue;
      const tick = document.createElement("i");
      tick.style.left = `${x}px`;
      const name = document.createElement("b");
      name.style.left = `${x}px`;
      name.textContent = label;
      compass.append(tick, name);
    }
    for (const ping of sim.pings) {
      if (sim.time - ping.time > 1.2) continue;
      const dx = ping.x - sim.player.x;
      const dz = ping.z - sim.player.z;
      const ang = Math.atan2(-dx, -dz);
      let delta = ang - yaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      const x = width / 2 + delta * 90;
      if (x < 0 || x > width) continue;
      const dot = document.createElement("span");
      dot.className = "ping";
      dot.style.left = `${x}px`;
      compass.append(dot);
    }

    drawArrows(sim, state);

    const ammo = hud.querySelector(".ammo .marks");
    ammo.innerHTML = Array.from({ length: 5 }, (_, i) =>
      `<i class="${i < sim.player.ammo ? "" : "empty"}"></i>`).join("");
    const bolt = sim.player.bolt > 0 ? " bolt" : sim.player.reload > 0 ? " loading" : "";
    hud.querySelector(".ammo em").textContent = bolt;

    const lung = hud.querySelector(".lung");
    const steps = 8;
    lung.innerHTML = Array.from({ length: steps }, (_, i) => {
      const on = sim.player.breath > i / steps;
      const h = 5 + i * 2;
      return `<i style="height:${h}px;opacity:${on ? 1 : 0.25}"></i>`;
    }).join("");

    const wind = sim.wind.x * Math.cos(yaw) + sim.wind.z * -Math.sin(yaw);
    const words = wind > 0.35 ? "Drift right" : wind < -0.35 ? "Drift left" : "Drift quiet";
    hud.querySelector(".windbox").textContent = words;

    hud.querySelector(".lookname").textContent = state.lookText || "";
    const log = hud.querySelector(".log");
    const fresh = lines.filter((line) => line.t > performance.now());
    lines.length = 0;
    lines.push(...fresh);
    log.innerHTML = lines.map((line) => `<div>${escapeAttr(line.text)}</div>`).join("");

    const bannerEl = hud.querySelector(".banner");
    if (performance.now() < bannerUntil) {
      bannerEl.hidden = false;
      bannerEl.innerHTML = `<strong>${escapeAttr(bannerText)}</strong>`;
    } else bannerEl.hidden = true;

    const stamp = hud.querySelector(".downstamp");
    stamp.classList.toggle("show", performance.now() < downUntil && !sim.player.alive);

    const lock = hud.querySelector(".lock");
    const showLock = state.needsLock && sim.phase !== "matchend";
    lock.hidden = !showLock;
    const label = lock.querySelector("span");
    if (label) label.textContent = state.lockLabel || "Click to aim";
    const hints = hud.querySelector(".hints");
    if (hints) {
      const h = Math.max(42, Math.ceil(hints.getBoundingClientRect().height) || 42);
      hud.style.setProperty("--hint-h", `${h}px`);
    }

    const kind = state.paused && sim.phase !== "matchend" ? "pause" : sim.phase === "matchend" ? "match" : "";
    if (kind !== cardKind) {
      stage.querySelectorAll(".return-sheet").forEach((card) => card.remove());
      cardKind = kind;
      if (kind === "pause") stage.append(pauseCard());
      if (kind === "match") stage.append(matchCard(sim));
    }
  }

  function drawArrows(sim, state) {
    const box = hud.querySelector(".foe-arrows");
    if (!box) return;
    const show = sim.arrows !== false && sim.player.alive && sim.phase === "live"
      && !(sim.player.scoped && state.locked);
    const angles = show ? foeBearings(sim) : [];
    while (box.children.length < angles.length) {
      const a = document.createElement("i");
      box.append(a);
    }
    while (box.children.length > angles.length) box.lastChild.remove();
    const w = window.innerWidth;
    const h = window.innerHeight;
    angles.forEach((ang, i) => {
      const spot = edgeSpot(ang, w, h);
      const node = box.children[i];
      node.style.transform = `translate(${Math.round(spot.x)}px, ${Math.round(spot.y)}px) rotate(${ang}rad)`;
    });
  }

  function pauseCard() {
    const note = hooks.fieldNote?.()
      || "The banks wait. Nothing on the river moves while this sheet is up. Click the picture to take it up.";
    const solo = hooks.soloArrows?.();
    const arrowBtn = solo === undefined || solo === null ? ""
      : `<button data-act="arrows"><b>A</b><span>Foe arrows: ${solo ? "on" : "off"}</span></button>`;
    const node = el(`<div class="return-sheet">
      <p class="kicker">Field note</p>
      <h2>Rifle down</h2>
      <p>${note}</p>
      <div class="orders">
        <button data-act="resume"><b>I</b><span>Take it up</span></button>
        ${arrowBtn}
        <button data-act="menu"><b>II</b><span>Leave the field</span></button>
      </div>
    </div>`);
    const arrowToggle = node.querySelector('[data-act="arrows"]');
    if (arrowToggle) arrowToggle.addEventListener("click", () => {
      hooks.toggleArrows?.();
      stage.querySelectorAll(".return-sheet").forEach((card) => card.remove());
      cardKind = "";
    });
    node.querySelector('[data-act="resume"]').addEventListener("click", () => hooks.resume());
    node.querySelector('[data-act="menu"]').addEventListener("click", () => hooks.leave());
    return node;
  }

  function matchCard(sim) {
    const lead = sim.score.american === sim.score.german
      ? "The banks are even"
      : sim.score.american > sim.score.german ? "The west bank holds" : "The east bank holds";
    const col = (side) => sim.soldiers.filter((s) => s.side === side).map((s) => {
      const rifle = sim.online && s.bot ? " · rifle" : "";
      return `<div class="person${s.alive ? "" : " down"}">${portraitSvg(s.plate, `end-${s.id}`)}<span>${displayName(s.plate)}${rifle}${s.alive ? "" : ", down"}</span></div>`;
    }).join("");
    const hostMatch = !sim.online || hooks.hosting?.();
    const again = hostMatch ? `<button data-act="again"><b>I</b><span>Another match</span></button>` : "";
    const leaveLabel = sim.online ? "Back to the room" : "Back to the plate";
    const node = el(`<div class="return-sheet">
      <p class="kicker">Field return, Viremont</p>
      <h2>${lead}</h2>
      <p class="stamp">West ${sim.score.american} / East ${sim.score.german}</p>
      <div class="score-table">
        <div><h3>West bank</h3>${col("american")}</div>
        <div><h3>East bank</h3>${col("german")}</div>
      </div>
      <div class="orders">
        ${again}
        <button data-act="menu"><b>II</b><span>${leaveLabel}</span></button>
      </div>
    </div>`);
    if (hostMatch) node.querySelector('[data-act="again"]').addEventListener("click", () => hooks.again());
    node.querySelector('[data-act="menu"]').addEventListener("click", () => hooks.leave());
    return node;
  }

  const hintRow = CONTROL_HINTS.map(([key, act]) => `<span><b>${key}</b> ${act}</span>`).join("");
  const hudBits = document.createElement("div");
  hudBits.innerHTML = `    <div class="scoreline"></div>
    <div class="clock"></div>
    <div class="roomtag" hidden></div>
    <div class="compass"></div>
    <div class="crosshair"></div>
    <div class="lookname"></div>
    <div class="ammo"><div class="marks"></div><em></em></div>
    <div class="breath"><div class="lung"></div></div>
    <div class="windbox"></div>
    <div class="log"></div>
    <div class="hints">${hintRow}</div>
    <div class="banner" hidden></div>
    <div class="downstamp">Down</div>
    <div class="foe-arrows"></div>
    <button class="lock" type="button" hidden><span>Click to aim</span></button>`;
  hud.append(...hudBits.children);
  hud.querySelector(".lock").addEventListener("click", () => hooks.resume());

  window.addEventListener("resize", () => {
    scope.dataset.built = "";
    if (document.body.classList.contains("is-scoped")) buildScope();
  });

  document.body.classList.toggle("is-menu", screen === "menu");
  window.addEventListener("resize", () => {
    const logo = stage.querySelector(".logo");
    if (logo && screen === "menu") drawLogo(logo);
  });
  paint();
  return {
    setScreen,
    get screen() { return screen; },
    note,
    banner,
    stampDown() { downUntil = performance.now() + 1600; },
    quiet() { bannerUntil = 0; },
    sync,
    rebuildScope() { scope.dataset.built = ""; },
    updateLobby(model) {
      lobbyModel = model;
      if (model?.code) prefillCode = model.code;
      if (screen === "lobby") stage.replaceChildren(lobbyNode());
    },
    setWireError(text) {
      wireError = text || "";
      const node = stage.querySelector("#wire-error");
      if (node) node.textContent = wireError;
    },
    queueRoom(code) {
      prefillCode = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      wireError = "";
      if (prefillCode.length < 4) {
        setScreen("online");
        return;
      }
      if (!hooks.loadPlate()) {
        intent = "room";
        draft = defaultPlate();
        setScreen("create");
        return;
      }
      hooks.joinRoom(prefillCode);
    },
  };
}
