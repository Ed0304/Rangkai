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
    confidence: string;
    append: string;
    failed: string;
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
      "Interface preview — predictions are simulated, and this page alone cannot confirm training readiness (dataset, consent, split, evaluation).",
    privacyNotice:
      "Privacy: your clip stays in this browser. Analyzing runs a mock prediction for now, so no video is uploaded anywhere.",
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
        "What Analyze does: in this preview it returns a random mock word and uploads nothing. When the real model lands, your clip will be sent to the server for recognition only — analyzed, then discarded — and never reused as training data without your separate, explicit consent.",
      mockBadge: "Mock prediction — the real model arrives in a later phase.",
      word: "Word",
      confidence: "Confidence",
      append: "Append to message",
      failed: "Could not analyze the video. Please try again.",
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
      "Pratinjau antarmuka — prediksi masih simulasi, dan halaman ini saja tidak dapat memastikan kesiapan pelatihan (dataset, persetujuan, split, evaluasi).",
    privacyNotice:
      "Privasi: klip Anda tetap di peramban ini. Analisis saat ini memakai prediksi tiruan, jadi tidak ada video yang diunggah ke mana pun.",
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
        "Fungsi Analisis: dalam pratinjau ini ia mengembalikan kata tiruan acak dan tidak mengunggah apa pun. Saat model asli hadir, klip Anda akan dikirim ke server hanya untuk pengenalan — dianalisis, lalu dibuang — dan tidak akan dipakai ulang sebagai data latih tanpa persetujuan tersendiri yang eksplisit dari Anda.",
      mockBadge: "Prediksi tiruan — model asli hadir di tahap berikutnya.",
      word: "Kata",
      confidence: "Tingkat kepercayaan",
      append: "Tambah ke pesan",
      failed: "Tidak dapat menganalisis video. Silakan coba lagi.",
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
