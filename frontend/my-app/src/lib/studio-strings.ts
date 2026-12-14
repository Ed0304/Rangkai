export type Language = "en" | "id";

export interface StudioStrings {
  title: string;
  subtitle: string;
  readinessNote: string;
  privacyNotice: string;
  tabs: {
    webcam: string;
    upload: string;
  };
  camera: {
    start: string;
    stop: string;
    off: string;
    denied: string;
    notFound: string;
    unsupported: string;
    generic: string;
    lowResolution: string;
    lowResolutionHint: string;
  };
  recording: {
    start: string;
    stop: string;
    active: string;
    preview: string;
    discard: string;
    needsCamera: string;
    failed: string;
    name: string;
  };
  upload: {
    choose: string;
    hint: string;
    invalidType: string;
    tooLarge: string;
    selected: string;
    remove: string;
    preview: string;
  };
  prediction: {
    title: string;
    idle: string;
    analyzing: string;
    analyze: string;
    analysisNote: string;
    mockBadge: string;
    word: string;
    editWord: string;
    englishGloss: string;
    confidence: string;
    append: string;
    appended: string;
    failed: string;
    diagnosticsTitle: string;
    runnerUp: string;
    margin: string;
    wouldPass: string;
    wouldFlag: string;
    experimentalNote: string;
  };
  messages: {
    save: string;
    saving: string;
    saved: string;
    saveFailed: string;
    signInToSave: string;
    historyTitle: string;
    historyLoading: string;
    historyEmpty: string;
    historyFailed: string;
    retry: string;
    delete: string;
    confirmDelete: string;
  };
  composer: {
    title: string;
    placeholder: string;
    clear: string;
    empty: string;
    words: string;
    removeWord: (word: string) => string;
  };
}

export const STUDIO_STRINGS: Record<Language, StudioStrings> = {
  en: {
    title: "Translation Studio",
    subtitle:
      "Record or upload a BISINDO gesture, review the recognized word, and build your message.",
    readinessNote:
      "Live model — analyzing sends your clip to our recognition API. Sign in to analyze.",
    privacyNotice:
      "Privacy: analyzing uploads your clip to our recognition API. It is analyzed, then discarded — never stored or reused without your explicit consent.",
    tabs: {
      webcam: "Webcam",
      upload: "Upload video",
    },
    camera: {
      start: "Start camera",
      stop: "Stop camera",
      off: "Camera is off",
      denied:
        "Camera permission was denied. Allow camera access in your browser, then try again.",
      notFound: "No camera was found on this device.",
      unsupported: "This browser does not support camera access.",
      generic: "Could not start the camera. Please try again.",
      lowResolution: "Low camera resolution",
      lowResolutionHint:
        "Recognition works best at 640 pixels wide or more. You can still record — results may be less accurate.",
    },
    recording: {
      start: "Start recording",
      stop: "Stop recording",
      active: "Recording",
      preview: "Recorded preview",
      discard: "Discard",
      needsCamera: "Start the camera before recording.",
      failed: "Recording failed. Please try again.",
      name: "Webcam recording",
    },
    upload: {
      choose: "Choose a video file",
      hint: "MP4, WebM, or MOV, up to 50 MB.",
      invalidType: "Unsupported file type. Please choose an MP4, WebM, or MOV video.",
      tooLarge: "File is too large. Maximum size is 50 MB.",
      selected: "Selected file",
      remove: "Remove",
      preview: "Upload preview",
    },
    prediction: {
      title: "Prediction result",
      idle: "Record or upload a video, then press Analyze.",
      analyzing: "Analyzing video…",
      analyze: "Analyze video",
      analysisNote:
        "What Analyze does: your clip is sent to our recognition API, analyzed by the BISINDO model, then discarded. Sign language recognition needs no account data beyond your login.",
      mockBadge: "Mock prediction — shown only in previews.",
      word: "Word",
      editWord: "Edit word",
      englishGloss: "English",
      confidence: "Confidence",
      append: "Append to message",
      appended: "Added to message",
      failed: "Could not analyze the video. Sign in and try again.",
      diagnosticsTitle: "Diagnostics (experimental)",
      runnerUp: "Runner-up",
      margin: "Top-1 / top-2 margin",
      wouldPass: "Would pass current thresholds",
      wouldFlag: "Would be flagged for review",
      experimentalNote:
        "Experimental: this verdict reflects confidence thresholds only, not whether the prediction is correct.",
    },
    messages: {
      save: "Save message",
      saving: "Saving…",
      saved: "Saved.",
      saveFailed: "Could not save the message.",
      signInToSave: "Sign in to save messages.",
      historyTitle: "Saved messages",
      historyLoading: "Loading saved messages…",
      historyEmpty: "No saved messages yet.",
      historyFailed: "Could not load saved messages.",
      retry: "Try again",
      delete: "Delete",
      confirmDelete: "Delete this message?",
    },
    composer: {
      title: "Message composer",
      placeholder: "Your message appears here. You can edit it freely.",
      clear: "Clear message",
      empty: "No words yet. Append a prediction to begin.",
      words: "words",
      removeWord: (word) => `Remove "${word}"`,
    },
  },
  id: {
    title: "Studio Penerjemah",
    subtitle:
      "Rekam atau unggah gestur BISINDO, periksa kata yang dikenali, dan susun pesan Anda.",
    readinessNote:
      "Model langsung — analisis mengirim klip Anda ke API pengenalan kami. Masuk untuk menganalisis.",
    privacyNotice:
      "Privasi: analisis mengunggah klip Anda ke API pengenalan kami. Klip dianalisis, lalu dibuang — tidak pernah disimpan atau dipakai ulang tanpa persetujuan eksplisit Anda.",
    tabs: {
      webcam: "Kamera web",
      upload: "Unggah video",
    },
    camera: {
      start: "Nyalakan kamera",
      stop: "Matikan kamera",
      off: "Kamera mati",
      denied:
        "Izin kamera ditolak. Izinkan akses kamera di peramban Anda, lalu coba lagi.",
      notFound: "Tidak ada kamera yang ditemukan di perangkat ini.",
      unsupported: "Peramban ini tidak mendukung akses kamera.",
      generic: "Tidak dapat menyalakan kamera. Silakan coba lagi.",
      lowResolution: "Resolusi kamera rendah",
      lowResolutionHint:
        "Pengenalan bekerja paling baik pada lebar 640 piksel atau lebih. Anda tetap dapat merekam — hasilnya mungkin kurang akurat.",
    },
    recording: {
      start: "Mulai merekam",
      stop: "Berhenti merekam",
      active: "Merekam",
      preview: "Pratinjau rekaman",
      discard: "Buang",
      needsCamera: "Nyalakan kamera sebelum merekam.",
      failed: "Perekaman gagal. Silakan coba lagi.",
      name: "Rekaman kamera web",
    },
    upload: {
      choose: "Pilih berkas video",
      hint: "MP4, WebM, atau MOV, hingga 50 MB.",
      invalidType:
        "Jenis berkas tidak didukung. Pilih video MP4, WebM, atau MOV.",
      tooLarge: "Berkas terlalu besar. Ukuran maksimum adalah 50 MB.",
      selected: "Berkas terpilih",
      remove: "Hapus",
      preview: "Pratinjau unggahan",
    },
    prediction: {
      title: "Hasil prediksi",
      idle: "Rekam atau unggah video, lalu tekan Analisis.",
      analyzing: "Menganalisis video…",
      analyze: "Analisis video",
      analysisNote:
        "Fungsi Analisis: klip Anda dikirim ke API pengenalan kami, dianalisis oleh model BISINDO, lalu dibuang. Pengenalan bahasa isyarat tidak membutuhkan data akun selain login Anda.",
      mockBadge: "Prediksi tiruan — hanya tampil di pratinjau.",
      word: "Kata",
      editWord: "Sunting kata",
      englishGloss: "Bahasa Inggris",
      confidence: "Tingkat kepercayaan",
      append: "Tambah ke pesan",
      appended: "Ditambahkan ke pesan",
      failed: "Tidak dapat menganalisis video. Masuk lalu coba lagi.",
      diagnosticsTitle: "Diagnostik (eksperimental)",
      runnerUp: "Peringkat kedua",
      margin: "Selisih 1 / 2 teratas",
      wouldPass: "Akan lolos ambang batas saat ini",
      wouldFlag: "Akan ditandai untuk ditinjau",
      experimentalNote:
        "Eksperimental: vonis ini hanya mencerminkan ambang kepercayaan, bukan kebenaran prediksi.",
    },
    messages: {
      save: "Simpan pesan",
      saving: "Menyimpan…",
      saved: "Tersimpan.",
      saveFailed: "Tidak dapat menyimpan pesan.",
      signInToSave: "Masuk untuk menyimpan pesan.",
      historyTitle: "Pesan tersimpan",
      historyLoading: "Memuat pesan tersimpan…",
      historyEmpty: "Belum ada pesan tersimpan.",
      historyFailed: "Tidak dapat memuat pesan tersimpan.",
      retry: "Coba lagi",
      delete: "Hapus",
      confirmDelete: "Hapus pesan ini?",
    },
    composer: {
      title: "Penyusun pesan",
      placeholder: "Pesan Anda tampil di sini. Anda dapat menyuntingnya bebas.",
      clear: "Hapus pesan",
      empty: "Belum ada kata. Tambahkan prediksi untuk memulai.",
      words: "kata",
      removeWord: (word) => `Hapus "${word}"`,
    },
  },
};
