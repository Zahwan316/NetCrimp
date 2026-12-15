# AGENTS.md — Panduan Pengembangan NetCrimp: Lab Teknisi Jaringan (3D Three.js Edition)

Dokumen ini berisi konteks arsitektur teknis, standar pemrograman Three.js, sistem kamera *3D Visual Novel*, serta aturan domain pengkabelan jaringan bagi AI coding agent dalam membangun game **NetCrimp**.

## 0. Aturan Wajib Sebelum Eksekusi
* **WAJIB baca `ai_agent_instructions_agents_md.md` (AGENTS.md) terlebih dahulu** sebelum melakukan perubahan kode/asset apa pun, lalu ikuti arsitektur, constraint, dan known issues di dokumen ini.
* Jika menemukan bug render/asset baru, catat gejala, penyebab, dan langkah perbaikan di bagian **Known Issues & Render Notes** agar agent berikutnya tidak mengulang kesalahan.

## 1. Ringkasan Proyek & Arsitektur
* **Nama Proyek:** NetCrimp: Lab Teknisi Jaringan (3D Edition)
* **Engine & Tech Stack:**
  * **3D Engine:** Three.js (ES Modules via Vite atau CDN importmap).
  * **UI / HUD Overlay:** HTML5 + CSS3 (Tailwind CSS atau modular CSS) yang diletakkan di atas `<canvas>` WebGL.
  * **Animasi & Tweening:** `GSAP` atau fungsi interpolasi `THREE.MathUtils.lerp` / `damp` di dalam `requestAnimationFrame` untuk transisi kamera dan pergerakan objek 3D.
  * **Audio:** Web Audio API (sintesis efek suara *typewriter blip*, *strip*, *crimp*, dan *LAN tester beep*).
* **Konsep Inti:** Satu ruang 3D bengkel jaringan (*Workshop Scene*) yang menampung karakter 3D klien/mentor di seberang meja dan peralatan pengkabelan 3D di atas meja kerja. Perpindahan antara mode *Visual Novel* dan mode *Simulasi* dilakukan melalui transisi kamera 3D.

## 2. Struktur Direktori yang Disarankan
```text
/src
  /core
    SceneManager.js      # Inisialisasi Scene, WebGLRenderer, Lighting, Resize handler
    CameraController.js  # Preset kamera (Client, Mentor, Workbench, Tester) & smooth lerp
    AudioManager.js      # Web Audio API SFX (blip dialog, strip, crimp, beep)
  /entities
    Character3D.js       # Loader GLTFLoader (.glb), AnimationMixer (Idle/Talking/Happy), fallback procedural avatar
    CableAssembly3D.js   # Mesh kabel UTP, 8 inti kabel TubeGeometry, konektor RJ45 transparan
    Tools3D.js           # Mesh interaktif Stripper, Tang Crimping, dan LAN Tester 3D (8 LED emissive)
  /gameplay
    CableValidator.js    # Logika standar T568A/T568B, validasi Straight/Cross, diagnosis pin
    InteractionManager.js# THREE.Raycaster untuk hover tooltip, click-to-swap, dan drag kabel 3D
    StateMachine.js      # Alur state dari STORY_INTRO -> WORKBENCH -> STORY_OUTRO -> QUIZ
  /data
    chaptersData.js      # Data skenario Visual Novel (Prolog, Chapter 1-3) & kuis refleksi
  /ui
    HUDManager.js        # Kontrol DOM kotak dialog VN, Client Memo, Buku Saku, & Modal Hasil
  main.js                # Entry point & animation loop
```

## 3. Aturan Implementasi 3D & Three.js (CRITICAL)

### 3.1 Sistem Kamera 3D Visual Novel (`CameraController.js`)
* Kamera **tidak boleh** berpindah secara instan (*hard cut*) kecuali saat inisialisasi awal. Gunakan interpolasi halus pada `camera.position` dan `currentLookAt` di dalam loop `update(delta)`:
  ```javascript
  camera.position.lerp(targetPosition, 1 - Math.exp(-5 * delta));
  currentLookAt.lerp(targetLookAt, 1 - Math.exp(-5 * delta));
  camera.lookAt(currentLookAt);
  ```
* Saat state berada di `STORY_INTRO` atau `STORY_OUTRO`:
  * Jika pembicara adalah Klien (`Bu Sari`, `Kevin`, `Pak Hendra`), arahkan kamera ke `CAM_CHARACTER_CLIENT` (menghadap langsung ke wajah/dada karakter klien 3D).
  * Jika pembicara adalah Mentor (`Bang Raka`), arahkan kamera ke `CAM_CHARACTER_MENTOR`.

### 3.2 Karakter 3D & Fallback Procedural (`Character3D.js`)
* Gunakan `GLTFLoader` untuk memuat model karakter `.glb` dan `THREE.AnimationMixer` untuk memutar klip animasi (`Idle`, `Talking`, `Happy`).
* **Aturan Ketahanan (Fallback):** Jika file `.glb` eksternal belum tersedia saat tahap prototipe awal, agent **wajib** menyediakan generator karakter 3D prosedural (*stylized humanoid* dari primitif Three.js seperti `CapsuleGeometry`, `SphereGeometry`, aksesoris rompi/kacamata, serta mata/mulut yang bisa berubah ekspresi) agar game tetap dapat dijalankan dan diuji sepenuhnya tanpa *broken asset*.

### 3.3 Pemodelan Kabel UTP 3D (`CableAssembly3D.js`)
* **Tekstur Strip Putih:** Buat fungsi `createWireTexture(primaryHex, stripeHex)` menggunakan HTML5 `<canvas>` offscreen yang dijadikan `THREE.CanvasTexture` (dengan pola garis diagonal/memanjang putih-warna) agar kabel campuran seperti `Putih-Oranye` terlihat jelas dari sudut kamera mana pun.
* **Geometri Fleksibel:** Gunakan `THREE.CatmullRomCurve3` dan `THREE.TubeGeometry` untuk 8 inti kabel sehingga saat urutan pin ditukar (`swapWires(idxA, idxB)`), posisi ujung kabel melengkung rapi menuju slot pin konektor RJ45.
* **Konektor RJ45 Transparan:** Gunakan `MeshPhysicalMaterial` atau `MeshStandardMaterial` dengan `transparent: true, opacity: 0.45` sehingga 8 warna kabel di dalam konektor tetap terlihat jelas oleh pemain.

### 3.4 Interaksi Raycasting pada Kabel 3D (`InteractionManager.js`)
* Dukung dua metode interaksi sekaligus di atas kanvas Three.js:
  1. **Click-to-Swap:** Klik kabel pertama (kabel terangkat sedikit pada sumbu Y dan menyala *emissive* tipis sebagai tanda terpilih), lalu klik kabel kedua untuk menukar posisi pinnya.
  2. **Drag-and-Drop:** Geser kabel secara horizontal di atas bidang meja (`THREE.Plane`) untuk menyusun urutan secara langsung.
* Konversi koordinat 3D kabel ke koordinat layar 2D (`vector.project(camera)`) untuk menampilkan *floating tooltip* nama warna kabel saat di-*hover*.

## 4. Aturan Domain Pengkabelan Jaringan (TIA/EIA-568)
Agent **wajib** menggunakan konstanta dan aturan validasi berikut:

```javascript
export const WIRE_COLORS = {
  WG: { id: 'WG', code: 'PH', name: 'Putih-Hijau',   primary: '#FFFFFF', stripe: '#22C55E' },
  G:  { id: 'G',  code: 'H',  name: 'Hijau',         primary: '#22C55E', stripe: null },
  WO: { id: 'WO', code: 'PO', name: 'Putih-Oranye',  primary: '#FFFFFF', stripe: '#F97316' },
  B:  { id: 'B',  code: 'B',  name: 'Biru',          primary: '#2563EB', stripe: null },
  WB: { id: 'WB', code: 'PB', name: 'Putih-Biru',    primary: '#FFFFFF', stripe: '#2563EB' },
  O:  { id: 'O',  code: 'O',  name: 'Oranye',        primary: '#F97316', stripe: null },
  WC: { id: 'WC', code: 'PC', name: 'Putih-Cokelat', primary: '#FFFFFF', stripe: '#78350F' },
  C:  { id: 'C',  code: 'C',  name: 'Cokelat',       primary: '#78350F', stripe: null }
};

export const STANDARDS = {
  T568A: ['WG', 'G', 'WO', 'B', 'WB', 'O', 'WC', 'C'],
  T568B: ['WO', 'O', 'WG', 'B', 'WB', 'G', 'WC', 'C']
};
```

* **Validasi Straight-Through:** `(endA === T568B && endB === T568B)` ATAU `(endA === T568A && endB === T568A)`.
* **Validasi Crossover:** `(endA === T568A && endB === T568B)` ATAU `(endA === T568B && endB === T568A)`.
* **Simulasi LAN Tester 3D:** Nyalakan material `emissive` pada mesh LED *Master* ke-`i` (0–7) dan LED *Remote* pada indeks posisi warna yang sesuai di `endB` secara berurutan tiap 350ms.

## 5. State Machine Permainan
1. `TITLE_SCREEN`: Kamera orbit bengkel 3D, overlay judul & tombol Mulai.
2. `STORY_INTRO`: Kamera menghadap karakter klien/mentor 3D (`CAM_CHARACTER_CLIENT` / `CAM_CHARACTER_MENTOR`), dialog *Visual Novel* berjalan.
3. `CABLE_TYPE_SELECTION`: Kamera berpindah ke `CAM_WORKBENCH_OVERVIEW`, pemain memilih *Straight* atau *Crossover* berdasarkan cerita klien.
4. `STRIPPING`: Klik/geser alat *stripper* 3D untuk mengupas kulit kabel UTP.
5. `SORTING_END_A` $\rightarrow$ `CRIMPING_END_A`: Kamera zoom ke `CAM_WORKBENCH_ZOOM`, susun warna & *crimping* Ujung 1.
6. `SORTING_END_B` $\rightarrow$ `CRIMPING_END_B`: Susun warna & *crimping* Ujung 2.
7. `TESTING`: Kamera berpindah ke `CAM_LAN_TESTER`, jalankan simulasi lampu LED 1–8.
8. `STORY_OUTRO`: Jika lulus tes, kamera kembali menghadap klien 3D (`CAM_CHARACTER_CLIENT`) dengan animasi/ekspresi senang.
9. `QUIZ_AND_RESULT`: Tampilkan 1 pertanyaan refleksi konsep dan layar perolehan bintang (1–3).

## 6. Standar Kinerja & Kualitas
* Selalu bersihkan geometri dan material (`dispose()`) saat berganti *chapter* agar tidak terjadi kebocoran memori WebGL (*memory leak*).
* Pastikan pencahayaan menggunakan kombinasi `AmbientLight` / `HemisphereLight` lembut + `DirectionalLight` dengan bayangan (`castShadow = true`) agar objek kabel di atas meja memiliki kedalaman visual yang jelas.
* Gunakan **Bahasa Indonesia** pada seluruh teks UI, dialog karakter, dan pesan umpan balik pembelajaran.

## 7. Known Issues & Render Notes (Character 3D)
* **Columbina (USDZ) hitam / tanpa tekstur:** USDZLoader bisa menghasilkan material non-PBR atau baseColor sangat gelap sehingga model tampak hitam di lighting scene. Perbaikan: konversi material non-`MeshStandard/Physical` ke `MeshStandardMaterial`, paksa `map.colorSpace = SRGBColorSpace`, naikkan warna dasar gelap saat ada texture map, batasi emissive, dan sediakan fallback ke FBX bila USDZ gagal load. Jangan biarkan material USDZ mentah tanpa normalisasi.
* **Valeriy (GLTF) tekstur tembus/rambut render salah:** penyebab umum adalah pengaturan alpha/depth/side pada material rambut/alis/mata (depthWrite/transparansi/single-side). Perbaikan: untuk material rambut gunakan `alphaTest` cutout (bukan blending penuh), `depthWrite=true`, `DoubleSide` hanya untuk bagian tipis (rambut), dan pastikan texture colorSpace sRGB. Hindari memaksa semua material transparan.
* **Aturan aset karakter:** saat ganti format/model (FBX/USDZ/GLTF), cek di runtime: (1) tekstur terbaca, (2) tidak hitam, (3) rambut/alis tidak hilang, (4) tidak ada face tembus ke dalam. Jika ada folder `public/assets/characters/`, pastikan path `modelUrl/textureBaseUrl` sesuai dan aset tersalin.