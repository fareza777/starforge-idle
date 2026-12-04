# Laporan Audit Starwright: Horizon Protocol — Ekonomi, Battle & Keterhubungan Sistem

Tanggal: 4 Des 2026 · Kode yang diaudit: `main` @ `2c0aa3d` (sudah termasuk "Economy 3.0")

## Cara audit dilakukan

- Skrip baru: [src/__tests__/gameAudit.test.ts](../src/__tests__/gameAudit.test.ts). Skrip ini hanya berjalan jika diminta:
  `$env:AUDIT=1; npx vitest run src/__tests__/gameAudit.test.ts` (di `npm test` biasa skrip ini dilewati).
- Skrip memakai **engine game yang asli** (`stepInto`, pertarungan, drop, salvage). Tidak ada rumus tiruan.
- Build pemain per sektor memakai kurva "on-curve" yang sama dengan `balanceAudit.test.ts` (hull sesuai sektor, modul Lv ≈ 1,05×sektor, part rare/epic/legendary, skill ≈ 3,8×sektor).
  Build ini diadu dengan boss dan mob tiap sektor dalam 3 gaya main:
  - AFK (autopilot bawaan)
  - autopilot penuh (semua toggle aktif; toggle ini gratis sejak menit pertama)
  - undergeared (1 hull di bawah kurva, modul & skill rendah, part common)
- Hasil mentah ada di `audit/out/*.json` dan `audit/out/run.log`.
- Batasan: biaya build hanya dihitung dalam kredit. Material/alloy dicek secara statis, tidak disimulasikan jam per jam.

---

## Ringkasan vonis

| Pertanyaan | Vonis |
|---|---|
| 1. Semua sistem saling terhubung? | **Sebagian besar YA.** Tidak ada item yang mustahil didapat, dan tidak ada item yang benar-benar tidak terpakai. Ada beberapa sambungan yang putus atau menyesatkan (lihat L1–L4). |
| 2. Ekonomi sehat sampai late game? | **TIDAK.** Ada 3 kebocoran kredit besar, dan kebocoran pertama sudah aktif sejak Sector 01. Dengan kebocoran itu kredit tidak berarti lagi sejak awal. Tanpa kebocoran pun, ritme waktunya terbalik: awal game paling lama, akhir game paling cepat. |
| 3. Battle menantang sampai late game? | **TIDAK.** Pemain on-curve mengalahkan **semua boss S01–S25 dalam 12–33 detik, bahkan AFK.** Satu-satunya kekalahan AFK ada di S17. Item repair tidak pernah dipakai. Deep-Void sudah punya tembok yang baik (mati di depth ~8). |

---

## Temuan, diurutkan dari yang paling parah

### KRITIS

**K1. Salvage part dari boss = mesin uang tanpa batas.** Lokasi: `combatStep.ts:466` (`rollBossPart`) dan `useGameStore.ts:1299` (`salvageShipPart`)
- Boss bisa dibunuh berulang kali (respawn 4,2 detik). Setiap kill punya peluang 35% menjatuhkan part rare, epic, atau legendary.
- Salvage mengembalikan 45% dari `craftCredits` part tersebut, padahal part itu didapat gratis.
- Hasil simulasi (build optimized, farming boss 1 jam):

| Sektor | Kill boss/jam | Part/jam | Kredit dari salvage/jam | Total biaya build sektor itu |
|---|---|---|---|---|
| S01 | 325 | 120 | **513.000** | 10.000 |
| S08 | 325 | 113 | **5,86 juta** | 554.000 |
| S18 | 274 | 78 | **49 juta** | 33 juta |
| S24 | 322 | 125 | **79 juta** | 400 juta (Hull T10 = 68 juta) |

- Ini juga jalan saat offline. Cargo cap offline hanya membatasi inventory, bukan `ownedParts`.
- Perbaikan:
  - Part hasil loot ditandai `looted: true` dan salvage-nya **hanya menghasilkan alloy, 0 kredit**. Refund kredit tetap berlaku untuk part hasil craft.
  - Drop part berulang turun dari 35% ke ~3%.
  - Opsional: maksimal 1 part per boss per hari.

**K2. Planet Uncharted: gratis, cooldown 10 menit, selalu memberi part epic/legendary.** Lokasi: `useGameStore.ts:1529`, `endgameSystems.ts:8–118`
- Tidak ada biaya. Setelah semua blueprint planet ditemukan, setiap eksplorasi tetap memberi part acak ditambah `rewardCredits` penuh.
- Contoh `uncharted_relic` (terbuka setelah boss S02):
  - Memberi part **epic** setiap 10 menit, dengan nilai salvage ≈ 51.750 CR, jadi ~310.000 CR/jam di S02.
  - Pada saat itu Hull T3 masih seharga 24.000.
  - Part epic di S02 juga menggandakan kekuatan pemain.
- `uncharted_omega` (S21): 5,5 juta CR + part legendary (salvage 630 rb) setiap 10 menit, jadi ±37 juta CR/jam.
- Perbaikan:
  - Hadiah penuh hanya pada eksplorasi pertama.
  - Eksplorasi ulang: cooldown 6–8 jam, kredit 10%, tanpa part (atau alloy saja).
  - Atau beri biaya eksplorasi (bahan bakar/alloy).

**K3. Boss tidak menantang untuk pemain on-curve, bahkan AFK.** Lokasi: `combat.ts:426–437`

| Sektor | HP/ATK boss | ATK/HP/Shield pemain on-curve | Waktu menang AFK | Waktu menang autopilot | Undergeared |
|---|---|---|---|---|---|
| S01 | 920 / 18 | 45 / 188 / 132 | 67 dtk | 44 dtk | MENANG |
| S06 | 8.334 / 132 | 592 / 3.997 / 1.686 | 28 dtk | 17 dtk | MENANG |
| S10 | 50.866 / 677 | 2.624 / 12.626 / 5.925 | 25 dtk | 17 dtk | kalah |
| S17 | 711k / 7.789 | 16.706 / 72k / 36k | **KALAH** | 24 dtk | kalah |
| S25 | 16,1 jt / 132k | 283k / 1,93 jt / 1,03 jt | 33 dtk | 20 dtk | kalah |

- Item repair tidak pernah terpakai: HP pemain tidak pernah turun di bawah 45%.
- Serangan boss terlalu kecil dibanding total HP+shield pemain (~22–28 pukulan untuk membunuh pemain). Boss sendiri mati dalam ~15–30 detik.
- Undergeared masih menang di S01–S06, jadi upgrade tidak terasa wajib di awal.
- Taktik boss (target subsystem, ganti weakness, parry) sudah otomatis:
  - `autoTargetSubsystem` aktif secara default (`useGameStore.ts:752`).
  - Toggle lain gratis sejak menit 0.
- **Catatan penting:** `balanceAudit.test.ts` lulus karena memakai rumus perkiraan statis yang menyatakan "AFK kalah". Engine asli membuktikan sebaliknya. Test itu memberi rasa aman yang palsu.
- Perbaikan (angka awal, harus diverifikasi ulang dengan skrip audit):
  - ATK boss ×1,8 dan HP boss ×1,5 (S02+). Target: on-curve + autopilot menang dalam 45–90 detik dengan sisa HP 20–50%; AFK kalah di boss kunci; undergeared kalah sejak S02.
  - Siege Strike memberi damage berbasis % HP maksimum (misalnya 35%), supaya parry benar-benar penting.
  - Toggle autopilot dibuka lewat progres, misalnya `autoMatchWeakness` di Tactical Command Lv20 dan `autoParryAssist` di Lv40 dengan tingkat sukses 70%. Default `autoTargetSubsystem` = off.
  - Ganti estimator statis di `balanceAudit.test.ts` dengan assertion yang memakai engine asli (`runFight` di skrip audit).

### TINGGI

**T1. Kill boss berulang meruntuhkan gerbang material dan kredit.** Lokasi: `combat.ts:449–455`
- Selain part (K1), setiap kill boss memberi:
  - 12× kredit mob e6
  - `rareDropId` 100% (1–3 buah)
  - 70% nav/cipher
  - 45% blueprint
- Pada ~300 kill/jam, farming boss menghasilkan **10–13× kredit/jam** dibanding farming mob e6. Contoh di S10: 1,47 jt vs 118 rb.
- Alloy hull juga datang ±600/jam. Contoh: boss S08 menjatuhkan iridium_bulkhead, padahal Hull T6 hanya butuh 95.
- Akibatnya gerbang skill refining/forging (Lv33–90) bisa dilewati begitu saja.
- Perbaikan: pakai "rearm" boss seperti stronghold siege (90–120 detik), atau hadiah kill berulang hanya 20–25% (rare drop 100% → 20%).

**T2. Deep-Void memberi QP di setiap clear, sehingga semua perk Ascension cepat penuh.** Lokasi: `combatStep.ts:345`
- `qpGain` diberikan di setiap clear, sedangkan mastery core hanya untuk rekor baru.
- Depth 1 bisa di-clear dalam 11,6 detik. Total biaya semua perk Ascension hanya ±127 QP, jadi semua perk bisa penuh dalam 1–2 jam.
- Dampaknya: prestige/Ascension tidak ada artinya, dan bonusnya (+110% ATK, +150% loot) membuat late game semakin mudah.
- Perbaikan: QP hanya untuk depth rekor baru (sama seperti core). Clear ulang cukup memberi Void Essence + kredit 25%.

**T3. Ritme ekonomi terbalik.** Ini tetap berlaku walaupun K1–T2 sudah ditutup.
- Jam farming mob yang dibutuhkan untuk membeli upgrade on-curve per sektor:
  - S01: 18 jam
  - S04: 22 jam
  - S10: 19 jam
  - S11–S18: 1,6–5 jam
  - **S20–S25: 0,5–4 jam**
  - Total ≈ 161 jam
- Artinya awal game paling lama, akhir game paling cepat. Penyebabnya: kredit mob naik 1,425^sektor, lebih cepat daripada kenaikan biaya.
  - Kredit mob S01 e6 hanya ±2 CR/kill (558 CR/jam), sedangkan Hull T2 seharga 4.500.
- Perbaikan:
  - Kredit mob S01–S04 ×2,5–3.
  - Pertumbuhan kredit mob untuk sIdx ≥ 14 diturunkan ke ~1,36, atau harga Hull T8–T10 dan part legendary ×2.
  - Target: setiap sektor butuh 4–10 jam, naik perlahan.

**T4. Offline memperkuat K1 dan T1.** Lokasi: `catchUp.ts` / `progression.ts:184`
- Cargo cap hanya membatasi item stack. Part dan kredit dari farming boss offline tidak dibatasi.
- Masalah ini otomatis selesai jika K1 dan T1 diperbaiki.

### SEDANG

**S1. `reqHullTier` pada blueprint part tidak dicek.** Lokasi: `useGameStore.ts:1173`, `ShipyardView.tsx:480`
- Part rare (mk2, `reqHull: 3`) bisa dibuat di Hull 1 seharga 9.500 CR, sehingga ada lonjakan kekuatan di awal.
- Perbaikan: cek `bp.reqHullTier <= max(unlockedHulls)` di store dan di tombol UI.

**S2. Taktik boss sudah otomatis secara default.** Lihat K3: semua toggle gratis dan `autoTargetSubsystem` aktif.

**S3. Test `balanceAudit` menyesatkan.** Lihat K3: estimator statisnya tidak cocok dengan engine.

**S4. Endless Defense dan sink endgame sudah sehat.**
- Musuh naik 1,24^gelombang, sehingga pasti ada tembok.
- Mastery core hanya untuk milestone baru.
- Overclock megastructure naik ×2,15 per tahap, sehingga kredit tetap berguna di endgame.
- Tidak perlu diubah.

### RENDAH (sambungan putus / kerapian)

**L1. `ITEM_FARM_SKILL_MAP` menunjuk skill yang tidak ada.** Lokasi: `shipParts.ts:345–356`
- `drone_robotics` → seharusnya `robotics_drones`. Tombol "lompat ke farm" untuk drone_chassis rusak, padahal drone_chassis dibutuhkan modul Drone.
- `power_core_tuning` (solar_cell_charge) dan `artifact_excavation` (xeno_relic) juga tidak ada.
- `starforge_core_ore → asteroid_mining`, padahal asteroid_mining tidak memproduksinya.

**L2. `boss_blueprint` berjanji membuka tier hull, tapi kodenya tidak melakukan itu.**
- `unlockHullBlueprint` di `combat.ts` tidak dipakai di mana pun.
- `evolveHull` tidak mengonsumsi blueprint. Item ini hanya terpakai di barter.
- Perbaikan: Hull T3+ butuh 1–3 `boss_blueprint` (menjadi sink yang menyambungkan boss → hull), atau ubah deskripsi item.

**L3. `omega_blueprint` hampir tidak punya sink.**
- Hanya dipakai 2 part legendary (38 buah), padahal di endgame drop-nya banyak (45% di setiap kill boss S20+ dan di Deep-Void).
- Usulan: jadikan bahan overclock megastructure atau enhance part legendary di atas +10.

**L4. `claimMission` tidak memvalidasi requirement.** Lokasi: `useGameStore.ts:2056`
- Validasi hanya ada di UI. Store sebaiknya mengecek sendiri.
- Kecil: deskripsi `ach_total_100` menyebut "120".

---

## Keterhubungan sistem (pertanyaan 1)

Alur utama berjalan dan terhubung:

- **Produksi:** Mining/Gas/Salvage → Refining/Forging → alloy untuk modul dan hull → part kapal.
- **Combat:**
  - Combat → drop alloy dan repair → crafting
  - Combat → XP skill combat dan Hull/Shields
- **Pembukaan konten:** boss → skill baru, sektor baru, planet, ekspedisi, megastructure.
- **Story:** misi dan rantai faksi memberi alloy tier berikutnya tepat sebelum dibutuhkan.

Hasil pengecekan statis (semua sumber dan konsumen item di data):

- 0 item yang mustahil didapat.
- 0 item yang benar-benar tanpa konsumen.

Material hull juga sudah bisa di-craft sebelum dibutuhkan. Hull T10 butuh omega alloy dari Refining Lv90 pada S23. Ini berat (±14–35 jam skill), tapi masih wajar.

Masalahnya bukan sambungan yang hilang, tapi **jalan pintas** (K1, K2, T1) yang membuat sambungan-sambungan itu tidak perlu dilewati.

---

## Urutan perbaikan yang disarankan

1. Tutup kebocoran: **K1, K2, T1, T2**. Perubahan data dan sedikit logika, efeknya paling besar.
2. Naikkan kesulitan boss dan buka autopilot lewat progres: **K3, S2**.
3. Ratakan ritme kredit: **T3**.
4. Jalankan ulang `gameAudit` dan sesuaikan angka sampai targetnya tercapai:
   - AFK on-curve kalah di boss kunci.
   - Autopilot menang dalam 45–90 detik.
   - Undergeared kalah sejak S02.
   - Setiap sektor butuh 4–10 jam.
5. Ubah target-target itu menjadi assertion permanen (ganti `balanceAudit.test.ts`).
6. Rapikan **S1, L1–L4**.

---

## UPDATE — Perbaikan yang sudah diterapkan (belum di-commit)

### Kebocoran yang ditutup
| # | Perubahan | Lokasi |
|---|---|---|
| K1 | Part hasil loot boss ditandai `looted` → salvage **0 CR**, hanya 25% alloy. Drop part pada kill berulang 35% → **4%** | `combatStep.ts` (rollBossPart), `useGameStore.ts` (salvageShipPart), `shipParts.ts` (`LOOTED_PART_ALLOY_REFUND`), `types/game.ts` |
| K2 | Planet Uncharted: kunjungan penemuan memberi **blueprint saja (tanpa part gratis)**. Kunjungan ulang setelah semua ditemukan: kredit 10%, cooldown **6 jam** | `endgameSystems.ts` (`getPlanetVisitReward`), `useGameStore.ts`, `StarMapView.tsx` |
| T1 | Kill boss berulang (termasuk Deep-Void): kredit & drop **×0,3**, boss re-arm **30 dtk** (sebelumnya 4,2 dtk) | `combat.ts` (`BOSS_REARM_SEC`, `BOSS_REPEAT_*`), `combatStep.ts` |
| T1b | Boss Gauntlet: re-arm **4 jam** setelah clear (sebelumnya bisa diulang langsung, jalan pintas farming boss) | `phase4Systems.ts` (`GAUNTLET_REARM_MS`), state `gauntletCooldowns` (ikut save/load), `CombatView.tsx` |
| T2 | Deep-Void: QP **hanya untuk depth rekor baru** | `combatStep.ts` |
| S1 | `reqHullTier` blueprint sekarang dicek saat craft | `useGameStore.ts` (craftShipPart) |

### Boss lebih menantang
- HP/Shield boss ×2,8, ATK ×1,25 (S01 lebih ramah: HP ×1,4, ATK ×1,0) — `combat.ts` (`BOSS_HP_TUNE`, `BOSS_ATK_TUNE`).
- **Siege Strike yang tidak di-parry memotong minimal 32% dari total HP+Shield** (S01: 16%) → parry benar-benar wajib.
- **Autopilot harus dibuka lewat Tactical Command**: Auto-Cycle Subsystem Lv10, Auto-Match Weakness Lv25, Auto-Parry Lv45. Toggle yang terkunci tampil 🔒 di UI.
- Deep-Void memakai tuning lebih ringan (HP ×1,6) karena sudah naik 1,18×/depth.

### Hasil engine sesudah perbaikan (build on-curve kecuali disebut)
| | Sebelum | Sesudah |
|---|---|---|
| Boss on-curve, main aktif (parry & ganti senjata) | menang 13–44 dtk, HP hampir utuh | **menang 24–77 dtk, sisa HP 25–79%** (S01–S16, S18–S24) |
| Boss on-curve AFK | menang di 24/25 boss | **kalah di 13 boss**, sisanya menang tipis (sisa 5–36%) |
| Undergeared | menang S01–S06 | **kalah S02–S25** |
| S17 & S25 | mudah | **boss penjaga**: butuh build di atas kurva (±16 jam & ±11 jam farming ekstra) |
| Farming boss vs mob | 10–13× lebih untung + salvage hingga 79 jt CR/jam | **≈ 1× mob, salvage 0** |
| Deep-Void (build terbaik S25) | menang s/d depth 5 | menang s/d depth 3, lebih dalam butuh megastructure/mastery/ascension |

### Test
- `balanceAudit.test.ts` sekarang memakai engine asli (RNG ber-seed): boss wajib taktik, AFK & undergeared kalah, farming boss ≤ farming mob, salvage loot 0 CR, tembok Deep-Void, plus test regresi untuk planet/salvage/gauntlet/reqHullTier/QP.
- `phase4.test.ts`: autopilot terkunci sampai level Tactical Command.
- Hasil: **60 test lulus**, `npm run build` sukses, UI dicek di browser (tanpa error console).

### T3 — Ritme kredit diratakan
- Kredit mob, boss & Deep-Void dikali `sectorCreditScale` = 2,5 × 0,9265^(sektor−1): **×2,5 di S01 → ×1,0 di S13 → ×0,4 di S25** (`combat.ts`, `phase6Endgame.ts`).
- Jam farming mob untuk upgrade on-curve (termasuk upgrade ekstra untuk boss penjaga):

| Kelompok | Sebelum | Sesudah |
|---|---|---|
| S01–03 | 36 j | 12 j |
| S04–06 | 42 j | 23 j |
| S07–09 | 17 j | 12 j |
| S10–12 | 31 j | 26 j |
| S13–15 | 10 j | 11 j |
| S16–18 | 9 j | 34 j (termasuk gate S17) |
| S19–21 | 15 j | 24 j |
| S22–25 | 4 j | 38 j (termasuk boss final) |
| **Total** | ~161 j (late game paling cepat) | **~180 j, paruh kedua lebih lama dari paruh pertama** |

- Lonjakan di S04, S10, S19 berasal dari model build yang membeli semua part rarity baru sekaligus; pemain sungguhan membelinya bertahap.
- Farming boss tetap 0,65–1,5× farming mob.
- Test baru di `balanceAudit.test.ts` mengunci kurva ini: awal < 20 jam, paruh kedua ≥ paruh pertama, tiap kelompok 6–45 jam. **61 test lulus**, build sukses.

### Belum dikerjakan
- L1–L4 (ID skill di tombol farm, `boss_blueprint`, `omega_blueprint`, validasi `claimMission`).
- Catatan save lama: part yang sudah di-loot sebelum update tidak punya tanda `looted`, jadi masih bisa di-salvage jadi kredit sekali.
