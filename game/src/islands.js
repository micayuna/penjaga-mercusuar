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

const M = (color, rough = 0.9, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02, ...extra });
const TX=(base,dark,light,mode)=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,256,256);let seed=17;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
for(let i=0;i<900;i++){g.fillStyle=rnd()>.5?dark:light;g.globalAlpha=.05+rnd()*.13;g.fillRect(rnd()*256,rnd()*256,2+rnd()*22,1+rnd()*3)}
g.globalAlpha=1;g.strokeStyle=dark;g.lineWidth=3;
if(mode==='plank'){for(let y=0;y<=256;y+=42){g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke()}for(let i=0;i<70;i++){g.globalAlpha=.18;g.beginPath();const y=rnd()*256;g.moveTo(0,y);g.bezierCurveTo(80,y+rnd()*8-4,170,y+rnd()*8-4,256,y);g.stroke()}}
if(mode==='stone'){for(let y=0;y<=256;y+=52){g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke();for(let x=(y/52%2)*42;x<256;x+=84){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+52);g.stroke()}}}
if(mode==='shingle'){for(let y=0;y<280;y+=34)for(let x=-30;x<280;x+=42){g.beginPath();g.arc(x+(y/34%2)*21,y,24,0,Math.PI);g.stroke()}}
if(mode==='bark'){for(let x=0;x<256;x+=18){g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+8,80,x-8,170,x+4,256);g.stroke()}}
const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.encoding=THREE.sRGBEncoding;return t};
export const MAT = {
  wood: M(0x8a5a33, 0.95), woodDark: M(0x54381d, 0.95), plank: M(0xa9743f, 0.95),
  roof: M(0xb84a24, 0.9), roofBlue: M(0x146b73, 0.9), roofRed: M(0x9c2f22, 0.9), stone: M(0x8a8578, 1),
  cream: M(0xd9bd88, 0.95), white: M(0xe7d9bc, 0.85), red: M(0xc0392b, 0.8),
  trunk: M(0x65452a, 1), leaf: M(0x175c28, 1, { flatShading: true }), leafLight: M(0x247a31, 1, { flatShading: true }),
  pine: M(0x145c3a, 1, { flatShading: true }), rock: M(0x7d7668, 1, { flatShading: true }),
  windowGlow: M(0xffc46b, 0.4, { emissive: 0xff9a2e, emissiveIntensity: 1.6 }),
  lampGlow: M(0xffe2a0, 0.3, { emissive: 0xffb52e, emissiveIntensity: 1.7 }),
};
[[MAT.wood,'#8a5a33','#54381d','#c98d52','plank'],[MAT.plank,'#a9743f','#6e4525','#d8a866','plank'],
[MAT.woodDark,'#5a3d22','#33200f','#8a6238','plank'],[MAT.stone,'#948c7c','#625c50','#c2b9a4','stone'],
[MAT.rock,'#837a6b','#575043','#aaa08e','stone'],[MAT.roof,'#b84a24','#7e2d14','#e07845','shingle'],
[MAT.roofBlue,'#176d74','#0d454c','#35949a','shingle'],[MAT.roofRed,'#9c2f22','#641b12','#c6533d','shingle'],
[MAT.cream,'#dec08e','#b28f5c','#f4e2b8','plaster'],[MAT.white,'#eadbbd','#bfa77f','#fff6df','plaster'],
[MAT.trunk,'#65452a','#3d2816','#96683d','bark']].forEach(([m,b,d,l,mode])=>{m.map=TX(b,d,l,mode);m.bumpMap=m.map;m.bumpScale=.035;m.color.set(0xffffff)});
export function glowSprite(color = 0xffc46b, scale = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,240,200,1)'); grad.addColorStop(0.35, 'rgba(255,190,90,.55)');
  grad.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c), color, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.3 }));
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
  let size = 54;
  g.font = `bold ${size}px Georgia`;
  while (g.measureText(text.toUpperCase()).width > 468 && size > 30) {
    size -= 4; g.font = `bold ${size}px Georgia`;
  }
  g.fillText(text.toUpperCase(), 256, 78);
  g.font = '29px Georgia'; g.fillStyle = '#ffd98f'; g.fillText(sub, 256, 126);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return t;
}

function buildTerrain(isl) {
  const size = isl.r * 3.3, seg = 60;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color(0xd8ab5e), grass = new THREE.Color(0x12652a),
        grassDry = new THREE.Color(0x2f8f35), grassDeep = new THREE.Color(0x0a4720),
        rock = new THREE.Color(0x8d8474),
        path = new THREE.Color(0x7c5228), under = new THREE.Color(0x7d6a44), tmp = new THREE.Color();
  const ax = isl.dock.x, az = isl.dock.z, bx = isl.light.x, bz = isl.light.z;
  const abx = bx - ax, abz = bz - az, abLen2 = abx * abx + abz * abz;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + isl.x, z = pos.getZ(i) + isl.z;
    const y = terrainHeight(x, z);
    pos.setY(i, y);
    const slope = Math.abs(terrainHeight(x + 1.6, z) - y) + Math.abs(terrainHeight(x, z + 1.6) - y);
    const t = clamp((y - 0.45) / 1.35, 0, 1);
    tmp.copy(sand).lerp(grass, t);
    if (t > 0.5) tmp.lerp(Math.sin(x * 0.23 + isl.seed) * Math.cos(z * 0.19) > 0 ? grassDry : grassDeep, 0.38);
    if (y > isl.h * 0.55) tmp.lerp(grassDry, 0.4);
    if (slope > 0.85 || y > isl.h * 0.88) tmp.lerp(rock, clamp((slope - 0.6), 0, 0.85));
    if (y < 0.15) tmp.lerp(under, clamp((0.15 - y) / 2, 0, 0.8));
    const tt = clamp(((x - ax) * abx + (z - az) * abz) / abLen2, 0, 1);
    const pd = Math.hypot(x - (ax + abx * tt), z - (az + abz * tt));
    if (pd < 2.3 && y > 0.2) tmp.lerp(path, 0.82 * (1 - pd / 2.3));
    const dv = Math.hypot(x - isl.village.x, z - isl.village.z);
    if (dv < 10 && y > 0.3) tmp.lerp(path, 0.22 * (1 - dv / 10));
    const vary = 0.84 + 0.3 * Math.abs(Math.sin(x * 12.9898 + z * 78.233) % 1) + 0.08 * Math.sin(x * 1.7) * Math.cos(z * 1.45);
    colors[i * 3] = tmp.r * vary; colors[i * 3 + 1] = tmp.g * vary; colors[i * 3 + 2] = tmp.b * vary;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  mesh.position.set(isl.x, 0, isl.z);
  mesh.receiveShadow = true;
  return mesh;
}

function buildHouse(rng, wallColor) {
  const g = new THREE.Group();
  const w = 4.6 + rng() * 1.6, d = 4 + rng() * 1.4, h = 2.7 + rng() * 0.7;
  g.add(box(w, h, d, M(wallColor, 0.95), 0, h / 2, 0));
  g.add(box(w + 0.25, 0.35, d + 0.25, MAT.stone, 0, 0.17, 0)); // fondasi batu
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, 1.9, 4),
    [MAT.roof, MAT.roofBlue, MAT.roofRed][Math.floor(rng() * 3)]);
  roof.position.y = h + 0.95; roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.hypot(w, d) * 1.35, 1, d / Math.hypot(w, d) * 1.35);
  roof.castShadow = true; g.add(roof);
  g.add(box(0.95, 1.9, 0.12, MAT.woodDark, 0, 0.95, d / 2 + 0.04));
  const awn = box(1.7, 0.09, 0.85, MAT.roofBlue, 0, 2.12, d / 2 + 0.42); awn.rotation.x = 0.32; g.add(awn);
  g.add(box(1.3, 0.16, 0.7, MAT.stone, 0, 0.08, d / 2 + 0.35)); // undakan pintu
  for (const sx of [-1, 1]) {
    const win = box(0.85, 0.85, 0.1, MAT.windowGlow, sx * w * 0.3, 1.65, d / 2 + 0.04);
    win.castShadow = false; g.add(win);
    g.add(box(1.0, 0.12, 0.16, MAT.woodDark, sx * w * 0.3, 2.14, d / 2 + 0.05));
    g.add(box(0.09, 0.85, 0.06, MAT.woodDark, sx * w * 0.3, 1.65, d / 2 + 0.1)); // kusen silang
    const side = box(0.1, 0.8, 0.8, MAT.windowGlow, sx * (w / 2 + 0.03), 1.65, 0);
    side.castShadow = false; g.add(side);
  }
  g.add(box(0.5, 1.1, 0.5, MAT.stone, w * 0.28, h + 1.2, -d * 0.2));
  const lamp = glowSprite(0xffc46b, 1.8); lamp.position.set(0.8, 2.1, d / 2 + 0.5); g.add(lamp);
  for(const sx of[-1,1]){g.add(box(.28,.95,.08,MAT.roofBlue,sx*w*.3-.62,1.65,d/2+.07));g.add(box(.28,.95,.08,MAT.roofBlue,sx*w*.3+.62,1.65,d/2+.07));g.add(box(1.05,.24,.3,MAT.wood,sx*w*.3,1.12,d/2+.18));for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(.11,7,6),M([0xe86a92,0xf2c14e,0xffffff,0xd94f4f][i],.8));f.position.set(sx*w*.3-.36+i*.24,1.32,d/2+.22);g.add(f)}}
  for(const px of[-w/2+.25,w/2-.25])g.add(cyl(.07,.09,2.1,MAT.woodDark,px,1.05,d/2+.72,6));
  const porch=box(w*.92,.1,1.15,awningMat(0xc94f3d),0,2.28,d/2+.48);porch.rotation.x=.24;g.add(porch);
  const smoke=glowSprite(0xffffff,1.5);smoke.material.opacity=.16;smoke.position.set(w*.28,h+2.05,-d*.2);g.add(smoke);
  return g;
}

const awningMats = {};
function awningMat(color) {
  if (!awningMats[color]) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const hex = '#' + color.toString(16).padStart(6, '0');
    g.fillStyle=hex;g.fillRect(0,0,128,128);g.fillStyle='#f3dfae';for(let i=0;i<4;i++)g.fillRect(i*32+11,0,10,128);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    awningMats[color] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
  }
  return awningMats[color];
}
function buildStall(awning) {
  const s = new THREE.Group();
  s.add(box(3.2, 1.0, 1.6, MAT.plank, 0, 0.5, 0));
  s.add(box(3.3, 0.12, 1.7, MAT.woodDark, 0, 1.04, 0));
  for (const [px, pz] of [[-1.5, -0.7], [1.5, -0.7], [-1.5, 0.7], [1.5, 0.7]])
    s.add(cyl(0.06, 0.06, 2.5, MAT.woodDark, px, 1.25, pz, 6));
  const top = box(3.9, 0.1, 2.4, awningMat(awning), 0, 2.55, 0); top.rotation.x = 0.18; s.add(top);
  for (let i = 0; i < 4; i++)
    s.add(box(0.58, 0.42, 0.58, M([0xe07b39, 0x7fb069, 0xd94f4f, 0xf2c14e][i], 0.8), -1.15 + i * 0.77, 1.32, 0.15));
  for (let i = 0; i < 3; i++) { // buah/ikan bulat di meja
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 9, 7),
      M([0xf28c28, 0xc94f3d, 0x8bc34a][i], 0.7));
    ball.position.set(-0.8 + i * 0.8, 1.68, 0.15); ball.castShadow = true; s.add(ball);
  }
  const lamp = glowSprite(0xffc46b, 1.5); lamp.position.set(1.5, 2.2, 0.8); s.add(lamp);
  for(let i=0;i<7;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),MAT.lampGlow);b.position.set(-1.65+i*.55,2.32-Math.sin(i/6*Math.PI)*.22,.98);s.add(b)}
  for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.3,.36,.34,9),MAT.wood);b.position.set(-1.35+i*.68,.18,1.08);b.castShadow=true;s.add(b);const f=new THREE.Mesh(new THREE.SphereGeometry(.24,8,6),M([0xf28c28,0x8bc34a,0xd94f4f,0xf2c14e,0x7fb069][i],.75));f.scale.y=.62;f.position.set(-1.35+i*.68,.42,1.08);s.add(f)}
  s.add(box(.8,.8,.8,MAT.plank,-1.95,.4,.45,.4));s.add(cyl(.34,.38,.8,MAT.woodDark,1.95,.4,.45,9));
  return s;
}

function buildLandmark(isl, rng, animated, colliders) {
  const g = new THREE.Group();
  const lx = isl.x + isl.nextDir.z * isl.r * 0.42, lz = isl.z - isl.nextDir.x * isl.r * 0.42; // sisi barat-laut
  const ly = terrainHeight(lx, lz);
  g.position.set(lx, ly, lz);
  g.rotation.y = Math.atan2(isl.dockDir.x, isl.dockDir.z);
  const stall = (x, z, ry, awning) => {
    const s = buildStall(awning); s.position.set(x, 0, z); s.rotation.y = ry;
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
  g.add(box(0.85, 0.85, 0.85, MAT.plank, -1.55, DECK_Y + 1.5, -4.4, -0.2));
  g.add(cyl(0.42, 0.42, 1.05, MAT.woodDark, -1.7, DECK_Y + 0.52, 5.5, 10));
  g.add(cyl(0.42, 0.42, 1.05, MAT.wood, -1.75, DECK_Y + 0.52, 4.4, 10));
  g.add(box(0.9, 0.9, 0.9, MAT.plank, -1.7, DECK_Y + 0.45, 6.9, -0.3)); // peti sisi jauh dermaga
  g.add(cyl(0.4, 0.4, 1.0, MAT.woodDark, -1.85, DECK_Y + 0.5, 7.4, 10)); // barrel
  g.add(box(0.8, 0.8, 0.8, MAT.wood, 1.75, DECK_Y + 0.4, -6.8, 0.5));
  g.add(cyl(0.38, 0.38, 0.95, MAT.red, 1.8, DECK_Y + 0.48, 7.6, 10));
  for (const bx of [-2.05, 2.05]) // tiang tambat ujung dermaga
    g.add(cyl(0.14, 0.18, 0.75, MAT.woodDark, bx, DECK_Y + 0.37, 8.1, 8));
  for (let i = 0; i < 6; i++) { // kepadatan dek: peti, tong, gulungan tali, keranjang
    const pz = -6.5 + i * 2.6, px = i % 2 ? 1.85 : -1.85;
    if (i % 3 === 0) g.add(box(0.85, 0.85, 0.85, MAT.plank, px, DECK_Y + 0.43, pz, i * 0.4));
    else if (i % 3 === 1) g.add(cyl(0.4, 0.44, 0.95, MAT.woodDark, px, DECK_Y + 0.48, pz, 10));
    else { const rope = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 7, 16), MAT.cream);
      rope.rotation.x = Math.PI / 2; rope.position.set(px, DECK_Y + 0.14, pz); g.add(rope); }
  }
  for (let i = 0; i < 7; i++) { // lampu gantung sepanjang dermaga
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), MAT.lampGlow);
    bulb.position.set(i % 2 ? 2.05 : -2.05, DECK_Y + 2.55 - Math.sin(i / 6 * Math.PI) * 0.35, -7.5 + i * 2.5);
    g.add(bulb);
  }
  const sign = new THREE.Group(); sign.position.set(-4.6, 0, -6.5); sign.rotation.y = 0.5;
  sign.add(cyl(0.11, 0.13, 3.4, MAT.woodDark, -1.55, 1.7, 0, 6), cyl(0.11, 0.13, 3.4, MAT.woodDark, 1.55, 1.7, 0, 6));
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.15, 0.14),
    new THREE.MeshStandardMaterial({ map: signTexture(isl.name, `Mercusuar ${index + 1} dari 9`), roughness: 0.9 }));
  board.position.y = 2.95; board.castShadow = true; sign.add(board);
  const signGlow = glowSprite(0xffc46b, 2.0); signGlow.position.set(0, 3.8, 0.6); sign.add(signGlow);
  g.add(sign);
  return g;
}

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

export function buildIslands(scene) {
  const pickups = [], colliders = [], seaRocks = [], lanterns = [];
  const animated = { windmill: null, bell: null, flames: [], buoys: [], routeMats: [] };
  const treeSpots = [], pineSpots = [], palmSpots = [], rockSpots = [], flowerSpots = [];
  const crateSpots = [], barrelSpots = [], bushSpots = [], flagSpots = [], fenceSpots = [];

  const islandGroups = [];
  ISLANDS.forEach((isl, index) => {
    const rng = seededRandom(isl.seed * 7919);
    const grp = new THREE.Group();
    scene.add(grp);
    islandGroups.push({ group: grp, x: isl.x, z: isl.z });
    scene.add(buildTerrain(isl));
    const foam = new THREE.Mesh(new THREE.TorusGeometry(isl.r * 1.03, 0.55, 6, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }));
    foam.rotation.x = Math.PI / 2; foam.position.set(isl.x, 0.09, isl.z); foam.scale.z = 0.4;
    scene.add(foam);
    const foam2 = new THREE.Mesh(new THREE.TorusGeometry(isl.r * 1.1, 0.4, 6, 48),
      new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.28, depthWrite: false }));
    foam2.rotation.x = Math.PI / 2; foam2.position.set(isl.x, 0.07, isl.z); foam2.scale.z = 0.4;
    scene.add(foam2);
    grp.add(buildDock(isl, index));
    grp.add(buildLandmark(isl, rng, animated, colliders));

    const wallColors = [0xd9b878, 0xdfa06f, 0x86b873, 0xe0c184, 0x8fb4cf, 0xdd8f7d];
    const nHouses = (index === 0 ? 11 : 6) + Math.floor(rng() * 3);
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
    const awnColors = [0xc94f3d, 0x1f7a7d, 0xe09f3e, 0x3a7ca5, 0xd94f7a];
    const perp = { x: -isl.nextDir.z, z: isl.nextDir.x }; // sisi tenggara setapak
    const stallDefs = index === 0
      ? [[0.14, 7.6], [0.3, 8.2], [0.46, 7.6], [0.22, -8.4], [0.55, -8.2], [0.38, 8.6], [0.64, -8.0], [0.18, -7.4], [0.52, 7.2], [0.72, -7.6]]
      : [[0.24, 7.6], [0.42, -8.2], [0.58, 7.8], [0.7, -7.8]];
    stallDefs.forEach(([t, side], si) => {
      const px = lerp(isl.dock.x, isl.light.x, t) + perp.x * side;
      const pz = lerp(isl.dock.z, isl.light.z, t) + perp.z * side;
      const py = terrainHeight(px, pz);
      if (py < 0.5) return;
      const stall = buildStall(awnColors[(index + si) % awnColors.length]);
      stall.position.set(px, py - 0.1, pz);
      stall.rotation.y = Math.atan2(-perp.x * Math.sign(side), -perp.z * Math.sign(side));
      grp.add(stall);
      colliders.push({ x: px, z: pz, r: 2.2 });
      crateSpots.push({ x: px + perp.x * 2.6, y: terrainHeight(px + perp.x * 2.6, pz + perp.z * 2.6), z: pz + perp.z * 2.6, s: 0.9, rot: rng() * 3 });
      barrelSpots.push({ x: px - perp.x * 2.4, y: terrainHeight(px - perp.x * 2.4, pz - perp.z * 2.4), z: pz - perp.z * 2.4, rot: rng() * 3 });
      bushSpots.push({ x: px + perp.x * 3.4, y: terrainHeight(px + perp.x * 3.4, pz + perp.z * 3.4), z: pz + perp.z * 3.4, s: 1.0, rot: rng() * 3 });
      bushSpots.push({ x: px - perp.x * 3.2, y: terrainHeight(px - perp.x * 3.2, pz - perp.z * 3.2), z: pz - perp.z * 3.2, s: 0.85, rot: rng() * 3 });
    });
    const lampPts = [];
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const px = lerp(isl.dock.x, isl.light.x, t) - isl.nextDir.z * 3.1;
      const pz = lerp(isl.dock.z, isl.light.z, t) + isl.nextDir.x * 3.1;
      lampPts.push({ x: px, y: terrainHeight(px, pz) + 2.75, z: pz });
    }
    for (let i = 0; i < lampPts.length - 1; i++) {
      const a = lampPts[i], b = lampPts[i + 1];
      for (let j = 1; j < 9; j++) {
        const t = j / 9;
        flagSpots.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * 0.85,
          z: lerp(a.z, b.z, t), rot: Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2,
          c: [0xc94f3d, 0xf2c14e, 0x1f7a7d, 0x3a7ca5, 0xd94f7a][(i * 9 + j) % 5] });
      }
    }
    for (let i = 0; i < (index === 0 ? 58 : 30); i++) {
      const a = rng() * 6.3, d = 4 + rng() * 11;
      const x = isl.village.x + Math.cos(a) * d, z = isl.village.z + Math.sin(a) * d;
      const y = terrainHeight(x, z);
      if (y < 0.7) continue;
      if (i % 3 === 0) crateSpots.push({ x, y, z, s: 0.75 + rng() * 0.5, rot: rng() * 3 });
      else if (i % 3 === 1) barrelSpots.push({ x, y, z, rot: rng() * 3 });
      else bushSpots.push({ x, y, z, s: 0.7 + rng() * 0.8, rot: rng() * 3 });
    }
    for (let i = 0; i <= 7; i++) { // pagar kayu sisi barat-laut setapak
      const t = 0.1 + i * 0.1;
      const px = lerp(isl.dock.x, isl.light.x, t) - perp.x * 3.4;
      const pz = lerp(isl.dock.z, isl.light.z, t) - perp.z * 3.4;
      fenceSpots.push({ x: px, y: terrainHeight(px, pz), z: pz });
    }
    if (index === 0) { // gerbang nama TANJUNG EMAS di atas setapak pasar
      const gx = lerp(isl.dock.x, isl.light.x, 0.2), gz = lerp(isl.dock.z, isl.light.z, 0.2);
      const gy = terrainHeight(gx, gz);
      const arch = new THREE.Group(); arch.position.set(gx, gy, gz);
      arch.rotation.y = Math.atan2(-isl.nextDir.x, -isl.nextDir.z); // papan menghadap dermaga/laut
      for (const sx of [-1, 1]) {
        arch.add(cyl(0.16, 0.2, 7.2, MAT.woodDark, sx * 3.6, 2.8, 0, 8));
        const gl = glowSprite(0xffc46b, 2.2); gl.position.set(sx * 3.6, 5.9, 0.4); arch.add(gl);
        colliders.push({ x: gx + perp.x * sx * 3.6, z: gz + perp.z * sx * 3.6, r: 0.5 });
      }
      const board = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.9, 0.18),
        new THREE.MeshStandardMaterial({ map: signTexture('Tanjung Emas', 'Pasar dermaga • 1 dari 9'), roughness: 0.9 }));
      board.position.y = 5.1; board.castShadow = true; arch.add(board);
      grp.add(arch);
    }
    for (let i = 0; i < 245; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * isl.r * 1.02;
      const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
      const y = terrainHeight(x, z);
      const pathD = Math.abs((x - isl.dock.x) * isl.nextDir.z - (z - isl.dock.z) * isl.nextDir.x);
      const seSide = (x - isl.x) * isl.dockDir.z - (z - isl.z) * isl.dockDir.x; // + = lereng tenggara
      if (y < 0.9 || Math.hypot(x - isl.dock.x, z - isl.dock.z) < 18 || Math.hypot(x - isl.light.x, z - isl.light.z) < 10 ||
          Math.hypot(x - isl.village.x, z - isl.village.z) < 11 || pathD < 4.2 ||
          (index === 0 && seSide > 15)) continue; // pulau awal: lereng tenggara terbuka ke laut + rantai pulau
      const s = 0.7 + rng() * 0.55;
      if (y < 2.1 && rng() > 0.35) palmSpots.push({ x, y, z, s, rot: rng() * 6.3 });
      else if (y > isl.h * 0.36) pineSpots.push({ x, y, z, s, rot: rng() * 6.3 });
      else treeSpots.push({ x, y, z, s, rot: rng() * 6.3 });
      colliders.push({ x, z, r: 0.55 });
    }
    for (let i = 0; i < 56; i++) {
      const a = rng() * Math.PI * 2, d = isl.r * (0.92 + rng() * 0.45);
      const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
      const y = terrainHeight(x, z);
      const s = 0.7 + rng() * 2.1;
      rockSpots.push({ x, y: Math.max(y, -0.8), z, s, rot: rng() * 6.3 });
      const dockEndDist = Math.hypot(x - (isl.dock.x + isl.dockDir.x * 9.5),
        z - (isl.dock.z + isl.dockDir.z * 9.5));
      if (y < 0.4 && s > 1.5 && dockEndDist > 19) seaRocks.push({ x, z, r: s * 1.15 });
    }
    for (let i = 0; i < 280; i++) {
      const a = rng() * Math.PI * 2, d = 3 + rng() * 13;
      const x = isl.village.x + Math.cos(a) * d, z = isl.village.z + Math.sin(a) * d;
      const y = terrainHeight(x, z);
      if (y > 0.8) flowerSpots.push({ x, y, z, c: [0xe86a92, 0xf2c14e, 0xffffff, 0xc77fb8][i % 4] });
    }
    for (let i = 0; i < 16; i++) {
      const t = 0.04 + i * 0.058, side = i % 2 ? 4.6 : -4.6;
      const px = lerp(isl.dock.x, isl.light.x, t) + perp.x * side;
      const pz = lerp(isl.dock.z, isl.light.z, t) + perp.z * side;
      const py = terrainHeight(px, pz); if (py < 0.4) continue;
      if (i % 3 === 0) crateSpots.push({ x: px, y: py, z: pz, s: 0.85, rot: rng() * 3 });
      else if (i % 3 === 1) barrelSpots.push({ x: px, y: py, z: pz, rot: rng() * 3 });
      else bushSpots.push({ x: px, y: py, z: pz, s: 1.05, rot: rng() * 3 });
      flowerSpots.push({ x: px + 1.2, y: py, z: pz + 0.8, c: [0xe86a92, 0xf2c14e, 0xffffff][i % 3] });
    }
    for (let j = 1; j < 12; j++) { // bunting melintang di atas setapak dekat dermaga
      const t = 0.16, s = -4.5 + j * 0.75;
      flagSpots.push({ x: lerp(isl.dock.x, isl.light.x, t) + perp.x * s,
        y: terrainHeight(isl.dock.x, isl.dock.z) + 4.6 - Math.sin(j / 12 * Math.PI) * 0.7,
        z: lerp(isl.dock.z, isl.light.z, t) + perp.z * s,
        rot: Math.atan2(perp.x, perp.z) + Math.PI / 2,
        c: [0xc94f3d, 0xf2c14e, 0x1f7a7d, 0x3a7ca5][j % 4] });
    }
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
    if (index < 8) {
      const next = ISLANDS[index + 1];
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        const bx = lerp(isl.x, next.x, t) + (i % 2 ? 5 : -5) * isl.nextDir.z;
        const bz = lerp(isl.z, next.z, t) - (i % 2 ? 5 : -5) * isl.nextDir.x;
        const buoy = new THREE.Group(); buoy.position.set(bx, 0, bz); buoy.scale.setScalar(1.35);
        buoy.add(cyl(0.75, 1.05, 1.15, MAT.red, 0, 0.35, 0, 12));
        buoy.add(cyl(0.78, 0.78, 0.38, MAT.white, 0, 0.82, 0, 12));
        buoy.add(cyl(0.09, 0.11, 1.5, MAT.woodDark, 0, 1.55, 0, 7));
        const cage = cyl(0.52, 0.58, 1.05, MAT.lampGlow, 0, 2.55, 0, 8); buoy.add(cage);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.55, 8), MAT.woodDark);
        cap.position.y = 3.32; cap.castShadow = true; buoy.add(cap);
        for (let k = 0; k < 4; k++) { const bar = box(0.09, 1.12, 0.09, MAT.woodDark,
          Math.sin(k * 1.57) * 0.56, 2.55, Math.cos(k * 1.57) * 0.56); buoy.add(bar); }
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.13, 6, 28),
          new THREE.MeshBasicMaterial({ color: 0xffcf6b, transparent: true, opacity: 0.85, depthWrite: false }));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.18; buoy.add(ring);
        const gl = glowSprite(0xffb52e, 5.2); gl.position.y = 2.55; buoy.add(gl);
        grp.add(buoy);
        animated.buoys.push({ mesh: buoy, phase: rng() * 6.3 });
        lanterns.push({ mesh: buoy, x: bx, z: bz, taken: false, sea: true });
      }
    }
  });

  [0, 4, 8].forEach((idx) => {
    const isl = ISLANDS[idx], side = { x: -isl.nextDir.z, z: isl.nextDir.x };
    const x = isl.dock.x + isl.nextDir.x * 4 + side.x * 8.5;
    const z = isl.dock.z + isl.nextDir.z * 4 + side.z * 8.5;
    const y = Math.max(groundHeight(x, z), 0.4);
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(1.55);
    g.add(cyl(0.1, 0.14, 2.5, MAT.woodDark, 0, 1.25, 0, 7));
    g.add(cyl(0.5, 0.56, 1.0, MAT.lampGlow, 0, 2.85, 0, 8));
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.52, 8), MAT.red);
    cap.position.y = 3.6; cap.castShadow = true; g.add(cap);
    const gl = glowSprite(0xffb52e, 4.6); gl.position.y = 2.85; g.add(gl);
    scene.add(g);
    lanterns.push({ mesh: g, x, z, taken: false, sea: false });
  });

  const dummy = new THREE.Object3D();
  const inst = (geo, mat, spots, place) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(spots.length, 1));
    spots.forEach((s, i) => { place(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.count = spots.length; m.castShadow = true; m.receiveShadow = true;
    m.instanceMatrix.needsUpdate = true;
    m.frustumCulled = false; // instance menyebar se-peta; bounding sphere geometri saja tidak cukup
    scene.add(m); return m;
  };
  const leafColored = MAT.leaf.clone();
  inst(new THREE.CylinderGeometry(0.16, 0.3, 2.6, 7), MAT.trunk, treeSpots, (s) => {
    dummy.position.set(s.x, s.y + 1.3 * s.s, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(s.s);
  });
  const canopy = inst(new THREE.IcosahedronGeometry(1.95, 1), leafColored, treeSpots, (s) => {
    dummy.position.set(s.x, s.y + 3.8 * s.s, s.z); dummy.rotation.set(0, s.rot, 0);
    dummy.scale.set(s.s, s.s * 0.82, s.s);
  });
  inst(new THREE.IcosahedronGeometry(1.35, 1), MAT.leafLight, treeSpots, (s) => {
    dummy.position.set(s.x + Math.cos(s.rot) * 0.95 * s.s, s.y + 4.7 * s.s,
      s.z + Math.sin(s.rot) * 0.95 * s.s);
    dummy.rotation.set(0, s.rot * 2, 0); dummy.scale.set(s.s, s.s * 0.85, s.s);
  });
  inst(new THREE.IcosahedronGeometry(0.95, 1), MAT.leaf, treeSpots, (s) => {
    dummy.position.set(s.x - Math.cos(s.rot) * 0.8 * s.s, s.y + 5.3 * s.s,
      s.z - Math.sin(s.rot) * 0.8 * s.s);
    dummy.rotation.set(0, s.rot * 3, 0); dummy.scale.setScalar(s.s);
  });
  treeSpots.forEach((s, i) => canopy.setColorAt(i,
    new THREE.Color().setHSL(0.3 + (i % 7) * 0.014, 0.62, 0.155 + (i % 5) * 0.024)));
  if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
  inst(new THREE.CylinderGeometry(0.14, 0.26, 2.2, 7), MAT.trunk, pineSpots, (s) => {
    dummy.position.set(s.x, s.y + 1.1 * s.s, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(s.s);
  });
  inst(new THREE.IcosahedronGeometry(1.8, 1), MAT.pine, pineSpots, (s) => {
    dummy.position.set(s.x, s.y + 3.7 * s.s, s.z); dummy.rotation.set(0, s.rot, 0);
    dummy.scale.set(s.s, s.s * 1.45, s.s);
  });
  inst(new THREE.IcosahedronGeometry(1.15, 1), MAT.leafLight, pineSpots, (s) => {
    dummy.position.set(s.x, s.y + 5.7 * s.s, s.z); dummy.rotation.set(0, s.rot * 2, 0);
    dummy.scale.set(s.s, s.s * 1.35, s.s);
  });
  inst(new THREE.CylinderGeometry(0.13, 0.24, 4.6, 7), M(0x9a7a52, 1), palmSpots, (s) => {
    dummy.position.set(s.x, s.y + 2.3 * s.s, s.z); dummy.rotation.set(0.13, s.rot, 0.08); dummy.scale.setScalar(s.s);
  });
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
  const flowers = inst(new THREE.SphereGeometry(0.2, 6, 5), M(0xffffff, 0.8), flowerSpots, (s) => {
    dummy.position.set(s.x, s.y + 0.34, s.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
  });
  flowerSpots.forEach((s, i) => flowers.setColorAt(i, new THREE.Color(s.c)));
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  inst(new THREE.BoxGeometry(1, 1, 1), MAT.wood, crateSpots, (s) => {
    dummy.position.set(s.x, s.y + s.s * 0.5, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(s.s);
  });
  inst(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 10), MAT.woodDark, barrelSpots, (s) => {
    dummy.position.set(s.x, s.y + 0.52, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(1);
  });
  const bushes = inst(new THREE.IcosahedronGeometry(0.85, 1), leafColored, bushSpots, (s) => {
    dummy.position.set(s.x, s.y + 0.55 * s.s, s.z); dummy.rotation.set(0, s.rot, 0);
    dummy.scale.set(s.s, s.s * 0.72, s.s);
  });
  bushSpots.forEach((s, i) => bushes.setColorAt(i,
    new THREE.Color().setHSL(0.31 + (i % 5) * 0.02, 0.62, 0.22 + (i % 4) * 0.03)));
  if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute(
    [-0.42, 0, 0, 0.42, 0, 0, 0, -0.72, 0], 3));
  flagGeo.computeVertexNormals();
  const flags = inst(flagGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
    flagSpots, (s) => {
      dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(1);
    });
  flags.castShadow = false;
  flagSpots.forEach((s, i) => flags.setColorAt(i, new THREE.Color(s.c)));
  if (flags.instanceColor) flags.instanceColor.needsUpdate = true;
  inst(new THREE.CylinderGeometry(0.07, 0.09, 1.05, 6), MAT.woodDark, fenceSpots, (s) => {
    dummy.position.set(s.x, s.y + 0.52, s.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
  });

  const routePts = [];
  ISLANDS.forEach((isl, i) => {
    routePts.push({ x: isl.dock.x + isl.dockDir.x * 9.5, z: isl.dock.z + isl.dockDir.z * 9.5 });
    if (i < 8) routePts.push({ x: isl.x - isl.nextDir.z * (isl.r + 24),
      z: isl.z + isl.nextDir.x * (isl.r + 24) });
  });
  const chevSpots = [];
  for (let i = 0; i < routePts.length - 1; i++) {
    const a = routePts[i], b = routePts[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(len / 7.5);
    for (let j = 1; j < n; j++) { // lewati chevron pertama: tak jadi blob raksasa di foreground dermaga
      const t = (j + 0.5) / n;
      chevSpots.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t),
        rot: Math.atan2(b.x - a.x, b.z - a.z) });
    }
  }
  const ribbonMat = new THREE.MeshBasicMaterial({ color: 0xa84e00, transparent: true,
    opacity: 0.3, depthWrite: false }); // pita ramping, lentera jadi penanda utama
  const ribbon = inst(new THREE.BoxGeometry(2.55, 0.1, 7.6), ribbonMat, chevSpots, (s) => {
    dummy.position.set(s.x, 0.16, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(1);
  });
  ribbon.castShadow = false; ribbon.receiveShadow = false;
  const underGeo = new THREE.ConeGeometry(1.3, 3.4, 4);
  underGeo.rotateX(Math.PI / 2); underGeo.scale(1, 0.16, 1);
  const underlay = inst(underGeo, new THREE.MeshBasicMaterial({ color: 0x6e3400,
    transparent: true, opacity: 0.45, depthWrite: false }), chevSpots, (s) => {
    dummy.position.set(s.x, 0.2, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(1);
  });
  underlay.castShadow = false; underlay.receiveShadow = false;
  const chevGeo = new THREE.ConeGeometry(1.05, 2.9, 4);
  chevGeo.rotateX(Math.PI / 2); chevGeo.scale(1, 0.16, 1); // segitiga pipih menunjuk arah rute (+Z)
  const chevMat = new THREE.MeshBasicMaterial({ color: 0xff9f1c, transparent: true, opacity: 0.92 });
  const chevrons = inst(chevGeo, chevMat, chevSpots, (s) => {
    dummy.position.set(s.x, 0.3, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(1);
  });
  chevrons.castShadow = false; chevrons.receiveShadow = false;
  animated.routeMats = [ribbonMat, chevMat];

  return { pickups, colliders, seaRocks, animated, islandGroups, lanterns };
}
