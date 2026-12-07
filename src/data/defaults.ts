import type {
  ActivityPost,
  AppRelease,
  GalleryPhoto,
  PresetPhoto,
  SiteConfig,
} from '../types/portal';

export const CAMPUS_IMAGES = {
  heroCampus: '/src/assets/images/hero_campus_banihsan_1796639619753.jpg',
  computerExam: '/src/assets/images/activity_computer_exam_1796639621205.jpg',
  teacherMentoring: '/src/assets/images/activity_teacher_mentoring_1796639623113.jpg',
  quranTahfidz: '/src/assets/images/activity_quran_tahfidz_1796639624048.jpg',
  scienceLab: '/src/assets/images/activity_science_lab_1796639624217.jpg',
  graduation: '/src/assets/images/activity_graduation_ceremony_1796639626256.jpg',
} as const;

export const PRESET_PHOTOS: PresetPhoto[] = [
  { label: 'Gedung Utama & Taman Kampus', url: CAMPUS_IMAGES.heroCampus, aspect: '16:9' },
  { label: 'Laboratorium Ujian CBT', url: CAMPUS_IMAGES.computerExam, aspect: '4:3' },
  { label: 'Pembinaan Guru & Perpustakaan', url: CAMPUS_IMAGES.teacherMentoring, aspect: '4:3' },
  { label: 'Halaqah Tahfidz & Masjid', url: CAMPUS_IMAGES.quranTahfidz, aspect: '4:3' },
  { label: 'Praktikum Laboratorium Sains', url: CAMPUS_IMAGES.scienceLab, aspect: '4:3' },
  { label: 'Wisuda & Apresiasi Prestasi', url: CAMPUS_IMAGES.graduation, aspect: '4:3' },
];

export const APP_CATEGORY_LABELS: Record<AppRelease['category'], string> = {
  ujian_siswa: 'Aplikasi Ujian Siswa',
  aplikasi_guru: 'Aplikasi Guru',
  panduan: 'Panduan & Utilitas',
};

export const INQUIRY_STATUS_LABELS: Record<'baru' | 'dihubungi' | 'terdaftar' | 'selesai', string> = {
  baru: 'Baru Masuk',
  dihubungi: 'Sudah Dihubungi',
  terdaftar: 'Terdaftar PPDB',
  selesai: 'Selesai',
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  name: 'Yayasan Bani Ihsan',
  tagline: 'Membangun Generasi Berilmu, Berakhlak, dan Siap Masa Depan',
  heroTitle: 'Pendidikan Terpadu Berlandaskan Iman dan Ilmu',
  heroSubtitle:
    'Yayasan Bani Ihsan menghadirkan ekosistem pembelajaran modern bagi siswa dan pendidik—dilengkapi sistem ujian digital terintegrasi, pembinaan karakter Qurani, serta layanan pendaftaran siswa baru daring.',
  heroImageUrl: CAMPUS_IMAGES.heroCampus,
  aboutTitle: 'Dedikasi dalam Membentuk Pribadi Unggul',
  aboutBody:
    'Didirikan dengan semangat pengabdian bagi kemajuan pendidikan bangsa, Yayasan Bani Ihsan memadukan kurikulum nasional, pendalaman nilai-nilai keislaman, dan penguasaan teknologi pembelajaran. Melalui lingkungan belajar yang tenang, tenaga pendidik berpengalaman, serta perangkat lunak akademik mandiri, kami mendampingi setiap peserta didik bertumbuh secara intelektual, spiritual, dan sosial.',
  aboutImageUrl: CAMPUS_IMAGES.quranTahfidz,
  chairmanName: 'KH. Ahmad Fauzi, M.Pd.I',
  chairmanTitle: 'Ketua Yayasan Bani Ihsan',
  chairmanQuote:
    'Ilmu yang bermanfaat lahir dari adab yang terjaga, ketekunan dalam belajar, serta kolaborasi erat antara guru, orang tua, dan lingkungan sekolah.',
  vision:
    'Menjadi lembaga pendidikan Islam terpercaya yang melahirkan generasi berakhlakul karimah, cakap teknologi, mandiri, dan berdaya saing global.',
  mission:
    'Menyelenggarakan pembelajaran aktif berbasis kurikulum terpadu dan literasi digital.\nMembina pembiasaan ibadah, tahfidz Al-Quran, dan karakter santun dalam keseharian.\nMenyediakan sarana evaluasi digital yang jujur, transparan, dan mudah diakses siswa maupun guru.\nMembangun kemitraan strategis bersama wali murid serta masyarakat luas.',
  address: 'Jl. Pendidikan No. 48, Kompleks Yayasan Bani Ihsan, Jawa Barat 40292',
  phone: '(022) 8765-4321',
  whatsapp: '6281234567890',
  email: 'info@yayasanbaniihsan.sch.id',
  officeHours: 'Senin – Sabtu, 07.00 – 15.30 WIB',
  ppdbYear: '2026/2027',
  ppdbStatus: 'Dibuka',
  ppdbTitle: 'Penerimaan Peserta Didik Baru (PPDB) Tahun Ajaran 2026/2027',
  ppdbDescription:
    'Pendaftaran peserta didik baru untuk jenjang RA/TK, MI/SD, MTs/SMP, MA/SMA, dan program Tahfidz kini dibuka secara daring. Klik tautan pendaftaran resmi di bawah atau hubungi panitia PPDB untuk jadwal observasi dan tur kampus.',
  ppdbLink: 'https://forms.gle/',
  ppdbBrochureUrl: '',
  ppdbSchedule:
    'Gelombang 1 (Jalur Prestasi & Reguler): 1 Desember – 28 Februari\nGelombang 2 (Reguler): 1 Maret – 31 Mei\nObservasi & Wawancara Orang Tua: Setiap hari Sabtu pukul 08.30 WIB\nDaftar Ulang & Pengambilan Seragam: Juni',
  ppdbRequirements:
    'Fotokopi / scan Akta Kelahiran dan Kartu Keluarga\nPas foto terbaru latar merah/biru ukuran 3x4\nFotokopi rapor 2 semester terakhir (khusus jenjang SMP/MTs dan SMA/MA)\nMengisi formulir pendaftaran daring resmi Yayasan Bani Ihsan',
  seoTitle: 'Yayasan Bani Ihsan – Portal Pendidikan, Aplikasi & PPDB',
  seoDescription:
    'Portal resmi Yayasan Bani Ihsan. Unduh aplikasi ujian siswa dan aplikasi guru, akses pendaftaran siswa baru (PPDB), informasi kegiatan terbaru, serta galeri foto dokumentasi.',
  seoKeywords:
    'Yayasan Bani Ihsan, PPDB Yayasan Bani Ihsan, pendaftaran siswa baru, aplikasi ujian siswa, Exambro Bani Ihsan, aplikasi guru, sekolah Islam terpadu',
  seoOgImageUrl: CAMPUS_IMAGES.heroCampus,
  statsStudents: '1.240+',
  statsTeachers: '86',
  statsUnits: '5 Unit',
  statsFounded: '2004',
};

export const DEFAULT_APPS: AppRelease[] = [
  {
    id: 'ujian-siswa-android',
    title: 'Exambro Ujian Siswa Bani Ihsan',
    slug: 'exambro-ujian-siswa-android',
    category: 'ujian_siswa',
    version: 'v3.2.0',
    platform: 'Android (APK)',
    fileSize: '18.4 MB',
    fileName: 'Exambro-BaniIhsan-v3.2.0.apk',
    downloadUrl: '',
    thumbnailUrl: CAMPUS_IMAGES.computerExam,
    summary:
      'Aplikasi peramban ujian resmi siswa berbasis Android dengan mode kunci layar otomatis, anti tangkapan layar, dan sinkronisasi token soal ruang CBT.',
    changelog:
      'Peningkatan stabilitas saat berpindah jaringan Wi-Fi sekolah\nPenambahan dukungan Android 14 dan Android 15\nPerbaikan tampilan soal matematika dan teks Arab (RTL)\nSistem deteksi keluar aplikasi otomatis untuk menjaga kejujuran ujian',
    requirements: 'Android 8.0 (Oreo) atau lebih baru · RAM minimal 2 GB · Ruang kosong 50 MB',
    releaseDate: '2026-11-18',
    isPublished: true,
    isFeatured: true,
    downloadCount: 1428,
    sortOrder: 1,
  },
  {
    id: 'ujian-siswa-windows',
    title: 'CBT Ujian Siswa Desktop',
    slug: 'cbt-ujian-siswa-windows',
    category: 'ujian_siswa',
    version: 'v2.8.4',
    platform: 'Windows 10/11 (EXE)',
    fileSize: '42.0 MB',
    fileName: 'CBT-Client-BaniIhsan-v2.8.4.exe',
    downloadUrl: '',
    thumbnailUrl: CAMPUS_IMAGES.computerExam,
    summary:
      'Perangkat lunak klien ujian berbasis komputer (CBT) khusus laptop dan PC laboratorium sekolah untuk pelaksanaan PTS, PAS, dan Asesmen Madrasah.',
    changelog:
      'Pembaruan engine browser aman untuk lab komputer\nDukungan audio listening bahasa Inggris & bahasa Arab\nMode layar penuh terkunci tanpa pintasan Alt+Tab',
    requirements: 'Windows 10 / 11 (64-bit) · RAM minimal 4 GB · Koneksi LAN/Wi-Fi sekolah',
    releaseDate: '2026-11-10',
    isPublished: true,
    isFeatured: true,
    downloadCount: 615,
    sortOrder: 2,
  },
  {
    id: 'aplikasi-guru-android',
    title: 'Aplikasi Guru Bani Ihsan',
    slug: 'aplikasi-guru-android',
    category: 'aplikasi_guru',
    version: 'v2.5.1',
    platform: 'Android (APK)',
    fileSize: '21.7 MB',
    fileName: 'Guru-BaniIhsan-v2.5.1.apk',
    downloadUrl: '',
    thumbnailUrl: CAMPUS_IMAGES.teacherMentoring,
    summary:
      'Aplikasi operasional harian pendidik untuk presensi kelas, rekap jurnal mengajar, input nilai formatif, pemantauan tahfidz, serta rilis token ujian.',
    changelog:
      'Menu baru rekap capaian hafalan harian siswa\nEkspor nilai tugas ke format Excel rapor digital\nNotifikasi jadwal piket dan rapat yayasan',
    requirements: 'Android 8.0+ · Akun GTK aktif Yayasan Bani Ihsan',
    releaseDate: '2026-11-24',
    isPublished: true,
    isFeatured: true,
    downloadCount: 312,
    sortOrder: 3,
  },
  {
    id: 'aplikasi-guru-desktop',
    title: 'Bank Soal & E-Rapor Guru',
    slug: 'bank-soal-erapor-guru',
    category: 'aplikasi_guru',
    version: 'v1.9.0',
    platform: 'Windows / Template (ZIP)',
    fileSize: '14.2 MB',
    fileName: 'BankSoal-Template-BaniIhsan-v1.9.0.zip',
    downloadUrl: '',
    thumbnailUrl: CAMPUS_IMAGES.teacherMentoring,
    summary:
      'Paket aplikasi penyusun bank soal Word-to-CBT beserta template impor nilai E-Rapor Kurikulum Merdeka untuk seluruh dewan guru Yayasan Bani Ihsan.',
    changelog:
      'Dukungan soal AKM (pilihan ganda kompleks & menjodohkan)\nTemplate impor gambar dan equation otomatis',
    requirements: 'Windows 10/11 · Microsoft Word 2016 atau lebih baru',
    releaseDate: '2026-10-29',
    isPublished: true,
    isFeatured: false,
    downloadCount: 184,
    sortOrder: 4,
  },
  {
    id: 'panduan-instalasi-cbt',
    title: 'Buku Panduan Ujian Digital (PDF)',
    slug: 'panduan-instalasi-cbt',
    category: 'panduan',
    version: 'Edisi 2026',
    platform: 'Dokumen PDF',
    fileSize: '2.6 MB',
    fileName: 'Panduan-Ujian-Digital-BaniIhsan-2026.pdf',
    downloadUrl: '',
    thumbnailUrl: CAMPUS_IMAGES.heroCampus,
    summary:
      'Petunjuk lengkap langkah instalasi Exambro pada Android, solusi izin sumber tidak dikenal, tata tertib ujian, serta kontak teknisi proktor ruang.',
    changelog: 'Penyesuaian alur instalasi untuk Android 14/15 dan prosedur reset login siswa',
    requirements: 'Pembaca dokumen PDF di ponsel atau komputer',
    releaseDate: '2026-11-05',
    isPublished: true,
    isFeatured: false,
    downloadCount: 892,
    sortOrder: 5,
  },
];

export const DEFAULT_ACTIVITIES: ActivityPost[] = [
  {
    id: 'pas-ganjil-cbt-2026',
    title: 'Pelaksanaan Penilaian Akhir Semester Berbasis CBT Tahun 2026 Berjalan Tertib',
    category: 'Akademik',
    summary:
      'Seluruh peserta didik tingkat menengah mengikuti Penilaian Akhir Semester ganjil menggunakan aplikasi Exambro Yayasan Bani Ihsan v3.2 dengan pengawasan ruang terpadu.',
    content:
      'Yayasan Bani Ihsan telah resmi menyelenggarakan Penilaian Akhir Semester (PAS) Ganjil Tahun Ajaran 2026/2027 berbasis Computer-Based Test (CBT). Sebanyak empat laboratorium komputer dan ruang kelas digital diaktifkan secara serentak sejak pukul 07.30 WIB.\n\nKepala Bidang Kurikulum menyampaikan bahwa pembaruan aplikasi Exambro versi 3.2 membantu mempercepat proses distribusi soal sekaligus memastikan kejujuran akademik tetap terjaga. Siswa dapat mengunduh versi terbaru langsung melalui menu Unduhan Aplikasi di portal resmi yayasan sebelum memasuki ruang ujian.\n\nHasil evaluasi semester akan diolah langsung melalui Aplikasi Guru dan dilaporkan secara transparan kepada orang tua wali murid saat pembagian rapor akhir bulan Desember.',
    imageUrl: CAMPUS_IMAGES.computerExam,
    eventDate: '2026-12-02',
    location: 'Laboratorium Komputer & Gedung A',
    authorName: 'Tim Humas Bani Ihsan',
    isPublished: true,
    isFeatured: true,
  },
  {
    id: 'pembukaan-ppdb-2026-2027',
    title: 'Pendaftaran Peserta Didik Baru (PPDB) Gelombang 1 Resmi Dibuka',
    category: 'Pengumuman',
    summary:
      'Calon wali murid kini dapat mengakses formulir pendaftaran daring, jadwal observasi kampus, serta jalur beasiswa prestasi akademik dan tahfidz.',
    content:
      'Panitia Penerimaan Peserta Didik Baru (PPDB) Yayasan Bani Ihsan membuka pendaftaran Gelombang 1 untuk seluruh unit pendidikan: RA/TK, MI/SD, MTs/SMP, MA/SMA, serta program berasrama Tahfidz Al-Quran.\n\nKhusus pendaftar Gelombang 1, tersedia kuota apresiasi bagi calon siswa berprestasi di bidang akademik, sains, olahraga, maupun hafalan Al-Quran minimal 2 juz.\n\nOrang tua juga diundang menghadiri Open House setiap hari Sabtu pukul 08.30–11.30 WIB untuk meninjau langsung ruang kelas, perpustakaan, laboratorium IPA, serta berdialog dengan kepala unit.',
    imageUrl: CAMPUS_IMAGES.heroCampus,
    eventDate: '2026-11-28',
    location: 'Sekretariat PPDB & Daring',
    authorName: 'Panitia PPDB Yayasan',
    isPublished: true,
    isFeatured: false,
  },
  {
    id: 'munaqosyah-tahfidz-semester-ganjil',
    title: 'Munaqosyah Tahfidz Al-Quran Juz 29 & 30 Diikuti 185 Santri',
    category: 'Keagamaan',
    summary:
      'Kegiatan uji hafalan terbuka di Masjid Utama Yayasan Bani Ihsan berlangsung khidmat dengan kehadiran dewan asatidz penguji dan orang tua siswa.',
    content:
      'Program pembinaan tahfidz pagi Yayasan Bani Ihsan kembali menggelar Munaqosyah Tahfidz Semester Ganjil. Sebanyak 185 peserta didik dari berbagai jenjang menjalani ujian kelancaran hafalan, makharijul huruf, serta kaidah tajwid.\n\nSuasana aula masjid yang teduh menambah kekhusyukan para peserta. Orang tua yang hadir turut memberikan apresiasi atas pendampingan rutin para pembimbing yang tercatat rapi melalui modul mutabaah pada Aplikasi Guru.',
    imageUrl: CAMPUS_IMAGES.quranTahfidz,
    eventDate: '2026-11-20',
    location: 'Masjid Utama Yayasan Bani Ihsan',
    authorName: 'Bidang Keislaman & Tahfidz',
    isPublished: true,
    isFeatured: false,
  },
  {
    id: 'juara-olimpiade-sains-regional',
    title: 'Tim Praktikum IPA Bani Ihsan Raih Penghargaan Karya Ilmiah Remaja',
    category: 'Prestasi',
    summary:
      'Empat siswa berhasil meraih juara pertama lomba riset biologi lingkungan tingkat provinsi berkat penelitian filtrasi air ramah lingkungan.',
    content:
      'Membanggakan, delegasi Klub Sains Yayasan Bani Ihsan meraih predikat Juara 1 pada ajang Kompetisi Riset dan Olimpiade Sains Pelajar tingkat provinsi. Tim meneliti pemanfaatan biomassa lokal sebagai media filtrasi air bersih bagi lingkungan pemukiman.\n\nPersiapan intensif dilakukan selama dua bulan di Laboratorium Sains Yayasan bersama guru pembimbing sebelum mempresentasikan purwarupa di hadapan dewan juri perguruan tinggi.',
    imageUrl: CAMPUS_IMAGES.scienceLab,
    eventDate: '2026-11-12',
    location: 'Laboratorium Sains Bani Ihsan',
    authorName: 'Kesiswaan & Prestasi',
    isPublished: true,
    isFeatured: false,
  },
  {
    id: 'workshop-digitalisasi-guru',
    title: 'Workshop Penyusunan Bank Soal AKM & Penguatan Literasi Digital Guru',
    category: 'Akademik',
    summary:
      'Seluruh dewan pendidik mengikuti pelatihan penyusunan instrumen evaluasi berbasis literasi, numerasi, dan pemanfaatan perangkat ajar digital.',
    content:
      'Dalam rangka menjaga mutu pembelajaran, Yayasan Bani Ihsan menyelenggarakan workshop internal selama dua hari di ruang perpustakaan utama. Materi mencakup penyusunan soal berbasis penalaran tinggi (HOTS), sinkronisasi nilai pada Aplikasi Guru v2.5, serta strategi pendampingan belajar personal bagi peserta didik.',
    imageUrl: CAMPUS_IMAGES.teacherMentoring,
    eventDate: '2026-10-30',
    location: 'Perpustakaan Pusat Kampus',
    authorName: 'Bidang Pengembangan SDM',
    isPublished: true,
    isFeatured: false,
  },
];

export const DEFAULT_GALLERY: GalleryPhoto[] = [
  {
    id: 'gal-kampus-pagi',
    title: 'Suasana Pagi Kampus Yayasan Bani Ihsan',
    caption: 'Peserta didik menuju ruang kelas melintasi selasar kayu dan taman utama kampus.',
    category: 'Fasilitas',
    imageUrl: CAMPUS_IMAGES.heroCampus,
    takenDate: '2026-11-25',
    photographer: 'Dokumentasi Humas',
    isPublished: true,
    sortOrder: 1,
  },
  {
    id: 'gal-ujian-cbt',
    title: 'Ujian Semester Berbasis Komputer (CBT)',
    caption: 'Pelaksanaan asesmen digital yang tertib di Laboratorium Komputer Utama.',
    category: 'Akademik',
    imageUrl: CAMPUS_IMAGES.computerExam,
    takenDate: '2026-12-02',
    photographer: 'Tim IT Yayasan',
    isPublished: true,
    sortOrder: 2,
  },
  {
    id: 'gal-halaqah-tahfidz',
    title: 'Halaqah Tahfidz Pagi di Masjid Utama',
    caption: 'Pembiasaan setoran hafalan Al-Quran sebelum kegiatan belajar mengajar dimulai.',
    category: 'Keagamaan',
    imageUrl: CAMPUS_IMAGES.quranTahfidz,
    takenDate: '2026-11-20',
    photographer: 'Dokumentasi Humas',
    isPublished: true,
    sortOrder: 3,
  },
  {
    id: 'gal-bimbingan-perpustakaan',
    title: 'Pendampingan Belajar di Perpustakaan',
    caption: 'Diskusi literasi dan tugas proyek bersama guru pembimbing menggunakan buku dan tablet ajar.',
    category: 'Akademik',
    imageUrl: CAMPUS_IMAGES.teacherMentoring,
    takenDate: '2026-11-15',
    photographer: 'Tim Perpustakaan',
    isPublished: true,
    sortOrder: 4,
  },
  {
    id: 'gal-praktikum-sains',
    title: 'Praktikum Biologi & Riset Pelajar',
    caption: 'Pengamatan mikroskop dan pengujian sampel larutan oleh anggota Klub Sains.',
    category: 'Prestasi',
    imageUrl: CAMPUS_IMAGES.scienceLab,
    takenDate: '2026-11-12',
    photographer: 'Dokumentasi Humas',
    isPublished: true,
    sortOrder: 5,
  },
  {
    id: 'gal-wisuda-apresiasi',
    title: 'Prosesi Wisuda & Apresiasi Kelulusan',
    caption: 'Upacara pelepasan alumni dan penganugerahan siswa berprestasi di halaman tengah yayasan.',
    category: 'Kegiatan',
    imageUrl: CAMPUS_IMAGES.graduation,
    takenDate: '2026-06-14',
    photographer: 'Tim Media Bani Ihsan',
    isPublished: true,
    sortOrder: 6,
  },
];

/**
 * Helper to validate safe URLs matching Firestore rules verbatim.
 */
export function isSafeUrlValue(url: string, required = false): boolean {
  const trimmed = url.trim();
  if (!trimmed) return !required;
  if (trimmed.length > 1000) return false;
  if (/^https:\/\/[^\s]+$/i.test(trimmed) || /^http:\/\/[^\s]+$/i.test(trimmed)) {
    return true;
  }
  if (/^\/[a-zA-Z0-9_\-][a-zA-Z0-9_\-./%]*$/.test(trimmed) && !trimmed.includes('..')) {
    return true;
  }
  return false;
}

/**
 * Converts a Google Drive share URL into a direct download URL automatically.
 */
export function convertGoogleDriveLink(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const match = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${match[1]}`;
  }
  const openMatch = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (openMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${openMatch[1]}`;
  }
  return trimmed;
}

/**
 * Converts a Google Drive share URL into an embeddable image URL (requires "Anyone with the link" sharing).
 */
export function convertGoogleDriveImageLink(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const match = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match?.[1]) {
    return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w1600`;
  }
  const openMatch = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (openMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${openMatch[1]}&sz=w1600`;
  }
  return trimmed;
}

/**
 * Slugifies arbitrary Indonesian text into a safe Firestore document ID / slug.
 */
export function toSafeSlug(input: string, fallback = 'item'): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 72);
  return cleaned.length >= 2 ? cleaned : `${fallback}-${Date.now().toString(36)}`;
}

/**
 * Format ISO date string (YYYY-MM-DD) into clean Indonesian editorial date.
 */
export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

/**
 * Generates and downloads a real plain-text installation guide when an admin
 * hasn't attached the final APK/EXE binary yet.
 */
export function downloadInstallGuideText(app: AppRelease, site: SiteConfig): void {
  const content = [
    `==========================================================`,
    `${site.name.toUpperCase()} — PANDUAN INSTALASI APLIKASI`,
    `==========================================================`,
    ``,
    `Nama Aplikasi : ${app.title}`,
    `Kategori      : ${APP_CATEGORY_LABELS[app.category]}`,
    `Versi         : ${app.version}`,
    `Platform      : ${app.platform}`,
    `Nama File     : ${app.fileName}`,
    `Ukuran        : ${app.fileSize}`,
    `Tanggal Rilis : ${formatIndonesianDate(app.releaseDate)}`,
    ``,
    `RINGKASAN:`,
    app.summary,
    ``,
    `PERSYARATAN PERANGKAT:`,
    app.requirements || '-',
    ``,
    `CATATAN PEMBARUAN:`,
    app.changelog || '-',
    ``,
    `CATATAN ADMIN:`,
    `Tautan file instalasi (.apk/.exe/.zip/.pdf) belum ditautkan pada rilis ini.`,
    `Admin yayasan dapat mengunggah file atau menempelkan link Google Drive`,
    `melalui menu Admin > Aplikasi Ujian & Guru.`,
    ``,
    `Kontak Resmi  : ${site.email} | Telp: ${site.phone}`,
    `Alamat        : ${site.address}`,
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `Panduan-${app.slug}-${app.version}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
