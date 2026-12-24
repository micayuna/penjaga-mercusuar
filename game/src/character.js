// character.js — penjaga mercusuar anatomis: kepala, jaket, celana, topi, ransel, lentera menyala.
import { MAT, glowSprite } from './islands.js';

const M = (color, rough = 0.9, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02, ...extra });
function part(geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}

// opts: { jacket, pants, skin, hat, beard, old }
export function buildKeeper(opts = {}) {
  const jacket = M(opts.jacket ?? 0x1f3f63, 0.85);
  const pants = M(opts.pants ?? 0x5a4632, 0.95);
  const skin = M(opts.skin ?? 0xc98d64, 0.75);
  const g = new THREE.Group();

  const legL = new THREE.Group(); legL.position.set(-0.14, 0.92, 0);
  const legR = new THREE.Group(); legR.position.set(0.14, 0.92, 0);
  for (const leg of [legL, legR]) {
    leg.add(part(new THREE.CylinderGeometry(0.105, 0.085, 0.82, 9), pants, 0, -0.41, 0));
    leg.add(part(new THREE.BoxGeometry(0.17, 0.13, 0.34), M(0x3a2a1c, 0.9), 0, -0.86, 0.07)); // sepatu bot
    g.add(leg);
  }
  // torso jaket + rompi oranye + sabuk
  const torso = part(new THREE.CylinderGeometry(0.27, 0.33, 0.78, 12), jacket, 0, 1.3, 0);
  torso.scale.z = 0.78; g.add(torso);
  const vest = part(new THREE.CylinderGeometry(0.29, 0.34, 0.42, 12, 1, true),
    M(0xc95f24, 0.85), 0, 1.36, 0);
  vest.scale.z = 0.8; g.add(vest);
  g.add(part(new THREE.CylinderGeometry(0.34, 0.34, 0.11, 12), M(0x3a2a1c, 0.9), 0, 0.96, 0));
  g.add(part(new THREE.BoxGeometry(0.13, 0.1, 0.05), M(0xc9a227, 0.35, { metalness: 0.7 }), 0, 0.96, 0.27));
  // ransel + gulungan peta
  const pack = part(new THREE.BoxGeometry(0.46, 0.62, 0.26), M(0x7a5c33, 0.95), 0, 1.34, -0.34);
  g.add(pack);
  g.add(part(new THREE.BoxGeometry(0.5, 0.16, 0.3), M(0x5f4028, 0.95), 0, 1.68, -0.34));
  const roll = part(new THREE.CylinderGeometry(0.07, 0.07, 0.62, 8), MAT.cream, 0.3, 1.55, -0.34);
  roll.rotation.z = 0.5; g.add(roll);

  const armL = new THREE.Group(); armL.position.set(-0.36, 1.6, 0);
  const armR = new THREE.Group(); armR.position.set(0.36, 1.6, 0);
  for (const arm of [armL, armR]) {
    arm.add(part(new THREE.CylinderGeometry(0.095, 0.08, 0.68, 9), jacket, 0, -0.32, 0));
    arm.add(part(new THREE.SphereGeometry(0.095, 9, 8), skin, 0, -0.72, 0));
    g.add(arm);
  }
  // lentera menyala di tangan kanan
  const lantern = new THREE.Group(); lantern.position.set(0, -0.86, 0.06);
  lantern.add(part(new THREE.CylinderGeometry(0.13, 0.16, 0.3, 8),
    M(0xffc46b, 0.3, { emissive: 0xff9a2e, emissiveIntensity: 1.8, transparent: true, opacity: 0.92 }), 0, 0, 0));
  lantern.add(part(new THREE.ConeGeometry(0.19, 0.14, 8), M(0x3a3f4a, 0.6, { metalness: 0.5 }), 0, 0.22, 0));
  lantern.add(part(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 8), M(0x3a3f4a, 0.6, { metalness: 0.5 }), 0, -0.17, 0));
  const lanternGlow = glowSprite(0xffc46b, 1.9); lantern.add(lanternGlow);
  const lanternLight = new THREE.PointLight(0xffb52e, 1.15, 15, 1.6);
  lantern.add(lanternLight);
  armR.add(lantern);

  // kepala: wajah, hidung, telinga, janggut, topi penjaga
  const head = new THREE.Group(); head.position.y = 1.86;
  const skull = part(new THREE.SphereGeometry(0.235, 18, 14), skin, 0, 0.1, 0);
  skull.scale.set(0.92, 1.08, 0.98); head.add(skull);
  head.add(part(new THREE.SphereGeometry(0.055, 8, 7), skin, 0, 0.05, 0.23)); // hidung
  for (const sx of [-1, 1]) {
    head.add(part(new THREE.SphereGeometry(0.055, 8, 7), skin, sx * 0.21, 0.1, 0)); // telinga
    const eye = part(new THREE.SphereGeometry(0.028, 8, 7), M(0x241a12, 0.4), sx * 0.085, 0.16, 0.205);
    head.add(eye);
    const brow = part(new THREE.BoxGeometry(0.09, 0.025, 0.03),
      M(opts.old ? 0xd8d4cc : 0x3a2a1c, 1), sx * 0.085, 0.225, 0.21);
    head.add(brow);
  }
  const beard = part(new THREE.SphereGeometry(0.19, 12, 10),
    M(opts.old ? 0xe3ded4 : 0x4a3421, 1), 0, -0.06, 0.09);
  beard.scale.set(0.95, opts.old ? 1.5 : 0.95, 0.8); head.add(beard);
  // topi penjaga: mahkota + lidah depan + lencana emas
  const hatMat = M(opts.hat ?? 0x18304f, 0.85);
  head.add(part(new THREE.CylinderGeometry(0.24, 0.26, 0.2, 14), hatMat, 0, 0.34, 0));
  const brim = part(new THREE.CylinderGeometry(0.27, 0.29, 0.045, 14), hatMat, 0, 0.25, 0.05);
  brim.scale.z = 1.25; head.add(brim);
  head.add(part(new THREE.SphereGeometry(0.05, 8, 7),
    M(0xc9a227, 0.3, { metalness: 0.8 }), 0, 0.36, 0.24));
  if (opts.old) { // tongkat penjaga tua
    const cane = part(new THREE.CylinderGeometry(0.03, 0.035, 1.25, 7), MAT.woodDark, 0, -0.45, 0.14);
    cane.rotation.x = 0.12; armL.add(cane);
  }
  g.add(head);
  return { group: g, legL, legR, armL, armR, head, lanternLight, lanternGlow, walkPhase: 0 };
}

// animasi jalan/lari: ayunan kaki-tangan + bob badan; speed dalam m/s
export function animateKeeper(k, speed, dt, time, grounded = true) {
  const moving = speed > 0.25;
  if (moving && grounded) k.walkPhase += dt * (4.2 + speed * 1.35);
  const swing = moving ? Math.min(0.85, 0.3 + speed * 0.11) : 0;
  const s = Math.sin(k.walkPhase) * swing;
  k.legL.rotation.x = grounded ? s : 0.55;
  k.legR.rotation.x = grounded ? -s : -0.3;
  k.armL.rotation.x = grounded ? -s * 0.8 : -0.5;
  k.armR.rotation.x = grounded ? s * 0.45 - 0.18 : -0.9; // tangan lentera lebih stabil
  k.armL.rotation.z = 0.1; k.armR.rotation.z = -0.16;
  k.group.children.forEach(() => {});
  k.head.rotation.y = Math.sin(time * 0.6) * (moving ? 0.05 : 0.22);
  return moving && grounded ? Math.abs(Math.sin(k.walkPhase)) * 0.07 : 0; // bob Y
}
