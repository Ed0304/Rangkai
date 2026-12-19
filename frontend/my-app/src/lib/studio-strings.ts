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
    framingHint: string;
  };
  recording: {
    start: string;
    stop: string;
    active: string;
    getReady: string;
    cancel: string;
    autoStopNote: string;
    preview: string;
    discard: string;
    needsCamera: string;
    failed: string;
    name: string;
    ready: string;
  };
  upload: {
    choose: string;
    hint: string;
    invalidType: string;
    tooLarge: string;
    selected: string;
    remove: string;
    preview: string;
    ready: string;
  };
  guide: {
    title: string;
    dismiss: string;
    reopen: string;
    clipTitle: string;
    clipSteps: string[];
    liveTitle: string;
    liveSteps: string[];
    note: string;
  };
  steps: {
    clip: string[];
    live: string[];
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
    failed: string;
    diagnosticsTitle: string;
    runnerUp: string;
    margin: string;
    wouldPass: string;
    wouldFlag: string;
    experimentalNote: string;
    lowConfidenceTitle: string;
    lowConfidenceNudge: string;
    analyzeFirst: string;
    suggestionNote: string;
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
    sendViaTelegram: string;
    sending: string;
    sent: string;
    sendFailed: string;
  };
  live: {
    clipMode: string;
    liveMode: string;
    start: string;
    stop: string;
    reset: string;
    preview: string;
    hint: string;
    statusTitle: string;
    idle: string;
    listening: string;
    candidate: (word: string, count: number, needed: number) => string;
    held: (word: string) => string;
    holdsTitle: string;
    sessionTitle: string;
    sessionEmpty: string;
    needsSignIn: string;
    failed: string;
  };
  composer: {
    title: string;
    guide: string;
    placeholder: string;
    clear: string;
    confirmClear: string;
    undoAdd: string;
    addedToMessage: string;
    empty: string;
    words: string;
    removeWord: (word: string) => string;
  };
  telegram: {
    title: string;
    guide: string;
    signInRequired: string;
    connect: string;
    connecting: string;
    openTelegram: string;
    pairingHint: string;
    paired: string;
    checkAgain: string;
    connected: string;
    unlink: string;
    unlinking: string;
    confirmSend: string;
    sending: string;
    delivered: string;
    failed: string;
    retry: string;
    notLinkedHint: string;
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
      framingHint:
        "Tip: line up your head and shoulders inside the dashed guide.",
    },
    recording: {
      start: "Start recording",
      stop: "Stop recording",
      active: "Recording",
      getReady: "Get ready",
      cancel: "Cancel",
      autoStopNote: "Recording stops automatically after 5 seconds.",
      preview: "Recorded preview",
      discard: "Discard",
      needsCamera: "Start the camera before recording.",
      failed: "Recording failed. Please try again.",
      name: "Webcam recording",
      ready: "Your video is ready — press Analyze to recognize it.",
    },
    upload: {
      choose: "Choose a video file",
      hint: "MP4, WebM, or MOV, up to 50 MB.",
      invalidType: "Unsupported file type. Please choose an MP4, WebM, or MOV video.",
      tooLarge: "File is too large. Maximum size is 50 MB.",
      selected: "Selected file",
      remove: "Remove",
      preview: "Upload preview",
      ready: "Your video is ready — press Analyze to recognize it.",
    },
    guide: {
      title: "How Studio works",
      dismiss: "Got it",
      reopen: "How it works",
      clipTitle: "Clip mode — one gesture at a time",
      clipSteps: [
        "Record a short sign or upload a video.",
        "Select Analyze.",
        "Review the predicted word.",
        "Add the word to your message.",
      ],
      liveTitle: "Live mode — continuous signing",
      liveSteps: [
        "Start the camera and the live session.",
        "Perform a gesture.",
        "Wait for a stable prediction.",
        "Review committed words in the composer.",
      ],
      note: "Predictions are suggestions — the model can make mistakes. You own the final message: edit it freely.",
    },
    steps: {
      clip: [
        "1 · Record or upload a gesture",
        "2 · Analyze the video",
        "3 · Review and correct the word",
        "4 · Add it to your message",
      ],
      live: [
        "1 · Start the camera",
        "2 · Start the live session",
        "3 · Perform gestures, pausing between them",
        "4 · Watch predictions appear",
        "5 · Correct the message in the composer",
      ],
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
      append: "Add to message",
      failed: "Could not analyze the video. Sign in and try again.",
      diagnosticsTitle: "Diagnostics (experimental)",
      runnerUp: "Runner-up",
      margin: "Top-1 / top-2 margin",
      wouldPass: "Would pass current thresholds",
      wouldFlag: "Would be flagged for review",
      experimentalNote:
        "Experimental: this verdict reflects confidence thresholds only, not whether the prediction is correct.",
      lowConfidenceTitle: "Uncertain read — your call",
      lowConfidenceNudge:
        "This read looks weak, but the word above is still yours to keep, edit, or append. For a stronger read: face the camera, use a plain background, and re-record with the gesture filling the guide.",
      analyzeFirst: "Record or upload a video to enable analysis.",
      suggestionNote:
        "AI suggestion — check it before adding. The model can make mistakes.",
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
      sendViaTelegram: "Send to Telegram",
      sending: "Sending…",
      sent: "Delivered",
      sendFailed: "Could not send via Telegram.",
    },
    live: {
      clipMode: "Clip",
      liveMode: "Live",
      start: "Start live",
      stop: "Stop",
      reset: "Reset",
      preview: "Live preview",
      hint: "Perform a gesture, pause, then perform the next one. Press Reset between repeats of the same word.",
      statusTitle: "Live session",
      idle: "Start live recognition to begin.",
      listening: "Listening",
      candidate: (word, count, needed) => `Hearing "${word}" (${count}/${needed})`,
      held: (word) => `Held "${word}" — low confidence, not added.`,
      holdsTitle: "Held reads",
      sessionTitle: "Added this session",
      sessionEmpty: "No words yet.",
      needsSignIn: "Sign in to use Live mode.",
      failed: "A live prediction failed; the session continues.",
    },
    composer: {
      title: "Message composer",
      guide: "Your editable message. Type freely, edit predictions, undo mistakes, then save.",
      placeholder: "Your message appears here. You can edit it freely.",
      clear: "Clear message",
      confirmClear: "Clear the whole message? This cannot be undone.",
      undoAdd: "Undo add",
      addedToMessage: "✓ Prediction added to your message.",
      empty: "No words yet. Add a prediction to begin.",
      words: "words",
      removeWord: (word) => `Remove "${word}"`,
    },
    telegram: {
      title: "Telegram delivery",
      guide: "Link Telegram once, then send your confirmed message to yourself.",
      signInRequired: "Sign in to link Telegram.",
      connect: "Connect Telegram",
      connecting: "Creating pairing link…",
      openTelegram: "Open Telegram to pair",
      pairingHint: "Press START in Telegram, then come back and check again. The link expires in 15 minutes.",
      paired: "Telegram linked.",
      checkAgain: "I pressed START — check again",
      connected: "Telegram connected",
      unlink: "Disconnect",
      unlinking: "Disconnecting…",
      confirmSend: "Confirm and Send",
      sending: "Sending…",
      delivered: "Delivered to Telegram.",
      failed: "Delivery failed. Nothing was sent twice — try again.",
      retry: "Try again",
      notLinkedHint: "Link Telegram above before sending.",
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
      framingHint:
        "Tips: sejajarkan kepala dan bahu Anda di dalam kotak panduan.",
    },
    recording: {
      start: "Mulai merekam",
      stop: "Berhenti merekam",
      active: "Merekam",
      getReady: "Bersiap",
      cancel: "Batal",
      autoStopNote: "Perekaman berhenti otomatis setelah 5 detik.",
      preview: "Pratinjau rekaman",
      discard: "Buang",
      needsCamera: "Nyalakan kamera sebelum merekam.",
      failed: "Perekaman gagal. Silakan coba lagi.",
      name: "Rekaman kamera web",
      ready: "Video Anda siap — tekan Analisis untuk mengenalinya.",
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
      ready: "Video Anda siap — tekan Analisis untuk mengenalinya.",
    },
    guide: {
      title: "Cara kerja Studio",
      dismiss: "Mengerti",
      reopen: "Cara kerja",
      clipTitle: "Mode klip — satu gestur dalam sekali waktu",
      clipSteps: [
        "Rekam isyarat singkat atau unggah video.",
        "Pilih Analisis.",
        "Periksa kata hasil prediksi.",
        "Tambahkan kata ke pesan Anda.",
      ],
      liveTitle: "Mode live — isyarat berkelanjutan",
      liveSteps: [
        "Nyalakan kamera dan sesi live.",
        "Peragakan gestur.",
        "Tunggu prediksi yang stabil.",
        "Periksa kata yang masuk di penyusun.",
      ],
      note: "Prediksi hanyalah saran — model dapat membuat kesalahan. Pesan akhir milik Anda: sunting dengan bebas.",
    },
    steps: {
      clip: [
        "1 · Rekam atau unggah gestur",
        "2 · Analisis video",
        "3 · Periksa dan koreksi kata",
        "4 · Tambahkan ke pesan Anda",
      ],
      live: [
        "1 · Nyalakan kamera",
        "2 · Mulai sesi live",
        "3 · Peragakan gestur dengan jeda",
        "4 · Pantau prediksi yang muncul",
        "5 · Koreksi pesan di penyusun",
      ],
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
      failed: "Tidak dapat menganalisis video. Masuk lalu coba lagi.",
      diagnosticsTitle: "Diagnostik (eksperimental)",
      runnerUp: "Peringkat kedua",
      margin: "Selisih 1 / 2 teratas",
      wouldPass: "Akan lolos ambang batas saat ini",
      wouldFlag: "Akan ditandai untuk ditinjau",
      experimentalNote:
        "Eksperimental: vonis ini hanya mencerminkan ambang kepercayaan, bukan kebenaran prediksi.",
      lowConfidenceTitle: "Hasil kurang meyakinkan — keputusan Anda",
      lowConfidenceNudge:
        "Hasil ini terlihat lemah, tetapi kata di atas tetap milik Anda untuk disimpan, disunting, atau ditambahkan. Untuk hasil yang lebih kuat: hadap kamera, gunakan latar polos, dan rekam ulang dengan gestur memenuhi panduan.",
      analyzeFirst: "Rekam atau unggah video untuk mengaktifkan analisis.",
      suggestionNote:
        "Saran AI — periksa sebelum menambahkan. Model dapat membuat kesalahan.",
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
      sendViaTelegram: "Kirim ke Telegram",
      sending: "Mengirim…",
      sent: "Terkirim",
      sendFailed: "Tidak dapat mengirim via Telegram.",
    },
    live: {
      clipMode: "Klip",
      liveMode: "Langsung",
      start: "Mulai live",
      stop: "Berhenti",
      reset: "Atur ulang",
      preview: "Pratinjau live",
      hint: "Peragakan gestur, jeda, lalu peragakan berikutnya. Tekan Atur ulang di antara pengulangan kata yang sama.",
      statusTitle: "Sesi live",
      idle: "Mulai pengenalan live untuk memulai.",
      listening: "Mendengarkan",
      candidate: (word, count, needed) => `Terdengar "${word}" (${count}/${needed})`,
      held: (word) => `"${word}" ditahan — kepercayaan rendah, tidak ditambahkan.`,
      holdsTitle: "Hasil tertahan",
      sessionTitle: "Ditambahkan sesi ini",
      sessionEmpty: "Belum ada kata.",
      needsSignIn: "Masuk untuk memakai mode Live.",
      failed: "Satu prediksi live gagal; sesi berlanjut.",
    },
    composer: {
      title: "Penyusun pesan",
      guide:
        "Pesan Anda yang dapat disunting. Ketik bebas, sunting prediksi, urungkan kesalahan, lalu simpan.",
      placeholder: "Pesan Anda tampil di sini. Anda dapat menyuntingnya bebas.",
      clear: "Hapus pesan",
      confirmClear: "Hapus seluruh pesan? Tindakan ini tidak dapat dibatalkan.",
      undoAdd: "Urungkan",
      addedToMessage: "✓ Prediksi ditambahkan ke pesan Anda.",
      empty: "Belum ada kata. Tambahkan prediksi untuk memulai.",
      words: "kata",
      removeWord: (word) => `Hapus "${word}"`,
    },
    telegram: {
      title: "Pengiriman Telegram",
      guide: "Tautkan Telegram sekali, lalu kirim pesan terkonfirmasi Anda.",
      signInRequired: "Masuk untuk menautkan Telegram.",
      connect: "Hubungkan Telegram",
      connecting: "Membuat tautan penautan…",
      openTelegram: "Buka Telegram untuk menautkan",
      pairingHint: "Tekan MULAI di Telegram, lalu kembali dan periksa lagi. Tautan kedaluwarsa dalam 15 menit.",
      paired: "Telegram tertaut.",
      checkAgain: "Saya sudah menekan MULAI — periksa lagi",
      connected: "Telegram terhubung",
      unlink: "Putuskan",
      unlinking: "Memutuskan…",
      confirmSend: "Konfirmasi dan Kirim",
      sending: "Mengirim…",
      delivered: "Terkirim ke Telegram.",
      failed: "Pengiriman gagal. Tidak ada yang terkirim ganda — coba lagi.",
      retry: "Coba lagi",
      notLinkedHint: "Tautkan Telegram di atas sebelum mengirim.",
    },
  },
};
