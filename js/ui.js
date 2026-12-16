import { portraitSvg, rifleSvg } from "./portrait.js";
import { villagePlate } from "./plate.js";
import {
  HELMETS, FACES, NOSES, EYES, BROWS, HAIR, SCARS, CLOTH, SCARVES, WRAPS,
  displayName, normalizePlate, randomPlate, defaultPlate,
} from "./soldier.js";
import { holdover } from "./ballistics.js";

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
  const lines = [];

  function setScreen(name) {
    screen = name;
    cardKind = "";
    const playing = name === "play";
    document.body.classList.toggle("is-play", playing);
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
    else stage.replaceChildren();
  }

  function menuNode() {
    const plate = hooks.loadPlate();
    const saved = plate
      ? `<div class="saved-row">${portraitSvg(plate, "menu-face")}<div><p class="who">${displayName(plate)}</p><p>${plate.side === "german" ? "German" : "American"} rifleman</p></div></div>`
      : `<p class="note">No plate cut yet. The river will not take a blank.</p>`;
    const node = el(`<section class="sheet menu">
      <div class="spine">Plate I · Viremont · A field study</div>
      <div>
        <p class="kicker">Two banks, one river</p>
        <h1 class="display"><span class="ghost">Sniper</span><span class="ink">Sniper</span></h1>
        <h1 class="display second"><span class="ghost">Duel</span><span class="ink">Duel</span></h1>
        <hr class="rule">
        <p class="deck">A long rifle, a breath, and the far bank. Americans and Germans. One shot puts a soldier down. First to three rounds. You are what you are.</p>
        <div class="orders">
          <button data-go="create"><b>I</b><span>Cut a soldier</span></button>
          <button data-go="duel"><b>II</b><span>Duel, one rifle</span></button>
          <button data-go="team"><b>III</b><span>Team, three rifles</span></button>
          <button data-go="controls"><b>IV</b><span>The handling</span></button>
        </div>
        ${saved}
      </div>
      <div class="menu-plate">${villagePlate()}<p class="caption">Viremont. The bridge does not quite meet.</p></div>
    </section>`);
    node.querySelectorAll("[data-go]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const go = btn.dataset.go;
        if (go === "create") {
          draft = hooks.loadPlate() || defaultPlate();
          setScreen("create");
        } else if (go === "controls") setScreen("controls");
        else {
          if (!hooks.loadPlate()) {
            draft = defaultPlate();
            setScreen("create");
            return;
          }
          hooks.startMatch(go);
        }
      });
    });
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
      <p class="kicker">You are what you are.</p>
      <h2>Cut a soldier</h2>
      <div class="creator-grid">
        <div>
          <label class="field"><span>Name, as it will be called across the river</span>
            <input id="soldier-name" maxlength="18" value="${escapeAttr(plate.name)}" autocomplete="off">
          </label>
          <div class="orders">
            <button type="button" class="${plate.side === "american" ? "on" : ""}" data-side="american"><b>W</b><span>American<small>west bank</small></span></button>
            <button type="button" class="${plate.side === "german" ? "on" : ""}" data-side="german"><b>E</b><span>German<small>east bank</small></span></button>
          </div>
          <p class="note">Neither bank is the villain of the plate. The river does not care.</p>
        </div>
        <div class="proof">
          <div class="portrait">${portraitSvg(plate, "proof")}</div>
          <p class="plate-name">${displayName(plate)}</p>
          <p class="plate-side">${plate.side === "german" ? "German" : "American"}, long rifle</p>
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
        <button data-act="proof"><b>A</b><span>Pull a proof</span></button>
        <button data-act="keep"><b>B</b><span>Keep this plate</span></button>
        <button data-act="back"><b>C</b><span>Return</span></button>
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
      setScreen("menu");
    });
    node.querySelector('[data-act="back"]').addEventListener("click", () => setScreen("menu"));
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
    const node = el(`<section class="sheet controls">
      <p class="kicker">A specimen of the handling</p>
      <h2>How the rifle is held</h2>
      <div class="spec">
        <b>W A S D</b><span>Walk the bank</span>
        <b>Mouse</b><span>Look. The picture asks for the cursor when a round is live.</span>
        <b>Right</b><span>Glass. Hold to scope.</span>
        <b>Left</b><span>Fire. The bolt takes its time.</span>
        <b>Shift</b><span>Hold the breath, while the glass is up.</span>
        <b>Ctrl</b><span>Crouch, and again to stand.</span>
        <b>C</b><span>Go prone, and again to rise.</span>
        <b>Space</b><span>Jump. The bridge has a gap.</span>
        <b>R</b><span>Work the magazine. Five rounds.</span>
        <b>Esc</b><span>Set the rifle down.</span>
        <b>Clock</b><span>A round is timed. When it runs out, both banks are pushed off their cover.</span>
      </div>
      <p>Look, from the hip</p>
      <div class="ticks" data-kind="sense">${sense}</div>
      <p>Look, through the glass</p>
      <div class="ticks" data-kind="glass">${glass}</div>
      <p>Sound</p>
      <div class="ticks" data-kind="vol">${vol}</div>
      <div class="orders foot">
        <button data-invert="${settings.invert ? "1" : "0"}"><b>${settings.invert ? "Inv" : "Ord"}</b><span>${settings.invert ? "Look is inverted" : "Look is ordinary"}</span></button>
        <button data-act="back"><b>C</b><span>Return</span></button>
      </div>
      <p class="note">Best of five. A round ends when one bank is down. If the close runs out with both banks still up, the side with more rifles standing takes it. Even numbers are a blank.</p>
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
    return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  function buildScope() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.36;
    const wobble = (a) => {
      const j = Math.sin(a * 5) * 14 + Math.sin(a * 11) * 7 + Math.cos(a * 2.2) * 5;
      const bite = Math.sin(a * 8.5) > 0.93 ? -22 : 0;
      return [cx + Math.cos(a) * (r + j + bite), cy + Math.sin(a) * (r * 0.98 + j * 0.75 + bite)];
    };
    let d = "";
    for (let i = 0; i <= 64; i++) {
      const [x, y] = wobble((i / 64) * Math.PI * 2);
      d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    d += "Z";
    const fov = 13.5 * Math.PI / 180;
    const marks = [100, 130, 160, 200].map((range) => {
      const ang = holdover(range).angle;
      const py = cy + (ang / fov) * h;
      return `<line x1="${cx - 22}" y1="${py}" x2="${cx - 6}" y2="${py}" stroke="#f3ead7" stroke-width="4"/>
        <line x1="${cx - 22}" y1="${py}" x2="${cx - 6}" y2="${py}" stroke="#1a1612" stroke-width="1.5"/>
        <text x="${cx - 28}" y="${py + 4}" fill="#1a1612" stroke="#f3ead7" stroke-width="3" paint-order="stroke" font-size="13" text-anchor="end" font-family="Fell, serif">${range}</text>`;
    }).join("");
    scope.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <path fill="#1a1612" fill-rule="evenodd" d="M0 0 H${w} V${h} H0 Z ${d}"/>
      <rect x="${cx - 2}" y="${cy - 2}" width="4" height="4" fill="#1a1612"/>
      <g stroke-linecap="square">
        <line x1="${cx - 78}" y1="${cy + 1}" x2="${cx - 12}" y2="${cy - 1}" stroke="#f3ead7" stroke-width="6"/>
        <line x1="${cx + 12}" y1="${cy + 1}" x2="${cx + 76}" y2="${cy - 2}" stroke="#f3ead7" stroke-width="6"/>
        <line x1="${cx + 1}" y1="${cy - 78}" x2="${cx - 1}" y2="${cy - 12}" stroke="#f3ead7" stroke-width="6"/>
        <line x1="${cx - 78}" y1="${cy}" x2="${cx - 12}" y2="${cy}" stroke="#1a1612" stroke-width="2"/>
        <line x1="${cx + 12}" y1="${cy}" x2="${cx + 76}" y2="${cy - 1}" stroke="#1a1612" stroke-width="2"/>
        <line x1="${cx}" y1="${cy - 78}" x2="${cx}" y2="${cy - 12}" stroke="#1a1612" stroke-width="2"/>
      </g>
      ${marks}
    </svg>
    <div class="scope-read"><strong id="scope-range"></strong><span id="scope-drift"></span></div>`;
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
    document.body.classList.toggle("is-scoped", playing && !!sim?.player?.scoped && state.locked);
    if (!playing || !sim) return;
    if (sim.player.scoped && state.locked) {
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
    log.innerHTML = lines.map((line) => `<div>${line.text}</div>`).join("");

    const bannerEl = hud.querySelector(".banner");
    if (performance.now() < bannerUntil) {
      bannerEl.hidden = false;
      bannerEl.innerHTML = `<strong>${bannerText}</strong>`;
    } else bannerEl.hidden = true;

    const stamp = hud.querySelector(".downstamp");
    stamp.classList.toggle("show", performance.now() < downUntil && !sim.player.alive);

    const lock = hud.querySelector(".lock");
    const showLock = state.needsLock && sim.phase !== "matchend";
    lock.hidden = !showLock;

    const kind = state.paused && sim.phase !== "matchend" ? "pause" : sim.phase === "matchend" ? "match" : "";
    if (kind !== cardKind) {
      stage.querySelectorAll(".return-sheet").forEach((card) => card.remove());
      cardKind = kind;
      if (kind === "pause") stage.append(pauseCard());
      if (kind === "match") stage.append(matchCard(sim));
    }
  }

  function pauseCard() {
    const node = el(`<div class="return-sheet">
      <p class="kicker">Field note</p>
      <h2>Rifle down</h2>
      <p>The banks wait. Nothing on the river moves while this sheet is up.</p>
      <div class="orders">
        <button data-act="resume"><b>I</b><span>Take it up</span></button>
        <button data-act="menu"><b>II</b><span>Leave the field</span></button>
      </div>
    </div>`);
    node.querySelector('[data-act="resume"]').addEventListener("click", () => hooks.resume());
    node.querySelector('[data-act="menu"]').addEventListener("click", () => hooks.leave());
    return node;
  }

  function matchCard(sim) {
    const lead = sim.score.american === sim.score.german
      ? "The banks are even"
      : sim.score.american > sim.score.german ? "The west bank holds" : "The east bank holds";
    const col = (side) => sim.soldiers.filter((s) => s.side === side).map((s) =>
      `<div class="person${s.alive ? "" : " down"}">${portraitSvg(s.plate, `end-${s.id}`)}<span>${displayName(s.plate)}${s.alive ? "" : ", down"}</span></div>`).join("");
    const node = el(`<div class="return-sheet">
      <p class="kicker">Field return, Viremont</p>
      <h2>${lead}</h2>
      <p class="stamp">West ${sim.score.american} / East ${sim.score.german}</p>
      <div class="score-table">
        <div><h3>West bank</h3>${col("american")}</div>
        <div><h3>East bank</h3>${col("german")}</div>
      </div>
      <div class="orders">
        <button data-act="again"><b>I</b><span>Another match</span></button>
        <button data-act="menu"><b>II</b><span>Back to the plate</span></button>
      </div>
    </div>`);
    node.querySelector('[data-act="again"]').addEventListener("click", () => hooks.again());
    node.querySelector('[data-act="menu"]').addEventListener("click", () => hooks.leave());
    return node;
  }

  const hudBits = document.createElement("div");
  hudBits.innerHTML = `    <div class="scoreline"></div>
    <div class="clock"></div>
    <div class="compass"></div>
    <div class="crosshair"></div>
    <div class="lookname"></div>
    <div class="ammo"><div class="marks"></div><em></em></div>
    <div class="breath"><div class="lung"></div></div>
    <div class="windbox"></div>
    <div class="log"></div>
    <div class="banner" hidden></div>
    <div class="downstamp">Down</div>
    <button class="lock" type="button">Click the picture. Take aim.</button>`;
  hud.append(...hudBits.children);
  hud.querySelector(".lock").addEventListener("click", () => hooks.resume());

  window.addEventListener("resize", () => {
    scope.dataset.built = "";
    if (document.body.classList.contains("is-scoped")) buildScope();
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
  };
}
