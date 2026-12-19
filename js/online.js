// Supabase Realtime for one room. The publishable key is client-safe.
// Broadcast moves orders and match state. Presence lists the room.
// No service key, no database tables.

import { stanceHeight } from "./bodies.js";
import {
  acceptOrder,
  applyMatchFields,
  applyNetEvent,
  blendLocal,
  fillLineup,
  hostId,
  isRoomCode,
  isSniperChannel,
  lobbyFacts,
  lobbyArrows,
  lobbyMode,
  makePeerId,
  makeRoomCode,
  membersFromPresence,
  mergeMarks,
  normalizeRoom,
  orderPacket,
  parseState,
  plateFromPresence,
  presencePacket,
  roomChannel,
  sampleStream,
  sideOpen,
  statePacket,
  unseenNotes,
} from "./net.js";
import { adoptRifle, createSharedMatch, stepSoldier, updateSim } from "./sim.js";

const SUPABASE_URL = "https://vlubgmlvelzqghlotiex.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_nRs2SxPif7sDkQE3kk0tcA_OW2QTHQG";

function roomLink(code) {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("room", code);
  return url.toString();
}

function loadClient() {
  const lib = globalThis.supabase;
  if (!lib || typeof lib.createClient !== "function") return null;
  return lib.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    realtime: { params: { eventsPerSecond: 20 } },
  });
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through */ }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-999px";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return !!ok;
  } catch {
    return false;
  }
}

export function createOnline(deps) {
  let client = null;
  let channel = null;
  let joined = false;
  let leaving = false;
  let peerId = "";
  let roomCode = "";
  let joinedAt = 0;
  let side = "american";
  let modeChoice = "duel";
  let arrowsChoice = true;
  let members = [];
  let linkStatus = "The wire is quiet";
  let lobbyNote = "";
  let inMatch = false;
  let wantFresh = false;
  let claimHost = false;
  let seenOther = false;
  let orderSeq = 0;
  let stateSeq = 0;
  let gameSeq = 0;
  let lastSend = 0;
  let lastState = 0;
  let lastNoteSeq = 0;
  let edges = { shot: 0, hop: 0, load: 0 };
  let shotAim = null;
  let matchId = 0;
  let liveStart = null;
  let roomEpoch = 0;
  const inbox = new Map();
  let snaps = [];
  let notes = [];
  let seenRound = 0;

  function amHost() {
    const flagged = members.filter((m) => m.host);
    if (flagged.length) return hostId(members) === peerId;
    if (claimHost) return true;
    if (!seenOther) return false;
    return !!peerId && members.length > 0 && hostId(members) === peerId;
  }

  function ensureClient() {
    if (!client) client = loadClient();
    return client;
  }

  function send(event, payload) {
    if (!joined || !channel) return;
    channel.send({ type: "broadcast", event, payload }).catch(() => {});
  }

  function trackPresence() {
    if (!joined || !channel) return;
    const plate = deps.plate() || { name: "Anonymous", side };
    const packet = presencePacket({ ...plate, side }, {
      id: peerId,
      host: amHost(),
      ready: true,
      joinedAt,
      mode: amHost() ? modeChoice : (lobbyMode(members) || modeChoice),
      arrows: amHost() ? arrowsChoice : lobbyArrows(members),
      field: inMatch,
    });
    channel.track(packet).catch(() => {});
  }

  function currentMode() {
    if (amHost()) return modeChoice === "team" ? "team" : "duel";
    return members.length ? lobbyMode(members) : (modeChoice === "team" ? "team" : "duel");
  }

  function facts() {
    return lobbyFacts(members, currentMode(), peerId);
  }

  function publishLobby(message) {
    if (message) lobbyNote = message;
    const modeNow = currentMode();
    deps.lobby({
      code: roomCode,
      channel: roomChannel(roomCode),
      link: linkStatus,
      message: lobbyNote,
      host: amHost(),
      mode: modeNow,
      arrows: amHost() ? arrowsChoice : lobbyArrows(members),
      side,
      facts: facts(),
      members,
      hostPeer: hostId(members),
      selfId: peerId,
    });
  }

  function applyInbox(sim, id, order) {
    const soldier = sim.soldiers.find((s) => s.netId === id);
    if (!soldier || soldier.bot) return;
    const o = soldier.order;
    o.mx = order.mx;
    o.mz = order.mz;
    o.stance = order.stance;
    o.scope = order.scope;
    o.breath = order.breath;
    if (order.fire) {
      o.fire = true;
      o.yaw = order.shotYaw;
      o.pitch = order.shotPitch;
    } else {
      o.yaw = order.yaw;
      o.pitch = order.pitch;
    }
    if (order.jump) o.jump = true;
    if (order.reload) o.reload = true;
  }

  function onOrder(payload) {
    if (!payload || payload.id === peerId) return;
    if (!members.some((m) => m.id === payload.id)) return;
    if (matchId && (payload.match >>> 0) !== matchId) return;
    const prev = inbox.get(payload.id) || null;
    const next = acceptOrder(prev, payload);
    if (!next) return;
    next.at = performance.now();
    inbox.set(payload.id, next);
    const sim = deps.sim();
    if (sim && amHost() && inMatch) applyInbox(sim, payload.id, next);
  }

  function netIdFor(sim, id) {
    const soldier = sim.soldiers.find((s) => s.id === id);
    return soldier ? (soldier.netId || soldier.id) : id;
  }

  function pushNote(ev) {
    notes.push(ev);
    if (notes.length > 8) notes.shift();
    send("game", ev);
  }

  function translateEvent(sim, ev) {
    if (!ev || !["shot", "down", "round", "match", "closing", "whiz", "bolt"].includes(ev.t)) return null;
    gameSeq += 1;
    return {
      ...ev,
      seq: gameSeq,
      id: ev.id ? netIdFor(sim, ev.id) : ev.id,
      score: ev.score ? { american: ev.score.american, german: ev.score.german } : ev.score,
    };
  }

  function applyIncoming(ev) {
    const sim = deps.sim();
    if (!sim || !ev) return;
    if (ev.seq && ev.seq <= lastNoteSeq) return;
    if (ev.seq) lastNoteSeq = ev.seq;
    const copy = {
      ...ev,
      id: ev.id === peerId ? "player" : ev.id,
      name: String(ev.name || "").replace(/[^\p{L}\p{N} '.-]/gu, "").slice(0, 18),
      byName: String(ev.byName || "").replace(/[^\p{L}\p{N} '.-]/gu, "").slice(0, 18),
    };
    if (copy.t === "shot" && copy.id === "player") {
      sim.player.flash = Math.max(sim.player.flash || 0, 0.06);
      return;
    }
    applyNetEvent(sim, copy);
    deps.drain([copy]);
  }

  function onState(payload) {
    const parsed = parseState(payload);
    if (!parsed) return;
    if (parsed.boot) beginFrom(parsed.boot);
    if (!inMatch || amHost()) return;
    if (parsed.seq <= stateSeq) return;
    stateSeq = parsed.seq;
    parsed.at = performance.now();
    snaps.push(parsed);
    snaps = snaps.filter((snap) => snap.round === parsed.round).slice(-24);
    const sim = deps.sim();
    if (!sim) return;
    for (const note of unseenNotes(lastNoteSeq, parsed.notes)) applyIncoming(note);
    sim.impacts = mergeMarks(sim.impacts, parsed.marks);
  }

  function beginFrom(packet) {
    if (!packet || !Array.isArray(packet.slots)) return;
    const seed = packet.seed >>> 0;
    if (inMatch && deps.sim() && deps.sim().seed === seed) return;
    if (!packet.slots.some((s) => s.id === peerId && !s.bot)) {
      lobbyNote = "A match is already on the field. You will catch the next one.";
      if (!inMatch) publishLobby();
      return;
    }
    notes = [];
    lastNoteSeq = 0;
    snaps = [];
    stateSeq = 0;
    inbox.clear();
    matchId = seed;
    shotAim = null;
    edges = { shot: 0, hop: 0, load: 0, match: matchId };
    orderSeq = 0;
    const sim = createSharedMatch({
      mode: packet.mode,
      seed: packet.seed >>> 0,
      slots: packet.slots,
      localId: peerId,
    });
    sim.roomCode = roomCode;
    sim.online = true;
    sim.arrows = packet.arrows !== false;
    inMatch = true;
    seenRound = sim.round;
    deps.attach(sim);
    trackPresence();
  }

  function endToLobby(message) {
    if (!inMatch && deps.screenName() === "lobby") {
      publishLobby(message);
      return;
    }
    inMatch = false;
    snaps = [];
    deps.detach();
    deps.screen("lobby");
    publishLobby(message || "The room is still open.");
    trackPresence();
  }

  function onOut(id) {
    const sim = deps.sim();
    if (!sim || !amHost() || !id || id === peerId) return;
    const soldier = sim.soldiers.find((s) => s.netId === id);
    const name = soldier ? soldier.name : "A soldier";
    if (adoptRifle(sim, id)) deps.note(`${name} left the field. A rifle takes the post.`);
  }

  function onGame(payload) {
    if (!payload || typeof payload !== "object") return;
    if (payload.kind === "start") {
      beginFrom(payload);
      return;
    }
    // Leave and host-out are Presence facts. A broadcast can name any id.
    if (payload.kind === "hostout" || payload.kind === "out") return;
    if (payload.t && payload.seq === lastNoteSeq + 1) applyIncoming(payload);
  }

  function onPresence(list) {
    const prevHost = hostId(members);
    const prev = members;
    members = list;
    const nextHost = hostId(members);
    if (wantFresh && members.some((m) => m.id !== peerId && m.host)) {
      wantFresh = false;
      const code = makeRoomCode();
      connect(code, true, "That code was already open. This one is yours.");
      return;
    }
    wantFresh = false;
    if (inMatch && prevHost && prevHost !== nextHost && !members.some((m) => m.id === prevHost)) {
      endToLobby("The host left the field.");
      return;
    }
    if (inMatch && amHost()) {
      for (const old of prev) {
        if (old.id === peerId) continue;
        const now = members.find((m) => m.id === old.id);
        if (!now || (old.field && !now.field)) onOut(old.id);
      }
    }
    if (inMatch && !amHost() && prevHost) {
      const was = prev.find((m) => m.id === prevHost);
      const now = members.find((m) => m.id === prevHost);
      if (was && was.field && now && !now.field) {
        endToLobby("The host left the field.");
        return;
      }
    }
    if (members.some((m) => m.id !== peerId)) seenOther = true;
    const me = members.find((m) => m.id === peerId);
    if (amHost() && me && !me.host) trackPresence();
    if (!inMatch) {
      const modeNow = currentMode();
      if (members.length && !sideOpen(members, side, modeNow, peerId)) {
        const other = side === "german" ? "american" : "german";
        if (sideOpen(members, other, modeNow, peerId)) side = other;
      }
      if (me && me.side !== side) trackPresence();
      publishLobby();
    }
  }

  async function closeChannel() {
    joined = false;
    const current = channel;
    channel = null;
    if (!current) return;
    try { await current.untrack(); } catch { /* already gone */ }
    try { await current.unsubscribe(); } catch { /* already gone */ }
    try { ensureClient()?.removeChannel(current); } catch { /* already gone */ }
  }

  function connect(code, asHost, note) {
    const room = normalizeRoom(code);
    const name = roomChannel(room);
    if (!isSniperChannel(name)) {
      linkStatus = "The wire is quiet";
      deps.error("Use 4 to 6 letters or numbers.");
      deps.screen("online");
      return Promise.resolve(false);
    }
    leaving = false;
    const epoch = ++roomEpoch;
    return (async () => {
      await closeChannel();
      if (epoch !== roomEpoch) return false;
      const lib = ensureClient();
      if (!lib) {
        linkStatus = "The wire is quiet";
        deps.error("The wire kit did not load.");
        deps.screen("online");
        return false;
      }
      if (!peerId) peerId = makePeerId();
      roomCode = room;
      // The room maker sorts first. A joiner's clock cannot take the chair.
      joinedAt = asHost ? 1 : Date.now();
      claimHost = !!asHost;
      seenOther = false;
      const plate = deps.plate();
      side = plate && plate.side === "german" ? "german" : "american";
      if (asHost) {
        modeChoice = "duel";
        arrowsChoice = true;
      }
      members = [];
      wantFresh = !!asHost;
      linkStatus = "Calling the wire…";
      lobbyNote = note || "Calling the wire…";
      publishLobby();
      deps.screen("lobby");
      const next = lib.channel(name, {
        config: {
          broadcast: { self: false },
          presence: { key: peerId },
        },
      });
      channel = next;
      const listenEpoch = roomEpoch;
      const current = () => channel === next && listenEpoch === roomEpoch;
      next.on("broadcast", { event: "order" }, ({ payload }) => { if (current()) onOrder(payload); });
      next.on("broadcast", { event: "state" }, ({ payload }) => { if (current()) onState(payload); });
      next.on("broadcast", { event: "game" }, ({ payload }) => { if (current()) onGame(payload); });
      next.on("presence", { event: "sync" }, () => {
        if (!current()) return;
        onPresence(membersFromPresence(next.presenceState()));
      });
      let settled = false;
      const status = await new Promise((resolve) => {
        const timer = setTimeout(() => resolve("TIMED_OUT"), 8000);
        next.subscribe((value) => {
          if (!current()) return;
          if (value === "SUBSCRIBED") {
            joined = true;
            linkStatus = "On the wire";
            if (!settled) {
              clearTimeout(timer);
              settled = true;
              resolve("ok");
              return;
            }
            trackPresence();
            if (!inMatch) publishLobby();
            return;
          }
          if (value === "CHANNEL_ERROR" || value === "TIMED_OUT" || value === "CLOSED") {
            if (!settled) {
              clearTimeout(timer);
              resolve(value);
              return;
            }
            if (!leaving) {
              joined = false;
              linkStatus = "The wire is quiet";
              publishLobby("The wire dropped.");
            }
          }
        });
      });
      if (channel !== next) return false;
      if (status !== "ok") {
        await closeChannel();
        linkStatus = "The wire is quiet";
        deps.error("The wire did not answer.");
        deps.screen("online");
        return false;
      }
      joined = true;
      linkStatus = "On the wire";
      lobbyNote = note || (asHost ? "Send the code. Open posts become rifles if you start short." : "On the wire. The host starts the match.");
      try { window.history.replaceState(null, "", `${location.pathname}?room=${roomCode}`); } catch { /* ignore */ }
      trackPresence();
      publishLobby();
      return true;
    })();
  }

  function present(sim) {
    if (!snaps.length) return;
    const latest = snaps[snaps.length - 1];
    const sameRound = snaps.filter((snap) => snap.round === latest.round);
    const roundFlip = latest.round !== sim.round && (latest.phase === "live" || latest.phase === "deploy");
    const hostNow = latest.time + Math.max(0, (performance.now() - (latest.at || performance.now())) / 1000);
    const pose = roundFlip ? latest : sampleStream(sameRound, hostNow - 0.1);
    if (!pose) return;
    const prevRound = sim.round;
    applyMatchFields(sim, pose);
    for (const man of pose.men) {
      const soldier = sim.soldiers.find((s) => s.netId === man.id);
      if (!soldier) continue;
      if (soldier.id === "player") {
        if (sim.phase !== "live" || roundFlip) {
          soldier.x = man.x;
          soldier.y = man.y;
          soldier.z = man.z;
          soldier.yaw = man.yaw;
          soldier.pitch = man.pitch;
          soldier.stance = man.stance;
          soldier.height = stanceHeight(man.stance);
        }
        blendLocal(soldier, man, 1.25);
        continue;
      }
      soldier.x = man.x;
      soldier.y = man.y;
      soldier.z = man.z;
      soldier.yaw = man.yaw;
      soldier.pitch = man.pitch;
      soldier.aimYaw = man.yaw;
      soldier.aimPitch = man.pitch;
      soldier.stance = man.stance;
      soldier.height = stanceHeight(man.stance);
      soldier.scoped = !!man.scoped;
      soldier.alive = !!man.alive;
      soldier.ammo = man.ammo | 0;
      soldier.bolt = man.bolt || 0;
      soldier.reload = man.load || 0;
      soldier.downT = man.down || 0;
      soldier.bot = !!man.bot;
      soldier.speed = 0;
    }
    if (sim.round !== prevRound || roundFlip) {
      seenRound = sim.round;
      deps.resetAim(sim.player.yaw, sim.player.pitch, sim.player.stance);
    }
  }

  function sendOrder(sim, now, force) {
    if (now - lastSend < 80 && !force) return;
    lastSend = now;
    orderSeq += 1;
    edges.match = matchId;
    if (shotAim && shotAim.n === edges.shot) {
      edges.shotYaw = shotAim.yaw;
      edges.shotPitch = shotAim.pitch;
    } else {
      edges.shotYaw = sim.player.order.yaw;
      edges.shotPitch = sim.player.order.pitch;
    }
    const packet = orderPacket(sim.player, orderSeq, edges);
    send("order", packet);
  }

  function step(dt) {
    const sim = deps.sim();
    if (!sim || !inMatch) return;
    if (amHost()) {
      const now = performance.now();
      for (const soldier of sim.soldiers) {
        if (!soldier.netId || soldier.id === "player" || soldier.bot) continue;
        const meta = inbox.get(soldier.netId);
        if (!meta || now - meta.at > 450) {
          soldier.order.mx = 0;
          soldier.order.mz = 0;
          soldier.order.scope = false;
          soldier.order.breath = false;
        }
      }
      updateSim(sim, dt);
      for (const ev of sim.events) {
        const netEv = translateEvent(sim, ev);
        if (netEv) pushNote(netEv);
      }
      deps.drain(sim.events);
      if (now - lastState > 100) {
        lastState = now;
        stateSeq += 1;
        send("state", statePacket(sim, stateSeq, notes, liveStart));
      }
      return;
    }
    const now = performance.now();
    const fired = !!sim.player.order.fire;
    const jumped = !!sim.player.order.jump;
    const reloaded = !!sim.player.order.reload;
    if (fired) {
      edges.shot += 1;
      shotAim = { n: edges.shot, yaw: sim.player.order.yaw, pitch: sim.player.order.pitch };
    }
    if (jumped) edges.hop += 1;
    if (reloaded) edges.load += 1;
    sendOrder(sim, now, fired || jumped || reloaded);
    if (sim.player.alive && sim.phase === "live") {
      sim.player.order.fire = false;
      sim.player.order.reload = false;
      stepSoldier(sim, sim.player, dt);
      sim.player.order.fire = false;
      sim.player.order.reload = false;
    } else {
      sim.player.order.fire = false;
      sim.player.order.reload = false;
    }
    sim.events.length = 0;
    sim.player.flash = Math.max(0, (sim.player.flash || 0) - dt);
    for (const mark of sim.impacts) mark.life -= dt;
    sim.impacts = sim.impacts.filter((m) => m.life > 0);
    sim.time += Math.min(0.05, Math.max(0, dt));
    present(sim);
  }

  function startMatch() {
    if (!joined || !amHost()) return;
    if (!members.some((m) => m.id === peerId)) return;
    const modeNow = modeChoice === "team" ? "team" : "duel";
    const seed = (Math.random() * 0x7fffffff) >>> 0;
    const { slots } = fillLineup(members, modeNow, seed);
    if (!slots.some((s) => s.id === peerId && !s.bot)) return;
    const packet = {
      kind: "start",
      mode: modeNow,
      arrows: arrowsChoice,
      seed,
      slots: slots.map((s) => ({ id: s.id, side: s.side, bot: !!s.bot, plate: s.plate })),
    };
    liveStart = packet;
    send("game", packet);
    beginFrom(packet);
  }

  return {
    inMatch() { return inMatch; },
    inRoom() { return joined; },
    isHost() { return amHost(); },
    prefill() { return roomCode; },
    createRoom() { return connect(makeRoomCode(), true); },
    joinRoom(code) { return connect(code, false); },
    setSide(next) {
      const modeNow = currentMode();
      if (!sideOpen(members, next, modeNow, peerId)) {
        publishLobby(next === "german" ? "The east bank is full." : "The west bank is full.");
        return;
      }
      side = next === "german" ? "german" : "american";
      trackPresence();
      publishLobby();
    },
    setMode(next) {
      if (!amHost()) {
        publishLobby("The host picks the fight.");
        return;
      }
      modeChoice = next === "team" ? "team" : "duel";
      trackPresence();
      publishLobby();
    },
    setArrows(on) {
      if (!amHost()) {
        publishLobby("The host decides on arrows.");
        return;
      }
      arrowsChoice = !!on;
      trackPresence();
      publishLobby();
    },
    startMatch,
    rematch() {
      if (!inMatch) return;
      if (!amHost()) {
        deps.note("The host starts the next match.");
        return;
      }
      inMatch = false;
      startMatch();
    },
    leaveField() {
      if (!inMatch) {
        deps.screen("lobby");
        publishLobby();
        return;
      }
      if (amHost()) send("game", { kind: "hostout", id: peerId });
      else send("game", { kind: "out", id: peerId });
      endToLobby(amHost() ? "You left the field. The room is still open." : "You left the field. A rifle may take your post.");
    },
    backToRoom() {
      endToLobby("The room is still open.");
    },
    async leaveRoom() {
      const epoch = ++roomEpoch;
      leaving = true;
      inMatch = false;
      liveStart = null;
      await closeChannel();
      if (epoch !== roomEpoch) return;
      members = [];
      roomCode = "";
      linkStatus = "The wire is quiet";
      deps.detach();
      try { window.history.replaceState(null, "", location.pathname); } catch { /* ignore */ }
      deps.screen("menu");
    },
    async copyCode() {
      const ok = await copyText(roomCode);
      if (ok) publishLobby("Code copied.");
      return ok;
    },
    async copyLink() {
      const ok = await copyText(roomLink(roomCode));
      if (ok) publishLobby("Link copied.");
      return ok;
    },
    step,
    noteEdges() { return edges; },
    debug() {
      return {
        channel: roomChannel(roomCode),
        room: roomCode,
        peerId,
        role: amHost() ? "host" : "client",
        joined,
        inMatch,
        link: linkStatus,
        members: members.map((m) => ({ id: m.id, name: m.name, side: m.side, host: !!m.host, field: !!m.field })),
      };
    },
    validCode: isRoomCode,
    normalize: normalizeRoom,
  };
}
