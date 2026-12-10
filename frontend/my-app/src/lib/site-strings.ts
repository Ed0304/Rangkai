import type { Language } from "./studio-strings";

export interface HowItWorksStep {
  title: string;
  description: string;
}

export interface SiteStrings {
  nav: {
    home: string;
    studio: string;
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
    previewTitle: string;
    previewCaption: string;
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
    body: string[];
  };
  instructions: {
    title: string;
    body: string[];
  };
}

const EN: SiteStrings = {
  nav: {
    home: "Home",
    studio: "Studio",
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
    previewAria: "Illustration of the Translation Studio camera view",
    previewTitle: "Camera preview",
    previewCaption: "Your recorded gesture appears here in the Translation Studio.",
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
        title: "Send and save",
        description:
          "Copy your composed message anywhere, and keep it in your history.",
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
    title: "About",
    body: [
      "Welcome to the About page! This is where you can learn more about our application, its purpose, and the team behind it. We are dedicated to providing you with the best experience possible.",
      "Our application is designed to help you achieve your goals efficiently and effectively. We value your feedback and are constantly working to improve our services. Thank you for choosing our application!",
    ],
  },
  instructions: {
    title: "Instructions",
    body: [
      "Welcome to the Instructions page! Here you will find all the necessary information and guidelines to help you navigate and use our application effectively. Please read through the instructions carefully to ensure a smooth experience.",
      "If you have any questions or need further assistance, feel free to reach out to our support team. We are here to help you!",
    ],
  },
};

const ID: SiteStrings = {
  nav: {
    home: "Beranda",
    studio: "Studio",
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
    previewAria: "Ilustrasi tampilan kamera Studio Penerjemah",
    previewTitle: "Pratinjau kamera",
    previewCaption: "Rekaman gestur Anda tampil di sini di Studio Penerjemah.",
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
        title: "Kirim dan simpan",
        description:
          "Salin pesan tersusun Anda ke mana pun, dan simpan di riwayat Anda.",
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
    title: "Tentang",
    body: [
      "Selamat datang di halaman Tentang! Di sini Anda dapat mempelajari lebih lanjut tentang aplikasi kami, tujuannya, dan tim di baliknya. Kami berdedikasi memberikan Anda pengalaman terbaik.",
      "Aplikasi kami dirancang untuk membantu Anda mencapai tujuan secara efisien dan efektif. Kami menghargai masukan Anda dan terus berupaya meningkatkan layanan kami. Terima kasih telah memilih aplikasi kami!",
    ],
  },
  instructions: {
    title: "Panduan",
    body: [
      "Selamat datang di halaman Panduan! Di sini Anda akan menemukan semua informasi dan pedoman yang diperlukan untuk menavigasi dan menggunakan aplikasi kami secara efektif. Harap baca panduan dengan saksama untuk pengalaman yang lancar.",
      "Jika Anda memiliki pertanyaan atau membutuhkan bantuan lebih lanjut, jangan ragu menghubungi tim dukungan kami. Kami siap membantu Anda!",
    ],
  },
};

export const SITE_STRINGS: Record<Language, SiteStrings> = { en: EN, id: ID };
