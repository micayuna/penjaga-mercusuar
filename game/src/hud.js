// hud.js — panel quest, kompas, minimap rute, peta besar, toast, dialog, dial bearing beam.
import { ISLANDS } from './islands.js';
import { DIFFICULTY, clamp } from './quests.js';

const $ = (id) => document.getElementById(id);
const BOUNDS = { minX: -110, maxX: 1360, minZ: -850, maxZ: 110 };

function projector(w, h, pad) {
  const sx = (w - pad * 2) / (BOUNDS.maxX - BOUNDS.minX);
  const sz = (h - pad * 2) / (BOUNDS.maxZ - BOUNDS.minZ);
  const s = Math.min(sx, sz);
  const ox = (w - (BOUNDS.maxX - BOUNDS.minX) * s) / 2;
  const oz = (h - (BOUNDS.maxZ - BOUNDS.minZ) * s) / 2;
  return {
    s,
    x: (wx) => ox + (wx - BOUNDS.minX) * s,
    y: (wz) => oz + (wz - BOUNDS.minZ) * s,
  };
}

export function drawMap(canvas, G, player, boat, targetIndex, big) {
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const P = projector(w, h, big ? 40 : 12);
  const sea = g.createLinearGradient(0, 0, w, h);
  sea.addColorStop(0, '#1d8fc0'); sea.addColorStop(0.6, '#14719e'); sea.addColorStop(1, '#0d5a8c');
  g.fillStyle = sea; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,220,170,.25)'; g.lineWidth = 1;
  for (let i = 0; i < 26; i++) { // garis gelombang halus
    const y = (i * 47) % h;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 2.5);
    g.stroke();
  }
  // awan badai dari barat daya (kiri bawah)
  const stormLevel = 1 - G.stormLeft / DIFFICULTY[G.difficulty].stormSeconds;
  if (stormLevel > 0.04) {
    const grad = g.createRadialGradient(0, h, 10, 0, h, Math.max(w, h) * stormLevel * 1.15);
    grad.addColorStop(0, 'rgba(52,50,72,.88)'); grad.addColorStop(0.75, 'rgba(70,66,92,.45)');
    grad.addColorStop(1, 'rgba(70,66,92,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  }
  // rute rantai pulau: halo amber + inti putus-putus emas tebal
  for (const [style, width] of [['rgba(255,150,40,.45)', big ? 10 : 8], ['#ffcf6b', big ? 4.5 : 3.8]]) {
    g.strokeStyle = style; g.lineWidth = width;
    g.setLineDash([big ? 13 : 8, big ? 9 : 6]);
    g.beginPath();
    ISLANDS.forEach((isl, i) => {
      const x = P.x(isl.light.x), y = P.y(isl.light.z);
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    });
    g.stroke();
  }
  // rute aktif pemain -> target (putih terang)
  if (targetIndex >= 0) {
    const t = ISLANDS[targetIndex];
    g.strokeStyle = '#ffffff'; g.lineWidth = big ? 4.5 : 3.6;
    g.setLineDash([big ? 4 : 3, big ? 10 : 7]);
    g.beginPath(); g.moveTo(P.x(player.x), P.y(player.z));
    g.lineTo(P.x(t.light.x), P.y(t.light.z)); g.stroke();
  }
  g.setLineDash([]);
  const mapLabels = [];
  // pulau + ikon mercusuar
  ISLANDS.forEach((isl, i) => {
    const x = P.x(isl.x), y = P.y(isl.z), r = Math.max(isl.r * P.s, big ? 17 : 10);
    g.fillStyle = '#f0d9a0';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#3f9e4d';
    g.beginPath(); g.arc(x, y, r * 0.78, 0, 7); g.fill();
    g.fillStyle = '#69b85c';
    g.beginPath(); g.arc(x - r * 0.18, y - r * 0.15, r * 0.45, 0, 7); g.fill();
    g.fillStyle='rgba(20,90,40,.55)';for(let k=0;k<(big?16:7);k++){const aa=k*2.4+i,dd=r*(.25+(k%5)*.13);g.beginPath();g.arc(x+Math.cos(aa)*dd,y+Math.sin(aa)*dd,big?3.2:2,0,7);g.fill()}
    const lx = P.x(isl.light.x), ly = P.y(isl.light.z);
    if (G.lit[i]) {
      const glow = g.createRadialGradient(lx, ly, 1, lx, ly, big ? 30 : 17);
      glow.addColorStop(0, 'rgba(255,220,130,.95)'); glow.addColorStop(1, 'rgba(255,190,70,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(lx, ly, big ? 30 : 17, 0, 7); g.fill();
    }
    // ikon menara belang
    const tw = big ? 9 : 6.5, th = big ? 22 : 15;
    g.fillStyle = '#f7f2e6';
    g.beginPath(); g.moveTo(lx - tw / 2, ly + th / 2); g.lineTo(lx - tw * 0.32, ly - th / 2);
    g.lineTo(lx + tw * 0.32, ly - th / 2); g.lineTo(lx + tw / 2, ly + th / 2); g.fill();
    g.fillStyle = '#b23a30';
    g.fillRect(lx - tw * 0.42, ly - th * 0.08, tw * 0.84, th * 0.2);
    g.fillRect(lx - tw * 0.36, ly - th * 0.42, tw * 0.72, th * 0.17);
    g.fillStyle = G.lit[i] ? '#ffb52e' : '#5a6274';
    g.beginPath(); g.arc(lx, ly - th / 2 - (big ? 5 : 3.5), big ? 5.5 : 4, 0, 7); g.fill();
    g.strokeStyle = i === targetIndex ? '#ffffff' : 'rgba(24,32,52,.7)';
    g.lineWidth = i === targetIndex ? 2.6 : 1.2;
    g.beginPath(); g.arc(lx, ly, big ? 17 : 11, 0, 7); g.stroke();
    if (big) { const off=[[0,24],[-72,-36],[-18,30],[-62,-38],[72,-8],[-58,-40],[58,-42],[-54,-44],[-72,-46]][i];
      mapLabels.push({ x: x + off[0], y: y + off[1], label: `${i + 1}. ${isl.name}` }); }
  });
  g.font = 'bold 17px Georgia'; g.textAlign = 'center';
  for (const L of mapLabels) {
    const twd = g.measureText(L.label).width + 14;
    g.fillStyle = 'rgba(20,26,44,.82)'; g.fillRect(L.x - twd / 2, L.y, twd, 24);
    g.fillStyle = '#ffe9bd'; g.fillText(L.label, L.x, L.y + 17);
  }
  // perahu
  const bx = P.x(boat.x), by = P.y(boat.z);
  g.save(); g.translate(bx, by); g.rotate(boat.heading);
  g.fillStyle = '#fff'; g.strokeStyle = '#8a5f3c'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(0, big ? -11 : -8); g.lineTo(big ? 6 : 4.5, big ? 8 : 6);
  g.lineTo(big ? -6 : -4.5, big ? 8 : 6); g.closePath(); g.fill(); g.stroke();
  g.restore();
  // pemain (panah emas)
  const px = P.x(player.x), py = P.y(player.z);
  g.save(); g.translate(px, py); g.rotate(player.heading);
  g.fillStyle = '#ffb52e'; g.strokeStyle = '#4a2a00'; g.lineWidth = 1.8;
  g.beginPath(); g.moveTo(0, big ? -14 : -10); g.lineTo(big ? 8 : 6, big ? 10 : 7);
  g.lineTo(0, big ? 4 : 3); g.lineTo(big ? -8 : -6, big ? 10 : 7); g.closePath(); g.fill(); g.stroke();
  g.restore();
  // panah utara
  g.fillStyle = '#ffe9bd'; g.font = `bold ${big ? 22 : 15}px Georgia`; g.textAlign = 'center';
  g.fillText('U', w - (big ? 34 : 18), big ? 34 : 22);
  g.beginPath(); g.moveTo(w - (big ? 34 : 18), big ? 42 : 27);
  g.lineTo(w - (big ? 42 : 23), big ? 60 : 38); g.lineTo(w - (big ? 26 : 13), big ? 60 : 38);
  g.closePath(); g.fill();
}

export function createHUD() {
  const dotsEl = $('dots');
  for (let i = 0; i < 9; i++) {
    const d = document.createElement('span');
    d.className = 'dot'; d.textContent = '✦';
    dotsEl.appendChild(d);
  }
  let toastTimer = 0;
  const hud = {
    toast(text, seconds = 3.6) {
      const el = $('toast'); el.textContent = text; el.style.display = 'block';
      toastTimer = seconds;
    },
    prompt(html) {
      const el = $('prompt');
      if (html) { el.innerHTML = html; el.style.display = 'block'; }
      else el.style.display = 'none';
    },
    dialog(who, line) {
      const el = $('dialog');
      if (line) { $('dialogwho').textContent = who; $('dialogline').textContent = line; el.style.display = 'block'; }
      else el.style.display = 'none';
    },
    bearing(show, diffDeg, hold01, aligned) {
      const el = $('bearing');
      el.style.display = show ? 'block' : 'none';
      if (!show) return;
      $('bearingtext').textContent = aligned
        ? '◎ BEAM TEPAT! Tahan F untuk menyalakan'
        : `Putar beam ${diffDeg > 0 ? 'ke kanan ▶' : '◀ ke kiri'} (${Math.abs(Math.round(diffDeg))}°)`;
      $('bearingtext').style.color = aligned ? '#9fe8a8' : '#ffe9bd';
      const zone = $('bearingzone'), needle = $('bearingneedle');
      zone.style.left = '46%'; zone.style.width = '8%';
      const pos = clamp(50 + diffDeg * 1.1, 1, 97);
      needle.style.left = `calc(${pos}% - 2px)`;
      needle.style.background = aligned ? '#7ee08a' : '#ffd98f';
      $('holdfill').style.width = `${hold01 * 100}%`;
    },
    update(G, info, dt) {
      if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').style.display = 'none'; }
      $('objective').textContent = info.objective;
      $('questsub').textContent = info.questSub;
      [...dotsEl.children].forEach((d, i) => d.classList.toggle('on', G.lit[i]));
      const total = DIFFICULTY[G.difficulty].stormSeconds;
      const left = Math.max(0, G.stormLeft);
      $('stormtime').textContent =
        `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
      $('stormfill').style.width = `${clamp((1 - left / total) * 100, 0, 100)}%`;
      $('staminafill').style.width = `${G.stamina * 100}%`;
      $('hullfill').style.width = `${clamp(G.hull, 0, 100)}%`;
      $('hullnum').textContent = Math.round(G.hull);
      $('oil').textContent = G.oil;
      $('shells').textContent = G.shells;
      $('pages').textContent = `${G.pages}/9`;
      $('lanterns').textContent = `${G.lanterns || 0}/27`;
      $('score').textContent = G.score;
      $('wind').textContent = info.windText;
      $('target').textContent = info.targetText;
      drawMap($('minimap'), G, info.player, info.boat, info.targetIndex, false);
      if (info.bigMapOpen) drawMap($('bigmapcv'), G, info.player, info.boat, info.targetIndex, true);
      // kompas strip
      const cv = $('compasscv'), g = cv.getContext('2d');
      g.clearRect(0, 0, 320, 34);
      const heading = info.headingDeg;
      const labels = { 0: 'U', 45: 'TL', 90: 'T', 135: 'TG', 180: 'S', 225: 'BD', 270: 'B', 315: 'BL' };
      g.textAlign = 'center';
      for (let d = -70; d <= 70; d += 5) {
        const deg = ((Math.round((heading + d) / 5) * 5) % 360 + 360) % 360;
        const x = 160 + d * 2.15;
        if (deg % 45 === 0 && x > 20 && x < 300) {
          g.fillStyle = deg === 0 ? '#ffb52e' : '#ffe9bd';
          g.font = 'bold 17px Georgia';
          g.fillText(labels[deg], x, 22);
        } else if (deg % 15 === 0) {
          g.fillStyle = 'rgba(255,233,189,.85)'; g.fillRect(x - 1, 11, 2.5, 10);
        }
      }
      if (info.targetBearingDeg !== null) {
        let rel = ((info.targetBearingDeg - heading + 540) % 360) - 180;
        if (Math.abs(rel) < 72) {
          const x = 160 + rel * 2.15;
          g.fillStyle = '#ffb52e';
          g.beginPath(); g.moveTo(x, 25); g.lineTo(x - 6, 33); g.lineTo(x + 6, 33); g.fill();
        }
      }
      g.fillStyle = '#fff'; g.fillRect(159, 1, 2.5, 8);
    },
  };
  return hud;
}
