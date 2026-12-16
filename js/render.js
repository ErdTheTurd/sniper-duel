import { directionFromAngles } from "./ballistics.js";
import { eyeOf } from "./bodies.js";
import { CHEST, soldierMarkup } from "./figures.js";
import { S, farPlate, forePlate, hillPlate, nearPlate, plateX, plateY, riverPlate, skyPlate } from "./plates.js";

const INK = "#1a1612";
const PAPER = "#f3ead7";
const BLOOD = "#8c2f2a";

function wrap(yaw) {
  let a = yaw;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function projectPoint(x, y, z, eye, refX) {
  const dx = x - eye.x;
  const dy = y - eye.y;
  const dz = z - eye.z;
  if (Math.abs(dx) < 0.35) return null;
  const u = (refX - eye.x) / dx;
  if (u < 0.2 || u > 12) return null;
  return { z: eye.z + u * dz, y: eye.y + u * dy };
}

export function createRenderer(view) {
  const piece = document.getElementById("piece");
  let built = false;
  let kick = 0;
  let shake = 0;
  let shakeT = 0;
  let rifleKey = "";

  function ensure() {
    if (built) return;
    view.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    view.innerHTML = `${skyPlate()}${hillPlate()}${farPlate()}<g id="actors"></g>${riverPlate()}${nearPlate()}${forePlate()}<g id="fx"></g>`;
    built = true;
  }

  function resize() {}

  function aimCenter(eye, yaw, pitch, refX) {
    const dir = directionFromAngles(yaw, pitch);
    const across = (refX - eye.x) * dir.x;
    if (across > 0 && Math.abs(dir.x) > 0.18) {
      const t = (refX - eye.x) / dir.x;
      if (t > 4 && t < 220) {
        return { z: eye.z + t * dir.z, y: eye.y + t * dir.y, dir, geometric: true };
      }
    }
    const base = refX > eye.x ? -Math.PI / 2 : Math.PI / 2;
    const dYaw = wrap(yaw - base);
    return {
      z: eye.z + Math.sin(dYaw) * 34,
      y: eye.y + Math.sin(pitch) * 18,
      dir,
      geometric: false,
    };
  }

  function layerDelta(planeX, eye, hit, dir) {
    if (!hit.geometric || Math.abs(dir.x) < 0.18) {
      const base = planeX > eye.x ? -Math.PI / 2 : Math.PI / 2;
      const dYaw = wrap((Math.atan2(-dir.x, -dir.z) || 0) - base);
      const depth = Math.abs(planeX - eye.x);
      const far = Math.max(30, Math.abs((hit.z - eye.z) || 70));
      const pull = 1 - Math.min(1.15, depth / far);
      return { x: -dYaw * pull * 280, y: 0 };
    }
    const t = (planeX - eye.x) / dir.x;
    if (t < 1 || t > 320) return { x: 0, y: 0 };
    const lz = eye.z + t * dir.z;
    const ly = eye.y + t * dir.y;
    return { x: plateX(hit.z) - plateX(lz), y: plateY(hit.y) - plateY(ly) };
  }

  function syncRifle(plate, w, h) {
    const key = `${plate.side}:${plate.wrap}:${plate.scarf}`;
    if (key === rifleKey && piece.querySelector("#rifle")) return;
    rifleKey = key;
    const band = plate.wrap === 1 ? BLOOD : plate.wrap === 2 ? INK : plate.wrap === 3 ? PAPER : INK;
    const cuff = plate.scarf === 1 ? BLOOD : INK;
    piece.innerHTML = `<g id="rifle">
      <path fill="${BLOOD}" transform="translate(-8,6)" d="M40 78 L210 70 L214 96 L46 104 Z"/>
      <path fill="${INK}" d="M18 92 L46 78 L168 70 L188 86 L170 98 L40 108 Z"/>
      <path fill="${PAPER}" d="M58 86 L120 80 L116 92 L54 98 Z"/>
      <path fill="${PAPER}" d="M78 90 L104 86 L100 94 L76 98 Z"/>
      <path fill="${INK}" d="M160 74 L430 62 L436 84 L168 98 Z"/>
      <path fill="${PAPER}" d="M250 70 L310 66 L308 78 L248 82 Z"/>
      <path fill="${band}" d="M300 64 L368 60 L372 82 L304 86 Z"/>
      <path fill="${INK}" d="M188 96 L210 150 L168 156 L150 108 Z"/>
      <path fill="${PAPER}" d="M176 118 L198 114 L194 132 L172 136 Z"/>
      <path fill="${PAPER}" d="M210 78 L248 108 L232 118 L196 90 Z"/>
      <path fill="${cuff}" d="M196 96 L248 88 L252 104 L200 112 Z"/>
      <path fill="${INK}" d="M228 100 L286 132 L270 146 L214 114 Z"/>
      <path id="muzzle" fill="${PAPER}" d="M420 58 L454 48 L458 70 L424 74 Z" opacity="0"/>
    </g>`;
    piece.setAttribute("viewBox", `0 0 ${w || 1200} ${h || 700}`);
  }

  function render(sim) {
    if (!sim || !sim.player) return;
    ensure();
    const w = view.clientWidth || window.innerWidth;
    const h = view.clientHeight || window.innerHeight;
    if (w < 2 || h < 2) return;
    const player = sim.player;
    const eye = eyeOf(player);
    const look = player.side === "german" ? -1 : 1;
    const refX = eye.x + look * 72;
    const yaw = player.aimYaw;
    const pitch = player.aimPitch;
    const hit = aimCenter(eye, yaw, pitch, refX);
    kick *= 0.82;
    shake *= 0.84;
    shakeT += 1;
    const jx = Math.sin(shakeT * 1.7) * shake * 7;
    const jy = Math.cos(shakeT * 2.1) * shake * 5;
    const halfW = (player.scoped ? 18 * S * (13.5 / 62) : 18 * S);
    const halfH = halfW * (h / w);
    const cx = plateX(hit.z) + jx;
    const cy = plateY(hit.y) - kick * 90 + jy;
    view.setAttribute("viewBox", `${cx - halfW} ${cy - halfH} ${halfW * 2} ${halfH * 2}`);
    view.setAttribute("preserveAspectRatio", "xMidYMid slice");

    const planes = [
      ["layer-sky", eye.x + look * 190],
      ["layer-hills", eye.x + look * 120],
      ["layer-far", refX],
      ["layer-river", look > 0 ? 2 : -2],
      ["layer-near", eye.x + look * 14],
      ["layer-fore", eye.x + look * 4],
    ];
    for (const [id, planeX] of planes) {
      const node = view.querySelector(`#${id}`);
      if (!node) continue;
      const d = layerDelta(planeX, eye, hit, hit.dir);
      node.setAttribute("transform", `translate(${d.x.toFixed(2)} ${d.y.toFixed(2)})`);
    }

    const t = sim.time || 0;
    view.querySelectorAll(".bird").forEach((node) => {
      const i = Number(node.dataset.i) || 0;
      const x = Math.sin(t * 0.33 + i * 1.7) * (18 + i * 4);
      const y = Math.sin(t * 0.9 + i) * 5;
      node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    });
    view.querySelectorAll(".ripple").forEach((node) => {
      const i = Number(node.dataset.i) || 0;
      const x = Math.sin(t * 0.55 + i * 0.8) * (5 + (i % 3) * 2);
      const y = Math.sin(t * 0.85 + i * 1.4) * 1.6;
      node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    });
    view.querySelectorAll(".smoke").forEach((node) => {
      const i = Number(node.dataset.i) || 0;
      const x = Math.sin(t * 0.4 + i) * 8 + (t * 7 + i * 12) % 26;
      const y = -((t * 10 + i * 5) % 22);
      node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    });
    view.querySelectorAll(".grass").forEach((node) => {
      const i = Number(node.dataset.i) || 0;
      const y = Math.sin(t * 1.3 + i * 0.9) * 3.2;
      const x = Math.sin(t * 0.8 + i) * 1.4;
      node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    });

    const actors = view.querySelector("#actors");
    const bodies = [];
    for (const s of sim.soldiers) {
      if (s.id === "player") continue;
      const chestY = s.y + (s.stance === "prone" ? 0.28 : s.stance === "crouch" ? 0.78 : CHEST);
      const proj = projectPoint(s.x, chestY, s.z, eye, refX);
      if (!proj) continue;
      if (proj.z < -70 || proj.z > 70) continue;
      const hiding = s.ai && s.ai.state === "hide";
      const sink = s.stance === "prone" ? 16 : hiding ? 11 : s.stance === "crouch" ? 4 : 0;
      const squash = s.stance === "prone" ? 0.42 : s.stance === "crouch" ? 0.78 : 1;
      const px = plateX(proj.z);
      const py = plateY(proj.y) + sink;
      const tip = (s.downT || 0) * 78;
      const glint = s.alive && s.scoped
        ? `<path fill="${BLOOD}" transform="translate(0.04,0.03)" d="M-0.04 1.72 L0.02 1.66 L0.06 1.74 L0 1.8 Z"/>`
        : "";
      bodies.push(`<g transform="translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${tip.toFixed(1)}) scale(${S} ${(-S * squash).toFixed(2)}) translate(0 ${-CHEST})">${soldierMarkup(s.plate)}${glint}</g>`);
    }
    actors.innerHTML = bodies.join("");

    const fx = view.querySelector("#fx");
    const marks = [];
    for (const b of sim.bullets) {
      const a = projectPoint(b.px, b.py, b.pz, eye, refX);
      const c = projectPoint(b.x, b.y, b.z, eye, refX);
      if (!a || !c) continue;
      marks.push(`<path fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="square" d="M${plateX(a.z).toFixed(1)} ${plateY(a.y).toFixed(1)} L${plateX(c.z).toFixed(1)} ${plateY(c.y).toFixed(1)}"/>`);
    }
    for (const m of sim.impacts) {
      const p = projectPoint(m.x, m.y, m.z, eye, refX);
      if (!p) continue;
      const x = plateX(p.z);
      const y = plateY(p.y);
      marks.push(`<path fill="${INK}" d="M${x - 4} ${y} L${x + 2} ${y - 5} L${x + 5} ${y + 1} L${x - 1} ${y + 4} Z"/>`);
    }
    fx.innerHTML = marks.join("");

    if (piece) {
      syncRifle(player.plate, w, h);
      piece.setAttribute("viewBox", `0 0 ${w} ${h}`);
      piece.toggleAttribute("hidden", player.scoped || !player.alive);
      const rifle = piece.querySelector("#rifle");
      if (rifle) {
        const bob = player.scoped ? 0 : Math.sin((sim.time || 0) * 2.2) * Math.min(8, player.speed * 2);
        rifle.setAttribute("transform", `translate(${(w * 0.58 + kick * 30).toFixed(1)} ${(h * 0.62 + kick * 140 + bob).toFixed(1)}) scale(${(w / 1100).toFixed(3)})`);
      }
      const muzzle = piece.querySelector("#muzzle");
      if (muzzle) muzzle.setAttribute("opacity", player.flash > 0.02 ? "1" : "0");
    }
  }

  function punch(amount) {
    kick = Math.min(0.07, kick + amount);
    shake = Math.min(1, shake + amount * 14);
  }

  function hurt() {
    shake = Math.min(1, shake + 0.7);
    kick = Math.min(0.07, kick + 0.02);
  }

  return { resize, render, punch, hurt };
}
