export const GRAVITY = 9.81;
export const MUZZLE_SPEED = 315;
export const ZERO_RANGE = 80;
export const WIND_ACCEL = 1.85;

export function zeroPitch() {
  const t = ZERO_RANGE / MUZZLE_SPEED;
  const drop = 0.5 * GRAVITY * t * t;
  return Math.atan2(drop, ZERO_RANGE);
}

export function directionFromAngles(yaw, pitch) {
  const cp = Math.cos(pitch);
  return {
    x: -Math.sin(yaw) * cp,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * cp,
  };
}

export function yawToward(dx, dz) {
  return Math.atan2(-dx, -dz);
}

// Sight line that, once the rifle's zero is added, meets (dx, dy).
export function solveSightPitch(dx, dy, speed = MUZZLE_SPEED) {
  const range = Math.max(0.5, dx);
  let barrel = Math.atan2(dy, range);
  for (let i = 0; i < 12; i++) {
    const cos = Math.cos(barrel);
    if (cos < 0.08) break;
    const t = range / (speed * cos);
    const y = speed * Math.sin(barrel) * t - 0.5 * GRAVITY * t * t;
    const err = dy - y;
    barrel += Math.atan2(err, range);
  }
  return barrel - zeroPitch();
}

export function holdover(distance) {
  const z = zeroPitch();
  const lift = Math.tan(z) * distance;
  const drop = 0.5 * GRAVITY * (distance / MUZZLE_SPEED) ** 2;
  const low = drop - lift;
  return {
    meters: low,
    angle: Math.atan2(low, Math.max(1, distance)),
  };
}

export function flightY(distance, sightPitch, speed = MUZZLE_SPEED) {
  const barrel = sightPitch + zeroPitch();
  const cos = Math.cos(barrel);
  const sin = Math.sin(barrel);
  if (cos <= 0.05) return null;
  const t = distance / (speed * cos);
  return speed * sin * t - 0.5 * GRAVITY * t * t;
}
