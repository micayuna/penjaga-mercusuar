// character.js — penjaga mercusuar anatomis: kepala, jaket, celana, topi, ransel, lentera menyala.
import { MAT, glowSprite } from './islands.js';

const M = (color, rough = 0.9, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02, ...extra });
function part(geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}

// opts: { jacket, pants, skin, hat, vest, beard, old }
export function buildKeeper(opts = {}) {
  const jacket = M(opts.jacket ?? 0x24507e, 0.85);
  const pants = M(opts.pants ?? 0x6b4a2e, 0.95);
  const skin = M(opts.skin ?? 0xd69a6b, 0.7);
  const hair = M(opts.beard ?? (opts.old ? 0xe8e2d4 : 0x4a3421), 1);
  const g = new THREE.Group();

  const legL = new THREE.Group(); legL.position.set(-0.14, 0.92, 0);
  const legR = new THREE.Group(); legR.position.set(0.14, 0.92, 0);
  for (const leg of [legL, legR]) {
    leg.add(part(new THREE.CylinderGeometry(0.11, 0.09, 0.78, 9), pants, 0, -0.39, 0));
    leg.add(part(new THREE.CylinderGeometry(0.105, 0.115, 0.3, 9), M(0x3a2a1c, 0.9), 0, -0.74, 0)); // batang bot
    leg.add(part(new THREE.BoxGeometry(0.18, 0.13, 0.38), M(0x2e2013, 0.9), 0, -0.87, 0.08)); // sepatu bot
    g.add(leg);
  }
  // torso jaket + rompi + kerah + kancing emas + saku + sabuk
  const torso = part(new THREE.CylinderGeometry(0.27, 0.33, 0.78, 12), jacket, 0, 1.3, 0);
  torso.scale.z = 0.78; g.add(torso);
  const vest = part(new THREE.CylinderGeometry(0.29, 0.34, 0.42, 12, 1, true),
    M(opts.vest ?? 0xb84314, 0.85), 0, 1.36, 0);
  vest.scale.z = 0.8; g.add(vest);
  const collar = part(new THREE.TorusGeometry(0.16, 0.045, 8, 14), M(0xd9a83c, 0.9), 0, 1.68, 0);
  collar.rotation.x = Math.PI / 2; g.add(collar); // syal/kerah kuning terbaca dari jauh
  for (let i = 0; i < 3; i++)
    g.add(part(new THREE.SphereGeometry(0.032, 8, 7),
      M(0xc9a227, 0.3, { metalness: 0.8 }), 0, 1.5 - i * 0.17, 0.245 - i * 0.012));
  for (const sx of [-1, 1])
    g.add(part(new THREE.BoxGeometry(0.15, 0.16, 0.05), jacket, sx * 0.17, 1.12, 0.21));
  g.add(part(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 12), M(0x3a2a1c, 0.9), 0, 0.96, 0));
  g.add(part(new THREE.BoxGeometry(0.15, 0.11, 0.05), M(0xc9a227, 0.35, { metalness: 0.7 }), 0, 0.96, 0.27));
  // ransel + gulungan peta
  const pack = part(new THREE.BoxGeometry(0.46, 0.62, 0.26), M(0x7a5c33, 0.95), 0, 1.34, -0.34);
  g.add(pack);
  g.add(part(new THREE.BoxGeometry(0.5, 0.16, 0.3), M(0x5f4028, 0.95), 0, 1.68, -0.34));
  const roll = part(new THREE.CylinderGeometry(0.07, 0.07, 0.62, 8), MAT.cream, 0.3, 1.55, -0.34);
  roll.rotation.z = 0.5; g.add(roll);

  const armL = new THREE.Group(); armL.position.set(-0.36, 1.6, 0);
  const armR = new THREE.Group(); armR.position.set(0.36, 1.6, 0);
  for (const arm of [armL, armR]) {
    arm.add(part(new THREE.SphereGeometry(0.13, 10, 8), jacket, 0, -0.02, 0)); // bahu
    arm.add(part(new THREE.CylinderGeometry(0.095, 0.08, 0.68, 9), jacket, 0, -0.32, 0));
    arm.add(part(new THREE.CylinderGeometry(0.09, 0.095, 0.12, 9), M(0xf2c14e, 0.9), 0, -0.6, 0)); // manset
    arm.add(part(new THREE.SphereGeometry(0.095, 9, 8), skin, 0, -0.72, 0));
    g.add(arm);
  }
  // lentera besar menyala di tangan kanan
  const lantern = new THREE.Group(); lantern.position.set(0, -0.9, 0.08);
  lantern.add(part(new THREE.CylinderGeometry(0.16, 0.19, 0.38, 8),
    M(0xffc46b, 0.3, { emissive: 0xff9a2e, emissiveIntensity: 2.2, transparent: true, opacity: 0.94 }), 0, 0, 0));
  lantern.add(part(new THREE.ConeGeometry(0.23, 0.16, 8), M(0x3a3f4a, 0.6, { metalness: 0.5 }), 0, 0.27, 0));
  lantern.add(part(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 8), M(0x3a3f4a, 0.6, { metalness: 0.5 }), 0, -0.21, 0));
  const handle = part(new THREE.TorusGeometry(0.13, 0.025, 6, 12, Math.PI),
    M(0x3a3f4a, 0.6, { metalness: 0.5 }), 0, 0.34, 0);
  lantern.add(handle);
  for (let k = 0; k < 4; k++) lantern.add(part(new THREE.BoxGeometry(0.035, 0.4, 0.035),
    M(0x3a3f4a, 0.6, { metalness: 0.5 }), Math.sin(k * 1.57) * 0.18, 0, Math.cos(k * 1.57) * 0.18));
  const lanternGlow = glowSprite(0xffc46b, 2.5); lantern.add(lanternGlow);
  const lanternLight = new THREE.PointLight(0xffb52e, 1.15, 15, 1.6);
  lantern.add(lanternLight);
  armR.add(lantern);

  // kepala: wajah terbaca — mata putih+pupil, alis tebal, hidung, kumis, janggut, pipi
  const head = new THREE.Group(); head.position.y = 1.86;
  const skull = part(new THREE.SphereGeometry(0.25, 18, 14), skin, 0, 0.1, 0);
  skull.scale.set(0.92, 1.08, 0.98); head.add(skull);
  const nose = part(new THREE.SphereGeometry(0.065, 9, 8), skin, 0, 0.04, 0.24);
  nose.scale.set(0.85, 1.15, 1); head.add(nose);
  for (const sx of [-1, 1]) {
    head.add(part(new THREE.SphereGeometry(0.06, 8, 7), skin, sx * 0.225, 0.1, 0)); // telinga
    const white = part(new THREE.SphereGeometry(0.048, 10, 8), M(0xffffff, 0.35), sx * 0.09, 0.17, 0.205);
    white.scale.set(1, 1.15, 0.55); head.add(white);
    head.add(part(new THREE.SphereGeometry(0.026, 8, 7), M(0x241a12, 0.35), sx * 0.09, 0.17, 0.24)); // pupil
    const brow = part(new THREE.BoxGeometry(0.11, 0.035, 0.035), hair, sx * 0.09, 0.245, 0.215);
    brow.rotation.z = sx * -0.12; head.add(brow);
    const cheek = part(new THREE.SphereGeometry(0.05, 8, 7), M(0xe08a6b, 0.8), sx * 0.14, 0.02, 0.19);
    cheek.scale.set(1, 0.8, 0.5); head.add(cheek);
    const stache = part(new THREE.BoxGeometry(0.11, 0.04, 0.045), hair, sx * 0.065, -0.045, 0.225);
    stache.rotation.z = sx * 0.35; head.add(stache); // kumis
  }
  const beard = part(new THREE.SphereGeometry(0.2, 12, 10), hair, 0, -0.1, 0.08);
  beard.scale.set(0.95, opts.old ? 1.65 : 1.05, 0.82); head.add(beard);
  // topi penjaga: mahkota + band emas + lidah depan + lencana
  const hatMat = M(opts.hat ?? 0x18304f, 0.85);
  head.add(part(new THREE.CylinderGeometry(0.25, 0.27, 0.22, 14), hatMat, 0, 0.36, 0));
  head.add(part(new THREE.CylinderGeometry(0.275, 0.285, 0.07, 14),
    M(0xc9a227, 0.45, { metalness: 0.5 }), 0, 0.28, 0)); // band emas
  const brim = part(new THREE.CylinderGeometry(0.28, 0.3, 0.045, 14), hatMat, 0, 0.25, 0.06);
  brim.scale.z = 1.3; head.add(brim);
  head.add(part(new THREE.SphereGeometry(0.058, 9, 8),
    M(0xffd98f, 0.3, { metalness: 0.8, emissive: 0x8a5a10, emissiveIntensity: 0.5 }), 0, 0.39, 0.25));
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
