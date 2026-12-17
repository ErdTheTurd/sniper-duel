import * as THREE from "three";
import { WORLD } from "./world.js";
import { FOG, makeTextures } from "./tex.js";

const FOG_COLOR = new THREE.Color().setRGB(FOG[0] / 255, FOG[1] / 255, FOG[2] / 255, THREE.SRGBColorSpace);
const SKY_COLOR = new THREE.Color().setRGB(0.42, 0.52, 0.56, THREE.SRGBColorSpace);
const LIGHT = new THREE.Vector3(-0.45, 0.82, 0.28).normalize();

const VERT = `
varying vec3 vN;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FRAG = `
uniform sampler2D map;
uniform sampler2D dither;
uniform vec3 tint;
uniform vec3 lightDir;
uniform vec3 fogColor;
uniform float fogNear;
uniform float fogFar;
uniform float uvScale;
uniform vec2 uvOffset;
varying vec3 vN;
varying vec3 vWorld;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 an = abs(n);
  vec2 uv;
  if (an.y >= an.x && an.y >= an.z) uv = vWorld.xz;
  else if (an.x >= an.z) uv = vWorld.zy;
  else uv = vWorld.xy;
  vec3 albedo = texture2D(map, uv * uvScale + uvOffset).rgb * tint;
  float ndl = max(dot(n, normalize(lightDir)), 0.0);
  float dith = texture2D(dither, gl_FragCoord.xy / 4.0).r;
  float lit = ndl + (dith - 0.5) * 0.18;
  float band = floor(clamp(lit, 0.0, 0.999) * 3.0) / 3.0;
  vec3 col = albedo * (0.48 + 0.62 * band);
  float dist = distance(cameraPosition, vWorld);
  float fog = clamp((dist - fogNear) / (fogFar - fogNear), 0.0, 1.0);
  fog = floor(fog * 5.0) / 5.0;
  col = mix(col, fogColor, fog);
  gl_FragColor = vec4(col, 1.0);
}
`;

function flatGeo(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  return g;
}

function makeMaterial(map, tint, fogNear, fogFar, dither) {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      dither: { value: dither },
      tint: { value: tint },
      lightDir: { value: LIGHT.clone() },
      fogColor: { value: FOG_COLOR.clone() },
      fogNear: { value: fogNear },
      fogFar: { value: fogFar },
      uvScale: { value: 1.6 },
      uvOffset: { value: new THREE.Vector2() },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
}

function ditherTex() {
  const values = [0, 128, 32, 160, 192, 64, 224, 96, 48, 176, 16, 144, 240, 112, 208, 80];
  const data = new Uint8Array(16 * 4);
  for (let i = 0; i < 16; i++) {
    data[i * 4] = values[i];
    data[i * 4 + 1] = values[i];
    data[i * 4 + 2] = values[i];
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, 4, 4);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

const KIND_MAP = {
  plaster: "plaster",
  stone: "stone",
  path: "mud",
  earth: "grass",
  timber: "tile",
  wood: "wood",
  rubble: "stone",
  iron: "metal",
  hedge: "hedge",
  water: "water",
  paper: "plaster",
  ink: "metal",
  blood: "blood",
  shadow: "mud",
};

function skipItem(item) {
  if (item.kind === "cloud" || item.kind === "shadow") return true;
  if (item.kind === "ink" && item.y > 8) return true;
  if (item.shape === "circle" && item.y > 12) return true;
  if (item.y < 0.2 && item.h < 0.12 && (item.kind === "stone" || item.kind === "rubble" || item.kind === "path")) return true;
  return false;
}

function geoFor(item) {
  if (item.shape === "cyl") return flatGeo(new THREE.CylinderGeometry(item.w, item.w2 || item.w, item.h, Math.min(item.seg || 6, 8)));
  if (item.shape === "cone") return flatGeo(new THREE.ConeGeometry(item.w, item.h, Math.min(item.seg || 5, 7)));
  if (item.shape === "sphere") return flatGeo(new THREE.SphereGeometry(item.w, 7, 5));
  if (item.shape === "torus") return flatGeo(new THREE.TorusGeometry(item.w, Math.max(0.02, item.h), 4, 8));
  if (item.shape === "circle") return new THREE.CircleGeometry(item.w, 8);
  return flatGeo(new THREE.BoxGeometry(item.w, item.h, item.d));
}

function buildSoldier(plate, mats) {
  const rig = new THREE.Group();
  const german = plate.side === "german";
  const cloth = german ? mats.field : mats.olive;
  const legL = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.16, 0.72, 0.16)), cloth);
  legL.position.set(-0.1, 0.36, 0);
  const legR = legL.clone();
  legR.position.x = 0.1;
  const boot = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.18, 0.1, 0.26)), mats.metal);
  boot.position.set(-0.1, 0.05, 0.02);
  const bootR = boot.clone();
  bootR.position.x = 0.1;
  const torso = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.46, 0.52, 0.24)), cloth);
  torso.position.set(0, 1.02, 0);
  rig.add(legL, legR, boot, bootR, torso);
  if (!german) {
    const pocket = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.12, 0.1, 0.04)), mats.oliveDark);
    pocket.position.set(-0.12, 1.0, -0.12);
    const pocketR = pocket.clone();
    pocketR.position.x = 0.12;
    rig.add(pocket, pocketR);
  } else {
    const collar = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.28, 0.08, 0.16)), cloth);
    collar.position.set(0, 1.32, 0);
    rig.add(collar);
  }
  const head = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.2, 0.22, 0.18)), mats.skin);
  head.position.set(0, 1.52, 0);
  const eye = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.05, 0.025, 0.02)), mats.metal);
  eye.position.set(-0.05, 1.54, -0.09);
  const eyeR = eye.clone();
  eyeR.position.x = 0.05;
  rig.add(head, eye, eyeR);
  if (plate.hair >= 3) {
    const beard = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.16, 0.08, 0.06)), mats.wood);
    beard.position.set(0, 1.4, -0.06);
    rig.add(beard);
  }
  if (german && plate.helmet !== 2) {
    const dome = new THREE.Mesh(flatGeo(new THREE.SphereGeometry(0.14, 7, 5)), mats.metal);
    dome.position.set(0, 1.7, 0);
    const skirt = new THREE.Mesh(flatGeo(new THREE.CylinderGeometry(0.2, 0.13, 0.08, 7)), mats.metal);
    skirt.position.set(0, 1.6, 0);
    rig.add(dome, skirt);
  } else if (!german && plate.helmet !== 2) {
    const dome = new THREE.Mesh(flatGeo(new THREE.SphereGeometry(0.13, 7, 5)), mats.metal);
    dome.scale.y = 0.75;
    dome.position.set(0, 1.68, 0);
    const brim = new THREE.Mesh(flatGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 8)), mats.metal);
    brim.position.set(0, 1.6, 0);
    rig.add(dome, brim);
  } else {
    const cap = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.26, 0.08, 0.22)), mats.metal);
    cap.position.set(0, 1.66, 0);
    rig.add(cap);
  }
  if (plate.scarf > 0) {
    const mat = plate.scarf === 1 ? mats.blood : plate.scarf === 3 ? mats.plaster : mats.metal;
    const scarf = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.24, 0.06, 0.16)), mat);
    scarf.position.set(0, 1.34, -0.02);
    rig.add(scarf);
  }
  const stock = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.06, 0.08, 0.36)), mats.wood);
  stock.position.set(0.18, 1.02, 0.02);
  const barrel = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.03, 0.03, 0.62)), mats.metal);
  barrel.position.set(0.18, 1.06, -0.32);
  rig.add(stock, barrel);
  if (plate.wrap > 0) {
    const ragMat = plate.wrap === 1 ? mats.blood : plate.wrap === 2 ? mats.metal : mats.plaster;
    const rag = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.05, 0.045, 0.1)), ragMat);
    rag.position.set(0.18, 1.05, -0.05);
    rig.add(rag);
  }
  return rig;
}

function buildViewmodel(mats) {
  const vm = new THREE.Group();
  const stock = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.08, 0.1, 0.42)), mats.wood);
  stock.position.set(0, -0.02, 0.1);
  const barrel = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.03, 0.03, 0.7)), mats.metal);
  barrel.position.set(0, 0.02, -0.42);
  const hand = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.07, 0.06, 0.08)), mats.skin);
  hand.position.set(0, -0.02, -0.16);
  const flash = new THREE.Mesh(flatGeo(new THREE.BoxGeometry(0.12, 0.08, 0.04)), mats.flash);
  flash.position.set(0, 0.02, -0.78);
  flash.name = "flash";
  flash.visible = false;
  vm.add(stock, barrel, hand, flash);
  return vm;
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(SKY_COLOR, 1);
  const scene = new THREE.Scene();
  scene.background = SKY_COLOR;
  scene.fog = new THREE.Fog(FOG_COLOR, 40, 145);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.08, 320);
  camera.rotation.order = "YXZ";
  scene.add(camera);

  const textures = makeTextures();
  const dither = ditherTex();
  const white = new THREE.Color(1, 1, 1);
  const mats = {};
  const kindTex = {
    plaster: textures.plaster,
    stone: textures.stone,
    tile: textures.tile,
    wood: textures.wood,
    grass: textures.grass,
    mud: textures.mud,
    hedge: textures.hedge,
    water: textures.water,
    metal: textures.metal,
    olive: textures.olive,
    field: textures.field,
    skin: textures.skin,
    blood: textures.blood,
  };
  for (const [name, map] of Object.entries(kindTex)) {
    mats[name] = makeMaterial(map, white, 36, 150, dither);
  }
  mats.oliveDark = makeMaterial(textures.olive, new THREE.Color(0.72, 0.74, 0.62), 36, 150, dither);
  mats.flash = new THREE.MeshBasicMaterial({ color: 0xf2e2b0 });
  mats.smoke = new THREE.MeshBasicMaterial({ map: textures.smoke, transparent: true, depthWrite: false });

  const staticGroup = new THREE.Group();
  scene.add(staticGroup);
  const waterMeshes = [];
  for (const item of WORLD.items) {
    if (skipItem(item)) continue;
    let key = KIND_MAP[item.kind] || "stone";
    if (item.kind === "timber") key = item.h < 0.35 && item.y > 2.2 ? "tile" : "wood";
    const mesh = new THREE.Mesh(geoFor(item), mats[key] || mats.stone);
    mesh.position.set(item.x, item.y, item.z);
    if (item.rx) mesh.rotation.x = item.rx;
    if (item.ry) mesh.rotation.y = item.ry;
    if (item.rz) mesh.rotation.z = item.rz;
    staticGroup.add(mesh);
    if (item.kind === "water") waterMeshes.push(mesh);
  }

  const figures = new Map();
  let viewmodel = null;
  let plateKey = "";
  const puffs = [];
  for (let i = 0; i < 12; i++) {
    const puff = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), mats.smoke);
    puff.visible = false;
    scene.add(puff);
    puffs.push(puff);
  }

  let kick = 0;
  let shake = 0;
  let shakeT = 0;
  let fov = 62;

  const birdMat = new THREE.MeshBasicMaterial({ color: 0x1c1612 });
  const birds = [0, 1].map(() => {
    const g = new THREE.Group();
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.14), birdMat);
    wing.rotation.z = 0.45;
    const wingB = wing.clone();
    wingB.rotation.z = -0.5;
    g.add(wing, wingB);
    g.visible = false;
    scene.add(g);
    return g;
  });
  const chimneys = [
    { x: -70, y: 5.2, z: 27 },
    { x: -57, y: 12.4, z: 4 },
    { x: 50, y: 4.6, z: -32 },
  ];

  function resize() {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    let scale = Math.max(2, Math.floor(h / 360));
    let ih = Math.floor(h / scale);
    let iw = Math.floor(w / scale);
    if (ih > 480) {
      scale = Math.ceil(h / 480);
      ih = Math.floor(h / scale);
      iw = Math.floor(w / scale);
    }
    renderer.setPixelRatio(1);
    renderer.setSize(Math.max(1, iw), Math.max(1, ih), false);
    const cssW = iw * scale;
    const cssH = ih * scale;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.style.left = `${Math.floor((w - cssW) / 2)}px`;
    canvas.style.top = `${Math.floor((h - cssH) / 2)}px`;
    camera.aspect = iw / ih;
    camera.updateProjectionMatrix();
  }

  function dropRig(rig) {
    scene.remove(rig);
    rig.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
    });
  }

  function ensureFigure(s) {
    const key = `${s.plate.side}:${s.plate.helmet}:${s.plate.scarf}:${s.plate.hair}:${s.plate.cloth}:${s.plate.wrap}`;
    let entry = figures.get(s.id);
    if (!entry || entry.key !== key) {
      if (entry) dropRig(entry.rig);
      const rig = buildSoldier(s.plate, mats);
      scene.add(rig);
      entry = { key, rig };
      figures.set(s.id, entry);
    }
    return entry.rig;
  }

  function render(sim) {
    if (!sim || !sim.player) return;
    const player = sim.player;
    const key = `${player.plate.side}:${player.plate.wrap}`;
    if (key !== plateKey || !viewmodel) {
      if (viewmodel) camera.remove(viewmodel);
      viewmodel = buildViewmodel(mats);
      viewmodel.position.set(0.22, -0.28, -0.45);
      camera.add(viewmodel);
      plateKey = key;
    }
    const eyeY = player.y + (player.stance === "prone" ? 0.38 : player.stance === "crouch" ? 1.04 : 1.6);
    const targetFov = player.scoped ? 13.5 : 62;
    fov += (targetFov - fov) * 0.28;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    kick *= 0.8;
    shake *= 0.84;
    shakeT += 1;
    const bob = player.scoped ? 0 : Math.sin(sim.time * 8) * Math.min(0.03, player.speed * 0.01);
    const sx = Math.sin(shakeT * 1.7) * shake * 0.03;
    const sy = Math.cos(shakeT * 2.2) * shake * 0.02;
    camera.position.set(player.x + sx, eyeY + bob + sy, player.z);
    camera.rotation.y = player.aimYaw;
    camera.rotation.x = player.aimPitch - kick;
    camera.rotation.z = Math.sin(shakeT) * shake * 0.01;

    const alive = new Set();
    for (const s of sim.soldiers) {
      alive.add(s.id);
      const rig = ensureFigure(s);
      rig.visible = s !== player;
      if (!rig.visible) continue;
      const drop = s.stance === "crouch" ? 0.28 : 0;
      rig.position.set(s.x, s.y - drop, s.z);
      rig.rotation.set(s.stance === "prone" ? -1.15 : 0, s.yaw, (s.downT || 0) * 1.2);
      if (s.stance === "prone") rig.position.y = s.y + 0.28;
    }
    for (const id of [...figures.keys()]) {
      if (!alive.has(id)) {
        dropRig(figures.get(id).rig);
        figures.delete(id);
      }
    }

    if (viewmodel) {
      viewmodel.visible = !player.scoped && player.alive;
      const flash = viewmodel.getObjectByName("flash");
      if (flash) flash.visible = player.flash > 0.02;
      viewmodel.position.z = -0.45 - kick * 0.4;
      viewmodel.rotation.x = kick * 1.2;
    }

    const scroll = (sim.time || 0) * 0.08;
    mats.water.uniforms.uvOffset.value.set(scroll, scroll * 0.3);

    puffs.forEach((p) => { p.visible = false; });
    sim.impacts.forEach((mark, i) => {
      const puff = puffs[i % puffs.length];
      puff.visible = true;
      puff.position.set(mark.x, mark.y, mark.z);
      puff.lookAt(camera.position);
      const grow = mark.life > 1 ? (8 - mark.life) * 0.15 : 0.4;
      puff.scale.setScalar(Math.max(0.3, grow));
    });

    birds.forEach((bird) => { bird.visible = false; });
    renderer.render(scene, camera);
  }

  function renderMenu(time) {
    figures.forEach((entry) => { entry.rig.visible = false; });
    if (viewmodel) viewmodel.visible = false;
    puffs.forEach((puff) => { puff.visible = false; });
    camera.fov = 56;
    camera.updateProjectionMatrix();
    const drift = Math.sin(time * 0.17);
    const driftB = Math.sin(time * 0.11 + 1.2);
    camera.position.set(26 + drift * 0.35, 2.05, 1.1 + driftB * 0.3);
    camera.rotation.y = Math.PI / 2 + 0.04 + drift * 0.025;
    camera.rotation.x = -0.07 + driftB * 0.01;
    camera.rotation.z = 0;
    mats.water.uniforms.uvOffset.value.set(time * 0.07, time * 0.025);
    birds.forEach((bird, i) => {
      const span = (time * 0.35 + i * 18) % 46;
      bird.visible = true;
      bird.position.set(-8 + i * 6, 11 + Math.sin(time * 1.4 + i) * 0.35, -16 + span);
      bird.rotation.y = -0.4;
    });
    chimneys.forEach((chimney, i) => {
      const puff = puffs[i];
      const rise = (time * 0.55 + i * 0.7) % 2.4;
      puff.visible = true;
      puff.position.set(chimney.x + Math.sin(time + i) * 0.15, chimney.y + rise, chimney.z);
      puff.lookAt(camera.position);
      puff.scale.setScalar(0.45 + rise * 0.35);
    });
    renderer.render(scene, camera);
  }

  function punch(amount) {
    kick = Math.min(0.08, kick + amount);
    shake = Math.min(1, shake + amount * 12);
  }

  function hurt() {
    shake = Math.min(1, shake + 0.65);
    kick = Math.min(0.08, kick + 0.02);
  }

  resize();
  return { resize, render, renderMenu, punch, hurt };
}
