// quests.js — aturan main: state, kesulitan, skor, pencapaian, dialog, upgrade, simpan progres.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2d = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export const DIFFICULTY = {
  santai: { label: 'Santai', stormSeconds: 18 * 60, wind: 0.7, wave: 0.7 },
  normal: { label: 'Normal', stormSeconds: 12 * 60, wind: 1.0, wave: 1.0 },
  badai:  { label: 'Badai',  stormSeconds: 8 * 60,  wind: 1.45, wave: 1.5 },
};

export function newGameState(difficulty) {
  return {
    mode: 'menu',            // menu | walk | sail | pause | end
    difficulty,
    time: 0,
    stormLeft: DIFFICULTY[difficulty].stormSeconds,
    lit: new Array(9).fill(false),
    litCount: 0,
    oil: 1, shells: 0, pages: 0, lanterns: 0, score: 0,
    stamina: 1, hull: 100,
    upgrades: { sail: 0, stamina: 0, lantern: 0 },
    achievements: {},
    dialogIndex: 0,
    won: false, finished: false,
    windAngle: -2.2, windSpeed: 1,
    beamHold: 0,
  };
}

export const UPGRADES = [
  { id: 'sail',    name: '⛵ Layar Lebar',     desc: 'Kecepatan berlayar +18% per tingkat', cost: [6, 12, 20] },
  { id: 'stamina', name: '🏃 Sepatu Penjaga',  desc: 'Stamina lari +35% per tingkat',       cost: [5, 10, 16] },
  { id: 'lantern', name: '🏮 Lentera Terang',  desc: 'Cahaya lentera lebih jauh per tingkat', cost: [4, 9, 15] },
];

export const KEEPER_DIALOG = [
  '“Badai terbesar dalam 40 tahun datang dari barat daya, Nak. Kalau 9 mercusuar tidak menyala, tak ada kapal yang berani lewat.”',
  '“Naik perahu di dermaga dengan E. Layar menangkap angin — perhatikan arah angin di panel kiri bawah, jangan melawan angin lurus.”',
  '“Di tiap pulau ada jeriken minyak di desa. Kamu butuh 1 minyak untuk menyalakan satu mercusuar.”',
  '“Panjat tangga spiral sampai galeri. Putar beam dengan Q dan E ke penanda emas di laut, lalu tahan F.”',
  '“Karang di perairan dangkal bisa merobek lambung. Bawa kit perbaikan, dan kumpulkan kerang untuk upgrade di bengkel dermaga ini.”',
  '“Tekan M untuk peta besar. Rute putus-putus emas menunjukkan jalan ke mercusuar berikutnya. Pergilah — senja tidak menunggu.”',
];

export const LOGBOOK_PAGES = [
  'Logbook hal.1 — Tanjung Emas: “Mercusuar pertama dibangun kakekku dari batu karang dan kapur.”',
  'Logbook hal.2 — Pulau Sirih: “Kincir tua masih berputar tiap angin timur datang.”',
  'Logbook hal.3 — Karang Layar: “Lonceng menara berbunyi sendiri saat kabut turun.”',
  'Logbook hal.4 — Teluk Purnama: “Pasar ikan paling ramai saat bulan purnama.”',
  'Logbook hal.5 — Pulau Kenanga: “Bunga kenanga mekar bersamaan dengan lampu pertama.”',
  'Logbook hal.6 — Bukit Ombak: “Di gua bawah bukit, ombak bernyanyi seperti orgel.”',
  'Logbook hal.7 — Pulau Rumbia: “Atap rumbia rumah panggung diganti tiap musim hujan.”',
  'Logbook hal.8 — Tanjung Api: “Batu obor di tanjung menyala merah saat senja.”',
  'Logbook hal.9 — Pulau Senja Raya: “Mercusuar terakhir. Dari sini, seluruh rantai terlihat.”',
];

const ACHIEVEMENTS = [
  ['firstSail', '⛵ Pencapaian: Layar Terkembang — pelayaran pertama!'],
  ['firstLit', '🔦 Pencapaian: Cahaya Pertama — mercusuar pertama menyala!'],
  ['fiveLit', '🌟 Pencapaian: Separuh Rantai — 5 mercusuar menyala!'],
  ['allPages', '📖 Pencapaian: Arsip Penjaga — 9 halaman logbook terkumpul!'],
  ['rich', '🐚 Pencapaian: Kolektor Kerang — 25 kerang terkumpul!'],
  ['lanterns', '🏮 Pencapaian: 27 Lentera Badai — seluruh rute menyala!'],
  ['stormRider', '⛈ Pencapaian: Penunggang Badai — menyalakan lampu di tengah badai!'],
];
export function checkAchievements(G, toast) {
  const got = (id) => {
    if (G.achievements[id]) return;
    G.achievements[id] = true;
    const a = ACHIEVEMENTS.find((x) => x[0] === id);
    if (a) { toast(a[1]); G.score += 200; }
  };
  if (G.mode === 'sail') got('firstSail');
  if (G.litCount >= 1) got('firstLit');
  if (G.litCount >= 5) got('fiveLit');
  if (G.pages >= 9) got('allPages');
  if (G.shells >= 25) got('rich');
  if (G.lanterns >= 27) got('lanterns');
  if (G.litCount > 0 && G.stormLeft < DIFFICULTY[G.difficulty].stormSeconds * 0.25) got('stormRider');
}

export function computeScore(G) {
  const timeBonus = G.won ? Math.round(G.stormLeft) * 2 : 0;
  return G.litCount * 1000 + G.lanterns * 75 + G.shells * 25 + G.pages * 150 + timeBonus +
    Object.keys(G.achievements).length * 200;
}

const SAVE_KEY = 'penjaga-mercusuar-save-v1';
export function saveGame(G, playerPos, boatPos) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      difficulty: G.difficulty, stormLeft: G.stormLeft, lit: G.lit, litCount: G.litCount,
      oil: G.oil, shells: G.shells, pages: G.pages, lanterns: G.lanterns, hull: G.hull, upgrades: G.upgrades,
      achievements: G.achievements, player: playerPos, boat: boatPos,
    }));
  } catch (e) { /* localStorage tidak tersedia */ }
}
export function loadGame() {
  try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; }
  catch (e) { return null; }
}
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
