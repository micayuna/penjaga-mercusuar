# PENJAGA MERCUSUAR — Nyalakan 9 Mercusuar Sebelum Badai

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/micayuna/penjaga-mercusuar/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/micayuna/penjaga-mercusuar/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)


Game open world 3D realistis (Three.js, senja keemasan sinematik) untuk bounty
make.fun **best-open-world-game**. Kamu penjaga mercusuar di rantai 9 pulau
memanjang — Tanjung Emas, Pulau Sirih, Karang Layar, Teluk Purnama, Pulau
Kenanga, Bukit Ombak, Pulau Rumbia, Tanjung Api, Pulau Senja Raya. Badai besar
mendekat dari barat daya: berlayar antar pulau, jalan kaki menyusuri desa,
panjat tangga spiral tiap menara, putar **beam** ke penanda emas di laut, dan
nyalakan **9 mercusuar** sebelum badai menutup rute.

## Fitur yang berfungsi

- **Dunia terbuka bisa diseberangi**: berlayar dengan perahu layar (angin
  memengaruhi kecepatan, boom mengikuti angin, wake buih, lambung rusak bila
  menabrak karang/perairan dangkal) dan jalan kaki (lari + stamina, lompat,
  animasi kaki/tangan, lentera menyala).
- **9 pulau bernama** dengan desa nelayan, dermaga + papan nama, jalan setapak,
  lampu jalan, dan landmark unik: pasar, kincir angin berputar, menara lonceng,
  pasar ikan, kebun kelapa, gua kristal, rumah panggung, obor batu, gerbang
  patung penjaga.
- **Panjat mercusuar**: tangga spiral luar bisa dinaiki sampai galeri; di sana
  putar beam (Q/E) ke penanda emas, tahan F untuk menyalakan (butuh 1 jeriken
  minyak). Mercusuar menyala permanen dan beam-nya berputar otomatis.
- **Badai hidup**: timer, langit menggelap bertahap, dinding awan badai
  mendekat, ombak membesar, hujan, petir; layar menang/kalah + skor.
- **Sistem**: minyak lampu, kit perbaikan lambung, kerang untuk 3 upgrade di
  Bengkel Dermaga (layar/stamina/lentera), 9 halaman logbook, NPC Penjaga Tua
  dengan dialog petunjuk, pencapaian, simpan progres (localStorage), 3 tingkat
  kesulitan yang mengubah timer/angin/ombak.
- **Peta**: minimap rute putus-putus + ikon mercusuar menyala/mati, peta besar
  (M) dengan nama 9 pulau, kompas strip dengan penanda target.
- **Hidup**: camar terbang, ikan melompat, kunang-kunang, lampu desa menyala
  senja, pelampung rute, suara WebAudio (ombak, angin, lonceng, petir) + mute.

## Kontrol

| Tombol | Fungsi |
|---|---|
| WASD | jalan kaki / berlayar (W maju, A/D kemudi) |
| Shift | lari (stamina) |
| Space | lompat |
| E | naik/turun perahu, bicara, bengkel |
| Q / E | putar beam di galeri |
| Tahan F | nyalakan mercusuar saat beam tepat |
| M | peta besar |
| Esc | jeda |
| Seret mouse / roda | kamera orbit / zoom |

## Struktur file

- `game/index.html` — HUD, menu, panel quest/minimap/kompas
- `game/src/main.js` — loop, gerak, interaksi, badai, menu
- `game/src/world.js` — langit senja, air, awan, camar, hujan
- `game/src/islands.js` — data 9 pulau, terrain, desa, landmark, pickup
- `game/src/character.js` — penjaga anatomis + animasi jalan
- `game/src/boat.js` — perahu layar, layar, wake
- `game/src/lighthouses.js` — menara, tangga spiral, beam, penanda
- `game/src/hud.js` — minimap, peta besar, kompas, dialog
- `game/src/quests.js` — state, skor, pencapaian, upgrade, simpan
- `game/src/input.js` / `game/src/audio.js` — masukan / suara WebAudio
- `game/vendor/three.min.js` — Three.js r128 (vendored, MIT)

Jalankan: `cd game && python3 -m http.server 8080` lalu buka
`http://localhost:8080`. Mode screenshot: `?shot=cover|sail|walk|beam`.
