// world.js — langit senja keemasan, matahari, air berkilau, awan, camar, ikan, hujan badai.
import { clamp, lerp, seededRandom } from './quests.js';
import { ISLANDS, glowSprite } from './islands.js';

export const SUN_DIR = new THREE.Vector3(-0.62, 0.34, 0.42).normalize(); // matahari senja di barat daya

export function buildWorld(scene) {
  scene.fog = new THREE.Fog(0xa9cbe8, 380, 1750); // kabut biru lembut tipis, warna dunia tetap jenuh
  const hemi = new THREE.HemisphereLight(0xcfe4f5, 0x4f8a4a, 0.52);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe3b8, 0.92);
  sun.position.copy(SUN_DIR).multiplyScalar(160);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -95; sun.shadow.camera.right = 95;
  sun.shadow.camera.top = 95; sun.shadow.camera.bottom = -95;
  sun.shadow.camera.near = 20; sun.shadow.camera.far = 420;
  sun.shadow.bias = -0.0006;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0x9fc6e8, 0.24);
  fill.position.set(80, 60, -90); scene.add(fill);

  // kubah langit shader gradien senja terang + piringan matahari
  const skyUniforms = {
    sunDir: { value: SUN_DIR },
    storm: { value: 0 },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 18), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position);' +
      ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'varying vec3 vDir; uniform vec3 sunDir; uniform float storm;',
      'void main(){',
      ' float h = clamp(vDir.y, -0.08, 1.0);',
      ' vec3 horizon = mix(vec3(0.95,0.72,0.5), vec3(0.45,0.42,0.48), storm);',
      ' vec3 mid = mix(vec3(0.42,0.66,0.92), vec3(0.38,0.36,0.44), storm);',
      ' vec3 zenith = mix(vec3(0.16,0.42,0.78), vec3(0.22,0.26,0.38), storm);',
      ' vec3 col = mix(horizon, mid, smoothstep(0.0,0.34,h));',
      ' col = mix(col, zenith, smoothstep(0.22,0.78,h));',
      ' float s = max(dot(normalize(vDir), sunDir), 0.0);',
      ' col += vec3(1.0,0.78,0.52) * pow(s, 9.0) * 0.06 * (1.0-storm*0.85);',
      ' col += vec3(1.0,0.88,0.62) * smoothstep(0.9993,0.9997,s) * 1.5 * (1.0-storm);',
      ' gl_FragColor = vec4(col, 1.0); }',
    ].join('\n'),
  }));
  sky.position.set(620, 0, -370);
  scene.add(sky);

  // air laut: material standar + lapisan kilau bergerak
  const waveTex = (() => { // tekstur gelombang prosedural: air tidak lagi bidang datar
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = '#1d6f9e'; g.fillRect(0, 0, 256, 256);
    const rng = seededRandom(123);
    for (let i = 0; i < 240; i++) {
      g.strokeStyle = `rgba(${150 + rng() * 70},${210 + rng() * 30},245,${0.06 + rng() * 0.16})`;
      g.lineWidth = 1 + rng() * 2; g.beginPath();
      const x = rng() * 256, y = rng() * 256, w = 14 + rng() * 42;
      g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 3 - rng() * 4, x + w, y); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(64, 48); t.encoding = THREE.sRGBEncoding;
    return t;
  })();
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3200, 2400, 1, 1),
    new THREE.MeshStandardMaterial({ map: waveTex, color: 0xd6ecf7, roughness: 0.42, metalness: 0.06,
      transparent: true, opacity: 0.98 }));
  water.rotation.x = -Math.PI / 2; water.position.set(620, 0, -370);
  water.receiveShadow = true;
  scene.add(water);
  const sparkleTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.clearRect(0, 0, 256, 256);
    const rng = seededRandom(42);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(255,${205 + Math.floor(rng() * 40)},150,${0.25 + rng() * 0.6})`;
      g.fillRect(rng() * 256, rng() * 256, 3 + rng() * 9, 1.4);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 68);
    return t;
  })();
  const sparkle = new THREE.Mesh(new THREE.PlaneGeometry(3200, 2400),
    new THREE.MeshBasicMaterial({ map: sparkleTex, transparent: true, opacity: 0.055,
      blending: THREE.AdditiveBlending, depthWrite: false }));
  sparkle.rotation.x = -Math.PI / 2; sparkle.position.set(620, 0.07, -370);
  scene.add(sparkle);
  // jalur pantulan matahari di air
  const sunPath = new THREE.Mesh(new THREE.PlaneGeometry(38, 1100),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.018,
      blending: THREE.AdditiveBlending, depthWrite: false }));
  sunPath.rotation.x = -Math.PI / 2;
  sunPath.rotation.z = Math.atan2(SUN_DIR.x, SUN_DIR.z);
  sunPath.position.set(620 + SUN_DIR.x * 750, 0.05, -370 + SUN_DIR.z * 750);
  scene.add(sunPath);

  // awan billboard lembut
  const cloudTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    const rng = seededRandom(7);
    for (let i = 0; i < 26; i++) {
      const x = 40 + rng() * 176, y = 45 + rng() * 40, r = 18 + rng() * 30;
      const grad = g.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, 'rgba(255,250,240,0.95)');
      grad.addColorStop(0.7, 'rgba(255,224,196,0.5)');
      grad.addColorStop(1, 'rgba(255,205,180,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    return new THREE.CanvasTexture(c);
  })();
  const clouds = [];
  const rngC = seededRandom(99);
  for (let i = 0; i < 46; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true,
      opacity: 0.36 + rngC() * 0.26, depthWrite: false, fog: false }));
    const a = rngC() * Math.PI * 2, d = 500 + rngC() * 1300;
    sp.position.set(620 + Math.cos(a) * d, 180 + rngC() * 220, -370 + Math.sin(a) * d);
    const w = 200 + rngC() * 300;
    sp.scale.set(w, w * 0.36, 1);
    scene.add(sp); clouds.push(sp);
  }
  // dinding awan badai dari barat daya, mendekat seiring timer
  const stormWall = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true,
      opacity: 0.78, color: 0x5c5c70, depthWrite: false, fog: false }));
    sp.position.set(-i * 55 + (rngC() - 0.5) * 120, 60 + rngC() * 130, 420 - i * 38);
    const w = 340 + rngC() * 320;
    sp.scale.set(w, w * 0.42, 1);
    stormWall.add(sp);
  }
  stormWall.position.set(-1500, 0, 900);
  scene.add(stormWall);

  // camar terbang melingkar di atas tiap pulau
  const gulls = [];
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  ISLANDS.forEach((isl, ii) => {
    for (let i = 0; i < 3; i++) {
      const gull = new THREE.Group();
      const wingGeo = new THREE.PlaneGeometry(1.5, 0.42);
      wingGeo.translate(0.75, 0, 0);
      const wl = new THREE.Mesh(wingGeo, gullMat);
      const wr = new THREE.Mesh(wingGeo, gullMat); wr.rotation.y = Math.PI;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), gullMat);
      body.scale.set(1, 0.8, 2.1);
      gull.add(wl, wr, body);
      gull.scale.setScalar(1.45);
      scene.add(gull);
      gulls.push({ mesh: gull, wl, wr, cx: isl.x, cz: isl.z, r: 26 + i * 13 + ii,
        h: 26 + i * 5, speed: 0.14 + i * 0.03, phase: i * 2.2 + ii });
    }
  });

  // ikan melompat + cincin cipratan
  const fishes = [];
  const fishMat = new THREE.MeshStandardMaterial({ color: 0x9fc9d8, roughness: 0.35, metalness: 0.5 });
  for (let i = 0; i < 14; i++) {
    const isl = ISLANDS[i % 9];
    const a = rngC() * 6.3, d = isl.r * (1.25 + rngC() * 0.5);
    const fish = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 7), fishMat);
    scene.add(fish);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.85, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6,
        side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; scene.add(ring);
    fishes.push({ mesh: fish, ring, x: isl.x + Math.cos(a) * d, z: isl.z + Math.sin(a) * d,
      phase: rngC() * 10, dir: rngC() * 6.3 });
  }

  // hujan badai (Points di sekitar kamera)
  const rainCount = 900;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 90;
    rainPos[i * 3 + 1] = Math.random() * 45;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xcfe4f2,
    size: 0.32, transparent: true, opacity: 0 }));
  rain.frustumCulled = false;
  scene.add(rain);

  // kunang-kunang di desa saat senja
  const fireflies = [];
  ISLANDS.forEach((isl) => {
    for (let i = 0; i < 7; i++) {
      const gl = glowSprite(0xd8f79a, 0.85);
      gl.position.set(isl.village.x + (rngC() - 0.5) * 26, 1.5 + rngC() * 2.5,
        isl.village.z + (rngC() - 0.5) * 26);
      scene.add(gl);
      fireflies.push({ mesh: gl, baseY: gl.position.y, phase: rngC() * 6.3 });
    }
  });

  return { sun, hemi, skyUniforms, sparkleTex, clouds, stormWall, gulls, fishes, rain, fireflies,
           water, sunPath };
}

// level badai 0..1 dari sisa waktu; mengubah langit, kabut, cahaya, hujan
export function applyStorm(scene, world, level, cameraPos, dt, time) {
  const s = clamp(level, 0, 1);
  world.skyUniforms.storm.value = s * 0.92;
  scene.fog.color.setRGB(lerp(0.74, 0.32, s), lerp(0.84, 0.33, s), lerp(0.92, 0.42, s));
  scene.fog.far = lerp(1650, 650, s);
  world.sun.intensity = lerp(0.82, 0.42, s);
  world.hemi.intensity = lerp(0.44, 0.27, s);
  world.water.material.color.setHex(0xe2f0f5).lerp(new THREE.Color(0x5d7d94), s);
  world.sunPath.material.opacity = 0.018 * (1 - s);
  world.stormWall.position.set(lerp(-1500, -420, s), 0, lerp(900, 300, s));
  world.rain.material.opacity = clamp((s - 0.62) * 2.2, 0, 0.75);
  if (world.rain.material.opacity > 0) {
    world.rain.position.set(cameraPos.x, 0, cameraPos.z);
    const p = world.rain.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - dt * 38;
      if (y < 0) y = 45;
      p.setY(i, y);
      p.setX(i, p.getX(i) + dt * 7);
      if (p.getX(i) > 45) p.setX(i, -45);
    }
    p.needsUpdate = true;
  }
  world.sparkleTex.offset.set(time * 0.006, time * 0.004);
  for (const g of world.gulls) {
    const a = time * g.speed + g.phase;
    g.mesh.position.set(g.cx + Math.cos(a) * g.r, g.h + Math.sin(time * 0.7 + g.phase) * 2,
      g.cz + Math.sin(a) * g.r);
    g.mesh.rotation.y = -a;
    const flap = Math.sin(time * 7 + g.phase * 3) * 0.65;
    g.wl.rotation.z = flap; g.wr.rotation.z = -flap;
  }
  for (const f of world.fishes) {
    const cycle = (time * 0.22 + f.phase) % 1;
    if (cycle < 0.16) {
      const t = cycle / 0.16;
      f.mesh.visible = true;
      f.mesh.position.set(f.x + Math.cos(f.dir) * t * 4, Math.sin(t * Math.PI) * 1.7, f.z + Math.sin(f.dir) * t * 4);
      f.mesh.rotation.set(0, -f.dir, (0.5 - t) * 2.2);
      f.ring.visible = true;
      f.ring.position.set(f.x + Math.cos(f.dir) * t * 4, 0.09, f.z + Math.sin(f.dir) * t * 4);
      const rs = 0.6 + t * 2.2; f.ring.scale.set(rs, rs, 1);
      f.ring.material.opacity = 0.6 * (1 - t);
    } else { f.mesh.visible = false; f.ring.visible = false; }
  }
  for (const f of world.fireflies) {
    f.mesh.position.y = f.baseY + Math.sin(time * 1.4 + f.phase) * 0.5;
    f.mesh.material.opacity = 0.45 + 0.4 * Math.sin(time * 2.2 + f.phase * 2);
  }
  for (const c of world.clouds) {
    c.position.x += dt * 1.6;
    if (c.position.x > 2400) c.position.x = -1100;
  }
}
export function waveHeight(x, z, time, amp) {
  return (Math.sin(x * 0.055 + time * 1.15) + Math.cos(z * 0.07 + time * 0.9)) * 0.16 * amp +
         Math.sin((x + z) * 0.021 + time * 0.55) * 0.22 * amp;
}
