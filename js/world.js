import { aabbOf, floorAt } from "./collide.js";

const TOWER = { x: -57, z: 4, floor: 6.28 };
const BARN = { x: 56, z: -6, floor: 3.18 };

function box(x, y, z, w, h, d, kind, block = "all") {
  return { shape: "box", x, y, z, w, h, d, kind, block, rx: 0, ry: 0, rz: 0 };
}

function cyl(x, y, z, r, h, kind, block = "all", seg = 6) {
  return { shape: "cyl", x, y, z, w: r, h, d: r, kind, block, seg, rx: 0, ry: 0, rz: 0 };
}

function cone(x, y, z, r, h, kind, seg = 6) {
  return { shape: "cone", x, y, z, w: r, h, d: r, kind, block: "none", seg, rx: 0, ry: 0, rz: 0 };
}

function prop(item) {
  item.block = "none";
  return item;
}

function uniq(arr) {
  const out = [];
  for (const v of arr) {
    if (!out.length || Math.abs(v - out[out.length - 1]) > 0.03) out.push(v);
  }
  return out;
}

function wall(items, axis, fixed, a0, a1, y0, y1, thick, kind, holes) {
  const cutsA = [a0, a1];
  const cutsY = [y0, y1];
  for (const h of holes || []) {
    cutsA.push(Math.max(a0, Math.min(a1, h.a0)), Math.max(a0, Math.min(a1, h.a1)));
    cutsY.push(Math.max(y0, Math.min(y1, h.y0)), Math.max(y0, Math.min(y1, h.y1)));
  }
  cutsA.sort((p, q) => p - q);
  cutsY.sort((p, q) => p - q);
  const As = uniq(cutsA);
  const Ys = uniq(cutsY);
  for (let i = 0; i < As.length - 1; i++) {
    for (let j = 0; j < Ys.length - 1; j++) {
      const ca = (As[i] + As[i + 1]) / 2;
      const cy = (Ys[j] + Ys[j + 1]) / 2;
      const inside = (holes || []).some((h) => ca > h.a0 && ca < h.a1 && cy > h.y0 && cy < h.y1);
      if (inside) continue;
      const wa = As[i + 1] - As[i];
      const wh = Ys[j + 1] - Ys[j];
      if (wa < 0.05 || wh < 0.05) continue;
      if (axis === "x") items.push(box(ca, cy, fixed, wa, wh, thick, kind));
      else items.push(box(fixed, cy, ca, thick, wh, wa, kind));
    }
  }
}

function steppedRoof(items, x, z, w, d, base) {
  const layers = [
    [1, 0.28],
    [0.78, 0.3],
    [0.5, 0.34],
  ];
  let y = base;
  for (const [k, h] of layers) {
    items.push(box(x, y + h / 2, z, w * k, h, d * k, "timber"));
    y += h;
  }
}

function shadow(items, x, z, w, d) {
  const slips = [
    [0.2, 0.15, 0.72, 0.55],
    [1.1, -0.85, 0.46, 0.7],
    [1.8, -0.2, 0.28, 0.4],
  ];
  for (const [ox, oz, sx, sz] of slips) {
    items.push(box(x + ox, 0.02, z + oz, w * sx, 0.035, d * sz, "shadow", "none"));
  }
}

function roofTiles(items, x, z, w, d, y) {
  const rows = Math.max(4, Math.round(Math.abs(d) / 0.58));
  const span = d / rows;
  for (let i = 0; i < rows; i++) {
    const zz = z - d / 2 + (i + 0.5) * span;
    const chip = (i % 3) * 0.05;
    const shorten = i % 5 === 0 ? 0.74 : 0.98;
    const slip = ((i % 2) - 0.5) * 0.1;
    items.push(prop(box(x + slip, y + 0.045 + (i % 3) * 0.012, zz, Math.abs(w) * shorten - chip, 0.05, Math.abs(span) * 0.72, i % 6 === 0 ? "rubble" : "timber")));
  }
  items.push(prop(box(x, y + 0.11, z, 0.18, 0.07, Math.abs(d) * 0.97, "ink")));
  items.push(prop(box(x, y + 0.16, z - d * 0.08, 0.1, 0.05, Math.abs(d) * 0.22, "timber")));
}

function cornerPosts(items, x, z, w, d, h) {
  const pts = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [sx, sz] of pts) {
    const hh = h * (0.92 + (sx * sz > 0 ? 0.06 : 0));
    items.push(prop(box(x + sx * (w / 2 - 0.08), hh / 2, z + sz * (d / 2 - 0.08), 0.16, hh, 0.16, "timber")));
  }
}

function windowDress(items, x, z, w, d, side) {
  const north = side === "n" || side === "s";
  const outward = side === "n" ? 1 : side === "s" ? -1 : side === "e" ? 1 : -1;
  const wx = north ? x : x + outward * (w / 2);
  const wz = north ? z + outward * (d / 2) : z;
  const ox = north ? 0 : outward * 0.22;
  const oz = north ? outward * 0.22 : 0;
  if (north) {
    items.push(prop(box(wx, 1.86, wz + oz, 0.08, 0.95, 0.07, "timber")));
    items.push(prop(box(wx, 1.84, wz + oz, 0.95, 0.07, 0.07, "timber")));
    items.push(prop({ ...box(wx + 0.62, 1.7, wz + oz * 1.6, 0.07, 0.85, 0.36, "wood"), ry: outward * 0.55 }));
  } else {
    items.push(prop(box(wx + ox, 1.86, wz, 0.07, 0.95, 0.08, "timber")));
    items.push(prop(box(wx + ox, 1.84, wz, 0.07, 0.07, 0.95, "timber")));
    items.push(prop({ ...box(wx + ox * 1.6, 1.7, wz + 0.62, 0.36, 0.85, 0.07, "wood"), ry: 0.4 }));
  }
}

function fenceRun(items, x0, x1, z) {
  const len = x1 - x0;
  const n = Math.max(2, Math.round(Math.abs(len) / 2.15));
  for (let i = 0; i <= n; i++) {
    const x = x0 + (len * i) / n;
    const hh = 0.85 + (i % 3) * 0.18;
    const lean = ((i % 3) - 1) * 0.06;
    items.push(prop({ ...box(x, hh / 2, z, 0.1, hh, 0.1, i % 4 === 0 ? "rubble" : "timber"), rz: lean }));
  }
  items.push(prop(box((x0 + x1) / 2, 0.72, z, Math.abs(len), 0.07, 0.07, "timber")));
  items.push(prop(box((x0 + x1) / 2, 0.36, z + 0.02, Math.abs(len) * 0.94, 0.06, 0.06, "wood")));
  items.push(prop({ ...box(x0 + len * 0.72, 0.28, z + 0.15, 1.1, 0.06, 0.08, "timber"), rz: 1.1 }));
}

function sandbags(items, x, z, n) {
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    const slip = ((i * 3) % 5) * 0.015;
    items.push(prop(box(x + (col - 0.5) * 0.52, 0.16 + row * 0.26, z + slip, 0.58, 0.24, 0.32, i % 3 === 0 ? "rubble" : "earth")));
  }
}

function cart(items, x, z, yaw) {
  const bed = prop({ ...box(x, 0.78, z, 1.7, 0.55, 1.05, "timber"), ry: yaw });
  const lip = prop({ ...box(x, 1.12, z, 1.55, 0.1, 0.95, "wood"), ry: yaw });
  items.push(bed, lip);
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const wheels = [[0.75, 0.48], [-0.75, 0.48], [0.75, -0.48], [-0.75, -0.48]];
  for (const [lx, lz] of wheels) {
    const wx = x + lx * c - lz * s;
    const wz = z + lx * s + lz * c;
    items.push(prop({ shape: "torus", x: wx, y: 0.38, z: wz, w: 0.32, h: 0.06, d: 0.32, kind: "iron", rx: Math.PI / 2, ry: yaw }));
  }
  items.push(prop({ ...box(x, 0.95, z, 0.08, 0.55, 1.15, "timber"), ry: yaw }));
}

function cloud(items, x, y, z, s, phase) {
  const parts = [
    [0, 0, 0, 11, 0.42, 2.4, 0.22],
    [3.1, 0.12, 0.15, 6.2, 0.28, 1.7, -0.35],
    [-3.4, 0.06, -0.1, 5.4, 0.26, 1.5, 0.48],
    [1.2, 0.2, 0.05, 3.6, 0.22, 1.15, 0.7],
    [-1.1, -0.02, 0.2, 7.5, 0.18, 1.35, -0.55],
  ];
  parts.forEach((p, i) => {
    const item = prop({
      ...box(x + p[0] * s, y + p[1] * s, z + p[2] * s, p[3] * s, p[4] * s, p[5] * s, "cloud"),
      ry: p[6],
    });
    item.drift = phase + i * 0.13;
    items.push(item);
  });
}

function bird(items, x, y, z, phase) {
  const a = prop({ ...box(x, y, z, 0.85, 0.035, 0.07, "ink"), rz: 0.55, ry: phase * 0.2 });
  const b = prop({ ...box(x, y, z, 0.85, 0.035, 0.07, "ink"), rz: -0.62, ry: phase * 0.2 });
  a.bird = phase;
  b.bird = phase;
  items.push(a, b);
}

function hill(items, x, z, w, h, d) {
  items.push(prop(box(x, h * 0.26, z, w, h * 0.52, d, "earth")));
  items.push(prop(box(x + w * 0.06, h * 0.55, z - d * 0.04, w * 0.58, h * 0.28, d * 0.66, "stone")));
  items.push(prop(box(x - w * 0.14, h * 0.46, z + d * 0.08, w * 0.36, h * 0.2, d * 0.42, "hedge")));
  items.push(prop(cone(x + w * 0.18, h * 0.72, z, 1.8, 3.4, "hedge", 5)));
  items.push(prop(cyl(x + w * 0.18, h * 0.5, z, 0.12, 1.4, "timber", "none", 5)));
}

function hut(items, x, z, w, d, h, door, opts = {}) {
  const t = 0.4;
  const kind = opts.kind || "plaster";
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const z0 = z - d / 2;
  const z1 = z + d / 2;
  const doorW = opts.doorW || 1.28;
  const doorH = opts.doorH || 2.15;
  const holes = { n: [], s: [], e: [], w: [] };
  const doorHole = { y0: 0, y1: doorH };
  if (door === "n" || door === "s") {
    doorHole.a0 = x - doorW / 2;
    doorHole.a1 = x + doorW / 2;
  } else {
    doorHole.a0 = z - doorW / 2;
    doorHole.a1 = z + doorW / 2;
  }
  holes[door].push(doorHole);
  if (opts.window) {
    const side = opts.window;
    const win = { y0: 1.35, y1: 2.35 };
    if (side === "n" || side === "s") {
      win.a0 = x - 0.55;
      win.a1 = x + 0.55;
    } else {
      win.a0 = z - 0.55;
      win.a1 = z + 0.55;
    }
    holes[side].push(win);
  }
  wall(items, "x", z0 + t / 2, x0, x1, 0, h, t, kind, holes.s);
  wall(items, "x", z1 - t / 2, x0, x1, 0, h, t, kind, holes.n);
  wall(items, "z", x0 + t / 2, z0, z1, 0, h, t, kind, holes.w);
  wall(items, "z", x1 - t / 2, z0, z1, 0, h, t, kind, holes.e);
  if (opts.ruin) {
    items.push(box(x - w * 0.12, h + 0.12, z, w * 0.62, 0.24, d * 0.72, "timber"));
    items.push(prop({ ...box(x + w * 0.08, h + 0.55, z - 0.2, w * 0.46, 0.1, 0.16, "timber"), rz: 0.35, rx: -0.15 }));
    items.push(prop({ ...box(x - w * 0.22, h * 0.72, z + d * 0.12, 0.22, h * 0.55, 0.28, "stone"), rz: 0.08 }));
    items.push(prop(box(x + w * 0.34, 0.28, z + d * 0.42, 0.9, 0.42, 0.55, "rubble")));
    items.push(prop(box(x - w * 0.1, 0.18, z - d * 0.36, 0.6, 0.32, 0.4, "rubble")));
    items.push(prop(box(x + 0.4, h * 0.35, z, 0.7, 0.16, 0.16, "timber")));
  } else {
    steppedRoof(items, x, z, w + 0.5, d + 0.45, h);
    roofTiles(items, x, z, w + 0.35, d + 0.3, h + 0.96);
    items.push(prop(box(x + w * 0.28, h + 1.35, z - d * 0.16, 0.4, 0.7, 0.38, "stone")));
    items.push(prop(box(x + w * 0.28, h + 1.78, z - d * 0.16, 0.52, 0.08, 0.5, "rubble")));
  }
  cornerPosts(items, x, z, w, d, h);
  if (opts.window) windowDress(items, x, z, w, d, opts.window);
  const lintelZ = door === "n" ? z + d / 2 : door === "s" ? z - d / 2 : z;
  const lintelX = door === "e" ? x + w / 2 : door === "w" ? x - w / 2 : x;
  if (door === "n" || door === "s") items.push(prop(box(x, 2.28, lintelZ, 1.5, 0.14, 0.2, "timber")));
  else items.push(prop(box(lintelX, 2.28, lintelZ, 0.2, 0.14, 1.5, "timber")));
  shadow(items, x, z, w * 0.95, d * 0.9);
}

function hedgeRun(items, x, z0, z1, h) {
  const mid = (z0 + z1) / 2;
  const len = Math.abs(z1 - z0);
  const lift = 1.15 + ((Math.abs(x + z0) * 0.13) % 0.45);
  items.push(box(x, h / 2, mid, 1.25, h, len, "hedge"));
  items.push(box(x + 0.15, h + lift * 0.35, mid, 0.7, lift * 0.7, len * 0.72, "hedge"));
  const steps = Math.max(3, Math.round(len / 2.2));
  const dir = z1 >= z0 ? 1 : -1;
  for (let i = 0; i < steps; i++) {
    const z = z0 + dir * ((i + 0.4) / steps) * len;
    const bulge = 0.28 + (i % 3) * 0.16;
    const hh = h * (0.7 + (i % 2) * 0.28);
    items.push(prop(box(x + (i % 2 ? bulge : -bulge), hh / 2, z, 0.72, hh, len / steps * 0.85, "hedge")));
    if (i % 2 === 0) items.push(prop(box(x + bulge * 1.3, h + 0.28, z, 0.08, 0.55, 0.08, "timber")));
  }
}

function hedgeX(items, z, x0, x1, h) {
  const mid = (x0 + x1) / 2;
  const len = Math.abs(x1 - x0);
  items.push(box(mid, h / 2, z, len, h, 1.2, "hedge"));
  items.push(box(mid, h + 0.35, z + 0.1, len * 0.7, 0.7, 0.62, "hedge"));
  const steps = Math.max(3, Math.round(len / 2.4));
  const dir = x1 >= x0 ? 1 : -1;
  for (let i = 0; i < steps; i++) {
    const x = x0 + dir * ((i + 0.45) / steps) * len;
    const bulge = 0.22 + (i % 3) * 0.14;
    const hh = h * (0.66 + (i % 2) * 0.3);
    items.push(prop(box(x, hh / 2, z + (i % 2 ? bulge : -bulge), len / steps * 0.8, hh, 0.7, "hedge")));
  }
}

function stairs(items, x0, x1, z, yTop, width) {
  const steps = Math.max(4, Math.round(yTop / 0.27));
  const rise = yTop / steps;
  const tread = (x1 - x0) / steps;
  for (let i = 0; i < steps; i++) {
    const top = (i + 1) * rise;
    const cx = x0 + (i + 0.5) * tread;
    items.push(box(cx, top / 2, z, Math.abs(tread) + 0.05, top, width, "stone"));
  }
}

function embankment(items) {
  const tops = [-1.12, -0.74, -0.36, 0.02];
  for (const sign of [-1, 1]) {
    tops.forEach((top, i) => {
      const cx = sign * (8.55 + i * 0.72);
      const h = top + 1.5;
      for (const seg of [
        [-46, -4.2],
        [4.2, 46],
      ]) {
        const z0 = seg[0];
        const z1 = seg[1];
        items.push(box(cx, top - h / 2, (z0 + z1) / 2, 0.84, h, z1 - z0, "stone"));
      }
    });
  }
}

function bellTower(items) {
  const { x, z, floor } = TOWER;
  const w = 6.7;
  const d = 6.7;
  const t = 0.44;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const z0 = z - d / 2;
  const z1 = z + d / 2;
  const top = 11.4;
  const doorW = 1.25;
  wall(items, "z", x0 + t / 2, z0, z1, 0, floor - 0.02, t, "stone", []);
  wall(items, "z", x0 + t / 2, z0, z1, floor, top, t, "stone", [
    { a0: z - doorW / 2, a1: z + doorW / 2, y0: floor, y1: floor + 2.2 },
  ]);
  wall(items, "z", x1 - t / 2, z0, z1, 0, top, t, "stone", [
    { a0: z - 0.78, a1: z + 0.78, y0: floor + 0.74, y1: floor + 2.25 },
    { a0: z - 0.42, a1: z + 0.42, y0: 1.2, y1: 2.5 },
  ]);
  wall(items, "x", z0 + t / 2, x0, x1, 0, top, t, "stone", []);
  wall(items, "x", z1 - t / 2, x0, x1, 0, top, t, "stone", [
    { a0: x - 0.85, a1: x + 0.85, y0: 0, y1: 2.7 },
  ]);
  const innerW = w - t * 2;
  const innerD = d - t * 2;
  items.push(box(x, floor - 0.14, z, innerW + 0.2, 0.28, innerD, "timber"));
  stairs(items, x0 - 8.6, x0 + t * 0.2, z, floor, 1.85);
  items.push(box(x, top + 0.16, z, w + 0.7, 0.32, d + 0.7, "timber"));
  items.push(box(x, top + 0.78, z, w * 0.62, 0.9, d * 0.62, "stone"));
  items.push(prop(box(x, top + 1.7, z, 0.7, 1.15, 0.7, "timber")));
  items.push(prop(cyl(x, 9.35, z, 0.55, 0.7, "iron", "none", 8)));
  items.push(prop(cone(x, 8.7, z, 0.72, 0.7, "iron", 8)));
  items.push(prop({ shape: "cyl", x: x + 0.15, y: 7.7, z, w: 0.045, h: 2.4, d: 0.045, kind: "blood", block: "none", seg: 4 }));
  items.push(prop(cyl(x, top + 2.55, z, 0.55, 0.08, "paper", "none", 12)));
  roofTiles(items, x, z, w * 0.78, d * 0.78, top + 0.36);
  for (let i = 0; i < 5; i++) {
    const yy = 8.35 + i * 0.42;
    items.push(prop(box(x + w / 2 + 0.08, yy, z, 0.08, 0.07, 1.7 - (i % 2) * 0.2, "timber")));
    items.push(prop(box(x - w / 2 - 0.08, yy, z, 0.08, 0.07, 1.45, "timber")));
    items.push(prop(box(x, yy, z + d / 2 + 0.08, 1.35, 0.07, 0.08, "timber")));
  }
  const quoins = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [sx, sz] of quoins) {
    items.push(prop(box(x + sx * (w / 2), 5.4, z + sz * (d / 2), 0.62, 10.4, 0.62, "stone")));
  }
  items.push(prop(box(x + 1.15, floor + 1.15, z + 0.05, 0.1, 1.7, 0.1, "timber")));
  items.push(prop(box(x + 1.15, floor + 1.15, z + 0.05, 1.15, 0.1, 0.1, "timber")));
  items.push(prop({ ...box(x0 - 4.2, 3.15, z + 1.05, 8.8, 0.08, 0.08, "timber"), rz: -0.52 }));
  items.push(prop(box(x0 - 7.6, 0.7, z + 1.05, 0.1, 1.4, 0.1, "timber")));
  items.push(prop(box(x, top + 1.15, z, 0.08, 0.7, 0.08, "ink")));
  shadow(items, x, z, w, d);
}

function barn(items) {
  const { x, z, floor } = BARN;
  const w = 12.2;
  const d = 7.2;
  const h = 5.15;
  const t = 0.42;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const z0 = z - d / 2;
  const z1 = z + d / 2;
  wall(items, "z", x0 + t / 2, z0, z1, 0, h, t, "timber", [
    { a0: z - 1.35, a1: z + 1.35, y0: 0, y1: 3.15 },
    { a0: z - 1.05, a1: z + 1.05, y0: floor + 0.62, y1: floor + 1.95 },
  ]);
  wall(items, "z", x1 - t / 2, z0, z1, 0, h, t, "timber", [
    { a0: z - 0.7, a1: z + 0.7, y0: floor, y1: floor + 2.05 },
  ]);
  wall(items, "x", z0 + t / 2, x0, x1, 0, h, t, "plaster", [
    { a0: x + 1.2, a1: x + 2.5, y0: 1.2, y1: 2.3 },
  ]);
  wall(items, "x", z1 - t / 2, x0, x1, 0, h, t, "plaster", []);
  items.push(box(x + w * 0.22, floor - 0.13, z, w * 0.5, 0.26, d - t * 2, "timber"));
  stairs(items, x1 + 7.8, x1 - t * 0.1, z, floor, 1.7);
  items.push(box(x - 1.4, h + 0.14, z, w * 0.48, 0.26, d + 0.3, "timber"));
  items.push(box(x + 2.5, h + 0.42, z + 0.2, w * 0.42, 0.3, d * 0.7, "timber"));
  roofTiles(items, x - 1.4, z, w * 0.42, d * 0.9, h + 0.32);
  roofTiles(items, x + 2.5, z + 0.2, w * 0.36, d * 0.55, h + 0.62);
  for (let i = 0; i < 7; i++) {
    const zz = z0 + 0.6 + i * ((d - 1.2) / 6);
    items.push(prop(box(x0 - 0.08, h * 0.48, zz, 0.08, h * (0.7 + (i % 2) * 0.2), 0.12, "timber")));
    items.push(prop(box(x1 + 0.08, h * 0.45, zz, 0.08, h * 0.62, 0.1, "wood")));
  }
  items.push(prop({ ...box(x0 - 0.12, 1.55, z, 0.07, 2.5, 0.08, "timber"), rx: 0.5 }));
  items.push(prop({ ...box(x0 - 0.16, 1.55, z, 0.07, 2.5, 0.08, "timber"), rx: -0.5 }));
  items.push(prop(box(x + 0.2, floor + 0.9, z - 0.4, 1.4, 0.7, 1.1, "paper")));
  items.push(prop(box(x + 1.1, floor + 0.35, z + 0.8, 0.8, 0.4, 0.5, "rubble")));
  items.push(prop({ ...box(x1 + 3.6, 1.7, z + 0.95, 7.2, 0.07, 0.07, "timber"), rz: 0.42 }));
  shadow(items, x, z, w * 0.92, d * 0.92);
}

function chapel(items) {
  const x = -41;
  const z = -18;
  wall(items, "x", z - 0.2, x - 4.2, x + 3.4, 0, 4.6, 0.48, "stone", [
    { a0: x - 0.45, a1: x + 0.55, y0: 2.3, y1: 3.7 },
  ]);
  wall(items, "z", x - 3.9, z - 0.2, z + 5.4, 0, 3.5, 0.46, "stone", []);
  items.push(box(x + 1.2, 1.15, z + 2.4, 2.4, 2.3, 0.42, "stone"));
  items.push(box(x - 1.1, 0.55, z + 1.3, 1.4, 1.1, 0.9, "rubble"));
  items.push(prop(box(x, 3.05, z - 0.46, 0.1, 1.35, 0.1, "timber")));
  items.push(prop(box(x, 3.0, z - 0.46, 0.85, 0.1, 0.1, "timber")));
  items.push(prop({ ...box(x - 2.2, 2.4, z + 0.2, 0.22, 2.2, 0.35, "stone"), rz: 0.12 }));
  items.push(prop(box(x + 2.4, 0.35, z + 3.1, 1.1, 0.55, 0.7, "rubble")));
  items.push(prop(box(x - 2.6, 0.22, z + 2.2, 0.7, 0.35, 0.5, "stone")));
  items.push(prop({ ...box(x + 0.4, 0.45, z + 3.6, 1.4, 0.1, 0.22, "timber"), rx: 0.4 }));
  shadow(items, x, z, 8, 6);
}

function bridge(items) {
  items.push(box(-6.55, 0.16, 0, 11.3, 0.34, 3.15, "timber"));
  items.push(box(6.7, 0.16, 0.15, 11.2, 0.34, 2.95, "timber"));
  items.push(box(-6.55, 0.62, -1.42, 11.1, 0.55, 0.28, "timber"));
  items.push(box(-6.55, 0.62, 1.42, 11.1, 0.55, 0.28, "timber"));
  items.push(box(6.7, 0.6, -1.28, 10.8, 0.5, 0.26, "timber"));
  items.push(box(6.7, 0.6, 1.55, 10.8, 0.5, 0.26, "timber"));
  items.push(prop(box(-0.15, -0.15, 0.45, 1.7, 0.28, 0.42, "timber")));
  items.push(prop({ ...box(0.35, -0.55, -0.3, 1.5, 0.22, 0.38, "timber"), rz: 0.7 }));
  items.push(prop(box(0.1, -0.85, 0.7, 1.1, 0.7, 0.8, "rubble")));
  items.push(prop(cyl(-11.6, -0.2, -0.9, 0.28, 1.7, "timber", "none", 6)));
  items.push(prop(cyl(-11.4, -0.15, 0.95, 0.24, 1.5, "timber", "none", 5)));
  items.push(prop(cyl(11.8, -0.25, 0.2, 0.3, 1.8, "timber", "none", 6)));
  items.push(prop(cyl(11.5, -0.1, -1.05, 0.22, 1.35, "stone", "none", 5)));
  items.push(prop({ ...box(-0.1, 0.05, -0.15, 2.2, 0.1, 0.28, "timber"), rz: 0.55 }));
  items.push(prop(cyl(-0.6, -0.15, 1.15, 0.035, 1.5, "ink", "none", 4)));
  items.push(prop(cyl(0.7, -0.2, -0.9, 0.03, 1.2, "ink", "none", 4)));
  items.push(prop(box(-12.2, 0.85, -1.7, 0.45, 1.5, 0.45, "stone")));
  items.push(prop(box(12.4, 0.7, 1.7, 0.4, 1.25, 0.4, "stone")));
  items.push(prop({ ...box(-4.2, 0.95, -1.55, 0.9, 0.08, 0.12, "timber"), rz: 0.7 }));
  items.push(prop(box(3.5, 0.42, 1.7, 1.3, 0.1, 0.22, "wood")));
}

function dress(items) {
  items.push(box(-56, -0.1, 0, 92, 0.2, 120, "earth", "bullet"));
  items.push(box(56, -0.1, 0, 92, 0.2, 120, "earth", "bullet"));
  items.push(box(0, -1.42, 0, 16.4, 0.16, 110, "water", "bullet"));
  items.push(prop(box(-26, 0.03, 0, 28, 0.03, 5.4, "path")));
  items.push(prop(box(26, 0.03, 0.2, 28, 0.03, 5.1, "path")));
  const sunZ = 18;
  items.push(prop({ shape: "circle", x: -96, y: 58, z: sunZ, w: 13.5, h: 0.2, d: 13.5, kind: "ink", ry: Math.PI / 2 }));
  items.push(prop({ shape: "circle", x: -93.5, y: 60.2, z: sunZ + 0.4, w: 10.2, h: 0.2, d: 10.2, kind: "paper", ry: Math.PI / 2 }));
  items.push(cyl(-16, 2.2, 9.5, 0.08, 4.4, "timber", "all", 5));
  items.push({ ...prop(box(-15.2, 3.55, 9.5, 1.3, 0.08, 0.55, "blood")), wind: true });
  const trees = [
    [-80, 8, 4.6, 1.7],
    [-82, -20, 5.2, 1.9],
    [-22, 38, 3.5, 1.25],
    [-20, -40, 4.1, 1.45],
    [24, 40, 3.8, 1.35],
    [28, -40, 4.3, 1.55],
    [80, 10, 5.1, 1.85],
    [76, -16, 3.6, 1.25],
    [40, 30, 2.7, 1.0],
    [46, 37, 3.1, 1.1],
    [34, 24, 2.5, 0.9],
    [-48, -40, 3.3, 1.2],
  ];
  for (const [x, z, h, r] of trees) {
    items.push(cyl(x, h * 0.32, z, 0.16 + r * 0.04, h * 0.64, "timber", "all", 5));
    items.push(cone(x, h * 0.78, z, r, h * 0.78, "hedge", 6));
    items.push(cone(x + r * 0.28, h * 0.62, z - r * 0.18, r * 0.55, h * 0.48, "hedge", 5));
    items.push(prop(box(x + r * 0.15, h * 0.58, z, r * 0.9, 0.08, 0.08, "timber")));
    items.push(prop(box(x, h * 0.7, z + r * 0.2, 0.07, 0.08, r * 0.7, "timber")));
    shadow(items, x, z, r * 1.6, r * 1.2);
  }
  items.push(cyl(-46, 0.48, 22, 0.72, 0.96, "stone", "all", 8));
  items.push(box(-31, 0.62, -28, 2.3, 0.78, 1.2, "timber"));
  items.push(prop({ shape: "torus", x: -32.2, y: 0.42, z: -28.55, w: 0.36, h: 0.07, d: 0.36, kind: "iron", rx: Math.PI / 2 }));
  items.push(prop({ shape: "torus", x: -29.8, y: 0.42, z: -28.55, w: 0.36, h: 0.07, d: 0.36, kind: "iron", rx: Math.PI / 2 }));
  items.push(box(27, 0.58, -23, 2.1, 0.7, 1.15, "timber"));
  items.push(cyl(-24, 0.48, 14, 0.36, 0.96, "timber", "all", 7));
  items.push(cyl(-24.7, 0.42, 14.7, 0.32, 0.84, "timber", "all", 7));
  items.push(cyl(21, 0.5, 16, 0.38, 1.0, "timber", "all", 7));
  items.push(box(18.5, 0.45, 15.2, 0.9, 0.9, 0.9, "timber"));
  items.push(box(-33, 0.4, 17, 1.1, 0.8, 0.8, "rubble"));
  items.push(box(33, 0.55, -14, 1.6, 1.1, 0.7, "rubble"));
  items.push(box(-18, 0.35, -16, 1.3, 0.7, 0.9, "rubble"));
  for (const sign of [-1, 1]) hedgeX(items, sign * 48.5, -78, 78, 2.15);
  hedgeRun(items, -84, -46, 46, 2.3);
  hedgeRun(items, 84, -46, 46, 2.3);
}

function engrave(items) {
  for (let i = 0; i < 26; i++) {
    const z = -48 + i * 3.85;
    const len = 3.2 + (i % 5) * 0.85;
    const x = -3.4 + ((i * 5) % 7) * 0.85;
    const item = prop(box(x, -1.26, z, len, 0.04, i % 3 === 0 ? 0.16 : 0.08, i % 4 === 0 ? "paper" : "ink"));
    item.ripple = i * 0.65;
    items.push(item);
    if (i % 3 === 0) {
      const chip = prop(box(x + 1.4, -1.22, z + 0.8, 0.7, 0.03, 0.1, "paper"));
      chip.ripple = i * 0.65 + 1.2;
      items.push(chip);
    }
  }
  for (const bank of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const z = -42 + i * 8.2;
      if (Math.abs(z) < 3.2) continue;
      const lean = ((i % 3) - 1) * 0.15;
      items.push(prop({ ...box(bank * 8.6, 0.35, z, 0.06, 0.85 + (i % 2) * 0.3, 0.06, "timber"), rz: lean }));
    }
  }
  fenceRun(items, -72, -36, 38);
  fenceRun(items, -70, -32, -40);
  fenceRun(items, 34, 76, 39);
  fenceRun(items, 28, 74, -38);
  fenceRun(items, -20, -13.5, 5.4);
  fenceRun(items, 14, 22, -5.6);
  sandbags(items, -29.5, -11.1, 6);
  sandbags(items, 31.2, -21.6, 5);
  sandbags(items, -62.5, 5.2, 4);
  sandbags(items, 18.2, 6.4, 4);
  cart(items, -46, 10, 0.4);
  cart(items, 48, 6.5, -0.25);
  cart(items, 16, 36, 1.1);
  hill(items, -16, 92, 78, 18, 28);
  hill(items, 48, 102, 90, 24, 32);
  hill(items, 6, -98, 96, 20, 26);
  hill(items, -128, 6, 34, 22, 86);
  hill(items, 138, -4, 36, 26, 96);
  cloud(items, -30, 11.5, 8, 1.15, 0.4);
  cloud(items, -8, 13, -16, 1.35, 1.1);
  cloud(items, 22, 12, 14, 1.2, 2.2);
  cloud(items, 48, 14, -6, 1.05, 0.6);
  cloud(items, -52, 12.5, -12, 0.95, 1.8);
  bird(items, 2, 7.5, 6, 0.4);
  bird(items, 18, 9, -4, 1.3);
  bird(items, -8, 8.2, 14, 2.1);
  bird(items, 36, 8.6, 8, 0.8);
  bird(items, 12, 6.8, -18, 1.6);
  bird(items, 48, 7.4, 16, 2.5);
  for (let i = 0; i < 12; i++) {
    const z = -44 + i * 7.4;
    if (Math.abs(z) < 7) continue;
    items.push(prop(box(-50, 0.045, z, 18 + (i % 3) * 2, 0.04, 0.1, "rubble")));
    items.push(prop(box(54, 0.04, z + 1.1, 16, 0.035, 0.09, "rubble")));
  }
  items.push(prop(box(-26, 0.055, -0.72, 24, 0.03, 0.14, "rubble")));
  items.push(prop(box(-26, 0.05, 0.9, 22, 0.03, 0.12, "rubble")));
  items.push(prop(box(27, 0.05, -0.5, 22, 0.03, 0.13, "rubble")));
  items.push(prop(box(27, 0.05, 0.95, 20, 0.03, 0.11, "rubble")));
  for (let i = 0; i < 14; i++) {
    const side = i < 7 ? -1 : 1;
    const along = 6 + (i % 7) * 3.1;
    items.push(prop(box(side * along, 0.06, ((i * 4) % 7) - 3, 1.15 + (i % 3) * 0.35, 0.045, 0.72 + (i % 2) * 0.2, i % 4 === 0 ? "rubble" : "stone")));
  }
  items.push(prop({ ...box(-12, 0.4, 27, 3.2, 0.16, 0.22, "timber"), rz: 0.15, rx: 0.9 }));
  items.push(prop(cyl(-10.2, 0.35, 26.2, 0.12, 0.7, "timber", "none", 5)));
  items.push(prop(box(14, 0.3, -30, 1.1, 0.45, 0.8, "rubble")));
  items.push(prop(box(-18, 0.25, 26, 0.7, 0.4, 0.55, "stone")));
  items.push(prop(box(8, 0.2, 14, 0.5, 0.28, 0.4, "rubble")));
  const farTrees = [
    [-100, 22, 6.4, 2.3],
    [-98, -14, 5.5, 2.0],
    [102, 18, 6.1, 2.2],
    [100, -20, 4.8, 1.7],
    [-6, 70, 4.4, 1.6],
    [16, -70, 5.0, 1.8],
  ];
  for (const [x, z, h, r] of farTrees) {
    items.push(cyl(x, h * 0.32, z, 0.18, h * 0.64, "timber", "all", 5));
    items.push(cone(x, h * 0.8, z, r, h * 0.85, "hedge", 5));
    items.push(cone(x - r * 0.3, h * 0.6, z + 0.4, r * 0.5, h * 0.4, "hedge", 5));
  }
}

function cover(items) {
  hedgeX(items, -42, -78, -24, 1.7);
  hedgeX(items, -36, -18, -8, 1.55);
  hedgeX(items, 40, -70, 22, 1.65);
  hedgeX(items, 36, 30, 78, 1.8);
  hedgeX(items, -40, 20, 74, 1.6);
  hedgeRun(items, -16.8, -48, -22, 1.72);
  hedgeRun(items, -16.8, -16, -4.2, 1.58);
  hedgeRun(items, -16.8, 4.2, 18, 1.62);
  hedgeRun(items, -16.8, 24, 44, 1.8);
  hedgeRun(items, 18.4, -46, -18, 1.66);
  hedgeRun(items, 18.4, 8, 24, 1.5);
  hedgeRun(items, 18.4, 30, 46, 1.74);
  items.push(box(-28, 0.62, -9, 10.5, 1.24, 0.58, "stone"));
  items.push(box(-31, 0.6, 16, 0.55, 1.2, 9.5, "stone"));
  items.push(box(32, 0.64, 12, 0.55, 1.28, 10, "stone"));
  items.push(box(30, 0.58, -20, 9, 1.16, 0.55, "stone"));
  items.push(box(-63, 0.7, 8, 0.5, 1.4, 4.2, "stone"));
}

const SPAWN_DEFS = [
  { side: "american", home: "ground", x: -74, z: 18, hint: 0 },
  { side: "american", home: "ground", x: -74, z: -14, hint: 0 },
  { side: "american", home: "ground", x: -48, z: -28, hint: 0 },
  { side: "american", home: "ground", x: -36, z: 20, hint: 0 },
  { side: "american", home: "ground", x: -28, z: -16, hint: 0 },
  { side: "american", home: "high", x: TOWER.x - 0.4, z: TOWER.z, hint: 6.2 },
  { side: "german", home: "ground", x: 74, z: 16, hint: 0 },
  { side: "german", home: "ground", x: 72, z: -24, hint: 0 },
  { side: "german", home: "ground", x: 40, z: -16, hint: 0 },
  { side: "german", home: "ground", x: 36, z: 26, hint: 0 },
  { side: "german", home: "ground", x: 26, z: 12, hint: 0 },
  { side: "german", home: "high", x: BARN.x + 2.2, z: BARN.z, hint: 3.2 },
];

const POST_DEFS = [
  { side: "american", home: "ground", id: "w-wall", safe: { x: -34, z: -6 }, peek: { x: -24, z: -2 }, hint: 0 },
  { side: "american", home: "ground", id: "w-chapel", safe: { x: -50, z: -32 }, peek: { x: -24, z: -32 }, hint: 0 },
  { side: "american", home: "ground", id: "w-cottage", safe: { x: -66, z: 20 }, peek: { x: -58, z: 14 }, hint: 0 },
  { side: "american", home: "ground", id: "w-north", safe: { x: -40, z: 28 }, peek: { x: -30, z: 22 }, hint: 0 },
  { side: "american", home: "ground", id: "w-hedge", safe: { x: -26, z: 21 }, peek: { x: -13.5, z: 21 }, hint: 0 },
  { side: "american", home: "ground", id: "w-lane", safe: { x: -26, z: -24 }, peek: { x: -18, z: -14 }, hint: 0 },
  { side: "american", home: "high", id: "w-tower", safe: { x: TOWER.x - 1.35, z: TOWER.z }, peek: { x: TOWER.x + 1.55, z: TOWER.z + 0.1 }, hint: 6.2 },
  { side: "german", home: "ground", id: "e-wall", safe: { x: 40, z: 2 }, peek: { x: 24, z: 2 }, hint: 0 },
  { side: "german", home: "ground", id: "e-house", safe: { x: 64, z: 18 }, peek: { x: 52, z: 12 }, hint: 0 },
  { side: "german", home: "ground", id: "e-south", safe: { x: 42, z: -24 }, peek: { x: 32, z: -16 }, hint: 0 },
  { side: "german", home: "ground", id: "e-orchard", safe: { x: 44, z: 32 }, peek: { x: 28, z: 22 }, hint: 0 },
  { side: "german", home: "ground", id: "e-hedge", safe: { x: 26, z: -10 }, peek: { x: 16.5, z: -4 }, hint: 0 },
  { side: "german", home: "ground", id: "e-cart", safe: { x: 30, z: -26 }, peek: { x: 22, z: -18 }, hint: 0 },
  { side: "german", home: "high", id: "e-loft", safe: { x: BARN.x + 3.1, z: BARN.z }, peek: { x: BARN.x + 0.85, z: BARN.z }, hint: 3.2 },
];

export function buildWorld() {
  const items = [];
  dress(items);
  embankment(items);
  bridge(items);
  bellTower(items);
  barn(items);
  chapel(items);
  cover(items);
  engrave(items);
  hut(items, -72, -24, 7.2, 5.4, 3.25, "s", { window: "e" });
  hut(items, -70, 27, 6.6, 6, 3.55, "w", { window: "e" });
  hut(items, 71, 24, 7, 5.4, 3.45, "e", { window: "w" });
  hut(items, 50, -32, 8, 5.1, 3.05, "s", { window: "w", ruin: true, kind: "plaster" });
  items.push(prop(box(-73.4, 1.35, -21.3, 0.12, 1.5, 0.7, "blood")));

  const aabbs = [];
  for (const item of items) {
    const aabb = aabbOf(item);
    if (aabb) aabbs.push(aabb);
  }

  const spawns = SPAWN_DEFS.map((s) => ({
    ...s,
    y: floorAt(s.x, s.z, s.hint, aabbs),
    yaw: s.side === "american" ? -Math.PI / 2 : Math.PI / 2,
  }));
  const posts = POST_DEFS.map((p) => ({
    side: p.side,
    home: p.home,
    id: p.id,
    safe: { x: p.safe.x, z: p.safe.z, y: floorAt(p.safe.x, p.safe.z, p.hint, aabbs) },
    peek: { x: p.peek.x, z: p.peek.z, y: floorAt(p.peek.x, p.peek.z, p.hint, aabbs) },
  }));
  return { items, aabbs, spawns, posts, tower: TOWER, barn: BARN };
}

export const WORLD = buildWorld();
