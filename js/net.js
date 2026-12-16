// Online play is not connected. When it is, the room is a Supabase
// Realtime channel using Broadcast for orders and Presence for who is
// on the field. No keys, URLs, or client live in this build.
//
// Channel name: sniper-duel:<room>
// Broadcast event: "order" with orderPacket(soldier)
// Presence state: presencePacket(plate)
//
// The sim already takes the same order from the local player and from
// the rifles on the other bank. A later transport would write the
// broadcast payload into soldier.order and leave updateSim alone.

export function channelName(room) {
  const clean = String(room || "field").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  return `sniper-duel:${clean || "field"}`;
}

export function orderPacket(soldier, seq = 0) {
  const o = soldier.order || {};
  return {
    kind: "order",
    id: soldier.id,
    seq: seq | 0,
    mx: o.mx || 0,
    mz: o.mz || 0,
    jump: !!o.jump,
    stance: o.stance || "stand",
    yaw: o.yaw || 0,
    pitch: o.pitch || 0,
    scope: !!o.scope,
    breath: !!o.breath,
    fire: !!o.fire,
    reload: !!o.reload,
  };
}

export function presencePacket(plate) {
  const src = plate || {};
  return {
    kind: "presence",
    name: src.name || "Anonymous",
    side: src.side === "german" ? "german" : "american",
    face: src.face | 0,
    helmet: src.helmet | 0,
    scarf: src.scarf | 0,
    wrap: src.wrap | 0,
  };
}
