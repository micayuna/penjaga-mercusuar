// islands.js — data 9 pulau rantai memanjang, terrain, desa, landmark, dermaga, pohon, pickup.
import { clamp, lerp, seededRandom } from './quests.js';

export const ISLANDS = [
  { name: 'Tanjung Emas',   x: 0,    z: 0,    r: 40, h: 5.8,  landmark: 'pasar',     seed: 11 },
  { name: 'Pulau Sirih',    x: 155,  z: -98,  r: 33, h: 6.5,  landmark: 'kincir',    seed: 23 },
  { name: 'Karang Layar',   x: 305,  z: -155, r: 31, h: 9.5,  landmark: 'lonceng',   seed: 37 },
  { name: 'Teluk Purnama',  x: 458,  z: -262, r: 37, h: 6.0,  landmark: 'pasarikan', seed: 41 },
  { name: 'Pulau Kenanga',  x: 615,  z: -332, r: 33, h: 8.0,  landmark: 'kelapa',    seed: 53 },
  { name: 'Bukit Ombak',    x: 765,  z: -452, r: 35, h: 12.0, landmark: 'gua',       seed: 67 },
  { name: 'Pulau Rumbia',   x: 925,  z: -522, r: 31, h: 6.0,  landmark: 'panggung',  seed: 71 },
  { name: 'Tanjung Api',    x: 1075, z: -642, r: 34, h: 10.0, landmark: 'obor',      seed: 83 },
  { name: 'Pulau Senja Raya', x: 1235, z: -732, r: 42, h: 9.0, landmark: 'gerbang', seed: 97 },
];
const norm = (x, z) => { const l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; };
ISLANDS.forEach((isl, i) => {
  const prev = ISLANDS[i - 1], next = ISLANDS[i + 1];
  isl.dockDir = prev ? norm(prev.x - isl.x, prev.z - isl.z) : { x: -0.82, z: 0.57 };
  isl.nextDir = next ? norm(next.x - isl.x, next.z - isl.z) : { x: 0.82, z: -0.57 };
  isl.dock = { x: isl.x + isl.dockDir.x * isl.r * 1.04, z: isl.z + isl.dockDir.z * isl.r * 1.04 };
  isl.light = { x: isl.x + isl.nextDir.x * isl.r * 0.24, z: isl.z + isl.nextDir.z * isl.r * 0.24 };
  isl.village = { x: lerp(isl.dock.x, isl.light.x, 0.46), z: lerp(isl.dock.z, isl.light.z, 0.46) };
  isl.beamBearing = Math.atan2(isl.nextDir.x, -isl.nextDir.z); // bearing kompas ke pulau berikutnya
});

function rawHeight(isl, x, z) {
  const d = Math.hypot(x - isl.x, z - isl.z) / isl.r;
  if (d > 1.7) return -6;
  let y;
  if (d < 1) y = isl.h * Math.pow(Math.cos(d * Math.PI) * 0.5 + 0.5, 0.75);
  else y = -4.5 * (d - 1) / 0.7;
  const n = Math.sin(x * 0.16 + isl.seed) * Math.cos(z * 0.14 - isl.seed) +
            0.6 * Math.sin(x * 0.045 - z * 0.06 + isl.seed * 2);
  y += n * 0.55 * clamp(1 - d, 0, 1) * clamp(y / 3, 0, 1);
  return y;
}
export function terrainHeight(x, z) {
  let y = -6, best = null;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d < isl.r * 1.75) { const h = rawHeight(isl, x, z); if (h > y) { y = h; best = isl; } }
  }
  if (best) { // plateau datar di mercusuar & desa agar bisa dibangun/dijelajahi
    const dl = Math.hypot(x - best.light.x, z - best.light.z);
    if (dl < 11) y = lerp(rawHeight(best, best.light.x, best.light.z), y, clamp((dl - 6) / 5, 0, 1));
    const dv = Math.hypot(x - best.village.x, z - best.village.z);
    if (dv < 15) y = lerp(rawHeight(best, best.village.x, best.village.z), y, clamp((dv - 9) / 6, 0, 1));
  }
  return y;
}
export const DECK_Y = 1.05;
export function groundHeight(x, z) { // terrain + dek dermaga kayu
  let y = terrainHeight(x, z);
  for (const isl of ISLANDS) {
    const cx = isl.dock.x + isl.dockDir.x * 3, cz = isl.dock.z + isl.dockDir.z * 3;
    const dx = x - cx, dz = z - cz;
    const along = dx * isl.dockDir.x + dz * isl.dockDir.z;
    const side = -dx * isl.dockDir.z + dz * isl.dockDir.x;
    if (Math.abs(along) < 8.5 && Math.abs(side) < 2.4) y = Math.max(y, DECK_Y);
  }
  return y;
}
export function nearestIsland(x, z) {
  let bi = 0, bd = 1e9;
  ISLANDS.forEach((isl, i) => { const d = Math.hypot(x - isl.x, z - isl.z); if (d < bd) { bd = d; bi = i; } });
  return { island: ISLANDS[bi], index: bi, dist: bd };
}

// ---------- material & tekstur bersama ----------
const M = (color, rough = 0.9, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02, ...extra });
export const MAT = {
  wood: M(0x77502f, 0.95), woodDark: M(0x4e3319, 0.95), plank: M(0x96683f, 0.95),
  roof: M(0xb85c38, 0.9), roofBlue: M(0x3d5a76, 0.9), stone: M(0x7d7a72, 1),
  cream: M(0xc7ab7e, 0.95), white: M(0xcfc0a2, 0.85), red: M(0xa83228, 0.8),
  trunk: M(0x5a3d24, 1), leaf: M(0x256b2e, 1, { flatShading: true }), leafLight: M(0x3d8a3a, 1),
  pine: M(0x265c3e, 1, { flatShading: true }), rock: M(0x6e6c66, 1, { flatShading: true }),
  windowGlow: M(0xffc46b, 0.4, { emissive: 0xff9a2e, emissiveIntensity: 1.6 }),
  lampGlow: M(0xffe2a0, 0.3, { emissive: 0xffb52e, emissiveIntensity: 2.4 }),
};
export function glowSprite(color = 0xffc46b, scale = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,240,200,1)'); grad.addColorStop(0.35, 'rgba(255,190,90,.55)');
  grad.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c), color, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
  sp.scale.set(scale, scale, 1);
  return sp;
}
function box(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function signTexture(text, sub) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#ffd98f'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 140);
  g.fillStyle = '#ffe9bd'; g.textAlign = 'center';
  g.font = 'bold 52px Georgia'; g.fillText(text.toUpperCase(), 256, 78);
  g.font = '30px Georgia'; g.fillStyle = '#ffd98f'; g.fillText(sub, 256, 126);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return t;
}

// ---------- terrain satu pulau dengan vertex colors ----------
function buildTerrain(isl) {
  const size = isl.r * 3.3, seg = 60;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color(0xc9ad72), grass = new THREE.Color(0x2e7d32),
        grassDry = new THREE.Color(0x5da24a), rock = new THREE.Color(0x97928a),
        path = new THREE.Color(0x4c3818), under = new THREE.Color(0x7d6a46), tmp = new THREE.Color();
  const ax = isl.dock.x, az = isl.dock.z, bx = isl.light.x, bz = isl.light.z;
  const abx = bx - ax, abz = bz - az, abLen2 = abx * abx + abz * abz;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + isl.x, z = pos.getZ(i) + isl.z;
    const y = terrainHeight(x, z);
    pos.setY(i, y);
    const slope = Math.abs(terrainHeight(x + 1.6, z) - y) + Math.abs(terrainHeight(x, z + 1.6) - y);
    const t = clamp((y - 0.45) / 1.35, 0, 1);
    tmp.copy(sand).lerp(grass, t);
    if (y > isl.h * 0.55) tmp.lerp(grassDry, 0.45);
    if (slope > 0.85 || y > isl.h * 0.88) tmp.lerp(rock, clamp((slope - 0.6), 0, 0.85));
    if (y < 0.15) tmp.lerp(under, clamp((0.15 - y) / 2, 0, 0.8));
    const tt = clamp(((x - ax) * abx + (z - az) * abz) / abLen2, 0, 1);
    const pd = Math.hypot(x - (ax + abx * tt), z - (az + abz * tt));
    if (pd < 2.3 && y > 0.2) tmp.lerp(path, 0.85 * (1 - pd / 2.3));
    const dv = Math.hypot(x - isl.village.x, z - isl.village.z);
    if (dv < 10 && y > 0.3) tmp.lerp(path, 0.35 * (1 - dv / 10));
    const vary = 0.94 + 0.1 * Math.abs(Math.sin(x * 12.9898 + z * 78.233) % 1);
    colors[i * 3] = tmp.r * vary; colors[i * 3 + 1] = tmp.g * vary; colors[i * 3 + 2] = tmp.b * vary;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  mesh.position.set(isl.x, 0, isl.z);
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- rumah nelayan ----------
function buildHouse(rng, wallColor) {
  const g = new THREE.Group();
  const w = 4.6 + rng() * 1.6, d = 4 + rng() * 1.4, h = 2.7 + rng() * 0.7;
  g.add(box(w, h, d, M(wallColor, 0.95), 0, h / 2, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, 1.9, 4),
    rng() > 0.5 ? MAT.roof : MAT.roofBlue);
  roof.position.y = h + 0.95; roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.hypot(w, d) * 1.35, 1, d / Math.hypot(w, d) * 1.35);
  roof.castShadow = true; g.add(roof);
  g.add(box(0.95, 1.9, 0.12, MAT.woodDark, 0, 0.95, d / 2 + 0.04));
  for (const sx of [-1, 1]) {
    const win = box(0.85, 0.85, 0.1, MAT.windowGlow, sx * w * 0.3, 1.65, d / 2 + 0.04);
    win.castShadow = false; g.add(win);
    g.add(box(1.0, 0.12, 0.16, MAT.woodDark, sx * w * 0.3, 2.14, d / 2 + 0.05));
  }
  g.add(box(0.5, 1.1, 0.5, MAT.stone, w * 0.28, h + 1.2, -d * 0.2));
  const lamp = glowSprite(0xffc46b, 1.8); lamp.position.set(0.8, 2.1, d / 2 + 0.5); g.add(lamp);
  return g;
}

// ---------- landmark unik per pulau ----------
function buildLandmark(isl, rng, animated, colliders) {
  const g = new THREE.Group();
  const lx = isl.x + isl.nextDir.z * isl.r * 0.42, lz = isl.z - isl.nextDir.x * isl.r * 0.42; // sisi barat-laut
  const ly = terrainHeight(lx, lz);
  g.position.set(lx, ly, lz);
  g.rotation.y = Math.atan2(isl.dockDir.x, isl.dockDir.z);
  const stall = (x, z, ry, awning) => {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry;
    s.add(box(3.2, 1.0, 1.6, MAT.plank, 0, 0.5, 0));
    for (const [px, pz] of [[-1.5, -0.7], [1.5, -0.7], [-1.5, 0.7], [1.5, 0.7]])
      s.add(cyl(0.06, 0.06, 2.3, MAT.woodDark, px, 1.15, pz, 6));
    const top = box(3.7, 0.12, 2.2, M(awning, 0.9), 0, 2.35, 0); top.rotation.x = 0.16; s.add(top);
    for (let i = 0; i < 4; i++)
      s.add(box(0.55, 0.4, 0.55, M([0xe07b39, 0x7fb069, 0xd94f4f, 0xf2c14e][i], 0.8), -1.1 + i * 0.75, 1.2, 0.2));
    return s;
  };
  switch (isl.landmark) {
    case 'pasar':
      g.add(stall(-3.4, 0, 0.3, 0xc94f3d), stall(0.4, -1.6, -0.2, 0x2e7d6b), stall(3.8, 0.6, 0.5, 0xe09f3e));
      break;
    case 'kincir': {
      g.add(cyl(1.7, 2.6, 9.5, MAT.cream, 0, 4.75, 0, 10));
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.2, 10), MAT.roof);
      cap.position.y = 10.6; cap.castShadow = true; g.add(cap);
      const blades = new THREE.Group(); blades.position.set(0, 8.6, 2.1);
      for (let i = 0; i < 4; i++) {
        const b = box(0.16, 6.4, 0.08, MAT.wood, 0, 0, 0);
        const sail = box(1.5, 5.6, 0.05, MAT.cream, 0.8, 0, 0.05);
        const arm = new THREE.Group(); arm.add(b, sail); arm.rotation.z = i * Math.PI / 2;
        blades.add(arm);
      }
      g.add(blades); animated.windmill = blades;
      colliders.push({ x: lx, z: lz, r: 3 });
      break;
    }
    case 'lonceng': {
      g.add(box(3.4, 11, 3.4, MAT.stone, 0, 5.5, 0));
      g.add(box(4.2, 0.7, 4.2, MAT.woodDark, 0, 11.3, 0));
      const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.6, 4), MAT.roofBlue);
      cap.position.y = 13; cap.rotation.y = Math.PI / 4; cap.castShadow = true; g.add(cap);
      const bell = new THREE.Group(); bell.position.set(0, 10.9, 0);
      const bellMesh = cyl(0.35, 0.95, 1.5, M(0xc9a227, 0.35, { metalness: 0.75 }), 0, -0.9, 0, 14);
      bell.add(bellMesh); g.add(bell); animated.bell = bell;
      for (let i = 0; i < 3; i++) g.add(box(0.8, 1.4, 0.1, MAT.windowGlow, 0, 3 + i * 2.6, 1.74));
      colliders.push({ x: lx, z: lz, r: 2.8 });
      break;
    }
    case 'pasarikan': {
      g.add(stall(-3.6, 0, 0.2, 0x3a7ca5), stall(0.2, -1.8, -0.3, 0xc94f3d), stall(3.9, 0.4, 0.4, 0x2e7d6b));
      for (let i = 0; i < 3; i++) { // rak jemur ikan
        const rack = new THREE.Group(); rack.position.set(-2 + i * 2.4, 0, 3.4);
        rack.add(cyl(0.06, 0.06, 1.8, MAT.woodDark, -1, 0.9, 0, 6), cyl(0.06, 0.06, 1.8, MAT.woodDark, 1, 0.9, 0, 6));
        const bar = cyl(0.05, 0.05, 2.2, MAT.woodDark, 0, 1.75, 0, 6); bar.rotation.z = Math.PI / 2; rack.add(bar);
        for (let j = 0; j < 4; j++) {
          const fish = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8, 6), M(0xb8c9d4, 0.5, { metalness: 0.4 }));
          fish.position.set(-0.75 + j * 0.5, 1.3, 0); fish.rotation.x = Math.PI; rack.add(fish);
        }
        g.add(rack);
      }
      break;
    }
    case 'kelapa':
      for (let i = 0; i < 7; i++) {
        const pile = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), M(0x7a5c33, 1));
        pile.scale.y = 0.55; pile.position.set(-4 + rng() * 8, 0.4, -3 + rng() * 6);
        pile.castShadow = true; g.add(pile);
      }
      g.add(stall(0, 2.5, 0, 0x5c9a45));
      break;
    case 'gua': {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(3.6, 1.5, 8, 14, Math.PI), MAT.rock);
      arch.position.y = 0.4; arch.castShadow = true; g.add(arch);
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(3.4, 20),
        new THREE.MeshBasicMaterial({ color: 0x14100c }));
      mouth.position.set(0, 2.2, -0.6); g.add(mouth);
      for (let i = 0; i < 5; i++) {
        const cry = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4 + rng(), 6),
          M(0x7fd4c9, 0.25, { emissive: 0x2e8f86, emissiveIntensity: 0.9 }));
        cry.position.set(-3 + i * 1.5, 0.6, 1.2 + rng()); cry.rotation.z = (rng() - 0.5) * 0.5; g.add(cry);
      }
      break;
    }
    case 'panggung':
      for (let i = 0; i < 3; i++) {
        const hx = -5 + i * 5, hz = 2 + (i % 2) * 2;
        const house = buildHouse(rng, 0xe8d3ac); house.position.set(hx, 2.2, hz); house.rotation.y = rng();
        g.add(house);
        for (const [px, pz] of [[-2, -1.8], [2, -1.8], [-2, 1.8], [2, 1.8]])
          g.add(cyl(0.14, 0.14, 2.6, MAT.woodDark, hx + px, 1.0, hz + pz, 6));
      }
      break;
    case 'obor':
      for (let i = 0; i < 4; i++) {
        const px = -4.5 + i * 3;
        g.add(cyl(0.4, 0.65, 3.4, MAT.stone, px, 1.7, (i % 2) * 2 - 1, 8));
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 8),
          M(0xff8c3a, 0.4, { emissive: 0xff6a1a, emissiveIntensity: 2.2, transparent: true, opacity: 0.92 }));
        flame.position.set(px, 4.2, (i % 2) * 2 - 1); g.add(flame);
        animated.flames.push(flame);
        const gl = glowSprite(0xff9a3c, 5); gl.position.copy(flame.position); g.add(gl);
      }
      break;
    case 'gerbang': {
      for (const sx of [-1, 1]) {
        g.add(box(1.4, 7.5, 1.4, MAT.stone, sx * 3.4, 3.75, 0));
        g.add(box(1.9, 0.7, 1.9, MAT.woodDark, sx * 3.4, 7.8, 0));
        colliders.push({ x: lx + sx * 3.4, z: lz, r: 1.3 });
      }
      g.add(box(9.6, 1.0, 1.7, MAT.woodDark, 0, 8.6, 0));
      const statue = new THREE.Group(); statue.position.set(0, 0, 3.2);
      statue.add(cyl(1.1, 1.4, 0.8, MAT.stone, 0, 0.4, 0, 10));
      statue.add(cyl(0.42, 0.62, 2.2, MAT.stone, 0, 1.9, 0, 10));
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), MAT.stone);
      head.position.y = 3.45; head.castShadow = true; statue.add(head);
      const armUp = cyl(0.16, 0.2, 1.9, MAT.stone, 0.85, 3.1, 0, 8); armUp.rotation.z = -0.7; statue.add(armUp);
      const lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), MAT.lampGlow);
      lampBall.position.set(1.55, 3.95, 0); statue.add(lampBall);
      const gl = glowSprite(0xffc46b, 4.5); gl.position.copy(lampBall.position); statue.add(gl);
      g.add(statue);
      break;
    }
  }
  return g;
}

// ---------- dermaga + papan nama + lampu jalan ----------
function buildDock(isl, index) {
  const g = new THREE.Group();
  const dir = isl.dockDir, ang = Math.atan2(dir.x, dir.z);
  const cx = isl.dock.x + dir.x * 3, cz = isl.dock.z + dir.z * 3;
  g.position.set(cx, 0, cz); g.rotation.y = ang;
  const deck = box(4.8, 0.28, 17, MAT.plank, 0, DECK_Y - 0.14, 0); g.add(deck);
  for (let i = 0; i < 9; i++) g.add(box(4.9, 0.06, 0.5, MAT.woodDark, 0, DECK_Y + 0.02, -8 + i * 2));
  for (const [px, pz] of [[-2.2, -7.5], [2.2, -7.5], [-2.2, 0], [2.2, 0], [-2.2, 7.5], [2.2, 7.5]])
    g.add(cyl(0.17, 0.2, 2.6, MAT.woodDark, px, 0.1, pz, 8));
  for (const pz of [-6, 2]) { // tiang lampu dermaga
    g.add(cyl(0.07, 0.09, 3.1, MAT.woodDark, 2.1, DECK_Y + 1.55, pz, 6));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), MAT.lampGlow);
    bulb.position.set(2.1, DECK_Y + 3.2, pz); g.add(bulb);
    const gl = glowSprite(0xffc46b, 2.1); gl.position.copy(bulb.position); g.add(gl);
  }
  g.add(box(1.1, 1.1, 1.1, MAT.wood, -1.6, DECK_Y + 0.55, -4.5, 0.4));
  g.add(cyl(0.42, 0.42, 1.05, MAT.woodDark, -1.7, DECK_Y + 0.52, 5.5, 10));
  g.add(box(0.9, 0.9, 0.9, MAT.plank, -1.7, DECK_Y + 0.45, 6.9, -0.3)); // peti sisi jauh dermaga
  g.add(cyl(0.4, 0.4, 1.0, MAT.woodDark, -1.85, DECK_Y + 0.5, 7.4, 10)); // barrel
  for (const bx of [-2.05, 2.05]) // tiang tambat ujung dermaga
    g.add(cyl(0.14, 0.18, 0.75, MAT.woodDark, bx, DECK_Y + 0.37, 8.1, 8));
  // papan nama pulau menghadap laut
  const sign = new THREE.Group(); sign.position.set(-3.4, 0, 6.5); sign.rotation.y = 0.5;
  sign.add(cyl(0.09, 0.11, 3.4, MAT.woodDark, -1.6, 1.7, 0, 6), cyl(0.09, 0.11, 3.4, MAT.woodDark, 1.6, 1.7, 0, 6));
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.45, 0.14),
    new THREE.MeshStandardMaterial({ map: signTexture(isl.name, `Mercusuar ${index + 1} dari 9`), roughness: 0.9 }));
  board.position.y = 3.1; board.castShadow = true; sign.add(board);
  g.add(sign);
  return g;
}

// ---------- pickup: minyak, kit perbaikan, logbook, kerang ----------
function makePickup(type) {
  const g = new THREE.Group();
  if (type === 'oil') {
    g.add(box(0.55, 0.75, 0.35, MAT.red, 0, 0.38, 0));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 12, Math.PI), MAT.woodDark);
    handle.position.y = 0.78; g.add(handle);
    g.add(cyl(0.09, 0.09, 0.16, M(0xf2c14e, 0.5), 0.18, 0.82, 0, 8));
    const gl = glowSprite(0xff8c5a, 1.7); gl.position.y = 0.6; g.add(gl);
  } else if (type === 'repair') {
    g.add(box(0.8, 0.5, 0.55, MAT.white, 0, 0.25, 0));
    g.add(box(0.5, 0.16, 0.06, MAT.red, 0, 0.28, 0.29), box(0.16, 0.42, 0.06, MAT.red, 0, 0.28, 0.29));
    const gl = glowSprite(0x9fe8a8, 1.7); gl.position.y = 0.5; g.add(gl);
  } else if (type === 'page') {
    const book = box(0.55, 0.14, 0.75, M(0x7a4a21, 0.8), 0, 0.35, 0); book.rotation.z = 0.25; g.add(book);
    g.add(box(0.48, 0.05, 0.68, MAT.cream, 0, 0.44, 0));
    const gl = glowSprite(0xffe9a8, 2.2); gl.position.y = 0.6; g.add(gl);
  } else { // shell
    const shell = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.62, 9),
      M(0xf4c6c0, 0.55, { emissive: 0x8a4a42, emissiveIntensity: 0.25 }));
    shell.position.y = 0.3; shell.rotation.z = 0.7; shell.castShadow = true; g.add(shell);
    const gl = glowSprite(0xffd9c9, 1.1); gl.position.y = 0.35; g.add(gl);
  }
  return g;
}

// ---------- bangun seluruh dunia pulau ----------
export function buildIslands(scene) {
  const pickups = [], colliders = [], seaRocks = [];
  const animated = { windmill: null, bell: null, flames: [], buoys: [] };
  const treeSpots = [], pineSpots = [], palmSpots = [], rockSpots = [], flowerSpots = [];

  const islandGroups = [];
  ISLANDS.forEach((isl, index) => {
    const rng = seededRandom(isl.seed * 7919);
    const grp = new THREE.Group();
    scene.add(grp);
    islandGroups.push({ group: grp, x: isl.x, z: isl.z });
    scene.add(buildTerrain(isl));
    const foam = new THREE.Mesh(new THREE.TorusGeometry(isl.r * 1.03, 0.55, 6, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false }));
    foam.rotation.x = Math.PI / 2; foam.position.set(isl.x, 0.09, isl.z); foam.scale.z = 0.4;
    scene.add(foam);
    grp.add(buildDock(isl, index));
    grp.add(buildLandmark(isl, rng, animated, colliders));

    // desa: rumah di sisi jalan setapak dermaga -> mercusuar
    const wallColors = [0xc7ab7e, 0xb69668, 0x9cab8c, 0xbc9a72, 0xa79db2];
    const nHouses = 4 + Math.floor(rng() * 3);
    for (let i = 0; i < nHouses; i++) {
      const t = 0.3 + (i / nHouses) * 0.45 + rng() * 0.05;
      const px = lerp(isl.dock.x, isl.light.x, t), pz = lerp(isl.dock.z, isl.light.z, t);
      const side = -(6.5 + rng() * 4); // desa sisi barat-laut jalur: vista laut tenggara terbuka
      const hx = px - isl.nextDir.z * side, hz = pz + isl.nextDir.x * side;
      const hy = terrainHeight(hx, hz);
      if (hy < 0.6) continue;
      const house = buildHouse(rng, wallColors[Math.floor(rng() * wallColors.length)]);
      house.position.set(hx, hy - 0.15, hz);
      house.rotation.y = Math.atan2(px - hx, pz - hz);
      grp.add(house);
      colliders.push({ x: hx, z: hz, r: 3.1 });
    }
    // lampu jalan sepanjang setapak
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const px = lerp(isl.dock.x, isl.light.x, t) - isl.nextDir.z * 3.1;
      const pz = lerp(isl.dock.z, isl.light.z, t) + isl.nextDir.x * 3.1;
      const py = terrainHeight(px, pz);
      const post = cyl(0.06, 0.08, 2.7, MAT.woodDark, px, py + 1.35, pz, 6);
      grp.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), MAT.lampGlow);
      bulb.position.set(px, py + 2.8, pz); grp.add(bulb);
      const gl = glowSprite(0xffc46b, 1.5); gl.position.copy(bulb.position); grp.add(gl);
    }
    // pohon, pinus, palem, batu, bunga (instancing di bawah)
    for (let i = 0; i < 130; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * isl.r * 1.02;
      const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
      const y = terrainHeight(x, z);
      const pathD = Math.abs((x - isl.dock.x) * isl.nextDir.z - (z - isl.dock.z) * isl.nextDir.x);
      const seSide = (x - isl.x) * isl.dockDir.z - (z - isl.z) * isl.dockDir.x; // + = lereng tenggara
      if (y < 0.9 || Math.hypot(x - isl.dock.x, z - isl.dock.z) < 18 || Math.hypot(x - isl.light.x, z - isl.light.z) < 10 ||
          Math.hypot(x - isl.village.x, z - isl.village.z) < 11 || pathD < 4.2 ||
          (index === 0 && seSide > 6)) continue; // pulau awal: lereng tenggara terbuka ke laut + rantai pulau
      const s = 0.7 + rng() * 0.55;
      if (y < 2.1 && rng() > 0.35) palmSpots.push({ x, y, z, s, rot: rng() * 6.3 });
      else if (y > isl.h * 0.36) pineSpots.push({ x, y, z, s, rot: rng() * 6.3 });
      else treeSpots.push({ x, y, z, s, rot: rng() * 6.3 });
      colliders.push({ x, z, r: 0.55 });
    }
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2, d = isl.r * (0.92 + rng() * 0.45);
      const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
      const y = terrainHeight(x, z);
      const s = 0.7 + rng() * 2.1;
      rockSpots.push({ x, y: Math.max(y, -0.8), z, s, rot: rng() * 6.3 });
      const dockEndDist = Math.hypot(x - (isl.dock.x + isl.dockDir.x * 9.5),
        z - (isl.dock.z + isl.dockDir.z * 9.5));
      if (y < 0.4 && s > 1.5 && dockEndDist > 19) seaRocks.push({ x, z, r: s * 1.15 });
    }
    for (let i = 0; i < 40; i++) {
      const a = rng() * Math.PI * 2, d = 4 + rng() * 9;
      const x = isl.village.x + Math.cos(a) * d, z = isl.village.z + Math.sin(a) * d;
      const y = terrainHeight(x, z);
      if (y > 0.8) flowerSpots.push({ x, y, z, c: [0xe86a92, 0xf2c14e, 0xffffff, 0xc77fb8][i % 4] });
    }
    // pickup: 2 minyak + 1 kit + 1 logbook + 6 kerang per pulau
    const addPickup = (type, x, z) => {
      const y = Math.max(groundHeight(x, z), 0.2);
      const mesh = makePickup(type);
      mesh.position.set(x, y, z);
      grp.add(mesh);
      pickups.push({ type, mesh, x, z, baseY: y, taken: false, island: index, phase: rng() * 6.3 });
    };
    addPickup('oil', isl.village.x + 3.5, isl.village.z + 2.5);
    addPickup('oil', isl.dock.x - isl.dockDir.z * 3.4, isl.dock.z + isl.dockDir.x * 3.4);
    addPickup('repair', isl.village.x - 4, isl.village.z - 3);
    const pageA = rng() * 6.3;
    addPickup('page', isl.x + Math.cos(pageA) * isl.r * 0.55, isl.z + Math.sin(pageA) * isl.r * 0.55);
    for (let i = 0; i < 6; i++) {
      const a = rng() * 6.3, d = isl.r * (0.86 + rng() * 0.1);
      addPickup('shell', isl.x + Math.cos(a) * d, isl.z + Math.sin(a) * d);
    }
    // pelampung rute ke pulau berikutnya
    if (index < 8) {
      const next = ISLANDS[index + 1];
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        const bx = lerp(isl.x, next.x, t) + (i % 2 ? 9 : -9) * isl.nextDir.z;
        const bz = lerp(isl.z, next.z, t) - (i % 2 ? 9 : -9) * isl.nextDir.x;
        const buoy = new THREE.Group(); buoy.position.set(bx, 0, bz);
        buoy.add(cyl(0.55, 0.8, 1.1, MAT.red, 0, 0.35, 0, 10));
        buoy.add(cyl(0.58, 0.58, 0.35, MAT.white, 0, 0.75, 0, 10));
        const bl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), MAT.lampGlow);
        bl.position.y = 1.55; buoy.add(bl);
        const gl = glowSprite(0xffb52e, 3); gl.position.y = 1.55; buoy.add(gl);
        grp.add(buoy);
        animated.buoys.push({ mesh: buoy, phase: rng() * 6.3 });
      }
    }
  });

  // instancing pohon/batu/bunga agar 60 fps
  const dummy = new THREE.Object3D();
  const inst = (geo, mat, spots, place) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(spots.length, 1));
    spots.forEach((s, i) => { place(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.count = spots.length; m.castShadow = true; m.receiveShadow = true;
    scene.add(m); return m;
  };
  inst(new THREE.CylinderGeometry(0.16, 0.3, 2.6, 7), MAT.trunk, treeSpots, (s) => {
    dummy.position.set(s.x, s.y + 1.3 * s.s, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(s.s);
  });
  const canopy = inst(new THREE.ConeGeometry(1.7, 3.4, 9), MAT.leaf, treeSpots, (s) => {
    dummy.position.set(s.x, s.y + 3.7 * s.s, s.z); dummy.rotation.set(0, s.rot, 0);
    dummy.scale.setScalar(s.s);
  });
  inst(new THREE.ConeGeometry(1.12, 2.5, 9), MAT.leafLight, treeSpots, (s) => {
    dummy.position.set(s.x, s.y + 5.15 * s.s, s.z);
    dummy.rotation.set(0, s.rot * 2, 0); dummy.scale.setScalar(s.s);
  });
  treeSpots.forEach((s, i) => canopy.setColorAt(i,
    new THREE.Color().setHSL(0.29 + (i % 7) * 0.012, 0.5, 0.2 + (i % 5) * 0.03)));
  if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
  inst(new THREE.CylinderGeometry(0.14, 0.26, 2.2, 7), MAT.trunk, pineSpots, (s) => {
    dummy.position.set(s.x, s.y + 1.1 * s.s, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(s.s);
  });
  inst(new THREE.ConeGeometry(1.7, 4.6, 9), MAT.pine, pineSpots, (s) => {
    dummy.position.set(s.x, s.y + 4.1 * s.s, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(s.s);
  });
  inst(new THREE.CylinderGeometry(0.13, 0.24, 4.6, 7), M(0x9a7a52, 1), palmSpots, (s) => {
    dummy.position.set(s.x, s.y + 2.3 * s.s, s.z); dummy.rotation.set(0.13, s.rot, 0.08); dummy.scale.setScalar(s.s);
  });
  // mahkota palem: 7 daun plane digabung manual jadi satu geometri instanced
  const frondGeo = (() => {
    const parts = [];
    for (let i = 0; i < 7; i++) {
      const p = new THREE.PlaneGeometry(3.6, 0.85, 4, 1);
      const pp = p.attributes.position;
      for (let j = 0; j < pp.count; j++) {
        const px = pp.getX(j);
        pp.setY(j, pp.getY(j) * (1 - Math.abs(px) / 2.2) - Math.pow(Math.max(px, 0), 2) * 0.16);
      }
      p.translate(1.7, 0, 0);
      p.rotateZ(0.5); p.rotateY(i / 7 * Math.PI * 2);
      parts.push(p);
    }
    let vCount = 0, iCount = 0;
    parts.forEach((p) => { vCount += p.attributes.position.count; iCount += p.index.count; });
    const posA = new Float32Array(vCount * 3), norA = new Float32Array(vCount * 3);
    const idx = new Uint16Array(iCount);
    let vo = 0, io = 0;
    parts.forEach((p) => {
      posA.set(p.attributes.position.array, vo * 3);
      norA.set(p.attributes.normal.array, vo * 3);
      for (let j = 0; j < p.index.count; j++) idx[io + j] = p.index.array[j] + vo;
      vo += p.attributes.position.count; io += p.index.count;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(posA, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(norA, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  })();
  inst(frondGeo, M(0x43a047, 1, { side: THREE.DoubleSide }), palmSpots, (s) => {
    dummy.position.set(s.x + Math.sin(s.rot) * 0.0, s.y + 4.65 * s.s, s.z);
    dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(s.s);
  });
  inst(new THREE.DodecahedronGeometry(1, 0), MAT.rock, rockSpots, (s) => {
    dummy.position.set(s.x, s.y + s.s * 0.25, s.z);
    dummy.rotation.set(s.rot, s.rot * 2, 0); dummy.scale.set(s.s, s.s * 0.75, s.s);
  });
  const flowers = inst(new THREE.SphereGeometry(0.16, 6, 5), M(0xffffff, 0.8), flowerSpots, (s) => {
    dummy.position.set(s.x, s.y + 0.32, s.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
  });
  flowerSpots.forEach((s, i) => flowers.setColorAt(i, new THREE.Color(s.c)));
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;

  return { pickups, colliders, seaRocks, animated, islandGroups };
}
