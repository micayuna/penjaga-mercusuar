// lighthouses.js — 9 mercusuar: badan belang merah-putih, tangga spiral bisa dipanjat,
// galeri, ruang lampu kaca, beam volumetrik dua arah, penanda emas arah beam.
import { ISLANDS, MAT, glowSprite, terrainHeight } from './islands.js';
import { clamp, lerp } from './quests.js';

export const TOWER_H = 17;
const RAMP_TURNS = 2.25;

function towerTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const bands = ['#c0392b', '#fff8ea', '#c0392b', '#fff8ea', '#c0392b', '#fff8ea'];
  bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 86, 256, 86); });
  g.fillStyle = 'rgba(90,60,40,.18)';
  for (let i = 0; i < 260; i++) g.fillRect(Math.random() * 256, Math.random() * 512, 3, 9);
  g.strokeStyle='rgba(70,45,35,.28)';g.lineWidth=2;
  for(let y=0;y<=512;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke();for(let x=(y/32%2)*32;x<256;x+=64){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+32);g.stroke()}}
  g.fillStyle='rgba(255,255,255,.16)';for(let i=0;i<180;i++)g.fillRect(Math.random()*256,Math.random()*512,8,2);
  for (const y of [118, 290, 462]) for (const x of [52, 180]) {
    g.fillStyle = '#3a3f4a'; g.fillRect(x - 13, y - 20, 26, 40);
    g.fillStyle = '#ffc46b'; g.fillRect(x - 9, y - 16, 18, 32);
    g.fillStyle = '#3a3f4a'; g.fillRect(x - 2, y - 16, 4, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
function beamTexture() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,226,160,1)');
  grad.addColorStop(0.3, 'rgba(255,176,74,0.78)');
  grad.addColorStop(0.75, 'rgba(255,150,50,0.32)');
  grad.addColorStop(1, 'rgba(255,150,50,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 16, 256);
  return new THREE.CanvasTexture(c);
}
export function textSprite(text, scale = 1) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 112;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(24,32,52,.78)';
  g.beginPath(); g.roundRect(6, 14, 500, 84, 20); g.fill();
  g.strokeStyle = '#ffd98f'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#ffe9bd'; g.textAlign = 'center';
  g.font = 'bold 44px Georgia'; g.fillText(text, 256, 72);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  sp.scale.set(17 * scale, 3.7 * scale, 1);
  return sp;
}

export function buildLighthouses(scene) {
  const towers = [];
  const tex = towerTexture(), beamTex = beamTexture();
  const stepSpots = [], postSpots = [];

  ISLANDS.forEach((isl, index) => {
    const baseY = terrainHeight(isl.light.x, isl.light.z);
    const g = new THREE.Group();
    g.position.set(isl.light.x, baseY, isl.light.z);
    const found = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.9, 1.6, 14), MAT.stone);
    found.position.y = 0.5; found.castShadow = true; found.receiveShadow = true; g.add(found);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.75, TOWER_H, 20),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 }));
    body.position.y = TOWER_H / 2 + 0.8;
    body.castShadow = true; body.receiveShadow = true; g.add(body);
    for(let i=1;i<6;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(2.75-i*.13,.09,7,28),MAT.stone);ring.rotation.x=Math.PI/2;ring.position.y=.8+i*TOWER_H/6;ring.castShadow=true;g.add(ring)}
    const plinth=new THREE.Mesh(new THREE.CylinderGeometry(3.25,3.75,.65,18),MAT.stone);plinth.position.y=1.28;plinth.castShadow=true;plinth.receiveShadow=true;g.add(plinth);
    const doorAng = Math.atan2(isl.dockDir.x, isl.dockDir.z);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.3, 0.18), MAT.woodDark);
    door.position.set(Math.sin(doorAng) * 2.72, 1.95, Math.cos(doorAng) * 2.72);
    door.rotation.y = doorAng; g.add(door);
    const frame=new THREE.Mesh(new THREE.BoxGeometry(1.45,2.6,.12),MAT.stone);frame.position.set(Math.sin(doorAng)*2.66,1.95,Math.cos(doorAng)*2.66);frame.rotation.y=doorAng;g.add(frame);door.position.multiplyScalar(1.025);
    const step=new THREE.Mesh(new THREE.BoxGeometry(1.7,.28,.9),MAT.stone);step.position.set(Math.sin(doorAng)*3.25,.72,Math.cos(doorAng)*3.25);step.rotation.y=doorAng;g.add(step);
    const doorLamp = glowSprite(0xffc46b, 2.6);
    doorLamp.position.set(Math.sin(doorAng) * 3.1, 3.5, Math.cos(doorAng) * 3.1); g.add(doorLamp);
    const galleryY = TOWER_H + 0.8;
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 2.6, 0.55, 20), MAT.stone);
    gallery.position.y = galleryY; gallery.castShadow = true; gallery.receiveShadow = true; g.add(gallery);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.05, 6, 36),
      new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.5, metalness: 0.6 }));
    rail.rotation.x = Math.PI / 2; rail.position.y = galleryY + 1.05; g.add(rail);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 5), rail.material);
      post.position.set(Math.sin(a) * 3.2, galleryY + 0.55, Math.cos(a) * 3.2); g.add(post);
    }
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe2a0, roughness: 0.25,
      emissive: 0xffb52e, emissiveIntensity: 0.25, transparent: true, opacity: 0.94 });
    const lampRoom = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 2.1, 12), lampMat);
    lampRoom.position.y = galleryY + 1.35; g.add(lampRoom);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), rail.material);
      mullion.position.set(Math.sin(a) * 1.36, galleryY + 1.35, Math.cos(a) * 1.36); g.add(mullion);
    }
    const lampCore = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff3cf }));
    lampCore.position.y = galleryY + 1.35; lampCore.visible = false; g.add(lampCore);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.95, 1.7, 14), MAT.red);
    roof.position.y = galleryY + 3.25; roof.castShadow = true; g.add(roof);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.3, metalness: 0.8 }));
    finial.position.y = galleryY + 4.25; g.add(finial);
    const glow = glowSprite(0xffd98f, 7);
    glow.position.y = galleryY + 1.35; glow.material.opacity = 0.25; g.add(glow);

    const beamGroup = new THREE.Group();
    beamGroup.position.y = galleryY + 1.35;
    const coneMat = new THREE.MeshBasicMaterial({ map: beamTex, color: 0xff8c1a, transparent: true,
      opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const coreMat = new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffe2a0, transparent: true,
      opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false,
      blending: THREE.AdditiveBlending });
    const coneGeo = new THREE.ConeGeometry(16, 178, 20, 1, true);
    coneGeo.translate(0, -89, 0); coneGeo.rotateX(-Math.PI / 2);
    const coreGeo = new THREE.ConeGeometry(5.5, 178, 14, 1, true);
    coreGeo.translate(0, -89, 0); coreGeo.rotateX(-Math.PI / 2);
    const coneMatB = coneMat.clone(), coreMatB = coreMat.clone();
    const coneA = new THREE.Mesh(coneGeo, coneMat);
    const coneB = new THREE.Mesh(coneGeo, coneMatB); coneB.rotation.y = Math.PI;
    coneB.scale.set(0.8, 0.8, 0.72);
    const coreA = new THREE.Mesh(coreGeo, coreMat);
    const coreB = new THREE.Mesh(coreGeo, coreMatB); coreB.rotation.y = Math.PI;
    coreB.scale.set(0.8, 0.8, 0.72);
    beamGroup.add(coneA, coneB, coreA, coreB);
    beamGroup.rotation.order = 'YXZ'; // yaw lalu pitch naik
    beamGroup.rotation.x = -0.06;
    beamGroup.visible = false;
    g.add(beamGroup);
    scene.add(g);

    const startAng = doorAng;
    const totalAng = RAMP_TURNS * Math.PI * 2;
    const steps = 104;
    const railPts = [], stringerOut = [], stringerIn = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = startAng + t * totalAng;
      const r = 3.45 - t * 0.35;
      const y = baseY + 1.1 + t * (galleryY + 0.28 - 1.1); // sejajar towerGround, rata galeri
      stepSpots.push({ x: isl.light.x + Math.sin(a) * r, y, z: isl.light.z + Math.cos(a) * r, rot: a });
      if (i % 4 === 0) postSpots.push({
        x: isl.light.x + Math.sin(a) * (r + 0.82), y: y + 0.52, z: isl.light.z + Math.cos(a) * (r + 0.82) });
      if (i % 2 === 0 || i === steps) {
        railPts.push(new THREE.Vector3(Math.sin(a) * (r + 0.82), y - baseY + 1.04, Math.cos(a) * (r + 0.82)));
        stringerOut.push(new THREE.Vector3(Math.sin(a) * (r + 0.62), y - baseY - 0.3, Math.cos(a) * (r + 0.62)));
        stringerIn.push(new THREE.Vector3(Math.sin(a) * (r - 0.78), y - baseY - 0.3, Math.cos(a) * (r - 0.78)));
      }
    }
    const helix = (pts, radius, mat) => {
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, radius, 6), mat);
      tube.castShadow = true; g.add(tube);
    };
    helix(railPts, 0.06, MAT.woodDark);       // handrail utuh mengikuti spiral
    helix(stringerOut, 0.13, MAT.woodDark);   // balok penyangga bawah tepi luar
    helix(stringerIn, 0.11, MAT.woodDark);    // balok penyangga bawah tepi dalam

    const marker = new THREE.Group();
    const mx = isl.light.x + isl.nextDir.x * 98, mz = isl.light.z + isl.nextDir.z * 98;
    marker.position.set(mx, 0, mz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.45, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd98f, transparent: true, opacity: 0.95 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.7; marker.add(ring);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 34, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffbe45, transparent: true, opacity: 0.3,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    pillar.position.y = 17; marker.add(pillar);
    const mGlow = glowSprite(0xffd98f, 15); mGlow.position.y = 3; marker.add(mGlow);
    const label = textSprite('◎ ARAHKAN BEAM KE SINI', 1.15);
    label.position.y = 11; marker.add(label);
    marker.visible = false;
    scene.add(marker);

    towers.push({
      isl, index, group: g, baseY, galleryY: baseY + galleryY + 0.28,
      lampY: baseY + galleryY + 1.35, beamGroup, coneMat, coneMatB, coreMat, coreMatB, lampMat, lampCore, glow,
      marker, startAng, totalAng, beamAngle: doorAng + 0.8,
    });
  });

  const dummy = new THREE.Object3D();
  const stepMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, 0.34, 1.05), MAT.plank, stepSpots.length);
  stepSpots.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(1);
    dummy.updateMatrix(); stepMesh.setMatrixAt(i, dummy.matrix);
  });
  stepMesh.castShadow = true; stepMesh.receiveShadow = true;
  stepMesh.instanceMatrix.needsUpdate = true; stepMesh.frustumCulled = false;
  scene.add(stepMesh);
  const postMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1.1, 5),
    MAT.woodDark, postSpots.length);
  postSpots.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    postMesh.setMatrixAt(i, dummy.matrix);
  });
  postMesh.instanceMatrix.needsUpdate = true; postMesh.frustumCulled = false;
  scene.add(postMesh);

  const spot = new THREE.SpotLight(0xffd98f, 0, 260, 0.12, 0.6, 0.6);
  scene.add(spot); scene.add(spot.target);
  return { towers, spot };
}

export function towerGround(tower, x, z, playerY) {
  const dx = x - tower.isl.light.x, dz = z - tower.isl.light.z;
  const d = Math.hypot(dx, dz);
  if (d < 3.55 && playerY > tower.galleryY - 1.7) return tower.galleryY;
  if (d < 2.15 || d > 4.6) return null;
  let rel = (Math.atan2(dx, dz) - tower.startAng) % (Math.PI * 2);
  if (rel < 0) rel += Math.PI * 2;
  let best = null, bestDiff = 1.7;
  for (let k = 0; k <= Math.ceil(RAMP_TURNS); k++) {
    const prog = (rel + k * Math.PI * 2) / tower.totalAng;
    if (prog > 1.02) continue;
    const h = tower.baseY + 1.1 + clamp(prog, 0, 1) * (tower.galleryY - tower.baseY - 1.1);
    const diff = Math.abs(h - playerY);
    if (diff < bestDiff) { bestDiff = diff; best = h; }
  }
  return best;
}

export function updateLighthouses(lh, lit, aimingIndex, time, dt, playerPos) {
  let spotTower = null, spotDist = 1e9;
  lh.towers.forEach((t, i) => {
    const isLit = lit[i], aiming = i === aimingIndex;
    if (isLit) t.beamAngle += dt * 0.32; // beam menyala berputar otomatis
    t.beamGroup.rotation.y = t.beamAngle;
    t.beamGroup.visible = isLit || aiming;
    t.coneMat.opacity = isLit || aiming ? 0.48 : 0;
    t.coneMatB.opacity = t.coneMat.opacity * 0.55;
    t.coreMat.opacity = isLit || aiming ? 0.55 : 0;
    t.coreMatB.opacity = t.coreMat.opacity * 0.5;
    t.lampMat.emissiveIntensity = isLit ? 2.1 : aiming ? 1.4 : 0.25;
    t.lampCore.visible = isLit || aiming;
    t.glow.material.opacity = isLit ? 0.42 : aiming ? 0.38 : 0.16;
    const gs = isLit ? 9 + Math.sin(time * 2 + i) * 0.8 : 5.5;
    t.glow.scale.set(gs, gs, 1);
    t.marker.visible = aiming && !isLit;
    if (t.marker.visible) {
      t.marker.position.y = Math.sin(time * 1.6) * 0.5;
      t.marker.rotation.y = time * 0.25;
    }
    if ((isLit || aiming)) {
      const d = Math.hypot(playerPos.x - t.isl.light.x, playerPos.z - t.isl.light.z);
      if (d < spotDist) { spotDist = d; spotTower = t; }
    }
  });
  if (spotTower && spotDist < 320) {
    const t = spotTower;
    lh.spot.position.set(t.isl.light.x, t.lampY, t.isl.light.z);
    lh.spot.target.position.set(
      t.isl.light.x + Math.sin(t.beamAngle) * 150, 0,
      t.isl.light.z + Math.cos(t.beamAngle) * 150);
    lh.spot.intensity = 1.15;
  } else lh.spot.intensity = 0;
}
export const beamCompassDeg = (tower) => {
  const dx = Math.sin(tower.beamAngle), dz = Math.cos(tower.beamAngle);
  return (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
};
export const targetCompassDeg = (isl) => (isl.beamBearing * 180 / Math.PI + 360) % 360;
export function beamAlignment(tower) { // 0..180 derajat selisih arah beam vs target
  const dx = Math.sin(tower.beamAngle), dz = Math.cos(tower.beamAngle);
  const dot = clamp(dx * tower.isl.nextDir.x + dz * tower.isl.nextDir.z, -1, 1);
  return Math.acos(dot) * 180 / Math.PI;
}
