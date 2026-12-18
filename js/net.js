// Online matches use one Supabase Realtime channel per room.
// Broadcast carries orders, match state, and shots. Presence carries
// who is in the room. Nothing in this module writes to a database.
//
// Channel name: sniper-duel:<room>
// <room> is 4–6 uppercase letters or digits.
// Broadcast events: "order", "state", "game"
// Presence payload: presencePacket(plate)

import { displayName, normalizePlate, randomPlate, takeName } from "./soldier.js";
import { angleDelta, clamp, mulberry32 } from "./util.js";

export const CHANNEL_PREFIX = "sniper-duel:";
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const STANCES = ["stand", "crouch", "prone"];
const PHASES = ["deploy", "live", "roundend", "matchend"];

export function channelName(room) {
  const clean = String(room || "field").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  return `${CHANNEL_PREFIX}${clean || "field"}`;
}

export function normalizeRoom(input) {
  return String(input || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

export function isRoomCode(code) {
  return /^[A-Z0-9]{4,6}$/.test(String(code || ""));
}

export function roomChannel(code) {
  const room = normalizeRoom(code);
  if (!isRoomCode(room)) return "";
  return `${CHANNEL_PREFIX}${room}`;
}

export function isSniperChannel(name) {
  return typeof name === "string" && /^sniper-duel:[A-Z0-9]{4,6}$/.test(name);
}

export function makeRoomCode(rng = Math.random) {
  let code = "";
  for (let i = 0; i < 4; i++) code += ROOM_ALPHABET[Math.floor(rng() * ROOM_ALPHABET.length)] || "A";
  return code;
}

export function makePeerId(rng = Math.random) {
  let id = "";
  for (let i = 0; i < 8; i++) id += Math.floor(rng() * 16).toString(16);
  return id;
}

function q2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function q3(n) {
  return Math.round((Number(n) || 0) * 1000) / 1000;
}

function cleanStance(value) {
  return STANCES.includes(value) ? value : "stand";
}

export function orderPacket(soldier, seq = 0, edges = null) {
  const o = soldier.order || {};
  const packet = {
    kind: "order",
    id: soldier.netId || soldier.id,
    seq: seq | 0,
    mx: q3(o.mx || 0),
    mz: q3(o.mz || 0),
    jump: !!o.jump,
    stance: cleanStance(o.stance || "stand"),
    yaw: q3(o.yaw || 0),
    pitch: q3(o.pitch || 0),
    scope: !!o.scope,
    breath: !!o.breath,
    fire: !!o.fire,
    reload: !!o.reload,
  };
  if (edges) {
    packet.shot = edges.shot | 0;
    packet.hop = edges.hop | 0;
    packet.load = edges.load | 0;
    if (edges.match) packet.match = edges.match >>> 0;
    if (edges.shotYaw != null) {
      packet.shotYaw = q3(edges.shotYaw);
      packet.shotPitch = q3(edges.shotPitch || 0);
    }
  }
  return packet;
}

export function readOrder(packet) {
  const src = packet || {};
  return {
    mx: clamp(Number(src.mx) || 0, -2, 2),
    mz: clamp(Number(src.mz) || 0, -2, 2),
    jump: !!src.jump,
    stance: cleanStance(src.stance),
    yaw: Number(src.yaw) || 0,
    pitch: clamp(Number(src.pitch) || 0, -1.15, 1.12),
    scope: !!src.scope,
    breath: !!src.breath,
    fire: !!src.fire,
    reload: !!src.reload,
  };
}

// A dropped packet still delivers the shot: the next order carries a
// higher shot/hop/load counter. Older seq numbers are ignored.
export function acceptOrder(prev, packet) {
  if (!packet || packet.kind !== "order") return null;
  const seq = packet.seq | 0;
  const match = packet.match >>> 0;
  const freshMatch = !!(prev && match && match !== (prev.match >>> 0));
  if (prev && !freshMatch && seq <= prev.seq) return null;
  const order = readOrder(packet);
  const shot = packet.shot | 0;
  const hop = packet.hop | 0;
  const load = packet.load | 0;
  const before = freshMatch ? { shot: 0, hop: 0, load: 0 } : (prev || { shot: 0, hop: 0, load: 0 });
  const shotYaw = packet.shotYaw == null ? order.yaw : Number(packet.shotYaw) || 0;
  const shotPitch = packet.shotPitch == null ? order.pitch : clamp(Number(packet.shotPitch) || 0, -1.15, 1.12);
  return {
    ...order,
    id: String(packet.id || ""),
    seq,
    match,
    shot,
    hop,
    load,
    shotYaw,
    shotPitch,
    fire: shot > (before.shot | 0),
    jump: hop > (before.hop | 0),
    reload: load > (before.load | 0),
  };
}

export function presencePacket(plate, extra = {}) {
  const src = plate || {};
  const body = normalizePlate(src);
  return {
    kind: "presence",
    id: String(extra.id || src.id || ""),
    name: displayName(body),
    side: body.side,
    host: !!extra.host,
    ready: extra.ready !== false,
    joinedAt: extra.joinedAt | 0,
    mode: extra.mode === "team" ? "team" : "duel",
    arrows: extra.arrows !== false,
    field: !!extra.field,
    face: body.face,
    nose: body.nose,
    eyes: body.eyes,
    brows: body.brows,
    hair: body.hair,
    scar: body.scar,
    helmet: body.helmet,
    cloth: body.cloth,
    scarf: body.scarf,
    wrap: body.wrap,
    quirk: body.quirk,
  };
}

export function plateFromPresence(packet) {
  return normalizePlate(packet || {});
}

export function membersFromPresence(state) {
  const list = [];
  const src = state || {};
  for (const [key, metas] of Object.entries(src)) {
    const meta = Array.isArray(metas) ? metas[metas.length - 1] : metas;
    if (!meta || typeof meta !== "object") continue;
    const packet = presencePacket(meta, {
      id: meta.id || key,
      host: meta.host,
      ready: meta.ready,
      joinedAt: meta.joinedAt,
      mode: meta.mode,
      arrows: meta.arrows,
      field: meta.field,
    });
    list.push(packet);
  }
  list.sort((a, b) => (a.joinedAt - b.joinedAt) || String(a.id).localeCompare(String(b.id)));
  return list;
}

export function hostId(members) {
  const list = members || [];
  if (!list.length) return "";
  const flagged = list.filter((m) => m.host);
  const pool = flagged.length ? flagged : list;
  return pool.slice().sort((a, b) => (a.joinedAt - b.joinedAt) || String(a.id).localeCompare(String(b.id)))[0].id;
}

export function lobbyMode(members) {
  const id = hostId(members);
  const host = (members || []).find((m) => m.id === id);
  return host && host.mode === "team" ? "team" : "duel";
}

export function lobbyArrows(members) {
  const id = hostId(members);
  const host = (members || []).find((m) => m.id === id);
  return host ? host.arrows !== false : true;
}

export function sideCap(mode) {
  return mode === "team" ? 3 : 1;
}

export function sideOpen(members, side, mode, selfId) {
  const cap = sideCap(mode);
  const n = (members || []).filter((m) => m.id !== selfId && m.side === side).length;
  return n < cap;
}

export function seatHumans(members, mode) {
  const cap = sideCap(mode);
  const host = hostId(members);
  const seated = [];
  const waiting = [];
  for (const side of ["american", "german"]) {
    const group = (members || [])
      .filter((m) => m.side === side)
      .slice()
      .sort((a, b) => {
        if (a.id === host) return -1;
        if (b.id === host) return 1;
        return (a.joinedAt || 0) - (b.joinedAt || 0) || String(a.id).localeCompare(String(b.id));
      });
    group.forEach((m, i) => {
      if (i < cap) seated.push({ ...m, bot: false });
      else waiting.push(m);
    });
  }
  return { seated, waiting, cap };
}

export function lobbyFacts(members, mode, selfId) {
  const { seated, waiting, cap } = seatHumans(members, mode);
  const west = seated.filter((s) => s.side === "american");
  const east = seated.filter((s) => s.side === "german");
  return {
    seated: seated.map((s) => s.id),
    waiting: waiting.map((s) => s.id),
    cap,
    selfSeated: seated.some((s) => s.id === selfId),
    west: west.length,
    east: east.length,
    holes: (cap - west.length) + (cap - east.length),
    humans: seated.length,
    startable: seated.length >= 1,
  };
}

export function fillLineup(members, mode, seed) {
  const { seated, waiting, cap } = seatHumans(members, mode);
  const rng = mulberry32(seed >>> 0);
  const used = new Set(seated.map((s) => displayName(plateFromPresence(s.plate || s))));
  const slots = [];
  for (const side of ["american", "german"]) {
    const humans = seated.filter((s) => s.side === side);
    for (const human of humans) {
      const plate = plateFromPresence(human.plate || human);
      plate.side = side;
      if (!plate.name) plate.name = human.name || "Anonymous";
      slots.push({ id: human.id, side, bot: false, plate });
    }
    for (let i = humans.length; i < cap; i++) {
      const plate = randomPlate(rng, side);
      plate.name = takeName(rng, side, used);
      plate.side = side;
      slots.push({ id: `bot-${side}-${i}`, side, bot: true, plate });
    }
  }
  return { slots, waiting, cap };
}

export function statePacket(sim, seq, notes = [], boot = null) {
  return {
    kind: "state",
    seq: seq | 0,
    time: q3(sim.time),
    phase: PHASES.includes(sim.phase) ? sim.phase : "live",
    round: sim.round | 0,
    clock: q2(sim.roundClock),
    closing: !!sim.closing,
    scoreA: sim.score?.american | 0,
    scoreG: sim.score?.german | 0,
    windX: q2(sim.wind?.x),
    windZ: q2(sim.wind?.z),
    men: (sim.soldiers || []).slice(0, 8).map((s) => ({
      id: String(s.netId || s.id),
      x: q2(s.x),
      y: q2(s.y),
      z: q2(s.z),
      yaw: q3(s.yaw),
      pitch: q3(s.pitch),
      stance: cleanStance(s.stance),
      scope: s.scoped ? 1 : 0,
      alive: s.alive ? 1 : 0,
      ammo: s.ammo | 0,
      bolt: q2(s.bolt),
      load: q2(s.reload),
      down: q2(s.downT),
      bot: s.bot ? 1 : 0,
    })),
    marks: (sim.impacts || []).slice(-6).map((m) => ({
      x: q2(m.x),
      y: q2(m.y),
      z: q2(m.z),
      life: q2(m.life),
    })),
    notes: (notes || []).slice(-8),
    boot: boot && boot.kind === "start" ? boot : null,
  };
}

export function parseState(packet) {
  if (!packet || packet.kind !== "state" || !Array.isArray(packet.men)) return null;
  const rawMen = packet.men.slice(0, 8);
  if (rawMen.some((s) => !s || typeof s !== "object")) return null;
  const rawMarks = Array.isArray(packet.marks) ? packet.marks.slice(-6) : [];
  if (rawMarks.some((m) => !m || typeof m !== "object")) return null;
  const phase = PHASES.includes(packet.phase) ? packet.phase : "live";
  const boot = packet.boot && packet.boot.kind === "start" && Array.isArray(packet.boot.slots) ? packet.boot : null;
  return {
    kind: "state",
    seq: packet.seq | 0,
    time: Number(packet.time) || 0,
    phase,
    round: packet.round | 0,
    clock: Number(packet.clock) || 0,
    closing: !!packet.closing,
    scoreA: packet.scoreA | 0,
    scoreG: packet.scoreG | 0,
    windX: Number(packet.windX) || 0,
    windZ: Number(packet.windZ) || 0,
    men: rawMen.map((s) => ({
      id: String(s.id || ""),
      x: Number(s.x) || 0,
      y: Number(s.y) || 0,
      z: Number(s.z) || 0,
      yaw: Number(s.yaw) || 0,
      pitch: clamp(Number(s.pitch) || 0, -1.2, 1.2),
      stance: cleanStance(s.stance),
      scoped: !!s.scope,
      alive: !!s.alive,
      ammo: clamp(s.ammo | 0, 0, 5),
      bolt: Math.max(0, Number(s.bolt) || 0),
      load: Math.max(0, Number(s.load) || 0),
      down: clamp(Number(s.down) || 0, 0, 1),
      bot: !!s.bot,
    })),
    marks: rawMarks.map((m) => ({
      x: Number(m.x) || 0,
      y: Number(m.y) || 0,
      z: Number(m.z) || 0,
      life: Math.max(0, Number(m.life) || 0),
    })),
    notes: Array.isArray(packet.notes) ? packet.notes.filter((n) => n && typeof n === "object").slice(-8) : [],
    boot,
  };
}

export function blendPoses(a, b, t) {
  const u = Math.min(1, Math.max(0, t));
  const far = Math.hypot((a.x || 0) - (b.x || 0), (a.z || 0) - (b.z || 0)) > 6;
  const k = far ? 1 : u;
  const alive = !!(a.alive && b.alive);
  return {
    id: b.id,
    x: (a.x || 0) + ((b.x || 0) - (a.x || 0)) * k,
    y: (a.y || 0) + ((b.y || 0) - (a.y || 0)) * k,
    z: (a.z || 0) + ((b.z || 0) - (a.z || 0)) * k,
    yaw: (a.yaw || 0) + angleDelta(a.yaw || 0, b.yaw || 0) * k,
    pitch: (a.pitch || 0) + ((b.pitch || 0) - (a.pitch || 0)) * k,
    stance: u < 0.5 && !far ? a.stance : b.stance,
    scoped: u < 0.5 && !far ? !!a.scoped : !!b.scoped,
    alive,
    ammo: b.ammo | 0,
    bolt: b.bolt || 0,
    load: b.load || 0,
    down: alive ? 0 : (a.down || 0) + ((b.down || 0) - (a.down || 0)) * k,
    bot: !!b.bot,
  };
}

export function sampleStream(snaps, time) {
  if (!snaps || !snaps.length) return null;
  if (snaps.length === 1 || time <= snaps[0].time) return snaps[0];
  const last = snaps[snaps.length - 1];
  if (time >= last.time) return last;
  let i = 0;
  while (i < snaps.length - 1 && snaps[i + 1].time < time) i += 1;
  const a = snaps[i];
  const b = snaps[i + 1];
  const span = (b.time - a.time) || 1;
  const t = Math.min(1, Math.max(0, (time - a.time) / span));
  return {
    ...b,
    time,
    men: b.men.map((mb) => blendPoses(a.men.find((m) => m.id === mb.id) || mb, mb, t)),
  };
}

export function applyMatchFields(sim, pose) {
  if (!sim || !pose) return;
  sim.phase = pose.phase;
  sim.round = pose.round | 0;
  sim.roundClock = pose.clock;
  sim.closing = !!pose.closing;
  sim.score.american = pose.scoreA | 0;
  sim.score.german = pose.scoreG | 0;
  sim.wind.x = pose.windX || 0;
  sim.wind.z = pose.windZ || 0;
}

// Local prediction keeps the rifle in the hands. Ammo, life, and a
// far position correction come from the host snapshot.
export function blendLocal(player, pose, snapDist = 1.25) {
  if (!player || !pose) return "skip";
  player.ammo = pose.ammo | 0;
  player.bolt = pose.bolt || 0;
  player.reload = pose.load || 0;
  player.alive = !!pose.alive;
  player.downT = pose.down || 0;
  if (!pose.alive) {
    player.x = pose.x;
    player.y = pose.y;
    player.z = pose.z;
    player.scoped = false;
    return "dead";
  }
  const dist = Math.hypot(player.x - pose.x, player.z - pose.z);
  if (dist > snapDist) {
    player.x = pose.x;
    player.y = pose.y;
    player.z = pose.z;
    return "snap";
  }
  return "keep";
}

export function unseenNotes(seen, notes) {
  const list = Array.isArray(notes) ? notes : [];
  return list
    .filter((n) => n && typeof n.seq === "number" && n.seq > seen)
    .slice()
    .sort((a, b) => a.seq - b.seq);
}

export function applyNetEvent(sim, ev) {
  if (!ev || !sim) return;
  if (ev.t === "down") {
    const s = (sim.soldiers || []).find((x) => x.id === ev.id);
    if (s) {
      s.alive = false;
      s.scoped = false;
    }
  } else if (ev.t === "round" && ev.score) {
    sim.score.american = ev.score.american | 0;
    sim.score.german = ev.score.german | 0;
    sim.roundWinner = ev.winner || null;
  } else if (ev.t === "match") {
    sim.phase = "matchend";
    sim.matchWinner = ev.winner || null;
    if (ev.score) {
      sim.score.american = ev.score.american | 0;
      sim.score.german = ev.score.german | 0;
    }
  } else if (ev.t === "closing") {
    sim.closing = true;
  } else if (ev.t === "shot") {
    const s = (sim.soldiers || []).find((x) => x.id === ev.id);
    if (s) s.flash = Math.max(s.flash || 0, 0.08);
  }
}

export function mergeMarks(existing, incoming) {
  const next = (existing || []).filter((m) => m.life > 0);
  for (const mark of incoming || []) {
    const have = next.some((m) => Math.hypot(m.x - mark.x, m.y - mark.y, m.z - mark.z) < 0.35);
    if (!have) next.push({ x: mark.x, y: mark.y, z: mark.z, nx: 0, ny: 1, nz: 0, life: mark.life });
  }
  return next.slice(-28);
}

// In-memory stand-in for Broadcast with self:false. Tests use it so the
// packet path does not need a socket.
export function createLoopback() {
  const peers = [];
  return {
    add(receive) {
      const peer = {
        send(event, payload) {
          for (const other of peers) {
            if (other === peer) continue;
            other.receive(event, payload);
          }
        },
        receive,
      };
      peers.push(peer);
      return peer;
    },
  };
}
