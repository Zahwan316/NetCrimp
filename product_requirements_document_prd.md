# Product Requirements Document (PRD)
**Nama Produk:** NetCrimp: Lab Teknisi Jaringan (3D Edition)  
**Versi Dokumen:** 3.0 (3D WebGL Simulation & 3D Visual Novel)  
**Target Platform:** Web Browser (Desktop & Mobile WebGL 2.0)  
**Engine Utama:** Three.js (ES Modules)  
**Model Pengembangan Instruksional:** Lee & Owens (2004)  
**Mata Pelajaran / Materi:** Informatika — Jaringan Komputer (Pengkabelan UTP Straight-Through & Crossover)

---

## 1. Latar Belakang & Tujuan Produk
### 1.1 Masalah Pembelajaran
1. Siswa kesulitan menghafal dan membedakan urutan warna kabel standar **T568A** dan **T568B** (*Straight-Through* vs *Crossover*).
2. Siswa sering kebingungan menganalisis jenis kabel yang dibutuhkan saat menghadapi studi kasus topologi jaringan nyata.
3. Keterbatasan alat praktik fisik (tang *crimping*, konektor RJ45, kabel UTP, *LAN Tester*) dan durasi jam praktikum di laboratorium sekolah membatasi kesempatan praktik mandiri.

### 1.2 Tujuan Produk
Menghadirkan **Multimedia Pembelajaran Interaktif 3D Berbasis Web (Three.js)** yang memadukan pengalaman **3D Visual Novel** dan **Simulasi Praktik Pengkabelan 3D**. Pemain berperan sebagai teknisi magang di ruang bengkel 3D (*NetCrimp Workshop*), berdialog tatap muka dengan karakter klien 3D untuk menganalisis kasus jaringan, lalu merakit dan menguji kabel UTP 3D secara langsung di atas meja kerja dengan umpan balik visual dan audio secara *real-time*.

---

## 2. Target Pengguna
* **Pengguna Utama (Siswa):** Pelajar SMA/SMK pada mata pelajaran Informatika atau Teknik Komputer dan Jaringan (TKJ).
* **Pengguna Sekunder (Guru):** Pendidik yang memerlukan media simulasi praktikum 3D interaktif sebelum siswa menggunakan perangkat fisik.

---

## 3. Ruang Lingkup & Fitur Utama (Functional Requirements)

### 3.1 Sistem 3D Visual Novel & Transisi Kamera Sinematik
* **FR-01 Sudut Pandang Kamera Tatap Muka (*Character Camera Mode*):** Saat memasuki adegan dialog (*Story Intro* & *Story Outro*), kamera Three.js melakukan interpolasi mulus (*smooth lerp/tween*) menghadap langsung ke wajah/setengah badan karakter 3D yang berdiri di depan meja kerja bengkel.
* **FR-02 Karakter 3D Ekspresif:** Menampilkan model karakter 3D (format `.glb`/GLTF) dengan dukungan animasi tulang (*skeletal animation*: *Idle*, *Talking*, *Nodding*, *Celebration*) serta *morph targets/blendshapes* untuk perubahan ekspresi wajah (*Bingung/Panik*, *Netral*, *Senang*).
* **FR-03 Transisi ke Meja Kerja (*Workbench Camera Mode*):** Setelah dialog selesai, kamera berpindah mulus menukik ke arah permukaan meja kerja (*angled top-down view*) untuk memulai simulasi pengkabelan 3D.
* **FR-04 HUD Dialog & Catatan Klien (*Client Memo*):** Overlay HTML/CSS transparan di atas kanvas WebGL untuk menampilkan kotak dialog *typewriter*, tombol *Lanjut/Lewati*, serta tombol ikon *Client Memo* untuk meninjau ulang permintaan klien selama merakit.

### 3.2 Modul Tutorial 3D (Prolog — Mode Akademi)
* **FR-05 Bimbingan Mentor 3D:** Karakter mentor 3D (**Bang Raka**) berdiri di samping meja kerja untuk memperkenalkan objek 3D (kabel UTP, konektor RJ45 transparan, *cable stripper*, tang *crimping*, *LAN Tester*) dengan sorotan cahaya (*rim/outline highlight*) pada objek yang sedang dijelaskan.
* **FR-06 Kontrol Pembelajaran Mandiri (*Self-Paced*):** Pemain dapat mengulang instruksi atau memutar ulang langkah tutorial kapan saja.

### 3.3 Gameplay Simulasi Pengkabelan 3D (Core 3D Mechanics)
* **FR-07 Tahap 1 — Pengupasan (*3D Stripping*):** Pemain mengarahkan alat *stripper* 3D ke jaket luar kabel UTP dan menggesernya untuk memotong jaket kabel, membuka 8 inti kabel berwarna 3D (*procedural tubes/meshes*).
* **FR-08 Tahap 2 — Pengurutan Warna 3D (*3D Wire Sorting*):** Pemain menggunakan interaksi *Raycasting* (*drag-and-drop* pada bidang kerja atau *click-to-swap*) untuk menyusun 8 helai kabel 3D ke dalam 8 jalur pin sesuai standar T568A atau T568B (untuk Ujung A dan Ujung B).
* **FR-09 Tahap 3 — Pemasangan RJ45 & Crimping 3D:** Kabel 3D masuk ke dalam mesh konektor RJ45 transparan, diikuti animasi tang *crimping* 3D yang menjepit pin tembaga konektor saat pemain menekan tombol aksi.
* **FR-10 Tahap 4 — Pengujian (*3D LAN Tester*):**
  * Kedua ujung kabel terpasang ke unit *Master* dan *Remote* *LAN Tester* 3D.
  * Material *emissive* pada 8 titik lampu LED menyala berurutan sesuai sinyal listrik.
  * Jika benar: Lampu menyala sesuai standar (*Straight* atau *Cross*), memicu kamera kembali menghadap ke karakter klien 3D dengan animasi senang.
  * Jika salah: Lampu LED menunjukkan pin yang tertukar/mati disertai *pop-up* diagnosis kesalahan otomatis.

### 3.4 Struktur Chapter & Progresi Cerita
* **FR-11 Prolog (Hari Pertama Magang — Bang Raka):** Tutorial dasar merakit 1x kabel *Straight-Through* (T568B) dengan kartu panduan 3D di atas meja.
* **FR-12 Chapter 1 (Kabel Admin TU — Bu Sari):** Kasus menghubungkan **PC baru ke Switch utama** (*Straight-Through*). Kartu panduan T568B tersedia di meja.
* **FR-13 Chapter 2 (Mabar Tanpa Lag — Kevin):** Kasus menghubungkan **Laptop langsung ke PC tanpa router** (*Crossover*). Kartu panduan disembunyikan dalam tombol *Hint*.
* **FR-14 Chapter 3 (Darurat Lab Komputer — Pak Hendra):** Kasus **Switch ke Switch** terputus akibat salah standar urutan warna (*Troubleshooting* & perakitan ulang *Crossover*).

### 3.5 Sistem Evaluasi & Bantuan
* **FR-15 Buku Saku Digital (*Pocket Guide*):** Modal UI berisi diagram referensi warna T568A/T568B dan tabel aturan perangkat yang dapat diakses kapan saja.
* **FR-16 Kuis Refleksi & Sistem Bintang:** 1 pertanyaan konseptual singkat setelah adegan penutup klien, dilanjutkan layar perolehan skor (1–3 Bintang).

---

## 4. Kebutuhan Non-Fungsional (Non-Functional Requirements)
* **NFR-01 Performa WebGL:** Target minimal **60 FPS** pada desktop dan **30+ FPS** pada perangkat mobile dengan optimasi *draw calls*, penggunaan `InstancedMesh` jika diperlukan, serta pembatasan `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
* **NFR-02 Kejelasan Material & Warna Kabel:** Menggunakan material `MeshStandardMaterial` dengan *roughness* sedang dan tekstur prosedur/kanvas garis strip putih yang tajam agar 8 warna kabel mudah dibedakan di bawah pencahayaan 3D.
* **NFR-03 Umpan Balik Audio:** Efek suara (*SFX*) klik dialog, gesekan *stripper*, jepitan tang *crimping*, dan bunyi *beep* *LAN Tester* menggunakan Web Audio API.

---

## 5. Spesifikasi Logika Warna Kabel (Referensi Teknis)
| Pin | Standar T568A | Standar T568B |
| :--- | :--- | :--- |
| **1** | Putih - Hijau | Putih - Oranye |
| **2** | Hijau | Oranye |
| **3** | Putih - Oranye | Putih - Hijau |
| **4** | Biru | Biru |
| **5** | Putih - Biru | Putih - Biru |
| **6** | Oranye | Hijau |
| **7** | Putih - Cokelat | Putih - Cokelat |
| **8** | Cokelat | Cokelat |

* **Straight-Through (Perangkat Berbeda, misal PC $\leftrightarrow$ Switch):** Ujung 1 = `T568B`, Ujung 2 = `T568B` (atau keduanya `T568A`).
* **Crossover (Perangkat Sejenis, misal PC $\leftrightarrow$ PC, Switch $\leftrightarrow$ Switch):** Ujung 1 = `T568A`, Ujung 2 = `T568B` (atau sebaliknya).