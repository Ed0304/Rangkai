import type { Language } from "./studio-strings";

export interface HowItWorksStep {
  title: string;
  description: string;
}

export interface SiteStrings {
  nav: {
    home: string;
    studio: string;
    references: string;
    about: string;
    instructions: string;
  };
  header: {
    homeAria: string;
    primaryNavAria: string;
    mobileNavAria: string;
    openMenu: string;
    closeMenu: string;
    login: string;
    register: string;
    profile: string;
    logout: string;
  };
  toggle: {
    label: string;
  };
  footer: {
    scope: string;
    explore: string;
    navAria: string;
    rights: string;
  };
  hero: {
    badge: string;
    intro: string;
    openStudio: string;
    howItWorks: string;
    previewAria: string;
    mockBadge: string;
    wordLabel: string;
    confidenceLabel: string;
    mockAppend: string;
    vocabTitle: string;
    wordsLabel: string;
    interfaceLabel: string;
    inputLabel: string;
    webcamValue: string;
  };
  why: {
    title: string;
    problemTitle: string;
    problemText: string;
    approachTitle: string;
    approachText: string;
    scopeLabel: string;
    scopeText: string;
  };
  steps: {
    title: string;
    subtitle: string;
    items: HowItWorksStep[];
    guideLink: string;
  };
  cta: {
    title: string;
    text: string;
    openStudio: string;
    guideFirst: string;
  };
  auth: {
    loginTitle: string;
    loginSubmit: string;
    registerTitle: string;
    registerSubmit: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    switchToRegisterPrompt: string;
    switchToRegisterLabel: string;
    switchToLoginPrompt: string;
    switchToLoginLabel: string;
    submitting: string;
    usernameTooShort: string;
    fallbackError: string;
    emailInUse: string;
    invalidCredential: string;
    invalidEmail: string;
    weakPassword: string;
    notAllowed: string;
    tooMany: string;
    networkError: string;
  };
  profile: {
    title: string;
    loading: string;
    notSignedIn: string;
    loginLink: string;
    registerLink: string;
    usernameLabel: string;
    emailLabel: string;
    notSet: string;
    testConnection: string;
    contacting: string;
    logout: string;
    verified: (name: string) => string;
    badStatus: (status: number) => string;
    unreachable: (url: string) => string;
  };
  about: {
    title: string;
    subtitle: string;
    body: string[];
    status: string;
    closing: string;
  };
  instructions: {
    title: string;
    steps: string[];
    scopeNote: string;
  };
  demo: {
    title: string;
    subtitle: string;
    qualityNote: string;
    mockBadge: string;
    start: string;
    stop: string;
    cameraOff: string;
    watching: string;
    idle: string;
    denied: string;
    notFound: string;
    unsupported: string;
    generic: string;
    liveLabel: string;
    privacyNotice: string;
  };
  references: {
    title: string;
    intro: string;
    countNote: string;
    tryInStudio: string;
    placeholderWord: (n: number) => string;
    comingSoon: string;
    moreSoon: string;
  };
}

const EN: SiteStrings = {
  nav: {
    home: "Home",
    studio: "Studio",
    references: "References",
    about: "About",
    instructions: "Instructions",
  },
  header: {
    homeAria: "Rangkai home",
    primaryNavAria: "Primary",
    mobileNavAria: "Mobile",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    login: "Login",
    register: "Register",
    profile: "Profile",
    logout: "Logout",
  },
  toggle: {
    label: "Language",
  },
  footer: {
    scope:
      "Rangkai recognizes isolated BISINDO vocabulary through your webcam and turns it into editable text. It is an additional communication option, not a replacement for sign language interpreters.",
    explore: "Explore",
    navAria: "Footer",
    rights: "© Rangkai. Built for accessible digital communication.",
  },
  hero: {
    badge: "BISINDO gesture recognition",
    intro:
      "Record a short BISINDO gesture with your webcam, review the recognized word, and build your message — a sign-based text input for more accessible digital communication.",
    openStudio: "Open Translation Studio",
    howItWorks: "How it works",
    previewAria:
      "Example of Translation Studio output: the word Thank You recognized at 96 percent confidence, appended to a message.",
    mockBadge: "Example output",
    wordLabel: "Recognized word",
    confidenceLabel: "Confidence",
    mockAppend: "Append",
    vocabTitle: "Example vocabulary",
    wordsLabel: "Words",
    interfaceLabel: "Interface",
    inputLabel: "Input",
    webcamValue: "Webcam",
  },
  why: {
    title: "Why Rangkai?",
    problemTitle: "The problem",
    problemText:
      "Most messaging apps are built around typing and voice. For people who primarily use sign language, that can make everyday digital communication harder than it should be.",
    approachTitle: "Our approach",
    approachText:
      "Rangkai adds a sign-based text input: record a short BISINDO gesture with your webcam, review the recognized word, and append it to your message — alongside typing, not instead of it.",
    scopeLabel: "Honest scope:",
    scopeText:
      "Rangkai recognizes isolated vocabulary — 32 starter words — not continuous signing or full BISINDO grammar.",
  },
  steps: {
    title: "How it works",
    subtitle: "Four simple steps from gesture to message.",
    items: [
      {
        title: "Record",
        description:
          "Capture a short gesture clip with your webcam, or upload a video instead.",
      },
      {
        title: "Recognize",
        description:
          "The vision model predicts which of the 32 BISINDO words you signed.",
      },
      {
        title: "Review and edit",
        description:
          "Check the word and its confidence, then append it to your message.",
      },
      {
        title: "Edit and finish",
        description:
          "Fix mistakes by removing word chips or typing in the composer, then copy your message anywhere.",
      },
    ],
    guideLink: "Read the full guide",
  },
  cta: {
    title: "Ready to sign your first message?",
    text: "Open the Translation Studio, record a gesture, and watch it become text.",
    openStudio: "Open Translation Studio",
    guideFirst: "Read the guide first",
  },
  auth: {
    loginTitle: "Login",
    loginSubmit: "Log in",
    registerTitle: "Register",
    registerSubmit: "Create account",
    usernameLabel: "Username",
    usernamePlaceholder: "e.g. rangkai_fan",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "At least 6 characters",
    switchToRegisterPrompt: "New to Rangkai?",
    switchToRegisterLabel: "Create an account",
    switchToLoginPrompt: "Already have an account?",
    switchToLoginLabel: "Log in",
    submitting: "Please wait…",
    usernameTooShort: "Username must be at least 3 characters.",
    fallbackError: "Something went wrong.",
    emailInUse: "This email is already registered. Try logging in instead.",
    invalidCredential: "Incorrect email or password.",
    invalidEmail: "Please enter a valid email address.",
    weakPassword: "Password must be at least 6 characters.",
    notAllowed: "Email/password sign-in is not enabled for this project.",
    tooMany: "Too many attempts. Please wait a moment and try again.",
    networkError: "Network error. Check your connection and try again.",
  },
  profile: {
    title: "Profile",
    loading: "Loading session…",
    notSignedIn: "You are not signed in.",
    loginLink: "Log in",
    registerLink: "Create an account",
    usernameLabel: "Username",
    emailLabel: "Email",
    notSet: "Not set",
    testConnection: "Test Express connection",
    contacting: "Contacting Express…",
    logout: "Log out",
    verified: (name) => `Express verified you as ${name}.`,
    badStatus: (status) => `Express answered ${status}. Is the API running?`,
    unreachable: (url) =>
      `Could not reach Express at ${url}. Is "npm run dev" running in backend/expressjs?`,
  },
  about: {
    title: "About Rangkai",
    subtitle: "From Sign to Text.",
    body: [
      "Rangkai is an AI-powered web application that transforms supported Bahasa Isyarat Indonesia (BISINDO) hand gestures into written text in real time.",
      "Built for everyone, Rangkai introduces an alternative way to compose digital messages through hand gestures. By leveraging Computer Vision and Deep Learning, users can perform supported gestures in front of their webcam and have them converted into editable text.",
      "While Rangkai is designed to be accessible to everyone, we particularly aim to support the Deaf and hard-of-hearing community by providing an alternative input method that can make composing digital messages more convenient.",
      "Beyond communication, Rangkai also hopes to encourage greater awareness and appreciation of BISINDO.",
    ],
    status:
      "Current status: this build is an interface preview with simulated predictions. The recognition model, dataset, consent flow, and evaluation plan are tracked separately and are not confirmed by these pages.",
    closing: "Rangkai — Connecting gestures, creating understanding.",
  },
  instructions: {
    title: "Instructions",
    steps: [
      "Check Gesture references to see which isolated BISINDO words Rangkai understands.",
      "In the Translation Studio, pick Webcam to record a gesture, or Upload video to use an MP4, WebM, or MOV clip (up to 50 MB).",
      "Record one clear gesture — or select your file — then press Analyze video. Predictions are currently simulated, not model output.",
      "Review the predicted word and its confidence; re-record and analyze again if it looks wrong.",
      "Press Append to message to add the word, and edit the text freely in the message composer.",
    ],
    scopeNote:
      "That is the full flow in this version: on-screen buttons only, no gesture shortcuts, and no saved-message library — your composed message stays on the Studio page until you copy it.",
  },
  demo: {
    title: "Preview the interface",
    subtitle:
      "Turn on your webcam to see how the recognition feed will look. The words are simulated on a timer — this demo cannot judge recognition quality because the model is not connected yet.",
    qualityNote:
      "Not a quality test: the words here are random mock words. Real recognition quality can only be judged in a small consented pilot once the model is connected.",
    mockBadge: "Simulated demo — mock words, not model output",
    start: "Turn webcam on",
    stop: "Turn webcam off",
    cameraOff: "Webcam is off",
    watching: "Watching for gestures…",
    idle: "Turn on the webcam to begin.",
    denied:
      "Camera permission was denied. Allow access in your browser, then try again.",
    notFound: "No camera was found on this device.",
    unsupported: "This browser does not support camera access.",
    generic: "Could not start the camera. Please try again.",
    liveLabel: "Live simulated predictions",
    privacyNotice:
      "Privacy: this preview stays in your browser and the words shown are simulated — no video is recorded or sent anywhere.",
  },
  references: {
    title: "Gesture references",
    intro:
      "A partial preview of the words Rangkai will understand — 8 confirmed examples to try in the Translation Studio. The full 32-word illustrated dictionary is still in progress.",
    countNote: "Showing 8 of 32 starter words",
    tryInStudio: "Try in Studio",
    placeholderWord: (n) => `Word ${n} of 32`,
    comingSoon: "Confirmed with the full dictionary",
    moreSoon:
      "The remaining 24 words and visual signing guidance for each word ship with the full illustrated dictionary — this page does not teach the signs yet.",
  },
};

const ID: SiteStrings = {
  nav: {
    home: "Beranda",
    studio: "Studio",
    references: "Referensi",
    about: "Tentang",
    instructions: "Panduan",
  },
  header: {
    homeAria: "Beranda Rangkai",
    primaryNavAria: "Utama",
    mobileNavAria: "Seluler",
    openMenu: "Buka menu",
    closeMenu: "Tutup menu",
    login: "Masuk",
    register: "Daftar",
    profile: "Profil",
    logout: "Keluar",
  },
  toggle: {
    label: "Bahasa",
  },
  footer: {
    scope:
      "Rangkai mengenali kosakata BISINDO terisolasi melalui kamera web Anda dan mengubahnya menjadi teks yang dapat disunting. Ini adalah pilihan komunikasi tambahan, bukan pengganti juru bahasa isyarat.",
    explore: "Jelajahi",
    navAria: "Kaki halaman",
    rights: "© Rangkai. Dibuat untuk komunikasi digital yang aksesibel.",
  },
  hero: {
    badge: "Pengenalan gestur BISINDO",
    intro:
      "Rekam gestur BISINDO singkat dengan kamera web Anda, periksa kata yang dikenali, dan susun pesan Anda — input teks berbasis isyarat untuk komunikasi digital yang lebih aksesibel.",
    openStudio: "Buka Studio Penerjemah",
    howItWorks: "Cara kerja",
    previewAria:
      "Contoh keluaran Studio Penerjemah: kata Terima Kasih dikenali dengan tingkat kepercayaan 96 persen, ditambahkan ke pesan.",
    mockBadge: "Contoh hasil",
    wordLabel: "Kata yang dikenali",
    confidenceLabel: "Tingkat kepercayaan",
    mockAppend: "Tambah",
    vocabTitle: "Contoh kosakata",
    wordsLabel: "Kata",
    interfaceLabel: "Antarmuka",
    inputLabel: "Masukan",
    webcamValue: "Kamera web",
  },
  why: {
    title: "Mengapa Rangkai?",
    problemTitle: "Masalahnya",
    problemText:
      "Sebagian besar aplikasi pesan dibangun dengan mengetik dan suara. Bagi orang yang terutama menggunakan bahasa isyarat, hal itu dapat membuat komunikasi digital sehari-hari lebih sulit dari seharusnya.",
    approachTitle: "Pendekatan kami",
    approachText:
      "Rangkai menambahkan input teks berbasis isyarat: rekam gestur BISINDO singkat dengan kamera web Anda, periksa kata yang dikenali, dan tambahkan ke pesan Anda — berdampingan dengan mengetik, bukan menggantikannya.",
    scopeLabel: "Cakupan jujur:",
    scopeText:
      "Rangkai mengenali kosakata terisolasi — 32 kata awal — bukan pengisyaratan berkelanjutan atau tata bahasa BISINDO penuh.",
  },
  steps: {
    title: "Cara kerja",
    subtitle: "Empat langkah sederhana dari gestur ke pesan.",
    items: [
      {
        title: "Rekam",
        description:
          "Ambil klip gestur singkat dengan kamera web Anda, atau unggah video.",
      },
      {
        title: "Kenali",
        description:
          "Model visi memprediksi kata BISINDO mana dari 32 kata yang Anda isyaratkan.",
      },
      {
        title: "Periksa dan sunting",
        description:
          "Periksa kata dan tingkat kepercayaannya, lalu tambahkan ke pesan Anda.",
      },
      {
        title: "Sunting dan selesaikan",
        description:
          "Perbaiki kesalahan dengan menghapus chip kata atau mengetik di penyusun, lalu salin pesan Anda ke mana pun.",
      },
    ],
    guideLink: "Baca panduan lengkap",
  },
  cta: {
    title: "Siap mengisyaratkan pesan pertama Anda?",
    text: "Buka Studio Penerjemah, rekam gestur, dan lihat gestur menjadi teks.",
    openStudio: "Buka Studio Penerjemah",
    guideFirst: "Baca panduan dulu",
  },
  auth: {
    loginTitle: "Masuk",
    loginSubmit: "Masuk",
    registerTitle: "Daftar",
    registerSubmit: "Buat akun",
    usernameLabel: "Nama pengguna",
    usernamePlaceholder: "mis. rangkai_fan",
    emailLabel: "Surel",
    emailPlaceholder: "anda@contoh.com",
    passwordLabel: "Kata sandi",
    passwordPlaceholder: "Minimal 6 karakter",
    switchToRegisterPrompt: "Baru di Rangkai?",
    switchToRegisterLabel: "Buat akun",
    switchToLoginPrompt: "Sudah punya akun?",
    switchToLoginLabel: "Masuk",
    submitting: "Mohon tunggu…",
    usernameTooShort: "Nama pengguna minimal 3 karakter.",
    fallbackError: "Terjadi kesalahan.",
    emailInUse: "Surel ini sudah terdaftar. Coba masuk.",
    invalidCredential: "Surel atau kata sandi salah.",
    invalidEmail: "Masukkan alamat surel yang valid.",
    weakPassword: "Kata sandi minimal 6 karakter.",
    notAllowed: "Masuk dengan surel/kata sandi belum diaktifkan untuk proyek ini.",
    tooMany: "Terlalu banyak percobaan. Tunggu sebentar dan coba lagi.",
    networkError: "Kesalahan jaringan. Periksa koneksi Anda dan coba lagi.",
  },
  profile: {
    title: "Profil",
    loading: "Memuat sesi…",
    notSignedIn: "Anda belum masuk.",
    loginLink: "Masuk",
    registerLink: "Buat akun",
    usernameLabel: "Nama pengguna",
    emailLabel: "Surel",
    notSet: "Belum diatur",
    testConnection: "Uji koneksi Express",
    contacting: "Menghubungi Express…",
    logout: "Keluar",
    verified: (name) => `Express memverifikasi Anda sebagai ${name}.`,
    badStatus: (status) => `Express menjawab ${status}. Apakah API berjalan?`,
    unreachable: (url) =>
      `Tidak dapat menjangkau Express di ${url}. Apakah "npm run dev" berjalan di backend/expressjs?`,
  },
  about: {
    title: "Tentang Rangkai",
    subtitle: "From Sign to Text.",
    body: [
      "Rangkai adalah aplikasi web bertenaga AI yang mengubah gestur tangan Bahasa Isyarat Indonesia (BISINDO) yang didukung menjadi teks tertulis secara real time.",
      "Dibuat untuk semua orang, Rangkai memperkenalkan cara alternatif menyusun pesan digital melalui gestur tangan. Dengan memanfaatkan Computer Vision dan Deep Learning, pengguna dapat memperagakan gestur yang didukung di depan kamera web mereka dan mengubahnya menjadi teks yang dapat disunting.",
      "Meskipun Rangkai dirancang agar aksesibel bagi semua orang, kami secara khusus bertujuan mendukung komunitas Tuli dan sulit mendengar dengan menyediakan metode input alternatif yang dapat membuat penyusunan pesan digital lebih nyaman.",
      "Selain komunikasi, Rangkai juga berharap dapat mendorong kesadaran dan apresiasi yang lebih besar terhadap BISINDO.",
    ],
    status:
      "Status saat ini: build ini adalah pratinjau antarmuka dengan prediksi simulasi. Model pengenalan, dataset, alur persetujuan, dan rencana evaluasi dikelola terpisah dan tidak dipastikan oleh halaman-halaman ini.",
    closing: "Rangkai — Menghubungkan gestur, menciptakan pemahaman.",
  },
  instructions: {
    title: "Panduan",
    steps: [
      "Lihat Referensi gestur untuk mengetahui kata BISINDO terisolasi mana saja yang dipahami Rangkai.",
      "Di Studio Penerjemah, pilih Kamera web untuk merekam gestur, atau Unggah video untuk memakai klip MP4, WebM, atau MOV (hingga 50 MB).",
      "Rekam satu gestur dengan jelas — atau pilih berkas Anda — lalu tekan Analisis video. Prediksi saat ini masih simulasi, bukan keluaran model.",
      "Periksa kata hasil prediksi dan tingkat kepercayaannya; rekam ulang dan analisis lagi bila terlihat salah.",
      "Tekan Tambah ke pesan untuk menambahkan kata, lalu sunting teks dengan bebas di penyusun pesan.",
    ],
    scopeNote:
      "Itulah seluruh alur dalam versi ini: hanya tombol di layar, tanpa pintasan gestur, dan tanpa pustaka pesan tersimpan — pesan yang Anda susun tetap di halaman Studio sampai Anda menyalinnya.",
  },
  demo: {
    title: "Pratinjau antarmuka",
    subtitle:
      "Nyalakan kamera web Anda untuk melihat tampilan umpan pengenalan. Kata-kata yang muncul adalah simulasi acak — demo ini tidak dapat menilai kualitas pengenalan karena model belum terhubung.",
    qualityNote:
      "Bukan uji kualitas: kata-kata di sini adalah kata tiruan acak. Kualitas pengenalan yang sebenarnya hanya dapat dinilai dalam pilot persetujuan kecil setelah model terhubung.",
    mockBadge: "Demo simulasi — kata tiruan, bukan keluaran model",
    start: "Nyalakan kamera web",
    stop: "Matikan kamera web",
    cameraOff: "Kamera web mati",
    watching: "Mengamati gestur…",
    idle: "Nyalakan kamera web untuk memulai.",
    denied:
      "Izin kamera ditolak. Izinkan akses di peramban Anda, lalu coba lagi.",
    notFound: "Tidak ada kamera yang ditemukan di perangkat ini.",
    unsupported: "Peramban ini tidak mendukung akses kamera.",
    generic: "Tidak dapat menyalakan kamera. Silakan coba lagi.",
    liveLabel: "Prediksi simulasi langsung",
    privacyNotice:
      "Privasi: pratinjau ini hanya ada di peramban Anda dan kata-kata yang tampil adalah simulasi — tidak ada video yang direkam atau dikirim ke mana pun.",
  },
  references: {
    title: "Referensi gestur",
    intro:
      "Pratinjau sebagian kata-kata yang akan dipahami Rangkai — 8 contoh terkonfirmasi untuk dicoba di Studio Penerjemah. Kamus lengkap 32 kata bergambar masih dalam pengerjaan.",
    countNote: "Menampilkan 8 dari 32 kata awal",
    tryInStudio: "Coba di Studio",
    placeholderWord: (n) => `Kata ${n} dari 32`,
    comingSoon: "Dikonfirmasi bersama kamus lengkap",
    moreSoon:
      "24 kata sisanya dan panduan isyarat visual untuk setiap kata hadir bersama kamus lengkap bergambar — halaman ini belum mengajarkan isyarat.",
  },
};

export const SITE_STRINGS: Record<Language, SiteStrings> = { en: EN, id: ID };
