# Game Design Document (GDD)
**Judul Game:** NetCrimp: Lab Teknisi Jaringan (3D Edition)  
**Genre:** 3D Procedural Simulation & 3D Visual Novel  
**Engine:** Three.js (WebGL)  
**Target Audiens:** Siswa SMA/SMK (Informatika / TKJ)  
**Platform:** Web Browser (Desktop & Mobile)

---

## 1. Visi & Konsep Pengalaman 3D
**NetCrimp** menghadirkan ruang bengkel jaringan 3D interaktif (*NetCrimp Workshop*). Alih-alih menggunakan gambar potret 2D statis, game ini memanfaatkan **kamera sinematik Three.js** yang bergerak dinamis di dalam satu lingkungan 3D yang sama:
1. **Mode 3D Visual Novel:** Kamera menghadap langsung ke seberang meja kerja tempat karakter klien 3D berdiri, bercerita dengan animasi tubuh (*idle/talking*) dan ekspresi wajah (*blendshapes*).
2. **Mode Simulasi Meja Kerja 3D:** Setelah memahami masalah klien, kamera meluncur mulus (*smooth camera transition*) menukik ke atas meja kerja 3D untuk merakit kabel UTP, konektor RJ45, tang *crimping*, dan *LAN Tester*.

---

## 2. Tata Letak Ruang 3D & Koreografi Kamera (*Camera Choreography*)

### 2.1 Tata Letak Adegan 3D (*3D Scene Layout*)
* **Area Latar Belakang:** Dinding bengkel jaringan bernuansa modern-hangat dengan rak router, *server rack* kecil dengan lampu indikator berkedip, dan papan tulis/poster topologi jaringan.
* **Area Tengah (Meja Kerja / *Workbench*):** Meja teknisi bertekstur kayu/matras anti-statis (*ESD mat*) berwarna gelap agar 8 warna kabel UTP terlihat sangat kontras.
* **Area Depan Meja (*Client Spot*):** Posisi berdiri karakter klien 3D (`z = -1.2`) menghadap ke arah pemain (`z = +1.0`).
* **Area Samping Meja (*Mentor Spot*):** Posisi berdiri karakter mentor **Bang Raka** (`x = -1.1, z = -0.8`) saat memberikan panduan atau petunjuk.

### 2.2 Preset Posisi Kamera Three.js
| Nama Preset Kamera | Posisi (`x, y, z`) | Target Lihat (`lookAt`) | Kapan Digunakan |
| :--- | :--- | :--- | :--- |
| `CAM_TITLE` | `(1.8, 1.6, 2.2)` | `(0, 0.9, 0)` | Layar judul berputar perlahan (*slow orbit*) mengelilingi bengkel. |
| `CAM_CHARACTER_CLIENT` | `(0.0, 1.45, 0.65)` | `(0.0, 1.38, -1.2)` | Adegan *Visual Novel* tatap muka langsung ke wajah/dada klien 3D. |
| `CAM_CHARACTER_MENTOR` | `(-0.3, 1.45, 0.65)` | `(-1.1, 1.38, -0.8)` | Saat mentor Bang Raka berbicara atau memberi koreksi. |
| `CAM_WORKBENCH_OVERVIEW` | `(0.0, 1.65, 0.75)` | `(0.0, 0.78, 0.0)` | Pemilihan tipe kabel (*Straight* vs *Cross*) & proses *stripping*. |
| `CAM_WORKBENCH_ZOOM` | `(0.0, 1.25, 0.35)` | `(0.0, 0.78, 0.05)` | Fokus dekat saat menyusun 8 warna kabel 3D dan *crimping* RJ45. |
| `CAM_LAN_TESTER` | `(0.45, 1.20, 0.45)` | `(0.45, 0.80, -0.1)` | Fokus dekat pada 8 lampu LED *LAN Tester* 3D saat pengujian. |

---

## 3. Desain Karakter 3D & Naskah Skenario (*Story Novel*)

### 3.1 Spesifikasi Karakter 3D
* **Format Aset:** `.glb` (GLTF Binary) dengan ukuran ringan (< 3 MB per karakter), gaya visual *stylized low-poly / semi-realistic* bersih.
* **Rigging & Animasi Wajib:**
  * `Idle`: Bernapas halus, gerakan tangan ringan.
  * `Talking`: Gerakan tangan menjelaskan + gerakan rahang/mulut (*lip-sync* sederhana berbasis volume/timer teks).
  * `Happy_Nod`: Mengangguk senang saat kabel berhasil diuji.
* **Morph Targets (Ekspresi Wajah):** `Neutral`, `Worried` (alis berkerut saat melapor masalah), `Happy` (tersenyum saat masalah selesai).

### 3.2 Profil Karakter & Naskah Tiap Chapter

#### **Prolog: Hari Pertama Magang (Tutorial)**
* **Karakter 3D:** **Bang Raka** (Senior Teknisi, mengenakan rompi biru teknisi & kacamata).
* **Kamera:** `CAM_CHARACTER_MENTOR` $\rightarrow$ `CAM_WORKBENCH_ZOOM`
* **Dialog Pembuka:**
  * *Bang Raka (Happy):* "Selamat datang di NetCrimp! Sebelum pegang orderan klien, kakak mau tes dulu dasar perakitan kabel kamu."
  * *Bang Raka (Neutral):* "Kabel UTP punya 8 inti warna dengan standar **T568A** dan **T568B**. Kalau kedua ujungnya memakai standar yang sama, namanya kabel **Straight**."
  * *Bang Raka (Happy):* "Yuk coba rakit satu kabel Straight T568B di meja kerja ini. Panduannya sudah kakak taruh di pojok matras!"

#### **Chapter 1: Koneksi Ruang Tata Usaha**
* **Karakter 3D:** **Bu Sari** (Admin Tata Usaha Sekolah, mengenakan blazer rapi).
* **Kamera:** `CAM_CHARACTER_CLIENT`
* **Dialog Pembuka:**
  * *Bu Sari (Worried):* "Permisi dek, komputer baru di ruang TU belum bisa konek ke jaringan, padahal hari ini harus cetak nilai rapor."
  * *Bu Sari (Neutral):* "Posisinya mau disambungkan dari **PC baru ke Switch utama** di sudut ruangan. Kabel bawaannya kependekan."
  * *Bang Raka (Kamera geser sebentar ke Mentor):* "Perhatikan perangkatnya: **PC ke Switch**—dua perangkat berbeda jenis. Pilih tipe kabel yang tepat di meja!"
* **Solusi Teknis:** Kabel **Straight-Through** (`T568B` – `T568B`). Kartu referensi T568B tersedia di meja 3D.
* **Dialog Penutup (`CAM_CHARACTER_CLIENT`):**
  * *Bu Sari (Happy + Animasi Happy_Nod):* "Alhamdulillah, komputernya langsung terhubung ke server! Terima kasih banyak ya dek!"

#### **Chapter 2: Mabar Tanpa Lag**
* **Karakter 3D:** **Kevin** (Mahasiswa/Gamer, mengenakan hoodie kasual & headphone di leher).
* **Kamera:** `CAM_CHARACTER_CLIENT`
* **Dialog Pembuka:**
  * *Kevin (Worried):* "Bro, tolongin dong! Gue mau mindahin file project video sama game 50GB dari **laptop gue langsung ke PC temen gue**."
  * *Kevin (Neutral):* "Di kosan lagi nggak ada router ataupun switch. Katanya bisa colok langsung antar komputer pakai kabel LAN ya?"
  * *Bang Raka (Mentor):* "Menghubungkan **Laptop ke PC** artinya dua perangkat sejenis. Ingat aturan ujung A dan ujung B-nya!"
* **Solusi Teknis:** Kabel **Crossover** (`T568A` – `T568B`). Kartu referensi disembunyikan di balik tombol *Hint*.
* **Dialog Penutup (`CAM_CHARACTER_CLIENT`):**
  * *Kevin (Happy + Animasi Happy_Nod):* "Gokil, kecepatan transfernya ngebut banget! Makasih banyak bro!"

#### **Chapter 3: Darurat Lab Komputer**
* **Karakter 3D:** **Pak Hendra** (Kepala Lab Komputer, mengenakan kemeja batik/kerja).
* **Kamera:** `CAM_CHARACTER_CLIENT`
* **Dialog Pembuka:**
  * *Pak Hendra (Worried):* "Selamat siang. Koneksi antar **Switch lantai 1 dan Switch lantai 2** di lab komputer tiba-tiba mati total."
  * *Pak Hendra (Neutral):* "Kemarin sempat ada yang mengganti kabel penghubungnya, tapi sepertinya salah urutan warna sehingga tidak terdeteksi."
* **Solusi Teknis:** Menganalisis koneksi **Switch ke Switch** (perangkat sejenis) $\rightarrow$ Merakit ulang kabel **Crossover** (`T568A` – `T568B`) tanpa bantuan kartu otomatis.
* **Dialog Penutup (`CAM_CHARACTER_CLIENT`):**
  * *Pak Hendra (Happy + Animasi Happy_Nod):* "Lampu indikator switch langsung hijau semua! Kerja yang sangat teliti, kamu sudah siap jadi teknisi andal."

---

## 4. Desain Interaksi 3D & Antarmuka HUD

### 4.1 Mekanik Objek Kabel 3D (*Procedural 3D Wires*)
* Setiap helai kabel dirender menggunakan `THREE.TubeGeometry` atau silinder fleksibel berbasis `CatmullRomCurve3` sehingga kabel terlihat melengkung alami keluar dari selubung jaket UTP abu-abu.
* Saat pemain menyusun kabel (`SORTING_END_A` / `SORTING_END_B`), kurva 3D tiap kabel secara halus berpindah koordinat X menuju slot Pin 1–8 di depan mulut konektor RJ45 transparan.
* Konektor RJ45 menggunakan material `MeshPhysicalMaterial` (`transmission: 0.7, opacity: 0.85, transparent: true`) sehingga pemain dapat melihat jelas ujung 8 kabel warna masuk ke jalur pin tembaga di dalamnya.

### 4.2 Overlay HUD (HTML/CSS di Atas Kanvas Three.js)
* **HUD Mode Visual Novel:** Kotak dialog semi-transparan di bagian bawah layar (`pointer-events: auto`), menampilkan nama pembicara, teks *typewriter*, tombol `[Lanjut ▸]`, dan `[Lewati]`.
* **HUD Mode Meja Kerja:**
  * *Top Bar:* Nama Chapter, tombol `[📋 Catatan Klien]`, `[📖 Buku Saku]`, `[📷 Reset Kamera]`, dan `[🔊 Audio]`.
  * *Bottom Toolbar:* Tombol aksi tahap sesuai progres (*Kupas Kabel*, *Selesai Urutkan*, *Tekan Tang Crimping*, *Uji LAN Tester*).
  * *Tooltip 3D-to-2D:* Saat kursor diarahkan ke kabel 3D, label mengambang menampilkan nama warna (misal: `Pin 1: Putih-Oranye`).

---

## 5. Sistem Penilaian & Umpan Balik
* **Bintang 1:** Berhasil merakit kabel hingga lulus uji lampu LED *LAN Tester* 3D.
* **Bintang 2:** Lulus uji *LAN Tester* dengan maksimal 1 kali kesalahan pengujian dan menjawab benar kuis refleksi.
* **Bintang 3:** Tepat memilih tipe kabel (*Straight/Cross*) pada percobaan pertama, lulus uji *LAN Tester* tanpa kesalahan warna, tanpa menggunakan *Hint*, dan menjawab benar kuis refleksi.