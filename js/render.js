import * as THREE from "three";
import { WORLD } from "./world.js";

const LIGHT = new THREE.Vector3(-0.46, 0.84, 0.24).normalize();

const KIND = {
  plaster: { rgb: [0.94, 0.9, 0.82], shade: 0.72, accent: 0 },
  stone: { rgb: [0.88, 0.84, 0.76], shade: 0.58, accent: 0 },
  path: { rgb: [0.92, 0.87, 0.76], shade: 0.55, accent: 0 },
  earth: { rgb: [0.9, 0.84, 0.74], shade: 0.62, accent: 0 },
  timber: { rgb: [0.78, 0.68, 0.54], shade: 0.84, accent: 0 },
  wood: { rgb: [0.84, 0.74, 0.58], shade: 0.8, accent: 0 },
  rubble: { rgb: [0.74, 0.68, 0.6], shade: 0.86, accent: 0 },
  iron: { rgb: [0.22, 0.18, 0.16], shade: 0.4, accent: 0 },
  hedge: { rgb: [0.8, 0.74, 0.64], shade: 0.42, accent: 0 },
  water: { rgb: [0.78, 0.74, 0.66], shade: 0.35, accent: 0 },
  shadow: { rgb: [0.72, 0.66, 0.58], shade: 0.3, accent: 0 },
  paper: { rgb: [0.96, 0.93, 0.86], shade: 0.4, accent: 0 },
  ink: { rgb: [0.28, 0.22, 0.18], shade: 0.45, accent: 0 },
  cloud: { rgb: [0.93, 0.89, 0.8], shade: 0.7, accent: 0 },
  blood: { rgb: [0.62, 0.16, 0.14], shade: 1, accent: 1 },
};

const VERT = `
varying vec3 vN;
varying vec3 vObjN;
varying vec3 vWorld;
varying vec3 vObj;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vObj = position;
  vN = normalize(mat3(modelMatrix) * normal);
  vObjN = normalize(normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FRAG = `
uniform vec3 albedo;
uniform float shade;
uniform float accent;
uniform vec3 lightDir;
uniform vec3 paper;
uniform float fogNear;
uniform float fogFar;
varying vec3 vN;
varying vec3 vObjN;
varying vec3 vWorld;
varying vec3 vObj;

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float gouge(vec3 w, vec3 n) {
  vec3 an = abs(normalize(n));
  float h = hash13(floor(w * 0.23 + 2.2));
  vec2 uv;
  float skew = 0.72 + (h - 0.5) * 0.35;
  if (an.y >= an.x && an.y >= an.z) uv = vec2(w.x * skew + w.z, w.z * 0.55 - w.x);
  else if (an.x >= an.z) uv = vec2(w.z + w.y * skew, w.y);
  else uv = vec2(w.x + w.y * skew, w.y);
  float scale = mix(0.22, 0.55, hash13(floor(vec3(uv.y * 0.17, 3.1, 1.4))));
  float along = uv.x + (hash13(vec3(floor(uv.y * 1.3), 5.0, 2.2)) - 0.5) * 0.45;
  float stripe = abs(fract(along / scale) - 0.5);
  float notch = 1.0 - smoothstep(0.0, 0.055, stripe);
  float skip = step(0.84, hash13(floor(vec3(along * 1.7, uv.y * 2.1, 9.0))));
  float cross = 1.0 - smoothstep(0.0, 0.04, abs(fract((uv.y * 0.8) / (scale * 1.7)) - 0.5));
  float nick = step(0.993, hash13(floor(w * 1.8)));
  float carve = 1.0 - notch * 0.48 * (1.0 - skip) - cross * 0.16 - nick * 0.4;
  return clamp(carve, 0.4, 1.0);
}

void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float ndl = max(dot(n, normalize(lightDir)), 0.0);
  float light = mix(0.8, clamp(0.4 + 0.72 * ndl, 0.0, 1.05), shade);
  float carve = accent > 0.5 ? 1.0 : gouge(vObj, vObjN);
  vec3 col = albedo * light * carve;
  if (accent > 0.5) col = albedo;
  float dist = distance(cameraPosition, vWorld);
  float fog = smoothstep(fogNear, fogFar, dist);
  if (accent > 0.5) fog *= 0.25;
  col = mix(col, paper, fog);
  gl_FragColor = vec4(col, 1.0);
}
`;

const POST_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const POST_FRAG = `
uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float flash;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 px = 1.0 / resolution;
  float n = hash(floor(gl_FragCoord.xy));
  float n2 = hash(floor(gl_FragCoord.xy * 0.35) + 4.2);
  vec2 slip = vec2(n - 0.5, n2 - 0.5) * px * 0.85;
  vec3 sampleCol = texture2D(tDiffuse, vUv + slip).rgb;
  float lum = dot(sampleCol, vec3(0.299, 0.587, 0.114));
  float j = (hash(vec2(floor(gl_FragCoord.y * 0.15), 3.0)) - 0.5) * 1.1;
  vec2 o = px * (1.15 + j);
  float l = dot(texture2D(tDiffuse, vUv + vec2(-o.x, slip.y * 0.3)).rgb, vec3(0.3, 0.59, 0.11));
  float r = dot(texture2D(tDiffuse, vUv + vec2(o.x, -slip.y * 0.3)).rgb, vec3(0.3, 0.59, 0.11));
  float u = dot(texture2D(tDiffuse, vUv + vec2(slip.x * 0.3, o.y)).rgb, vec3(0.3, 0.59, 0.11));
  float d = dot(texture2D(tDiffuse, vUv + vec2(-slip.x * 0.3, -o.y)).rgb, vec3(0.3, 0.59, 0.11));
  float edge = smoothstep(0.055, 0.18, abs(l - r) + abs(u - d));
  float wob = hash(vec2(floor(gl_FragCoord.x * 0.08), floor(gl_FragCoord.y * 0.05)));
  float thresh = 0.52 + (wob - 0.5) * 0.07;
  float inkAmt = smoothstep(thresh + 0.035, thresh - 0.02, lum);
  vec2 dir = vec2(0.86, 0.38);
  float along = dot(gl_FragCoord.xy, dir);
  float wobble = along + (hash(vec2(floor(along * 0.012), 2.0)) - 0.5) * 16.0;
  float gap = mix(7.2, 4.2, clamp(1.0 - lum, 0.0, 1.0));
  float stripe = abs(fract(wobble / gap) - 0.5);
  float line = 1.0 - smoothstep(0.05, 0.16, stripe);
  float dash = step(0.18, hash(vec2(floor(wobble * 0.03), 1.7)));
  float tooth = line * dash * smoothstep(0.78, 0.42, lum);
  float crossDir = dot(gl_FragCoord.xy, vec2(-0.28, 0.92));
  float stripe2 = abs(fract((crossDir + wobble * 0.15) / (gap * 1.6)) - 0.5);
  float cross = (1.0 - smoothstep(0.04, 0.14, stripe2)) * step(0.55, hash(vec2(floor(crossDir * 0.02), 4.4)));
  inkAmt = max(inkAmt, tooth * smoothstep(0.84, 0.5, lum));
  inkAmt = max(inkAmt, cross * smoothstep(0.55, 0.28, lum));
  inkAmt = max(inkAmt, smoothstep(0.16, 0.06, lum));
  inkAmt = max(inkAmt, edge * 0.78);
  float bite = step(0.985, hash(floor(gl_FragCoord.xy * 0.4) + 8.0));
  inkAmt *= mix(1.0, 0.2, bite);
  inkAmt = clamp(inkAmt, 0.0, 1.0);

  vec3 paper = vec3(0.953, 0.918, 0.843);
  vec3 inkCol = vec3(0.102, 0.086, 0.071);
  vec3 blood = vec3(0.549, 0.184, 0.165);
  vec3 outCol = mix(paper, inkCol, inkAmt);

  vec2 shift = vUv + vec2(1.5, -0.9) * px;
  vec3 shifted = texture2D(tDiffuse, shift).rgb;
  float red = shifted.r - max(shifted.g, shifted.b);
  float isBlood = smoothstep(0.12, 0.28, red);
  outCol = mix(outCol, blood, isBlood * 0.95);

  float grain = hash(floor(gl_FragCoord.xy * 0.5));
  outCol *= 0.95 + 0.06 * grain;
  float burst = flash * (1.0 - smoothstep(0.0, 0.45, length(vUv - vec2(0.5, 0.48))));
  outCol = mix(outCol, paper, burst * 0.72);
  gl_FragColor = vec4(outCol, 1.0);
}
`;

function colorOf(rgb) {
  const c = new THREE.Color();
  c.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
  return c;
}

function makeMaterials() {
  const mats = {};
  for (const [name, spec] of Object.entries(KIND)) {
    mats[name] = new THREE.ShaderMaterial({
      uniforms: {
        albedo: { value: colorOf(spec.rgb) },
        shade: { value: spec.shade },
        accent: { value: spec.accent },
        lightDir: { value: LIGHT.clone() },
        paper: { value: colorOf([0.95, 0.91, 0.84]) },
        fogNear: { value: 64 },
        fogFar: { value: 240 },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.DoubleSide,
    });
  }
  return mats;
}

function geoFor(item) {
  if (item.shape === "cyl") return new THREE.CylinderGeometry(item.w, item.w2 || item.w, item.h, item.seg || 6);
  if (item.shape === "cone") return new THREE.ConeGeometry(item.w, item.h, item.seg || 6);
  if (item.shape === "sphere") return new THREE.SphereGeometry(item.w, 10, 8);
  if (item.shape === "circle") return new THREE.CircleGeometry(item.w, 28);
  if (item.shape === "torus") return new THREE.TorusGeometry(item.w, item.h, 6, 12);
  return new THREE.BoxGeometry(item.w, item.h, item.d);
}

function addHelmet(group, plate, mats) {
  const german = plate.side === "german";
  if (!german && plate.helmet === 2) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.26), mats.iron);
    cap.position.y = 0.06;
    cap.rotation.z = 0.35;
    group.add(cap);
    return;
  }
  if (german && plate.helmet === 2) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.28), mats.iron);
    cap.position.y = 0.05;
    group.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.16), mats.iron);
    brim.position.set(0, 0.0, -0.16);
    group.add(brim);
    return;
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(german ? 0.15 : 0.155, 8, 6), mats.iron);
  dome.scale.y = german ? 0.95 : 0.78;
  dome.position.y = german ? 0.08 : 0.06;
  group.add(dome);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.16), mats.wood);
  strap.position.set(0.12, -0.08, 0.02);
  strap.rotation.y = 0.5;
  const strap2 = strap.clone();
  strap2.position.x = -0.12;
  strap2.rotation.y = -0.5;
  group.add(strap, strap2);
  if (german) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.16, 0.1, 8), mats.iron);
    skirt.position.y = -0.02;
    group.add(skirt);
    const liner = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.05), mats.wood);
    liner.position.set(0, 0.02, -0.12);
    group.add(liner);
    if (plate.helmet === 1) {
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.36), mats.paper);
      cloth.position.y = 0.02;
      group.add(cloth);
      const tuck = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.12), mats.ink);
      tuck.position.set(0.08, 0.04, 0.06);
      tuck.rotation.y = 0.4;
      group.add(tuck);
    }
  } else {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.035, 8), mats.iron);
    brim.position.y = -0.02;
    group.add(brim);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.06, 0.16), mats.ink);
    seam.position.set(0, 0.07, 0);
    group.add(seam);
    if (plate.helmet === 1) {
      const net = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.01, 0.02), mats.ink);
      net.position.y = 0.1;
      net.rotation.y = 0.6;
      group.add(net);
      const net2 = net.clone();
      net2.rotation.y = -0.4;
      net2.position.y = 0.08;
      group.add(net2);
    }
  }
}

function wrapMaterial(plate, mats) {
  if (plate.wrap === 1) return mats.blood;
  if (plate.wrap === 2) return mats.iron;
  if (plate.wrap === 3) return mats.paper;
  return mats.wood;
}

function buildFigure(plate, mats, ally) {
  const rig = new THREE.Group();
  const german = plate.side === "german";
  const coat = mats.iron;
  const skin = mats.paper;
  const lean = ((plate.face % 3) - 1) * 0.025;
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.26), coat);
  bootL.position.set(-0.09, 0.05, 0.02);
  const bootR = bootL.clone();
  bootR.position.x = 0.1;
  bootR.scale.set(0.96, 1, 0.94);
  rig.add(bootL, bootR);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.15), coat);
  legL.position.set(-0.09, 0.4, 0);
  const legR = legL.clone();
  legR.position.x = 0.1;
  legR.scale.y = 0.96;
  rig.add(legL, legR);
  if (german) {
    const puttee = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.16), mats.wood);
    puttee.position.set(-0.09, 0.2, 0.01);
    const puttee2 = puttee.clone();
    puttee2.position.x = 0.1;
    const wrapLine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.17), mats.ink);
    wrapLine.position.set(-0.09, 0.26, 0.01);
    const wrapLine2 = wrapLine.clone();
    wrapLine2.position.x = 0.1;
    rig.add(puttee, puttee2, wrapLine, wrapLine2);
  } else {
    const gaiter = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 0.16), mats.paper);
    gaiter.position.set(-0.09, 0.16, 0.01);
    const gaiter2 = gaiter.clone();
    gaiter2.position.x = 0.1;
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.02), mats.ink);
    lace.position.set(-0.09, 0.17, -0.07);
    const lace2 = lace.clone();
    lace2.position.x = 0.1;
    rig.add(gaiter, gaiter2, lace, lace2);
  }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(german ? 0.4 : 0.44, german ? 0.58 : 0.5, 0.22), coat);
  torso.position.set(lean * 0.4, german ? 0.98 : 1.02, 0);
  torso.rotation.z = lean;
  rig.add(torso);
  if (german) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.26), coat);
    skirt.position.y = 0.72;
    skirt.rotation.z = lean * 0.5;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.18), coat);
    collar.position.y = 1.3;
    const tabL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.02), mats.paper);
    tabL.position.set(-0.06, 1.32, -0.1);
    const tabR = tabL.clone();
    tabR.position.x = 0.06;
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.08), mats.wood);
    bag.position.set(0.26, 0.78, 0.02);
    const bagFlap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.02), mats.timber);
    bagFlap.position.set(0.26, 0.88, -0.02);
    rig.add(skirt, collar, tabL, tabR, bag, bagFlap);
  } else {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.025), mats.paper);
    pocket.position.set(-0.12, 0.98, -0.12);
    const pocket2 = pocket.clone();
    pocket2.position.x = 0.11;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.03), coat);
    flap.position.set(-0.12, 1.04, -0.125);
    const flap2 = flap.clone();
    flap2.position.x = 0.11;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.32, 0.025), mats.paper);
    strap.position.set(-0.08, 1.08, -0.12);
    strap.rotation.z = 0.22;
    const strapB = strap.clone();
    strapB.position.x = 0.08;
    strapB.rotation.z = -0.18;
    rig.add(pocket, pocket2, flap, flap2, strap, strapB);
  }
  if (plate.cloth === 2) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.12), mats.paper);
    band.position.set(0, 1.16, -0.02);
    rig.add(band);
  }
  if (plate.cloth === 3) {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.025), mats.blood);
    patch.position.set(-0.14, 1.05, -0.12);
    const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.02), mats.ink);
    stitch.position.set(-0.14, 1.05, -0.135);
    rig.add(patch, stitch);
  }
  const beltY = german ? 0.86 : 0.8;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(german ? 0.46 : 0.48, 0.055, 0.24), german ? mats.wood : mats.paper);
  belt.position.y = beltY;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.02), mats.paper);
  buckle.position.set(0, beltY, -0.13);
  const canteen = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.11, 6), mats.iron);
  canteen.rotation.z = Math.PI / 2;
  canteen.position.set(german ? -0.22 : 0.24, beltY, -0.04);
  rig.add(belt, buckle, canteen);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.09), coat);
  armL.position.set(-0.28, 1.12, -0.04);
  armL.rotation.z = 0.4;
  armL.rotation.x = 0.45;
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.09), coat);
  armR.position.set(0.27, 1.1, -0.06);
  armR.rotation.x = 0.9;
  const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.08), coat);
  forearm.position.set(0.2, 0.96, -0.26);
  forearm.rotation.x = 1.35;
  rig.add(armL, armR, forearm);
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.52;
  headPivot.name = "head";
  const headW = [0.92, 1.1, 1.02, 0.82][plate.face] || 1;
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.18 * headW, 0.16, 0.16), skin);
  skull.position.y = 0.03;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.13 * headW, 0.08, 0.12), skin);
  jaw.position.set(0, -0.08, -0.02);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16 * headW, 0.035, 0.07), skin);
  brow.position.set(0, 0.07, -0.07);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(plate.nose === 2 ? 0.07 : 0.05, plate.nose === 1 ? 0.11 : 0.09, 0.07), skin);
  nose.position.set(plate.nose === 3 ? 0.015 : 0, -0.01, -0.12);
  const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.04), mats.ink);
  cheek.position.set((plate.face % 2 ? 0.08 : -0.08) * headW, -0.015, -0.07);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.02), mats.ink);
  mouth.position.set(0, -0.07, -0.09);
  headPivot.add(skull, jaw, brow, nose, cheek, mouth);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 0.02), mats.ink);
  eye.position.set(-0.045, 0.02, -0.1);
  const eye2 = eye.clone();
  eye2.position.x = 0.05;
  eye2.position.y = plate.eyes === 3 ? 0.015 : 0.02;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.01, 0.016), mats.ink);
  lid.position.set(-0.045, 0.038, -0.095);
  const lid2 = lid.clone();
  lid2.position.x = 0.05;
  headPivot.add(eye, eye2, lid, lid2);
  const ear = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 0.035), skin);
  ear.position.set(-0.1 * headW, 0.0, 0);
  const ear2 = ear.clone();
  ear2.position.x = 0.1 * headW;
  headPivot.add(ear, ear2);
  if (plate.hair === 1 || plate.hair === 2) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.02), mats.ink);
    lip.position.set(0, -0.07, -0.07);
    headPivot.add(lip);
  }
  if (plate.hair >= 3) {
    const beard = new THREE.Mesh(new THREE.BoxGeometry(plate.hair === 4 ? 0.16 : 0.1, plate.hair === 4 ? 0.12 : 0.07, 0.06), mats.ink);
    beard.position.set(0, -0.12, -0.03);
    headPivot.add(beard);
  }
  if (plate.scar > 0) {
    const cut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.015), mats.ink);
    cut.position.set(plate.scar === 2 ? 0.06 : plate.scar === 3 ? 0.01 : -0.04, plate.scar === 3 ? -0.04 : 0.045, -0.09);
    cut.rotation.z = plate.scar === 2 ? -0.5 : 0.7;
    headPivot.add(cut);
  }
  const helm = new THREE.Group();
  helm.position.y = 0.1;
  helm.name = "helm";
  addHelmet(helm, plate, mats);
  headPivot.add(helm);
  rig.add(headPivot);
  if (plate.scarf > 0) {
    const mat = plate.scarf === 1 ? mats.blood : plate.scarf === 2 ? mats.ink : mats.paper;
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.18), mat);
    scarf.position.set(0, 1.3, -0.02);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.04), mat);
    tail.position.set(0.08, 1.2, 0.06);
    tail.rotation.z = 0.2;
    rig.add(scarf, tail);
  }
  const gun = new THREE.Group();
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.34), mats.wood);
  stock.position.set(0.16, 1.0, 0.04);
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.7), mats.iron);
  barrel.position.set(0.16, 1.05, -0.34);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.02), mats.iron);
  sight.position.set(0.16, 1.08, -0.62);
  gun.add(stock, barrel, sight);
  const bandMat = wrapMaterial(plate, mats);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.14), bandMat);
  band.position.set(0.16, 1.05, -0.2);
  gun.add(band);
  if (plate.wrap === 3) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.015, 0.025), mats.ink);
    stripe.position.set(0.16, 1.07, -0.2);
    gun.add(stripe);
  }
  rig.add(gun);
  if (ally) {
    const bandArm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.07), mats.paper);
    bandArm.position.set(-0.26, 1.08, 0.02);
    rig.add(bandArm);
  }
  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), mats.blood);
  glint.position.set(0, 1.64, -0.12);
  glint.name = "glint";
  glint.visible = false;
  rig.add(glint);
  return rig;
}

function buildViewmodel(plate, mats) {
  const vm = new THREE.Group();
  const wood = mats.wood;
  const iron = mats.iron;
  const skin = mats.paper;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.38), wood);
  stock.position.set(0, -0.02, 0.12);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.08), wood);
  grip.position.set(0, -0.08, 0.22);
  grip.rotation.x = 0.4;
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 0.22), iron);
  receiver.position.set(0, 0.02, -0.08);
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.72), iron);
  barrel.position.set(0, 0.03, -0.5);
  const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.16), iron);
  bolt.position.set(0.04, 0.06, -0.02);
  bolt.name = "bolt";
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), iron);
  knob.position.set(0.055, 0.06, 0.04);
  knob.name = "knob";
  vm.add(stock, grip, receiver, barrel, bolt, knob);
  const bandMat = wrapMaterial(plate, mats);
  for (let i = 0; i < (plate.wrap === 0 ? 1 : 3); i++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.05), i === 1 && plate.wrap === 3 ? iron : bandMat);
    band.position.set(0, 0.03, -0.28 - i * 0.07);
    vm.add(band);
  }
  const groove = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.22), mats.ink);
  groove.position.set(0.028, 0.02, 0.08);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.028, 0.016), iron);
  sight.position.set(0, 0.05, -0.82);
  const fore = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.16), wood);
  fore.position.set(0, 0.012, -0.42);
  vm.add(groove, sight, fore);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.08), skin);
  hand.position.set(-0.02, -0.02, -0.22);
  const hand2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.07), skin);
  hand2.position.set(0.03, -0.06, 0.16);
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.22), iron);
  sleeve.position.set(-0.02, -0.02, -0.02);
  const sleeve2 = sleeve.clone();
  sleeve2.position.set(0.04, -0.08, 0.24);
  vm.add(hand, hand2, sleeve, sleeve2);
  if (plate.scarf === 1) {
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.06), mats.blood);
    cuff.position.set(-0.02, 0.02, -0.12);
    vm.add(cuff);
  }
  const flash = new THREE.Group();
  flash.name = "flash";
  flash.position.set(0, 0.03, -0.88);
  const burst = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.02), mats.paper);
  const burst2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.02), mats.paper);
  burst2.rotation.z = 0.8;
  flash.add(burst, burst2);
  flash.visible = false;
  vm.add(flash);
  return vm;
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(0xf3ead7, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color().setRGB(0.95, 0.91, 0.84, THREE.LinearSRGBColorSpace);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 340);
  camera.rotation.order = "YXZ";
  scene.add(camera);
  const mats = makeMaterials();
  const staticGroup = new THREE.Group();
  scene.add(staticGroup);
  const ribbons = [];
  const movers = [];
  for (const item of WORLD.items) {
    const mesh = new THREE.Mesh(geoFor(item), mats[item.kind] || mats.stone);
    mesh.position.set(item.x, item.y, item.z);
    if (item.rx) mesh.rotation.x = item.rx;
    if (item.ry) mesh.rotation.y = item.ry;
    if (item.rz) mesh.rotation.z = item.rz;
    staticGroup.add(mesh);
    if (item.wind) ribbons.push(mesh);
    if (item.ripple != null) movers.push({ mesh, kind: "ripple", phase: item.ripple, x: item.x, y: item.y });
    if (item.bird != null) movers.push({ mesh, kind: "bird", phase: item.bird, x: item.x, y: item.y, z: item.z });
    if (item.drift != null) movers.push({ mesh, kind: "drift", phase: item.drift, x: item.x, z: item.z });
  }
  const figures = new Map();
  let viewmodel = null;
  let plateKey = "";

  const rt = new THREE.WebGLRenderTarget(1, 1);
  rt.texture.minFilter = THREE.LinearFilter;
  rt.texture.magFilter = THREE.LinearFilter;
  rt.texture.generateMipmaps = false;
  rt.texture.colorSpace = THREE.NoColorSpace;
  const post = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: rt.texture },
      resolution: { value: new THREE.Vector2(1, 1) },
      flash: { value: 0 },
    },
    vertexShader: POST_VERT,
    fragmentShader: POST_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat);
  post.add(quad);

  const streaks = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 1), mats.ink);
    m.visible = false;
    scene.add(m);
    streaks.push(m);
  }
  const nicks = [];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), mats.ink);
    m.visible = false;
    scene.add(m);
    nicks.push(m);
  }
  const foeFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.paper);
  foeFlash.visible = false;
  scene.add(foeFlash);

  let fov = 62;
  let bob = 0;
  let kick = 0;
  let shake = 0;
  let flashAmt = 0;
  let shakeT = 0;
  const puffs = [];
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const bit = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.016), mats.ink);
      const a = k * 1.15 + i;
      bit.position.set(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0);
      bit.rotation.z = a;
      g.add(bit);
    }
    g.visible = false;
    scene.add(g);
    puffs.push(g);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    rt.setSize(Math.floor(w * pr), Math.floor(h * pr));
    quadMat.uniforms.resolution.value.set(rt.width, rt.height);
  }

  function ensureFigure(s, playerSide) {
    const key = `${s.id}:${s.plate.side}:${s.plate.helmet}:${s.plate.wrap}:${s.plate.scarf}:${s.plate.face}:${s.plate.hair}:${s.plate.scar}:${s.plate.cloth}`;
    let entry = figures.get(s.id);
    if (!entry || entry.key !== key) {
      if (entry) scene.remove(entry.rig);
      const rig = buildFigure(s.plate, mats, s.bot && s.side === playerSide);
      rig.userData.key = key;
      scene.add(rig);
      entry = { key, rig };
      figures.set(s.id, entry);
    }
    return entry.rig;
  }

  function syncViewmodel(plate) {
    const key = `${plate.side}:${plate.wrap}:${plate.scarf}`;
    if (key === plateKey && viewmodel) return;
    if (viewmodel) camera.remove(viewmodel);
    viewmodel = buildViewmodel(plate, mats);
    viewmodel.position.set(0.28, -0.32, -0.36);
    viewmodel.scale.setScalar(0.86);
    camera.add(viewmodel);
    plateKey = key;
  }

  function render(sim) {
    if (!sim || !sim.player) return;
    const player = sim.player;
    syncViewmodel(player.plate);
    const eyeY = player.y + (player.stance === "prone" ? 0.38 : player.stance === "crouch" ? 1.04 : 1.6);
    const targetFov = player.scoped ? 13.5 : 62;
    fov += (targetFov - fov) * 0.28;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    bob += player.speed * 0.04;
    kick *= 0.82;
    shake *= 0.84;
    flashAmt *= 0.78;
    shakeT += 1;
    const bobY = player.scoped ? 0 : Math.sin(bob) * 0.012;
    const sx = Math.sin(shakeT * 1.7) * shake * 0.02;
    const sy = Math.cos(shakeT * 2.3) * shake * 0.012;
    camera.position.set(player.x + sx, eyeY + bobY + sy - (player.alive ? 0 : 0.35), player.z);
    camera.rotation.y = player.aimYaw;
    camera.rotation.x = player.aimPitch - kick - (player.alive ? 0 : 0.35);
    camera.rotation.z = (player.alive ? 0 : 0.7 * Math.min(1, player.downT + 0.35)) + Math.sin(shakeT * 1.3) * shake * 0.012;

    const aliveIds = new Set();
    for (const s of sim.soldiers) {
      aliveIds.add(s.id);
      const rig = ensureFigure(s, player.side);
      rig.visible = s.id !== "player";
      if (!rig.visible) continue;
      const drop = s.stance === "crouch" ? 0.32 : 0;
      rig.position.set(s.x, s.y - drop, s.z);
      rig.rotation.set(0, s.yaw, s.downT * 1.2);
      rig.scale.y = s.stance === "crouch" ? 0.8 : 1;
      if (s.stance === "prone") {
        rig.rotation.x = -1.1;
        rig.position.y = s.y + 0.28;
        rig.scale.y = 1;
      }
      const glint = rig.getObjectByName("glint");
      if (glint) {
        const forward = new THREE.Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw));
        const toCam = new THREE.Vector3().subVectors(camera.position, rig.position).normalize();
        glint.visible = s.alive && s.scoped && forward.dot(toCam) > 0.25;
      }
    }
    for (const id of [...figures.keys()]) {
      if (!aliveIds.has(id)) {
        scene.remove(figures.get(id).rig);
        figures.delete(id);
      }
    }

    if (viewmodel) {
      viewmodel.visible = !player.scoped && player.alive;
      const flash = viewmodel.getObjectByName("flash");
      const bolt = viewmodel.getObjectByName("bolt");
      const knob = viewmodel.getObjectByName("knob");
      if (flash) flash.visible = player.flash > 0.02;
      const pull = player.bolt > 0 ? Math.sin((1 - player.bolt / 1.16) * Math.PI) : 0;
      if (bolt) bolt.position.z = -0.02 + pull * 0.07;
      if (knob) knob.position.z = 0.04 + pull * 0.07;
      viewmodel.position.z = -0.36 - player.flash * 0.55;
      viewmodel.position.y = -0.32 - kick * 0.55;
      viewmodel.rotation.x = kick * 1.4;
    }

    foeFlash.visible = false;
    for (const s of sim.soldiers) {
      if (s.bot && s.flash > 0.02) {
        const fx = -Math.sin(s.yaw);
        const fz = -Math.cos(s.yaw);
        foeFlash.position.set(s.x + fx * 0.8, s.y + 1.15, s.z + fz * 0.8);
        foeFlash.visible = true;
        break;
      }
    }

    streaks.forEach((m) => { m.visible = false; });
    sim.bullets.forEach((b, i) => {
      const m = streaks[i % streaks.length];
      const dx = b.x - b.px;
      const dy = b.y - b.py;
      const dz = b.z - b.pz;
      const len = Math.hypot(dx, dy, dz) || 0.001;
      m.visible = true;
      m.position.set((b.x + b.px) / 2, (b.y + b.py) / 2, (b.z + b.pz) / 2);
      m.scale.set(1, 1, Math.min(2.4, len));
      m.lookAt(b.x, b.y, b.z);
    });

    nicks.forEach((m) => { m.visible = false; });
    puffs.forEach((g) => { g.visible = false; });
    sim.impacts.forEach((mark, i) => {
      const m = nicks[i % nicks.length];
      m.visible = true;
      m.position.set(mark.x + mark.nx * 0.03, mark.y + mark.ny * 0.03, mark.z + mark.nz * 0.03);
      m.lookAt(mark.x + mark.nx, mark.y + mark.ny, mark.z + mark.nz);
      const s = mark.life > 1 ? 1 : Math.max(0.2, mark.life);
      m.scale.setScalar(s);
      const fresh = mark.life > 7.15 || mark.life < 0.45;
      if (fresh) {
        const puff = puffs[i % puffs.length];
        puff.visible = true;
        puff.position.set(mark.x + mark.nx * 0.08, mark.y + mark.ny * 0.08, mark.z + mark.nz * 0.08);
        puff.lookAt(camera.position);
        const grow = mark.life > 1 ? (8 - mark.life) * 1.6 : 0.5 + (0.45 - mark.life) * 2;
        puff.scale.setScalar(Math.max(0.3, grow));
      }
    });

    const windAngle = Math.atan2(sim.wind.x, sim.wind.z);
    for (const ribbon of ribbons) ribbon.rotation.y = windAngle;
    const t = sim.time || 0;
    for (const mover of movers) {
      if (mover.kind === "ripple") {
        mover.mesh.position.x = mover.x + Math.sin(t * 0.65 + mover.phase) * 0.42;
        mover.mesh.position.y = mover.y + Math.sin(t * 1.35 + mover.phase * 0.8) * 0.035;
      } else if (mover.kind === "bird") {
        mover.mesh.position.x = mover.x + Math.sin(t * 0.28 + mover.phase) * 3.4;
        mover.mesh.position.y = mover.y + Math.sin(t * 1.15 + mover.phase) * 0.28;
        mover.mesh.position.z = mover.z + Math.cos(t * 0.22 + mover.phase) * 1.6;
      } else if (mover.kind === "drift") {
        mover.mesh.position.x = mover.x + Math.sin(t * 0.05 + mover.phase) * 1.8;
        mover.mesh.position.z = mover.z + Math.cos(t * 0.04 + mover.phase) * 0.8;
      }
    }

    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    quadMat.uniforms.tDiffuse.value = rt.texture;
    quadMat.uniforms.flash.value = flashAmt;
    renderer.render(post, postCam);
  }

  function punch(amount) {
    kick = Math.min(0.065, kick + amount);
    shake = Math.min(1, shake + amount * 14);
    flashAmt = Math.min(1, flashAmt + amount * 8);
  }

  function hurt() {
    shake = Math.min(1, shake + 0.7);
    flashAmt = Math.min(1, flashAmt + 0.25);
  }

  resize();
  return { resize, render, camera, punch, hurt };
}
