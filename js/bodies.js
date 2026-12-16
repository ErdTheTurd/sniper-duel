export function stanceHeight(stance) {
  if (stance === "prone") return 0.46;
  if (stance === "crouch") return 1.12;
  return 1.74;
}

export function eyeHeight(stance) {
  if (stance === "prone") return 0.38;
  if (stance === "crouch") return 1.04;
  return 1.6;
}

export function eyeOf(s) {
  return { x: s.x, y: s.y + eyeHeight(s.stance), z: s.z };
}

export function forwardXZ(yaw) {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

export function rightXZ(yaw) {
  return { x: Math.cos(yaw), z: -Math.sin(yaw) };
}

export function hitParts(s) {
  const y = s.y;
  if (s.stance === "prone") {
    const backX = Math.sin(s.yaw);
    const backZ = Math.cos(s.yaw);
    return {
      bodyA: { x: s.x, y: y + 0.26, z: s.z },
      bodyB: { x: s.x + backX * 1.2, y: y + 0.22, z: s.z + backZ * 1.2 },
      bodyR: 0.24,
      head: { x: s.x, y: y + 0.36, z: s.z },
      headR: 0.15,
    };
  }
  const crouch = s.stance === "crouch";
  return {
    bodyA: { x: s.x, y: y + 0.34, z: s.z },
    bodyB: { x: s.x, y: y + (crouch ? 0.9 : 1.32), z: s.z },
    bodyR: crouch ? 0.29 : 0.26,
    head: { x: s.x, y: y + (crouch ? 1.06 : 1.52), z: s.z },
    headR: 0.16,
  };
}

export function blankOrder(s) {
  return {
    mx: 0,
    mz: 0,
    jump: false,
    stance: s ? s.stance : "stand",
    yaw: s ? s.yaw : 0,
    pitch: s ? s.pitch : 0,
    scope: false,
    breath: false,
    fire: false,
    reload: false,
  };
}
