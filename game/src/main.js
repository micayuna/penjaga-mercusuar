// main.js — orkestrasi PENJAGA MERCUSUAR: loop, gerak jalan/berlayar, panjat, beam, badai, menu.
import { ISLANDS, buildIslands, terrainHeight, groundHeight, nearestIsland, DECK_Y } from './islands.js';
import { buildWorld, applyStorm, waveHeight, SUN_DIR } from './world.js';
import { buildKeeper, animateKeeper } from './character.js';
import { buildBoat, updateBoatVisual } from './boat.js';
import { buildLighthouses, towerGround, updateLighthouses, beamAlignment, textSprite } from './lighthouses.js';
import { createHUD } from './hud.js';
import { initInput, keys, down, camera } from './input.js';
import { initAudio, sfx, toggleMute, setStormAudio } from './audio.js';
import {
  DIFFICULTY, KEEPER_DIALOG, LOGBOOK_PAGES, UPGRADES, angleLerp, checkAchievements, clamp,
  clearSave, computeScore, dist2d, lerp, loadGame, newGameState, saveGame,
} from './quests.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(SHOT ? 1 : params.get('qa') ? 0.55 : Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.84; // v6: warna lebih padat/jenuh, tetap soft tidak silau (koreksi BOS)
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(56, 1, 0.1, 5200);
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const world = buildWorld(scene);
if (SHOT) world.sun.shadow.mapSize.set(1024, 1024);
if (params.get('qa')) world.sun.shadow.mapSize.set(512, 512);
const islandData = buildIslands(scene);
const lh = buildLighthouses(scene);
const boat = buildBoat(scene);
const keeper = buildKeeper();
scene.add(keeper.group);
const npc = buildKeeper({ jacket: 0x6b4a2e, pants: 0x3f3a33, hat: 0x7a5230, vest: 0x8a5a33, old: true });
scene.add(npc.group);
// warga pasar Tanjung Emas (variasi warna) — dunia terasa hidup, terutama di cover
const villagers = [
  { opts: { jacket: 0x1f7a7d, pants: 0x5a4632, hat: 0xc94f3d, vest: 0xf2c14e, skin: 0xb87a52, beard: 0x2e2013 }, x: -21.8, z: 23.2, h: -0.8 },
  { opts: { jacket: 0xa83a5e, pants: 0x3a4a6b, hat: 0xf2c14e, vest: 0x1f7a7d, skin: 0xe0aa7e, beard: 0x6b4a2e }, x: -20.2, z: 14.8, h: -1.15 },
  { opts: { jacket: 0x3a7ca5, pants: 0x6b4a2e, hat: 0x2e7d32, vest: 0xc94f3d, skin: 0x9a6a44, beard: 0x1c140c }, x: -28.5, z: 25.0, h: -0.45 },
  { opts: { jacket: 0x7a4a8a, pants: 0x4a3a2e, hat: 0xe09f3e, vest: 0x2e7d6b, skin: 0xc98a5e, beard: 0x2e2013 }, x: -21.5, z: 20.5, h: -0.9 },
  { opts: { jacket: 0x2e7d6b, pants: 0x5a4632, hat: 0xa83a2e, vest: 0xf2c14e, skin: 0xe0aa7e, beard: 0x6b4a2e }, x: -15.5, z: 15.5, h: -1.2 },
].map((v) => {
  const k = buildKeeper(v.opts);
  k.lanternLight.intensity = 0; // glow saja, hemat point light
  k.group.position.set(v.x, groundHeight(v.x, v.z), v.z);
  k.group.rotation.y = v.h;
  scene.add(k.group);
  return k;
});
const hud = createHUD();

const isl0 = ISLANDS[0];
const npcPos = { x: isl0.dock.x - isl0.dockDir.z * 3.2, z: isl0.dock.z + isl0.dockDir.x * 3.2 };
npc.group.position.set(npcPos.x, groundHeight(npcPos.x, npcPos.z), npcPos.z);
const upgradePos = { x: isl0.village.x + 6.5, z: isl0.village.z - 5.5 };
const upgradeSign = textSprite('⚓ BENGKEL — E', 0.62);
upgradeSign.position.set(upgradePos.x, groundHeight(upgradePos.x, upgradePos.z) + 3.3, upgradePos.z);
scene.add(upgradeSign);
const targetLabel = textSprite('🎯', 1.05);
scene.add(targetLabel);
let targetLabelFor = -1;

let G = newGameState('normal');
const player = { x: isl0.dock.x, y: DECK_Y, z: isl0.dock.z, heading: Math.atan2(isl0.nextDir.x, isl0.nextDir.z), vy: 0, grounded: true, speed: 0 };
const boatState = { x: 0, z: 0, heading: 0, speed: 0, rudder: 0 };
let aimingIndex = -1, bigMapOpen = false, dialogTimer = 0, saveTimer = 0;
let damageCooldown = 0, lightningTimer = 6, elapsed = 0, shotCamera = null;

function moorBoat(isl) {
  const endX = isl.dock.x + isl.dockDir.x * 9.5, endZ = isl.dock.z + isl.dockDir.z * 9.5;
  boatState.x = endX - isl.dockDir.z * 5.2;
  boatState.z = endZ + isl.dockDir.x * 5.2;
  boatState.heading = Math.atan2(isl.dockDir.x, isl.dockDir.z);
  boatState.speed = 0;
}
function resetGame(difficulty, save = null) {
  G = newGameState(difficulty);
  islandData.pickups.forEach((p) => { p.taken = false; p.mesh.visible = true; });
  islandData.lanterns.forEach((l) => { l.taken = false; l.mesh.visible = true; });
  lh.towers.forEach((t) => { t.beamAngle = Math.atan2(t.isl.dockDir.x, t.isl.dockDir.z) + 0.9; });
  player.x = isl0.dock.x; player.z = isl0.dock.z;
  player.y = groundHeight(player.x, player.z);
  player.heading = Math.atan2(isl0.nextDir.x, isl0.nextDir.z);
  player.vy = 0; moorBoat(isl0);
  camera.yaw = Math.atan2(-isl0.nextDir.x, -isl0.nextDir.z);
  camera.pitch = 0.32; camera.targetDist = 11;
  if (save) {
    Object.assign(G, {
      stormLeft: save.stormLeft, lit: save.lit, litCount: save.litCount, oil: save.oil,
      shells: save.shells, pages: save.pages, lanterns: save.lanterns || 0, hull: save.hull, upgrades: save.upgrades,
      achievements: save.achievements || {},
    });
    player.x = save.player.x; player.z = save.player.z;
    player.y = groundHeight(player.x, player.z);
    boatState.x = save.boat.x; boatState.z = save.boat.z;
  }
  targetLabelFor = -1;
}
resetGame('normal');

const $ = (id) => document.getElementById(id);
let selectedDiff = 'normal';
document.querySelectorAll('.diff').forEach((el) => el.addEventListener('click', () => {
  document.querySelectorAll('.diff').forEach((e) => e.classList.remove('sel'));
  el.classList.add('sel'); selectedDiff = el.dataset.diff; sfx.click();
}));
if (loadGame()) $('continuebtn').classList.remove('hidden');
function startGame(save = null) {
  initAudio(); sfx.bell();
  resetGame(save ? save.difficulty : selectedDiff, save);
  G.mode = 'walk';
  $('menu').classList.add('hidden');
  $('end').classList.add('hidden');
  $('pause').classList.add('hidden');
  hud.toast('🔦 Nyalakan 9 mercusuar sebelum badai menutup rute!', 4.5);
}
$('startbtn').addEventListener('click', () => startGame());
$('continuebtn').addEventListener('click', () => startGame(loadGame()));
$('resumebtn').addEventListener('click', () => { G.mode = G.prevMode || 'walk'; $('pause').classList.add('hidden'); });
$('restartbtn').addEventListener('click', () => { clearSave(); startGame(); });
$('againbtn').addEventListener('click', () => { clearSave(); $('menu').classList.remove('hidden'); G.mode = 'menu'; });
$('mute').addEventListener('click', () => { initAudio(); $('mute').textContent = toggleMute() ? '🔇 Senyap' : '🔊 Suara'; });
$('upgradeclose').addEventListener('click', closeUpgrade);

function openUpgrade() {
  G.prevMode = G.mode; G.mode = 'upgrade';
  $('upgrade').classList.remove('hidden');
  renderUpgrade();
}
function closeUpgrade() {
  $('upgrade').classList.add('hidden');
  if (G.mode === 'upgrade') G.mode = G.prevMode || 'walk';
}
function renderUpgrade() {
  $('upgradetext').innerHTML =
    `Tukar kerang 🐚 <b>${G.shells}</b> dengan perlengkapan penjaga yang lebih baik.`;
  const wrap = $('upgradebtns'); wrap.innerHTML = '';
  UPGRADES.forEach((u) => {
    const lvl = G.upgrades[u.id];
    const btn = document.createElement('button');
    btn.className = 'btn ghost';
    btn.textContent = lvl >= 3
      ? `${u.name} — MAKS ★★★`
      : `${u.name} ★${lvl}→${lvl + 1} • ${u.cost[lvl]} 🐚`;
    btn.title = u.desc;
    btn.disabled = lvl >= 3 || G.shells < u.cost[lvl];
    btn.style.opacity = btn.disabled ? 0.45 : 1;
    btn.addEventListener('click', () => {
      if (G.shells < u.cost[lvl] || lvl >= 3) return;
      G.shells -= u.cost[lvl]; G.upgrades[u.id]++;
      sfx.success(); hud.toast(`${u.name} tingkat ${G.upgrades[u.id]}! ${u.desc}`);
      renderUpgrade();
    });
    wrap.appendChild(btn);
    const d = document.createElement('div');
    d.style.cssText = 'font-size:13px;color:#ffe3b3;margin:-2px 0 8px';
    d.textContent = u.desc;
    wrap.appendChild(d);
  });
}

function targetIndex() { return G.lit.findIndex((v) => !v); }
function dockEnd(isl) {
  return { x: isl.dock.x + isl.dockDir.x * 9.5, z: isl.dock.z + isl.dockDir.z * 9.5 };
}
function nearestDock(x, z) {
  let best = null, bd = 1e9;
  ISLANDS.forEach((isl, i) => {
    const e = dockEnd(isl), d = dist2d(x, z, e.x, e.z);
    if (d < bd) { bd = d; best = { isl, index: i, end: e, dist: d }; }
  });
  return best;
}

function interact() {
  if (G.mode === 'walk') {
    if (aimingIndex >= 0) return; // E dipakai memutar beam
    const bd = dist2d(player.x, player.z, boatState.x, boatState.z);
    if (bd < 11) {
      G.mode = 'sail'; sfx.splash();
      hud.toast('⛵ Berlayar! W maju • A/D kemudi • ikuti rute putus-putus di peta');
      camera.targetDist = 19;
      return;
    }
    if (dist2d(player.x, player.z, npcPos.x, npcPos.z) < 4.2) {
      hud.dialog('🧓 PENJAGA TUA — TANJUNG EMAS', KEEPER_DIALOG[G.dialogIndex % KEEPER_DIALOG.length]);
      G.dialogIndex++; dialogTimer = 7; sfx.click();
      return;
    }
    if (dist2d(player.x, player.z, upgradePos.x, upgradePos.z) < 5) { openUpgrade(); sfx.click(); }
  } else if (G.mode === 'sail') {
    const dock = nearestDock(boatState.x, boatState.z);
    if (dock.dist < 17) {
      G.mode = 'walk'; boatState.speed = 0; sfx.splash();
      player.x = dock.end.x; player.z = dock.end.z;
      player.y = groundHeight(player.x, player.z);
      camera.targetDist = 11;
      hud.toast(`⚓ Berlabuh di ${dock.isl.name}. Panjat tangga spiral mercusuarnya!`);
    } else hud.toast('⚓ Terlalu jauh dari dermaga — berlayarlah ke ujung dermaga kayu untuk turun.');
  }
}

initInput(canvas, (k) => {
  if (k === 'escape') {
    if (bigMapOpen) { bigMapOpen = false; $('bigmap').style.display = 'none'; }
    else if (G.mode === 'upgrade') closeUpgrade();
    else if (G.mode === 'walk' || G.mode === 'sail') {
      G.prevMode = G.mode; G.mode = 'pause';
      $('pausestats').textContent =
        `Mercusuar menyala ${G.litCount}/9 • Skor ${G.score} • Kerang ${G.shells} • Logbook ${G.pages}/9`;
      $('pause').classList.remove('hidden');
    } else if (G.mode === 'pause') { G.mode = G.prevMode || 'walk'; $('pause').classList.add('hidden'); }
  }
  if ((G.mode === 'walk' || G.mode === 'sail') && k === 'm') {
    bigMapOpen = !bigMapOpen;
    $('bigmap').style.display = bigMapOpen ? 'grid' : 'none';
    sfx.click();
  }
  if (k === 'e' && !keys.has('q')) interact();
  if (k === ' ' && G.mode === 'walk' && player.grounded) {
    player.vy = 6.4; player.grounded = false; sfx.jump();
  }
});

function lightTower(i) {
  G.lit[i] = true; G.litCount++; G.oil--;
  sfx.bell(); setTimeout(() => sfx.success(), 350);
  hud.toast(`🔦 ${ISLANDS[i].name} MENYALA! ${G.litCount}/9 mercusuar — beam berputar menjaga rute.`, 5);
  checkAchievements(G, hud.toast);
  saveGame(G, player, boatState);
  if (G.litCount >= 9) endGame(true);
}
function endGame(won) {
  G.won = won; G.finished = true; G.mode = 'end';
  G.score = computeScore(G);
  clearSave();
  $('endtitle').textContent = won ? '🌟 SEMUA 9 MERCUSUAR MENYALA!' : '⛈ BADAI MENUTUP RUTE…';
  const mins = Math.floor((DIFFICULTY[G.difficulty].stormSeconds - G.stormLeft) / 60);
  $('endtext').innerHTML = won
    ? `Rantai cahaya lengkap dari Tanjung Emas sampai Pulau Senja Raya. Kapal-kapal selamat melewati badai.<br>
       Waktu ${mins} menit • Sisa ${Math.ceil(G.stormLeft / 60)} menit • Skor akhir <b>${G.score}</b> • Kerang ${G.shells} • Logbook ${G.pages}/9`
    : `Badai tiba sebelum semua lampu menyala (${G.litCount}/9). Ombak menutup rute pelayaran.<br>
       Skor akhir <b>${G.score}</b> • Kerang ${G.shells} • Logbook ${G.pages}/9 — coba lagi, Penjaga!`;
  $('end').classList.remove('hidden');
  if (won) sfx.success(); else sfx.thunder();
}

function groundAt(x, z, y) {
  let g = groundHeight(x, z);
  for (const t of lh.towers) {
    if (dist2d(x, z, t.isl.light.x, t.isl.light.z) < 6) {
      const tg = towerGround(t, x, z, y);
      if (tg !== null) g = Math.max(g, tg);
    }
  }
  return g;
}

function collectLanterns(x, z, radius) {
  for (const l of islandData.lanterns) {
    if (l.taken || dist2d(x, z, l.x, l.z) > radius) continue;
    l.taken = true; l.mesh.visible = false; G.lanterns++; sfx.pickup();
    hud.toast(`🏮 Lentera Badai ${G.lanterns}/27 terkumpul! +75 skor`);
    checkAchievements(G, hud.toast);
  }
}
function updateWalk(dt) {
  const fwd = { x: -Math.sin(camera.yaw), z: -Math.cos(camera.yaw) };
  const right = { x: -fwd.z, z: fwd.x };
  let mx = 0, mz = 0;
  if (down('w', 'arrowup')) { mx += fwd.x; mz += fwd.z; }
  if (down('s', 'arrowdown')) { mx -= fwd.x; mz -= fwd.z; }
  if (down('d', 'arrowright')) { mx += right.x; mz += right.z; }
  if (down('a', 'arrowleft')) { mx -= right.x; mz -= right.z; }
  const moving = Math.hypot(mx, mz) > 0.01;
  const sprinting = moving && down('shift') && G.stamina > 0.02;
  const maxStamina = 1 + G.upgrades.stamina * 0.35;
  G.stamina = clamp(G.stamina + (sprinting ? -dt * 0.24 : dt * 0.16), 0, maxStamina);
  const speed = sprinting ? 8.4 : 5.3;
  player.speed = moving ? speed : 0;
  if (moving) {
    const len = Math.hypot(mx, mz); mx /= len; mz /= len;
    player.heading = angleLerp(player.heading, Math.atan2(mx, mz), Math.min(1, dt * 11));
    const nx = player.x + mx * speed * dt, nz = player.z + mz * speed * dt;
    const gNew = groundAt(nx, nz, player.y);
    const blockedBySea = gNew < -0.55 && player.grounded;
    const blockedByCliff = player.grounded && gNew - player.y > 1.15;
    if (!blockedBySea && !blockedByCliff) { player.x = nx; player.z = nz; }
    else if (!blockedBySea) { // geser menyusuri tebing
      if (groundAt(nx, player.z, player.y) - player.y <= 1.15) player.x = nx;
      else if (groundAt(player.x, nz, player.y) - player.y <= 1.15) player.z = nz;
    }
    for (const c of islandData.colliders) {
      const d = dist2d(player.x, player.z, c.x, c.z);
      if (d < c.r && d > 0.001 && player.y < groundHeight(c.x, c.z) + 4) {
        player.x = c.x + (player.x - c.x) / d * c.r;
        player.z = c.z + (player.z - c.z) / d * c.r;
      }
    }
    for (const t of lh.towers) { // badan menara padat kecuali di tangga/galeri
      const d = dist2d(player.x, player.z, t.isl.light.x, t.isl.light.z);
      if (d < 2.75 && d > 0.001 && player.y < t.galleryY - 0.6) {
        player.x = t.isl.light.x + (player.x - t.isl.light.x) / d * 2.75;
        player.z = t.isl.light.z + (player.z - t.isl.light.z) / d * 2.75;
      }
    }
  }
  const ground = groundAt(player.x, player.z, player.y);
  if (!player.grounded || player.y > ground + 0.02) {
    player.vy -= 17 * dt;
    player.y += player.vy * dt;
    if (player.y <= ground) { player.y = ground; player.vy = 0; player.grounded = true; }
  } else {
    player.y = lerp(player.y, ground, Math.min(1, dt * 14));
    if (Math.abs(player.y - ground) < 0.03) player.y = ground;
    player.grounded = true;
  }
  collectLanterns(player.x, player.z, 3.2);
  // pickup
  for (const p of islandData.pickups) {
    if (p.taken) continue;
    if (dist2d(player.x, player.z, p.x, p.z) < 1.7 && Math.abs(player.y - p.baseY) < 2.4) {
      p.taken = true; p.mesh.visible = false; sfx.pickup();
      if (p.type === 'oil') { G.oil++; hud.toast(`🛢 Jeriken minyak lampu +1 (total ${G.oil})`); }
      if (p.type === 'repair') { G.hull = clamp(G.hull + 45, 0, 100); hud.toast('🧰 Kit perbaikan: lambung perahu +45'); }
      if (p.type === 'shell') { G.shells++; hud.toast(`🐚 Kerang +1 (total ${G.shells}) — tukar upgrade di bengkel Tanjung Emas`); }
      if (p.type === 'page') { G.pages++; hud.dialog('📖 HALAMAN LOGBOOK', LOGBOOK_PAGES[p.island]); dialogTimer = 8; }
      checkAchievements(G, hud.toast);
    }
  }
  // mode arahkan beam di galeri menara belum menyala
  aimingIndex = -1;
  lh.towers.forEach((t, i) => {
    if (!G.lit[i] && dist2d(player.x, player.z, t.isl.light.x, t.isl.light.z) < 3.7 &&
        player.y > t.galleryY - 1.2) aimingIndex = i;
  });
  if (aimingIndex >= 0) {
    const t = lh.towers[aimingIndex];
    const rot = (down('q') ? 1 : 0) - (down('e') ? 1 : 0);
    t.beamAngle += rot * dt * 0.85;
    player.heading = angleLerp(player.heading, t.beamAngle, Math.min(1, dt * 6));
    const diff = beamAlignment(t);
    if (down('f') && diff < 7) {
      if (G.oil > 0) {
        G.beamHold += dt;
        if (G.beamHold >= 1.6) { G.beamHold = 0; lightTower(aimingIndex); }
      } else if (!G._oilWarned) {
        G._oilWarned = true;
        hud.toast('🛢 Minyak lampu habis! Ambil jeriken merah di desa/demaga pulau ini.');
        setTimeout(() => { G._oilWarned = false; }, 5000);
      }
    } else G.beamHold = Math.max(0, G.beamHold - dt * 1.5);
  } else G.beamHold = 0;
}

function updateSail(dt) {
  const diff = DIFFICULTY[G.difficulty];
  const stormLevel = 1 - G.stormLeft / diff.stormSeconds;
  G.windAngle = -2.25 + Math.sin(elapsed * 0.021) * 0.55 + stormLevel * 0.4;
  G.windSpeed = diff.wind * (0.85 + stormLevel * 0.9 + Math.sin(elapsed * 0.13) * 0.12);
  const windFactor = 0.42 + 0.8 * Math.max(0, Math.cos(boatState.heading - G.windAngle));
  const maxSpeed = 13.5 * (1 + G.upgrades.sail * 0.18) * windFactor * G.windSpeed;
  if (down('w', 'arrowup')) boatState.speed += (maxSpeed - boatState.speed) * dt * 0.45;
  else if (down('s', 'arrowdown')) boatState.speed += (-3.2 - boatState.speed) * dt * 0.8;
  else boatState.speed *= Math.pow(0.55, dt);
  boatState.rudder = (down('a', 'arrowleft') ? 1 : 0) - (down('d', 'arrowright') ? 1 : 0);
  boatState.heading += boatState.rudder * dt * 0.62 * clamp(Math.abs(boatState.speed) / 7, 0.25, 1) *
    Math.sign(boatState.speed || 1);
  const nx = boatState.x + Math.sin(boatState.heading) * boatState.speed * dt;
  const nz = boatState.z + Math.cos(boatState.heading) * boatState.speed * dt;
  const depth = terrainHeight(nx, nz);
  damageCooldown -= dt;
  if (depth > -0.85) { // kandas di perairan dangkal
    if (Math.abs(boatState.speed) > 4 && damageCooldown <= 0) {
      G.hull = clamp(G.hull - 9, 0, 100); damageCooldown = 1.4; sfx.thud();
      hud.toast(`💥 Lambung menghantam karang dangkal! Lambung ${Math.round(G.hull)}/100`);
    }
    boatState.speed *= 0.35;
  } else { boatState.x = nx; boatState.z = nz; }
  for (const rock of islandData.seaRocks) {
    const d = dist2d(boatState.x, boatState.z, rock.x, rock.z);
    if (d < rock.r + 1.6 && d > 0.001) {
      boatState.x = rock.x + (boatState.x - rock.x) / d * (rock.r + 1.6);
      boatState.z = rock.z + (boatState.z - rock.z) / d * (rock.r + 1.6);
      if (Math.abs(boatState.speed) > 3.5 && damageCooldown <= 0) {
        G.hull = clamp(G.hull - 12, 0, 100); damageCooldown = 1.4; sfx.thud();
        hud.toast(`💥 Menabrak karang! Lambung ${Math.round(G.hull)}/100 — cari kit perbaikan 🧰`);
      }
      boatState.speed *= 0.4;
    }
  }
  if (G.hull <= 0) { // lambung bocor: kembali ke dermaga terdekat, hull dipulihkan sebagian
    const dock = nearestDock(boatState.x, boatState.z);
    moorBoat(dock.isl); G.hull = 45; G.mode = 'walk';
    player.x = dock.end.x; player.z = dock.end.z; player.y = groundHeight(player.x, player.z);
    hud.toast('🆘 Lambung bocor! Nelayan menarikmu ke dermaga terdekat. Lambung ditambal seadanya (45).', 5);
    sfx.thunder();
  }
  collectLanterns(boatState.x, boatState.z, 6.5);
  player.x = boatState.x; player.z = boatState.z;
  player.heading = boatState.heading;
  checkAchievements(G, hud.toast);
}

function objectiveInfo() {
  const ti = targetIndex();
  const near = nearestIsland(player.x, player.z);
  let objective, questSub, targetText, targetBearing = null;
  if (ti < 0) {
    objective = '🌟 Semua 9 mercusuar menyala — rute aman!';
    questSub = 'Badai lewat, kapal-kapal selamat';
    targetText = '🎯 Selesai!';
  } else {
    const t = ISLANDS[ti];
    const dist = Math.round(dist2d(player.x, player.z, t.light.x, t.light.z));
    targetText = `🎯 ${t.name} • ${dist} m`;
    targetBearing = (Math.atan2(t.light.x - player.x, -(t.light.z - player.z)) * 180 / Math.PI + 360) % 360;
    if (aimingIndex === ti) {
      objective = `🔦 Arahkan beam ${t.name} ke penanda emas, tahan F!`;
      questSub = `☑ Berlayar  ☐ Panjat  ☐ Beam ${G.litCount}/9 • 🏮 ${G.lanterns}/27 • minyak ${G.oil}`;
    } else if (G.mode === 'sail') {
      objective = `⛵ Berlayar ke ${t.name} (${dist} m) — ikuti pita rute menyala`;
      questSub = `Mercusuar ${G.litCount}/9 • 🏮 Lentera Badai ${G.lanterns}/27 di pita rute • hindari karang`;
    } else if (near.index === ti && near.dist < t.r * 1.25) {
      objective = `🧗 Panjat tangga spiral mercusuar ${t.name}!`;
      questSub = `Mercusuar ${G.litCount}/9 • 🏮 ${G.lanterns}/27 • bawa 1 minyak (punya ${G.oil})`;
    } else {
      objective = `⚓ Naik perahu, ikuti 27 Lentera Badai ke ${t.name}`;
      questSub = `☑ Berlayar  ☑ Panjat  ☐ Beam ${G.litCount}/9 • 🏮 ${G.lanterns}/27 • ${near.island.name}`;
    }
  }
  const windDeg = ((Math.atan2(Math.sin(G.windAngle), -Math.cos(G.windAngle)) * 180 / Math.PI) + 360) % 360;
  const windNames = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
  return {
    objective, questSub, targetText, targetIndex: ti, targetBearingDeg: targetBearing,
    windText: `💨 Angin ke ${windNames[Math.round(windDeg / 45) % 8]}`,
  };
}

function updatePrompt() {
  if (SHOT) { hud.prompt(null); return; }
  if (G.mode !== 'walk' && G.mode !== 'sail') { hud.prompt(null); return; }
  if (aimingIndex >= 0) { hud.prompt(null); return; }
  if (G.mode === 'walk') {
    if (dist2d(player.x, player.z, boatState.x, boatState.z) < 11)
      hud.prompt('Tekan <b>E</b> — naik perahu layar ⛵');
    else if (dist2d(player.x, player.z, npcPos.x, npcPos.z) < 4.2)
      hud.prompt('Tekan <b>E</b> — bicara dengan Penjaga Tua 🧓');
    else if (dist2d(player.x, player.z, upgradePos.x, upgradePos.z) < 5)
      hud.prompt('Tekan <b>E</b> — Bengkel Dermaga ⚓ (upgrade pakai kerang)');
    else hud.prompt(null);
  } else {
    const dock = nearestDock(boatState.x, boatState.z);
    hud.prompt(dock.dist < 17 ? `Tekan <b>E</b> — turun di dermaga ${dock.isl.name} ⚓` : null);
  }
}

// ---------- panggung screenshot deterministik ----------
function stageShot(name) {
  $('menu').classList.add('hidden');
  G.mode = 'walk';
  G.stormLeft = DIFFICULTY.normal.stormSeconds * 0.87;
  npc.group.visible = true;
  const F = isl0.nextDir, R = { x: -F.z, z: F.x }; // F = arah rantai pulau (timur laut), R = tenggara
  if (name === 'cover') {
    // COVER v4: penjaga BESAR kiri-depan di ujung dermaga (wajah 3/4, lentera diangkat),
    // PERAHU LAYAR BESAR kanan di air tenggara di atas pita rute menyala yang melengkung
    // dari dermaga menuju pulau berikutnya, mercusuar merah-putih besar tengah-belakang
    // dengan beam amber diagonal kanan-atas, pasar dermaga + gerbang TANJUNG EMAS +
    // warga di tengah, rantai pulau ke horizon. Kamera rendah barat daya, FOV 54.
    G.lit[0] = true; G.litCount = 1;
    G.oil = 2; G.shells = 7; G.pages = 1; G.lanterns = 4;
    const dd = isl0.dockDir, side = { x: dd.z, z: -dd.x };
    const at = (along, s) => ({ x: isl0.dock.x + dd.x * along + side.x * s,
                                z: isl0.dock.z + dd.z * along + side.z * s });
    const p = at(8, 0.6);
    player.x = p.x; player.z = p.z; player.y = DECK_Y;
    player.heading = -0.3; // badan ke rute, wajah 3/4 ke kamera (kepala diputar di loop)
    keeper.group.scale.setScalar(1.42); // subjek besar kiri-depan, pasar+perahu tetap terbaca
    boatState.x = 6; boatState.z = 40; // air selatan dekat rute, lebih dekat ke kamera
    boatState.heading = 2.4; boatState.speed = 6; G.windAngle = 0.6; // layar broadside ke kamera
    boat.group.scale.setScalar(1.5);
    npcPos.x = -27; npcPos.z = 20.5; // penjaga tua di pasar dermaga
    npc.group.position.set(npcPos.x, groundHeight(npcPos.x, npcPos.z), npcPos.z);
    lh.towers[0].beamAngle = 1.78; // beam ke timur = diagonal kanan-atas frame
    lh.towers[0].beamGroup.rotation.x = -0.13;
    cam.fov = 54; cam.updateProjectionMatrix();
    shotCamera = { // lebih dekat ke penjaga; papan dermaga kini kecil di latar kiri
      pos: new THREE.Vector3(player.x - F.x * 11 + R.x * 3.4, 5.2,
        player.z - F.z * 11 + R.z * 3.4),
      look: new THREE.Vector3(player.x + F.x * 40 + R.x * 8, 6.2,
        player.z + F.z * 40 + R.z * 8),
    };
  } else if (name === 'beam') {
    // BEAM+MAP: penjaga kiri-depan menatap mercusuar, beam amber diagonal kanan,
    // peta besar di kanan (tidak menutup beam/penjaga).
    G.lit[0] = G.lit[1] = G.lit[2] = true; G.litCount = 3;
    lh.towers[0].beamAngle = -2.55; // beam menyapu kiri-atas, bebas dari peta di kanan-bawah
    lh.towers[0].beamGroup.rotation.x = -0.16;
    const dd = isl0.dockDir, side = { x: dd.z, z: -dd.x };
    player.x = isl0.dock.x + dd.x * 8 + side.x * 0.6;
    player.z = isl0.dock.z + dd.z * 8 + side.z * 0.6;
    player.y = DECK_Y;
    player.heading = -0.3; // wajah 3/4 ke kamera, bukan membelakangi
    keeper.group.scale.setScalar(1.45);
    moorBoat(isl0);
    G.oil = 2; G.shells = 7; G.pages = 1; G.lanterns = 7;
    cam.fov = 54; cam.updateProjectionMatrix();
    shotCamera = { // mercusuar kiri-tengah, beam di langit kiri, peta kanan-bawah
      pos: new THREE.Vector3(player.x - F.x * 9 + R.x * 2.6, 3.0,
        player.z - F.z * 9 + R.z * 2.6),
      look: new THREE.Vector3(player.x + F.x * 34 + R.x * 3, 8.5,
        player.z + F.z * 34 + R.z * 3),
    };
    bigMapOpen = true;
    $('bigmap').style.display = 'grid';
    $('mapbox').style.display = 'none'; // peta besar menggantikan minimap di shot ini
    $('mute').style.display = 'none';
  } else if (name === 'sail') {
    // SAIL: perahu besar kiri-depan di atas pita rute menyala, pulau tujuan
    // (Karang Layar, berlabel target) tengah-kanan, beam pulau menyala di belakang.
    G.lit[0] = G.lit[1] = true; G.litCount = 2;
    G.mode = 'sail'; G.oil = 2; G.shells = 11; G.pages = 2; G.lanterns = 9;
    boatState.x = 226; boatState.z = -108; // di segmen rute lepas pantai Pulau Sirih -> dermaga Karang Layar
    boatState.heading = Math.atan2(266 - 226, -140 + 95);
    boatState.speed = 9; G.windAngle = 0.4;
    boat.group.scale.setScalar(1.12);
    player.x = boatState.x; player.z = boatState.z; player.heading = boatState.heading;
    const hd = boatState.heading;
    const fwd = { x: Math.sin(hd), z: Math.cos(hd) }, right = { x: -fwd.z, z: fwd.x };
    cam.fov = 54; cam.updateProjectionMatrix();
    shotCamera = {
      pos: new THREE.Vector3(boatState.x - fwd.x * 16 + right.x * 8, 6.5,
        boatState.z - fwd.z * 16 + right.z * 8),
      look: new THREE.Vector3(boatState.x + fwd.x * 55, 8, boatState.z + fwd.z * 55),
    };
  } else if (name === 'walk') {
    // WALK: penjaga memanjat tangga spiral, desa+pasar padat dan laut di belakang bawah.
    G.oil = 1; G.shells = 4; G.lanterns = 2;
    const t = lh.towers[0];
    const prog = 0.6, ang = t.startAng + prog * t.totalAng, r = 3.45 - prog * 0.35;
    player.x = isl0.light.x + Math.sin(ang) * r;
    player.z = isl0.light.z + Math.cos(ang) * r;
    player.y = t.baseY + 1.1 + prog * (t.galleryY - t.baseY - 1.1);
    player.heading = ang + Math.PI / 2;
    keeper.group.scale.setScalar(1.02);
    moorBoat(isl0);
    cam.fov = 54; cam.updateProjectionMatrix();
    shotCamera = {
      pos: new THREE.Vector3(player.x + Math.sin(ang) * 11.5 + Math.cos(ang) * 4.5, player.y + 2.4,
        player.z + Math.cos(ang) * 11.5 - Math.sin(ang) * 4.5),
      look: new THREE.Vector3(player.x - Math.sin(ang) * 3.5, player.y + 1.4,
        player.z - Math.cos(ang) * 3.5),
    };
  }
  G.score = computeScore(G);
}
if (SHOT) { stageShot(SHOT); upgradeSign.visible = false; }

// ---------- loop utama ----------
const clock = new THREE.Clock();
const camTarget = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  const playing = G.mode === 'walk' || G.mode === 'sail';
  if (playing && !SHOT) {
    G.time += dt;
    G.stormLeft -= dt;
    if (G.stormLeft <= 0) { G.stormLeft = 0; endGame(false); }
    if (G.mode === 'walk') updateWalk(dt); else updateSail(dt);
    G.score = computeScore(G);
    saveTimer += dt;
    if (saveTimer > 6) { saveTimer = 0; saveGame(G, player, boatState); }
    if (dialogTimer > 0) { dialogTimer -= dt; if (dialogTimer <= 0) hud.dialog(null, null); }
  }
  const stormLevel = clamp(1 - G.stormLeft / DIFFICULTY[G.difficulty].stormSeconds, 0, 1);
  const waveAmp = DIFFICULTY[G.difficulty].wave * (0.75 + stormLevel * 1.5);

  // perahu + penjaga di kemudi saat berlayar
  const bobY = waveHeight(boatState.x, boatState.z, elapsed, waveAmp);
  boat.group.position.set(boatState.x, bobY + 0.12, boatState.z);
  boat.group.rotation.set(
    Math.sin(elapsed * 0.9 + boatState.x * 0.05) * 0.022 * waveAmp,
    boatState.heading,
    Math.cos(elapsed * 0.75 + boatState.z * 0.05) * 0.03 * waveAmp -
      boatState.rudder * clamp(boatState.speed / 13, 0, 1) * 0.07);
  updateBoatVisual(boat, { heading: boatState.heading, speed: boatState.speed,
    rudder: boatState.rudder, windAngle: G.windAngle }, dt, elapsed);
  if (G.mode === 'sail') {
    keeper.group.position.set(
      boatState.x - Math.sin(boatState.heading) * 2.35, bobY + 1.05,
      boatState.z - Math.cos(boatState.heading) * 2.35);
    keeper.group.rotation.y = boatState.heading;
    animateKeeper(keeper, 0, dt, elapsed);
  } else {
    const bob = animateKeeper(keeper, G.mode === 'walk' ? player.speed : 0, dt, elapsed, player.grounded);
    if (SHOT === 'cover' || SHOT === 'beam') { keeper.armR.rotation.x = -0.95; keeper.armL.rotation.x = 0.18;
      keeper.head.rotation.y = -0.18; // wajah 3/4 ke kamera
      keeper.lanternGlow.material.opacity = 0.5; keeper.lanternGlow.scale.set(2.1, 2.1, 1); } // lentera diangkat, menyala jelas
    keeper.group.position.set(player.x, player.y + bob, player.z);
    keeper.group.rotation.y = player.heading;
  }
  keeper.lanternLight.intensity = 1.0 + G.upgrades.lantern * 0.55;
  keeper.lanternLight.distance = 15 + G.upgrades.lantern * 7;
  npc.group.rotation.y = angleLerp(npc.group.rotation.y,
    Math.atan2(player.x - npcPos.x, player.z - npcPos.z), Math.min(1, dt * 2));
  animateKeeper(npc, 0, dt, elapsed + 2);
  villagers.forEach((v, i) => animateKeeper(v, 0, dt, elapsed + i * 1.7));

  // dunia hidup
  const anim = islandData.animated;
  if (anim.windmill) anim.windmill.rotation.z += dt * (0.5 + G.windSpeed * 0.5);
  if (anim.bell) anim.bell.rotation.x = Math.sin(elapsed * 1.3) * 0.16;
  anim.flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(elapsed * 9 + i * 2) * 0.22; });
  if (anim.routeMats.length) { // pita rute berdenyut lembut agar terbaca di air
    anim.routeMats[0].opacity = 0.44 + Math.sin(elapsed * 2.2) * 0.07;
    anim.routeMats[1].opacity = 0.95 + Math.sin(elapsed * 2.2) * 0.05;
  }
  anim.buoys.forEach((b) => {
    b.mesh.position.y = waveHeight(b.mesh.position.x, b.mesh.position.z, elapsed, waveAmp);
    b.mesh.rotation.set(Math.sin(elapsed + b.phase) * 0.12, 0, Math.cos(elapsed * 0.8 + b.phase) * 0.12);
  });
  islandData.pickups.forEach((p) => {
    if (p.taken) return;
    p.mesh.position.y = p.baseY + 0.12 + Math.sin(elapsed * 2.4 + p.phase) * 0.12;
    p.mesh.rotation.y += dt * 1.4;
  });
  updateLighthouses(lh, G.lit, G.mode === 'menu' ? 0 : aimingIndex, elapsed, SHOT ? 0 : dt, player);
  if (G.mode === 'menu') lh.towers[0].beamAngle += dt * 0.22;
  applyStorm(scene, world, Math.pow(stormLevel, 1.35), cam.position, dt, elapsed);
  setStormAudio(stormLevel);
  if (stormLevel > 0.68 && playing) {
    lightningTimer -= dt;
    if (lightningTimer <= 0) {
      lightningTimer = 4 + Math.random() * 7;
      $('flash').style.opacity = 0.55;
      setTimeout(() => { $('flash').style.opacity = 0; }, 90);
      setTimeout(() => sfx.thunder(), 450);
    }
  }
  // label target di atas mercusuar tujuan
  const ti = targetIndex();
  if (ti >= 0 && G.mode === 'sail') { // label target hanya saat berlayar (cover/beam bersih)
    if (targetLabelFor !== ti) {
      targetLabelFor = ti;
      const fresh = textSprite(`🎯 ${ISLANDS[ti].name}`, 1.05);
      targetLabel.material.map = fresh.material.map;
      targetLabel.material.needsUpdate = true;
    }
    targetLabel.visible = true;
    targetLabel.position.set(ISLANDS[ti].light.x, lh.towers[ti].lampY + 7.5, ISLANDS[ti].light.z);
  } else targetLabel.visible = false;

  // kamera
  if (shotCamera) {
    cam.position.copy(shotCamera.pos);
    cam.lookAt(shotCamera.look);
  } else if (G.mode === 'menu' || G.mode === 'end') {
    const a = elapsed * 0.07;
    cam.position.set(isl0.x + Math.cos(a) * 62, 20 + Math.sin(elapsed * 0.11) * 4, isl0.z + Math.sin(a) * 62);
    cam.lookAt(isl0.light.x, 11, isl0.light.z);
  } else {
    camera.dist = lerp(camera.dist, camera.targetDist, Math.min(1, dt * 4));
    const focus = G.mode === 'sail'
      ? { x: boatState.x, y: 3.2, z: boatState.z }
      : { x: player.x, y: player.y + 1.9, z: player.z };
    camTarget.set(
      focus.x + Math.sin(camera.yaw) * Math.cos(camera.pitch) * camera.dist,
      focus.y + Math.sin(camera.pitch) * camera.dist,
      focus.z + Math.cos(camera.yaw) * Math.cos(camera.pitch) * camera.dist);
    const minY = groundHeight(camTarget.x, camTarget.z) + 0.7;
    if (camTarget.y < minY) camTarget.y = minY;
    cam.position.lerp(camTarget, Math.min(1, dt * 7));
    cam.lookAt(focus.x, focus.y, focus.z);
  }
  // bayangan matahari mengikuti fokus (snap agar tidak bergetar)
  const fx = Math.round((G.mode === 'sail' ? boatState.x : player.x) / 4) * 4;
  const fz = Math.round((G.mode === 'sail' ? boatState.z : player.z) / 4) * 4;
  world.sun.position.set(fx + SUN_DIR.x * 190, SUN_DIR.y * 190 + 40, fz + SUN_DIR.z * 190);
  world.sun.target.position.set(fx, 0, fz);

  // culling grup pulau jauh agar draw call rendah
  for (const ig of islandData.islandGroups)
    ig.group.visible = Math.hypot(cam.position.x - ig.x, cam.position.z - ig.z) < 470;

  // HUD
  const viewDir = new THREE.Vector3();
  cam.getWorldDirection(viewDir);
  const headingDeg = (Math.atan2(viewDir.x, -viewDir.z) * 180 / Math.PI + 360) % 360;
  const info = objectiveInfo();
  hud.update(G, {
    ...info,
    player: { x: player.x, z: player.z, heading: Math.atan2(Math.sin(player.heading), -Math.cos(player.heading)) },
    boat: { x: boatState.x, z: boatState.z, heading: Math.atan2(Math.sin(boatState.heading), -Math.cos(boatState.heading)) },
    headingDeg, bigMapOpen,
  }, dt);
  updatePrompt();
  if (aimingIndex >= 0 && G.mode === 'walk') {
    const t = lh.towers[aimingIndex];
    const diff = beamAlignment(t);
    const cross = Math.sin(t.beamAngle) * t.isl.nextDir.z - Math.cos(t.beamAngle) * t.isl.nextDir.x;
    hud.bearing(true, cross >= 0 ? -diff : diff, G.beamHold / 1.6, diff < 7);
  } else hud.bearing(false, 0, 0, false);

  renderer.render(scene, cam);
}
frame();

// benda kecil tidak perlu membuang bayangan (hemat shadow pass)
scene.traverse((o) => {
  if (o.isMesh && o.castShadow) {
    o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius < 1.1) o.castShadow = false;
  }
});

// hook QA otomatis
window.__game = {
  step: (dt) => { if (G.mode === 'walk') updateWalk(dt); else if (G.mode === 'sail') updateSail(dt); },
  drawCalls: () => renderer.info.render.calls,
  debugSail: () => ({ depth: terrainHeight(boatState.x, boatState.z),
    rocksNear: islandData.seaRocks.filter((r) => dist2d(boatState.x, boatState.z, r.x, r.z) < 12),
    keys: [...keys], heading: boatState.heading, wind: G.windAngle }),
  G: () => G, player, boatState, towers: lh.towers, islands: ISLANDS,
  start: () => startGame(),
  mode: () => G.mode, litCount: () => G.litCount, aiming: () => aimingIndex, lanterns: islandData.lanterns,
  teleport: (x, z) => { player.x = x; player.z = z; player.y = groundAt(x, z, 60); },
  setPlayerY: (y) => { player.y = y; },
  groundAt, renderer,
};
