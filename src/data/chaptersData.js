export const CHARACTER_PROFILES = {
  raka: {
    id: 'raka',
    name: 'Bang Raka',
    role: 'Senior Teknisi',
    skin: '#c08a63',
    hair: '#1d1713',
    shirt: '#2d4660',
    vest: '#356f9f',
    accent: '#d2b078',
    pants: '#2b2f33',
    shoe: '#17191b',
    hairStyle: 'short',
    glasses: true,
    vestStyle: true,
    height: 1.8,
    modelUrl: '/assets/characters/valeriy/scene.gltf',
    modelScale: 1.02,
    modelOffset: { x: 0, y: 0, z: 0 },
    modelRotationY: 0
  },
  sari: {
    id: 'sari',
    name: 'Bu Sari',
    role: 'Admin Tata Usaha',
    skin: '#d4a077',
    hair: '#2a1c17',
    shirt: '#74404f',
    vest: '#8f5566',
    accent: '#d8c7a4',
    pants: '#3a2f2b',
    shoe: '#1d1917',
    hairStyle: 'bun',
    glasses: false,
    blazer: true,
    height: 1.64,
    modelUrl: '/assets/characters/columbina/source/NPC_Avatar_Girl_Catalyst_Columbina.fbx',
    textureBaseUrl: '/assets/characters/columbina/textures/',
    modelFallbackUrl: '/assets/characters/columbina_gltf/scene.gltf',
    modelScale: 1,
    modelOffset: { x: 0, y: 0, z: 0 },
    modelRotationY: 0
  },
  kevin: {
    id: 'kevin',
    name: 'Kevin',
    role: 'Mahasiswa dan Gamer',
    skin: '#c58a60',
    hair: '#1a1511',
    shirt: '#4c5f3e',
    vest: '#5f744e',
    accent: '#e09a3f',
    pants: '#262b2f',
    shoe: '#15181b',
    hairStyle: 'messy',
    headphones: true,
    hoodie: true,
    height: 1.79,
    modelUrl: '/assets/characters/valeriy/scene.gltf',
    modelScale: 1.0,
    modelOffset: { x: 0, y: 0, z: 0 },
    modelRotationY: 0,
    modelTint: '#9fb39a'
  },
  hendra: {
    id: 'hendra',
    name: 'Pak Hendra',
    role: 'Kepala Lab Komputer',
    skin: '#b87a52',
    hair: '#2d2118',
    shirt: '#8b6b41',
    vest: '#a98957',
    accent: '#e4c98f',
    pants: '#2f3234',
    shoe: '#17191a',
    hairStyle: 'short',
    glasses: true,
    batik: true,
    height: 1.72,
    modelUrl: '/assets/characters/zhongli_gltf/scene.gltf',
    modelScale: 1,
    modelOffset: { x: 0, y: 0, z: 0 },
    modelRotationY: 0
  }
};

export const CHAPTERS = [
  {
    id: 'prolog',
    kicker: 'Prolog / Mode Akademi',
    title: 'Hari Pertama Magang',
    shortTitle: 'Hari Pertama Magang',
    client: null,
    mentor: CHARACTER_PROFILES.raka,
    requiredType: 'straight',
    guideCard: 'T568B',
    hintAvailable: false,
    memo:
      'Tes dasar dari Bang Raka: rakit satu kabel straight-through dengan standar T568B. Pastikan kedua ujung memakai urutan yang sama.',
    intro: [
      {
        speaker: 'mentor',
        expression: 'happy',
        text: 'Selamat datang di NetCrimp! Sebelum pegang orderan klien, kakak mau tes dulu dasar perakitan kabel kamu.'
      },
      {
        speaker: 'mentor',
        expression: 'neutral',
        text: 'Kabel UTP punya 8 inti warna dengan standar T568A dan T568B. Kalau kedua ujungnya memakai standar yang sama, namanya kabel straight-through.'
      },
      {
        speaker: 'mentor',
        expression: 'neutral',
        focusTool: 'stripper',
        text: 'Di meja kerja sudah tersedia kabel UTP, konektor RJ45 transparan, stripper oranye untuk mengupas kulit kabel, tang crimping, dan LAN tester.'
      },
      {
        speaker: 'mentor',
        expression: 'happy',
        text: 'Yuk coba rakit satu kabel straight T568B di meja kerja ini. Panduannya sudah kakak taruh di pojok matras!'
      }
    ],
    outro: [
      {
        speaker: 'mentor',
        expression: 'happy',
        text: 'Nah, begitu caranya. Kabel straight buatanmu lulus uji. Sekarang kamu siap menerima klien pertama.'
      }
    ],
    quiz: {
      question: 'Pada kabel straight-through, urutan warna di kedua ujung kabel harus seperti apa?',
      options: [
        { text: 'Sama, memakai satu standar yang konsisten di kedua ujung', correct: true },
        { text: 'Selalu berbeda antara ujung A dan ujung B' },
        { text: 'Acak, asalkan semua pin terisi' }
      ],
      explanation:
        'Straight-through memakai standar yang sama di kedua ujung, misalnya T568B di ujung A dan T568B di ujung B.'
    }
  },
  {
    id: 'chapter-1',
    kicker: 'Chapter 1 / Tata Usaha',
    title: 'Koneksi Ruang Tata Usaha',
    shortTitle: 'Koneksi Ruang Tata Usaha',
    client: CHARACTER_PROFILES.sari,
    mentor: CHARACTER_PROFILES.raka,
    requiredType: 'straight',
    guideCard: 'T568B',
    hintAvailable: false,
    memo:
      'PC baru di ruang Tata Usaha harus tersambung ke switch utama. Jarak keduanya cukup jauh dan kabel bawaan terlalu pendek. Perangkat: PC ke switch.',
    intro: [
      {
        speaker: 'client',
        expression: 'worried',
        text: 'Permisi dek, komputer baru di ruang TU belum bisa konek ke jaringan. Padahal hari ini harus cetak nilai rapor.'
      },
      {
        speaker: 'client',
        expression: 'neutral',
        text: 'Posisinya mau disambungkan dari PC baru ke switch utama di sudut ruangan. Kabel bawaannya kependekan.'
      },
      {
        speaker: 'mentor',
        expression: 'neutral',
        text: 'Perhatikan perangkatnya: PC ke switch, dua perangkat berbeda jenis. Pilih tipe kabel yang tepat di meja, lalu rakit dengan teliti.'
      }
    ],
    outro: [
      {
        speaker: 'client',
        expression: 'happy',
        text: 'Alhamdulillah, komputernya langsung terhubung ke server! Terima kasih banyak ya dek.'
      }
    ],
    quiz: {
      question: 'Menyambungkan PC ke switch termasuk koneksi dua perangkat berbeda jenis. Kabel apa yang tepat?',
      options: [
        { text: 'Straight-through', correct: true },
        { text: 'Crossover' },
        { text: 'Kabel telepon' }
      ],
      explanation:
        'Perangkat berbeda jenis seperti PC dan switch memakai straight-through, dengan standar warna yang sama di kedua ujung.'
    }
  },
  {
    id: 'chapter-2',
    kicker: 'Chapter 2 / Mabar Tanpa Lag',
    title: 'Mabar Tanpa Lag',
    shortTitle: 'Mabar Tanpa Lag',
    client: CHARACTER_PROFILES.kevin,
    mentor: CHARACTER_PROFILES.raka,
    requiredType: 'crossover',
    guideCard: null,
    hintAvailable: true,
    memo:
      'Laptop Kevin harus tersambung langsung ke PC temannya untuk memindahkan file besar. Tidak ada router atau switch di lokasi. Perangkat: laptop ke PC.',
    intro: [
      {
        speaker: 'client',
        expression: 'worried',
        text: 'Bro, tolongin dong! Gue mau mindahin file project video sama game 50GB dari laptop gue langsung ke PC temen gue.'
      },
      {
        speaker: 'client',
        expression: 'neutral',
        text: 'Di kosan lagi nggak ada router ataupun switch. Katanya bisa colok langsung antar komputer pakai kabel LAN ya?'
      },
      {
        speaker: 'mentor',
        expression: 'neutral',
        text: 'Menghubungkan laptop ke PC artinya dua perangkat sejenis. Ingat aturan ujung A dan ujung B-nya. Tidak ada kartu panduan otomatis di meja untuk kasus ini.'
      }
    ],
    outro: [
      {
        speaker: 'client',
        expression: 'happy',
        text: 'Gokil, kecepatan transfernya ngebut banget! Makasih banyak bro!'
      }
    ],
    hint:
      'Untuk perangkat sejenis, gunakan crossover: satu ujung T568A, ujung lainnya T568B. Perhatikan posisi pin 1, 2, 3, dan 6.',
    quiz: {
      question: 'Laptop dihubungkan langsung ke PC tanpa router atau switch. Kabel apa yang dibutuhkan?',
      options: [
        { text: 'Crossover, satu ujung T568A dan ujung lain T568B', correct: true },
        { text: 'Straight-through, kedua ujung T568B' },
        { text: 'Cukup kabel power USB' }
      ],
      explanation:
        'Dua perangkat sejenis seperti laptop dan PC membutuhkan crossover, sehingga jalur kirim dan terima pada pin 1, 2, 3, dan 6 bertukar.'
    }
  },
  {
    id: 'chapter-3',
    kicker: 'Chapter 3 / Darurat Lab Komputer',
    title: 'Darurat Lab Komputer',
    shortTitle: 'Darurat Lab Komputer',
    client: CHARACTER_PROFILES.hendra,
    mentor: CHARACTER_PROFILES.raka,
    requiredType: 'crossover',
    guideCard: null,
    hintAvailable: true,
    memo:
      'Koneksi switch lantai 1 dan switch lantai 2 mati total. Kabel penghubung pernah diganti, diduga urutan warnanya salah. Perangkat: switch ke switch.',
    intro: [
      {
        speaker: 'client',
        expression: 'worried',
        text: 'Selamat siang. Koneksi antar switch lantai 1 dan switch lantai 2 di lab komputer tiba-tiba mati total.'
      },
      {
        speaker: 'client',
        expression: 'neutral',
        text: 'Kemarin sempat ada yang mengganti kabel penghubungnya. Sepertinya urutan warnanya salah sehingga tidak terdeteksi.'
      },
      {
        speaker: 'mentor',
        expression: 'neutral',
        text: 'Ini kasus troubleshooting. Periksa jenis perangkatnya dulu, lalu rakit ulang kabel yang benar. Jangan asal menyalin urutan lama.'
      }
    ],
    outro: [
      {
        speaker: 'client',
        expression: 'happy',
        text: 'Lampu indikator switch langsung hijau semua! Kerja yang sangat teliti. Kamu sudah siap jadi teknisi andal.'
      }
    ],
    hint:
      'Switch dan switch adalah perangkat sejenis. Rakit crossover dengan T568A di ujung A dan T568B di ujung B. Periksa kembali pin 1, 2, 3, dan 6.',
    quiz: {
      question: 'Kabel lama penghubung switch ke switch diduga salah urutan. Kabel pengganti yang benar adalah?',
      options: [
        { text: 'Crossover, karena switch dan switch adalah perangkat sejenis', correct: true },
        { text: 'Straight-through, karena switch selalu butuh standar sama' },
        { text: 'Kabel apa saja, asal kedua ujung terpasang' }
      ],
      explanation:
        'Switch ke switch membutuhkan crossover. Ujung A memakai T568A dan ujung B memakai T568B agar jalur kirim dan terima bertemu dengan benar.'
    }
  }
];

export function getChapterById(id) {
  return CHAPTERS.find((chapter) => chapter.id === id) || CHAPTERS[0];
}
