// boat.js — perahu layar penjaga: lambung loft, tiang, layar utama + jib, wake buih.
import { MAT, glowSprite } from './islands.js';
import { clamp } from './quests.js';

const M = (color, rough = 0.85, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.03, ...extra });

function hullGeometry() {
  const sections = [ // [z, lebar, kedalaman, tinggi dek]
    [-3.4, 0.95, 0.55, 0.95], [-2.4, 1.25, 0.85, 0.9], [-0.8, 1.4, 1.0, 0.88],
    [0.9, 1.32, 0.95, 0.92], [2.4, 0.95, 0.7, 1.05], [3.6, 0.12, 0.15, 1.3],
  ];
  const ringPts = 9, posArr = [], idx = [];
  sections.forEach(([z, w, depth, deck]) => {
    for (let i = 0; i < ringPts; i++) {
      const t = i / (ringPts - 1);            // 0 kiri dek -> 0.5 keel -> 1 kanan dek
      const ang = Math.PI * t;
      const x = -Math.cos(ang) * w;
      const y = deck - Math.sin(ang) * (deck + depth);
      posArr.push(x, y, z);
    }
  });
  for (let s = 0; s < sections.length - 1; s++)
    for (let i = 0; i < ringPts - 1; i++) {
      const a = s * ringPts + i, b = a + ringPts;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
function sailTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f6e6c0'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#c0392b'; g.fillRect(0, 192, 256, 40);
  g.fillStyle = '#f2a81e'; g.fillRect(0, 164, 256, 20);
  g.fillStyle = '#1f7a7d'; g.fillRect(0, 148, 256, 10);
  g.strokeStyle = 'rgba(150,120,80,.45)'; g.lineWidth = 2;
  for (let y = 32; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.fillStyle = '#c0392b'; g.fillRect(100, 62, 56, 30); g.fillRect(100, 122, 56, 30);
  g.fillStyle = '#fff8ea'; g.fillRect(100, 92, 56, 30);
  g.fillStyle = '#26303e'; g.beginPath(); g.moveTo(90, 62); g.lineTo(128, 30); g.lineTo(166, 62); g.fill();
  g.fillStyle = '#ffb52e'; g.beginPath(); g.arc(128, 50, 11, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,165,40,.85)'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(139, 50); g.lineTo(205, 26); g.stroke();
  g.beginPath(); g.moveTo(117, 50); g.lineTo(51, 26); g.stroke();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return t;
}
function triangleSail(w, h, mat) {
  const geo = new THREE.BufferGeometry();
  const seg = 8, posArr = [], uvArr = [], idx = [];
  for (let iy = 0; iy <= seg; iy++)
    for (let ix = 0; ix <= seg; ix++) {
      const u = ix / seg, v = iy / seg;
      const x = u * w * (1 - v * 0.92);
      const y = v * h;
      const belly = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.55;
      posArr.push(x, y, belly);
      uvArr.push(u, v);
    }
  for (let iy = 0; iy < seg; iy++)
    for (let ix = 0; ix < seg; ix++) {
      const a = iy * (seg + 1) + ix, b = a + seg + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

export function buildBoat(scene) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(hullGeometry(), M(0x8a4f2a, 0.8));
  hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
  const stripe = new THREE.Mesh(hullGeometry(), M(0xc0392b, 0.8));
  stripe.scale.set(1.015, 0.32, 1.005); stripe.position.y = 0.62; g.add(stripe);
  const stripe2 = new THREE.Mesh(hullGeometry(), M(0x1f7a7d, 0.8));
  stripe2.scale.set(1.018, 0.14, 1.006); stripe2.position.y = 0.86; g.add(stripe2);
  const gunwale=new THREE.Mesh(new THREE.TorusGeometry(1.28,.09,7,28),MAT.woodDark);gunwale.rotation.x=Math.PI/2;gunwale.scale.set(1,2.55,1);gunwale.position.set(0,1.02,-.1);g.add(gunwale);
  const foam=new THREE.Mesh(new THREE.TorusGeometry(1.55,.16,6,30),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.16,depthWrite:false}));foam.rotation.x=Math.PI/2;foam.scale.set(1,2.45,1);foam.position.y=-.48;g.add(foam);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 6.4), MAT.plank);
  deck.position.set(0, 0.86, -0.2); deck.castShadow = true; deck.receiveShadow = true; g.add(deck);
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.4, 6), MAT.woodDark);
    rail.position.set(sx * 1.12, 1.35, 0.9); rail.rotation.x = Math.PI / 2; rail.rotation.y = sx * 0.1;
    g.add(rail);
    for (let i = 0; i < 4; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 6), MAT.woodDark);
      post.position.set(sx * (1.18 - i * 0.09), 1.12, -0.6 + i * 1.05); g.add(post);
    }
  }
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.85, 1.9), MAT.cream);
  cabin.position.set(0, 1.32, -1.7); cabin.castShadow = true; g.add(cabin);
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 2.15), MAT.roof);
  cabinRoof.position.set(0, 1.82, -1.7); cabinRoof.castShadow = true; g.add(cabinRoof);
  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.6), MAT.windowGlow);
    win.position.set(sx * 0.87, 1.4, -1.7); g.add(win);
  }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), MAT.wood);
  crate.position.set(-0.65, 1.32, 1.9); crate.rotation.y = 0.4; crate.castShadow = true; g.add(crate);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.85, 10), MAT.woodDark);
  barrel.position.set(0.7, 1.35, 2.0); barrel.castShadow = true; g.add(barrel);
  for(const [x,z,c] of [[-.72,.75,0xe07b39],[.72,.65,0x7fb069],[-.62,-.15,0xf2c14e]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.3,.36,.5,9),MAT.wood);b.position.set(x,1.17,z);b.castShadow=true;g.add(b);const f=new THREE.Mesh(new THREE.SphereGeometry(.25,9,7),M(c,.75));f.scale.y=.6;f.position.set(x,1.46,z);g.add(f)}
  for(const sx of[-1,1]){const lamp=new THREE.Mesh(new THREE.SphereGeometry(.15,9,7),MAT.lampGlow);lamp.position.set(sx*1.05,1.65,2.65);g.add(lamp);const gl=glowSprite(0xffc46b,1.7);gl.position.copy(lamp.position);g.add(gl)}
  const net=new THREE.Mesh(new THREE.TorusGeometry(.55,.16,7,16),M(0x6b7f5e,1));net.rotation.x=Math.PI/2;net.position.set(.62,1.02,-.55);g.add(net);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 18), MAT.woodDark);
  wheel.position.set(0, 1.55, -2.95); wheel.castShadow = true; g.add(wheel);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6), MAT.woodDark);
    spoke.position.copy(wheel.position); spoke.rotation.z = i * Math.PI / 4; g.add(spoke);
  }
  const sternLamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), MAT.lampGlow);
  sternLamp.position.set(0, 2.15, -3.35); g.add(sternLamp);
  const sternGlow = glowSprite(0xffc46b, 2.6); sternGlow.position.copy(sternLamp.position); g.add(sternGlow);
  const sternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.3, 6), MAT.woodDark);
  sternPost.position.set(0, 1.5, -3.35); g.add(sternPost);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 8.6, 9), MAT.woodDark);
  mast.position.set(0, 5.1, 0.55); mast.castShadow = true; g.add(mast);
  const crow = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.5, 9), MAT.wood);
  crow.position.set(0, 7.6, 0.55); g.add(crow);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.55, 6, 1),
    M(0xc0392b, 0.9, { side: THREE.DoubleSide }));
  flag.position.set(0.78, 9.25, 0.55); g.add(flag);

  const sailMat = new THREE.MeshStandardMaterial({ map: sailTexture(), side: THREE.DoubleSide, roughness: 0.9 });
  const boomGroup = new THREE.Group();
  boomGroup.position.set(0, 1.75, 0.55);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 7), MAT.woodDark);
  boom.rotation.x = Math.PI / 2; boom.position.z = -2.3; boomGroup.add(boom);
  const mainSail = triangleSail(4.35, 6.7, sailMat);
  mainSail.rotation.y = Math.PI / 2; // bidang layar sepanjang sumbu perahu
  mainSail.position.set(0, 0.08, 0);
  boomGroup.add(mainSail);
  g.add(boomGroup);
  const jib = triangleSail(3.1, 5.6, new THREE.MeshStandardMaterial({
    color: 0xf7ecd2, side: THREE.DoubleSide, roughness: 0.9 }));
  jib.rotation.y = -Math.PI / 2;
  jib.position.set(0, 1.7, 0.62);
  g.add(jib);
  const ropeMat = new THREE.LineBasicMaterial({ color: 0x4a3a28, transparent: true, opacity: 0.8 });
  const rope = (a, b) => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
    g.add(new THREE.Line(geo, ropeMat));
  };
  rope([0, 9.3, 0.55], [0, 1.5, 3.55]);
  rope([0, 9.3, 0.55], [0, 1.6, -3.3]);
  rope([0, 8.6, 0.55], [1.25, 1.1, 0.2]);
  rope([0, 8.6, 0.55], [-1.25, 1.1, 0.2]);
  const buntColors = [0xc94f3d, 0xf2c14e, 0x1f7a7d, 0x3a7ca5];
  for (const [ey, ez] of [[1.5, 3.55], [1.6, -3.3]]) {
    for (let i = 1; i < 7; i++) {
      const t = i / 7;
      const tri = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 3),
        M(buntColors[i % 4], 0.9, { side: THREE.DoubleSide }));
      tri.position.set(0, 9.3 + (ey - 9.3) * t - 0.18, 0.55 + (ez - 0.55) * t);
      tri.rotation.x = Math.PI; tri.scale.z = 0.25;
      g.add(tri);
    }
  }

  scene.add(g);

  const wakePool = [];
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.06;
    scene.add(m);
    wakePool.push({ mesh: m, age: 99 });
  }
  const bowFoam = [];
  for (const sx of [-1, 1]) {
    const gl = glowSprite(0xffffff, 2.2);
    scene.add(gl); bowFoam.push({ mesh: gl, side: sx });
  }
  return { group: g, boomGroup, mainSail, jib, flag, wheel, wakePool, bowFoam, wakeTimer: 0 };
}

export function updateBoatVisual(boat, state, dt, time) {
  const relWind = state.windAngle - state.heading;
  const boomTarget = clamp(Math.sin(relWind) * 0.85, -0.95, 0.95) * (state.speed > 0.4 ? 1 : 0.35);
  boat.boomGroup.rotation.y += (boomTarget - boat.boomGroup.rotation.y) * Math.min(1, dt * 2.2);
  boat.wheel.rotation.z = -state.rudder * 2.4;
  const fp = boat.flag.geometry.attributes.position;
  for (let i = 0; i < fp.count; i++)
    fp.setZ(i, Math.sin(time * 9 + fp.getX(i) * 4) * 0.09 * (fp.getX(i) + 0.6));
  fp.needsUpdate = true;

  boat.wakeTimer -= dt;
  if (Math.abs(state.speed) > 1.6 && boat.wakeTimer <= 0) {
    boat.wakeTimer = 0.14;
    const slot = boat.wakePool.find((w) => w.age > 3.2) || boat.wakePool[0];
    slot.age = 0;
    const back = 3.6;
    slot.mesh.position.set(
      boat.group.position.x - Math.sin(state.heading) * back, 0.06,
      boat.group.position.z - Math.cos(state.heading) * back);
    slot.mesh.rotation.z = -state.heading;
    slot.mesh.scale.set(0.7, 0.7, 1);
  }
  for (const w of boat.wakePool) {
    if (w.age > 3.2) { w.mesh.material.opacity = 0; continue; }
    w.age += dt;
    const t = w.age / 3.2;
    w.mesh.material.opacity = 0.55 * (1 - t) * clamp(Math.abs(state.speed) / 6, 0, 1);
    const s = 0.7 + t * 2.4;
    w.mesh.scale.set(s, s, 1);
  }
  for (const f of boat.bowFoam) {
    const fx = boat.group.position.x + Math.sin(state.heading) * 3.3 +
      Math.cos(state.heading) * f.side * 0.85;
    const fz = boat.group.position.z + Math.cos(state.heading) * 3.3 -
      Math.sin(state.heading) * f.side * 0.85;
    f.mesh.position.set(fx, 0.35, fz);
    const sc = 1.2 + clamp(Math.abs(state.speed) / 7, 0, 1) * 2.2 + Math.sin(time * 6 + f.side) * 0.3;
    f.mesh.scale.set(sc, sc * 0.5, 1);
    f.mesh.material.opacity = clamp(Math.abs(state.speed) / 8, 0, 0.75);
  }
}
