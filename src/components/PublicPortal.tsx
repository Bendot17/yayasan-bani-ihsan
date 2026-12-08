import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Info,
  LogIn,
  Menu,
  MessageCircle,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  APP_CATEGORY_LABELS,
  downloadInstallGuideText,
  formatIndonesianDate,
  INQUIRY_STATUS_LABELS,
} from '../data/defaults';
import {
  fetchMyInquiries,
  recordVerifiedAppDownload,
  submitAdmissionInquiry,
} from '../services/portalService';
import type {
  ActivityCategory,
  ActivityPost,
  AdmissionInquiry,
  AppCategory,
  AppRelease,
  EducationLevel,
  GalleryCategory,
  GalleryPhoto,
  SiteConfig,
} from '../types/portal';
import { BrandLogo } from './BrandLogo';
import { SafeImage } from './SafeImage';

interface PublicPortalProps {
  config: SiteConfig;
  apps: AppRelease[];
  activities: ActivityPost[];
  gallery: GalleryPhoto[];
  loading: boolean;
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onOpenAdmin: () => void;
  onAppDownloadCountBump: (appId: string) => void;
}

const APP_FILTERS: Array<{ key: 'all' | AppCategory; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'ujian_siswa', label: 'Aplikasi Ujian Siswa' },
  { key: 'aplikasi_guru', label: 'Aplikasi Guru' },
  { key: 'panduan', label: 'Panduan' },
];

const ACTIVITY_FILTERS: Array<'Semua' | ActivityCategory> = [
  'Semua',
  'Akademik',
  'Keagamaan',
  'Prestasi',
  'Pengumuman',
  'Ekstrakurikuler',
];

const GALLERY_FILTERS: Array<'Semua' | GalleryCategory> = [
  'Semua',
  'Akademik',
  'Keagamaan',
  'Prestasi',
  'Fasilitas',
  'Kegiatan',
];

const EDUCATION_LEVELS: EducationLevel[] = [
  'RA / TK',
  'MI / SD',
  'MTs / SMP',
  'MA / SMA',
  'Tahfidz / Pesantren',
];

export function PublicPortal({
  config,
  apps,
  activities,
  gallery,
  loading,
  user,
  isAdmin,
  onSignIn,
  onOpenAdmin,
  onAppDownloadCountBump,
}: PublicPortalProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [appFilter, setAppFilter] = useState<'all' | AppCategory>('all');
  const [appSearch, setAppSearch] = useState('');
  const [activityFilter, setActivityFilter] = useState<'Semua' | ActivityCategory>('Semua');
  const [galleryFilter, setGalleryFilter] = useState<'Semua' | GalleryCategory>('Semua');

  const [selectedApp, setSelectedApp] = useState<AppRelease | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<ActivityPost | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Inquiry form state (for verified signed-in parents)
  const [showInquiryForm, setShowInquiryForm] = useState(false);
  const [myInquiries, setMyInquiries] = useState<AdmissionInquiry[]>([]);
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquirySuccess, setInquirySuccess] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [parentName, setParentName] = useState('');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('MTs / SMP');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (user?.email) setEmail((prev) => prev || user.email || '');
    if (user?.displayName) setParentName((prev) => prev || user.displayName || '');
  }, [user]);

  useEffect(() => {
    if (!showInquiryForm || !user?.uid || !user.emailVerified) return;
    let active = true;
    fetchMyInquiries(user.uid)
      .then((rows) => {
        if (active) setMyInquiries(rows);
      })
      .catch(() => {
        // Handled quietly in optional panel
      });
    return () => {
      active = false;
    };
  }, [showInquiryForm, user?.uid, user?.emailVerified]);

  const showToastMessage = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3500);
  };

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return apps.filter((app) => {
      if (appFilter !== 'all' && app.category !== appFilter) return false;
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.platform.toLowerCase().includes(q) ||
        app.summary.toLowerCase().includes(q) ||
        app.version.toLowerCase().includes(q)
      );
    });
  }, [apps, appFilter, appSearch]);

  const filteredActivities = useMemo(() => {
    if (activityFilter === 'Semua') return activities;
    return activities.filter((item) => item.category === activityFilter);
  }, [activities, activityFilter]);

  const filteredGallery = useMemo(() => {
    if (galleryFilter === 'Semua') return gallery;
    return gallery.filter((item) => item.category === galleryFilter);
  }, [gallery, galleryFilter]);

  const leadActivity = filteredActivities[0] ?? null;
  const secondaryActivities = filteredActivities.slice(1, 5);
  const archiveActivities = filteredActivities.slice(5);

  const missionLines = useMemo(
    () =>
      config.mission
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [config.mission]
  );

  const scheduleLines = useMemo(
    () =>
      config.ppdbSchedule
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [config.ppdbSchedule]
  );

  const requirementLines = useMemo(
    () =>
      config.ppdbRequirements
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [config.ppdbRequirements]
  );

  const whatsappHref = useMemo(() => {
    const digits = config.whatsapp.replace(/[^\d]/g, '');
    const text = encodeURIComponent(
      `Assalamu'alaikum, saya ingin menanyakan informasi pendaftaran siswa baru (PPDB ${config.ppdbYear}) ${config.name}.`
    );
    return digits ? `https://wa.me/${digits}?text=${text}` : '#ppdb';
  }, [config.whatsapp, config.ppdbYear, config.name]);

  const hasCustomPpdbLink = Boolean(
    config.ppdbLink.trim() && config.ppdbLink.trim() !== 'https://forms.gle/'
  );

  // Keyboard navigation for gallery lightbox & modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedApp(null);
        setSelectedActivity(null);
        setLightboxIndex(null);
        setMobileMenuOpen(false);
      } else if (lightboxIndex !== null && filteredGallery.length > 0) {
        if (e.key === 'ArrowRight') {
          setLightboxIndex((prev) =>
            prev === null ? null : (prev + 1) % filteredGallery.length
          );
        } else if (e.key === 'ArrowLeft') {
          setLightboxIndex((prev) =>
            prev === null
              ? null
              : (prev - 1 + filteredGallery.length) % filteredGallery.length
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, filteredGallery.length]);

  const handleDownloadTrigger = async (app: AppRelease) => {
    const hasFile = Boolean(app.downloadUrl && app.downloadUrl.trim().length > 0);
    if (!hasFile) {
      setSelectedApp(app);
      return;
    }

    onAppDownloadCountBump(app.id);
    if (user?.emailVerified) {
      void recordVerifiedAppDownload(app.id);
    }

    const url = app.downloadUrl.trim();
    const isInternalUpload = url.startsWith('/uploads/');
    const anchor = document.createElement('a');
    anchor.href = url;
    if (isInternalUpload) {
      anchor.download = app.fileName || app.slug;
    } else {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    showToastMessage(`Mengunduh ${app.title} (${app.version})`);
  };

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToastMessage('Salin tautan dari bilah alamat peramban Anda.');
    }
  };

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setInquiryError(null);
    setInquirySuccess(false);

    if (studentName.trim().length < 2 || parentName.trim().length < 2) {
      setInquiryError('Nama calon siswa dan nama orang tua wajib diisi minimal 2 karakter.');
      return;
    }
    if (phone.trim().length < 6) {
      setInquiryError('Nomor telepon / WhatsApp wajib diisi dengan benar.');
      return;
    }

    setInquirySubmitting(true);
    try {
      await submitAdmissionInquiry({
        studentName,
        parentName,
        educationLevel,
        phone,
        email,
        notes,
      });
      setInquirySuccess(true);
      setStudentName('');
      setNotes('');
      if (user?.uid) {
        const updated = await fetchMyInquiries(user.uid);
        setMyInquiries(updated);
      }
      showToastMessage('Pesan pertanyaan PPDB berhasil dikirim ke panitia.');
    } catch (err) {
      setInquiryError(
        err instanceof Error ? err.message : 'Gagal mengirim pesan. Silakan coba lagi.'
      );
    } finally {
      setInquirySubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#111815] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#DFE4E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand logo + wordmark */}
          <a
            href="#beranda"
            className="inline-flex items-center gap-2.5 font-serif text-xl font-semibold tracking-tight text-[#111815] whitespace-nowrap shrink-0"
          >
            <BrandLogo logoUrl={config.logoUrl} name={config.name} size="md" />
            <span>{config.name}</span>
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5650]"
          >
            <a
              href="#aplikasi"
              className="hover:text-[#111815] transition-colors whitespace-nowrap shrink-0"
            >
              Aplikasi
            </a>
            <a
              href="#kegiatan"
              className="hover:text-[#111815] transition-colors whitespace-nowrap shrink-0"
            >
              Kegiatan
            </a>
            <a
              href="#galeri"
              className="hover:text-[#111815] transition-colors whitespace-nowrap shrink-0"
            >
              Galeri
            </a>
            <a
              href="#ppdb"
              className="hover:text-[#111815] transition-colors whitespace-nowrap shrink-0"
            >
              PPDB
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#111815] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA (desktop) + compact mobile menu trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href={hasCustomPpdbLink ? config.ppdbLink : '#ppdb'}
              target={hasCustomPpdbLink ? '_blank' : undefined}
              rel={hasCustomPpdbLink ? 'noopener noreferrer' : undefined}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#0E3D21] transition-colors whitespace-nowrap shrink-0"
            >
              Daftar Siswa
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#111815] border border-[#DFE4E0] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Navigasi seluler"
            className="md:hidden border-t border-[#DFE4E0] bg-white px-5 py-4 flex flex-col gap-1"
          >
            {[
              { href: '#aplikasi', label: 'Aplikasi Ujian & Guru' },
              { href: '#kegiatan', label: 'Kegiatan Terbaru' },
              { href: '#galeri', label: 'Galeri Foto' },
              { href: '#ppdb', label: 'Pendaftaran PPDB' },
              { href: '#profil', label: 'Profil Yayasan' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 text-sm font-medium text-[#111815] border-b border-[#ECEFEC]"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="py-2.5 text-left text-sm font-medium text-[#14532D] border-b border-[#ECEFEC] cursor-pointer"
            >
              {isAdmin ? 'Dashboard Admin' : 'Masuk Admin'}
            </button>
            <a
              href={hasCustomPpdbLink ? config.ppdbLink : '#ppdb'}
              target={hasCustomPpdbLink ? '_blank' : undefined}
              rel={hasCustomPpdbLink ? 'noopener noreferrer' : undefined}
              onClick={() => setMobileMenuOpen(false)}
              className="mt-3 inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-[#14532D]"
            >
              Daftar Siswa Baru
            </a>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section — Balanced 2-Column Editorial Split + Operational Utility Ribbon */}
        <section id="beranda" className="bg-[#F5F7F5] border-b border-[#DFE4E0]">
          {/* Subtle Institutional Operational Ribbon */}
          <div className="border-b border-[#DFE4E0] bg-white">
            <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-xs text-[#4B5650]">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span>Jam Layanan: {config.officeHours}</span>
                <span aria-hidden="true" className="text-[#9AA59F]">
                  ·
                </span>
                <span className="font-mono tabular-nums">{config.phone}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span>
                  PPDB {config.ppdbYear}:{' '}
                  <strong className="font-semibold text-[#14532D]">{config.ppdbStatus}</strong>
                </span>
                <span aria-hidden="true" className="text-[#9AA59F]">
                  ·
                </span>
                <a href="#aplikasi" className="underline underline-offset-4 hover:text-[#111815]">
                  Pusat Unduhan CBT
                </a>
              </div>
            </div>
          </div>

          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Column: Editorial Headline & Primary Actions */}
              <div className="lg:col-span-5 flex flex-col justify-between py-1">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#4B5650] mb-4">
                    Portal Resmi {config.name} · Tahun Ajaran {config.ppdbYear}
                  </p>
                  <h1 className="font-serif font-normal text-[#111815] text-[clamp(2.25rem,3.6vw,3.4rem)] leading-[1.1] tracking-tight mb-6">
                    {config.heroTitle}
                  </h1>
                  <p className="text-base text-[#4B5650] leading-relaxed max-w-[54ch] mb-8">
                    {config.heroSubtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-4">
                    <a
                      href={hasCustomPpdbLink ? config.ppdbLink : '#ppdb'}
                      target={hasCustomPpdbLink ? '_blank' : undefined}
                      rel={hasCustomPpdbLink ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] transition-colors whitespace-nowrap shrink-0"
                    >
                      Pendaftaran Siswa ({config.ppdbYear})
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                    <a
                      href="#aplikasi"
                      className="inline-flex items-center gap-2 px-5 py-3 border border-[#C6CFC8] bg-white text-[#111815] text-sm font-medium hover:border-[#111815] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      Unduh Aplikasi
                    </a>
                  </div>
                </div>

                <div className="mt-10 pt-6 border-t border-[#DFE4E0] text-xs text-[#4B5650] leading-relaxed">
                  <p className="font-medium text-[#111815] mb-1">Akses Cepat Akademik</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAppFilter('ujian_siswa');
                        document.getElementById('aplikasi')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="underline underline-offset-4 hover:text-[#14532D] cursor-pointer whitespace-nowrap"
                    >
                      Aplikasi Ujian Siswa
                    </button>
                    <span aria-hidden="true">/</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppFilter('aplikasi_guru');
                        document.getElementById('aplikasi')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="underline underline-offset-4 hover:text-[#14532D] cursor-pointer whitespace-nowrap"
                    >
                      Aplikasi Guru
                    </button>
                    <span aria-hidden="true">/</span>
                    <a
                      href="#kegiatan"
                      className="underline underline-offset-4 hover:text-[#14532D] whitespace-nowrap"
                    >
                      Kegiatan Terbaru
                    </a>
                  </div>
                </div>
              </div>

              {/* Right Column: Dominant Focal Campus Photograph */}
              <div className="lg:col-span-7 flex flex-col">
                <figure className="flex-1 flex flex-col bg-white border border-[#DFE4E0]">
                  <div className="relative flex-1 min-h-[280px] sm:min-h-[380px] lg:min-h-[440px] overflow-hidden bg-[#ECEFEC]">
                    <SafeImage
                      src={config.heroImageUrl}
                      alt={`Lingkungan kampus ${config.name}`}
                      loading="eager"
                      className="w-full h-full lg:h-full object-cover"
                    />
                  </div>
                  <figcaption className="px-4 py-3 border-t border-[#DFE4E0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5650]">
                    <span className="font-serif italic">
                      Lingkungan Kampus Utama — {config.name}
                    </span>
                    <span>{config.tagline}</span>
                  </figcaption>
                </figure>
              </div>
            </div>

            {/* Full-Width 4-Column Fact Strip below Hero Split */}
            <div className="mt-12 pt-8 border-t border-[#DFE4E0] grid grid-cols-2 lg:grid-cols-4 gap-8">
              <div>
                <p className="font-serif text-3xl lg:text-4xl text-[#111815] tabular-nums">
                  {config.statsStudents}
                </p>
                <p className="text-xs text-[#4B5650] mt-1">
                  Peserta didik aktif lintas jenjang pendidikan
                </p>
              </div>
              <div>
                <p className="font-serif text-3xl lg:text-4xl text-[#111815] tabular-nums">
                  {config.statsTeachers}
                </p>
                <p className="text-xs text-[#4B5650] mt-1">
                  Guru, asatidz, dan tenaga kependidikan tersertifikasi
                </p>
              </div>
              <div>
                <p className="font-serif text-3xl lg:text-4xl text-[#111815] tabular-nums">
                  {config.statsUnits}
                </p>
                <p className="text-xs text-[#4B5650] mt-1">
                  RA/TK, MI/SD, MTs/SMP, MA/SMA, dan Tahfidz
                </p>
              </div>
              <div>
                <p className="font-serif text-3xl lg:text-4xl text-[#111815] tabular-nums">
                  {config.statsFounded}
                </p>
                <p className="text-xs text-[#4B5650] mt-1">
                  Tahun berdiri dan mengabdi untuk pendidikan
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Pusat Unduhan Aplikasi (Ujian Siswa & Aplikasi Guru) */}
        <section id="aplikasi" className="py-16 lg:py-24 border-b border-[#DFE4E0] bg-white">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#DFE4E0]">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-[#4B5650] mb-2">
                  01. Pusat Perangkat Lunak Resmi
                </p>
                <h2 className="font-serif text-3xl lg:text-4xl font-normal text-[#111815] tracking-tight">
                  Unduh Aplikasi Ujian Siswa &amp; Aplikasi Guru
                </h2>
                <p className="text-sm sm:text-base text-[#4B5650] mt-3 leading-relaxed">
                  Gunakan versi aplikasi resmi terbaru yang dirilis oleh tim IT {config.name} untuk
                  kelancaran ujian berbasis komputer (CBT), presensi kelas, serta pengolahan nilai.
                </p>
              </div>

              {/* Search input */}
              <div className="relative w-full lg:w-72 shrink-0">
                <Search className="w-4 h-4 text-[#66736C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={appSearch}
                  onChange={(e) => setAppSearch(e.target.value)}
                  placeholder="Cari aplikasi atau platform..."
                  aria-label="Cari aplikasi"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#F5F7F5] border border-[#DFE4E0] text-[#111815] placeholder:text-[#66736C] focus:bg-white focus:border-[#14532D] transition-colors"
                />
              </div>
            </div>

            {/* Interactive Segmented Category Filter */}
            <div
              role="tablist"
              aria-label="Filter kategori aplikasi"
              className="mt-6 flex flex-wrap items-center gap-1 p-1 bg-[#F5F7F5] border border-[#DFE4E0] w-fit max-w-full"
            >
              {APP_FILTERS.map((tab) => {
                const active = appFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setAppFilter(tab.key)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#14532D] text-white'
                        : 'text-[#4B5650] hover:text-[#111815] hover:bg-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Apps Catalog List */}
            {loading ? (
              <div className="mt-8 divide-y divide-[#DFE4E0] border-t border-b border-[#DFE4E0]">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="py-6 flex gap-6 animate-pulse">
                    <div className="w-24 h-20 bg-[#ECEFEC] shrink-0" />
                    <div className="flex-1 space-y-3">
                      <div className="h-4 w-40 bg-[#ECEFEC]" />
                      <div className="h-6 w-72 bg-[#ECEFEC]" />
                      <div className="h-4 w-full max-w-xl bg-[#ECEFEC]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredApps.length === 0 ? (
              <div className="mt-8 py-14 px-6 border border-[#DFE4E0] bg-[#F5F7F5] text-center">
                <p className="font-serif text-xl text-[#111815] mb-2">
                  Belum ada aplikasi yang cocok
                </p>
                <p className="text-sm text-[#4B5650] mb-5">
                  Coba ubah kata kunci pencarian atau pilih kategori lain.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAppFilter('all');
                    setAppSearch('');
                  }}
                  className="px-4 py-2 text-sm font-medium border border-[#111815] text-[#111815] hover:bg-[#111815] hover:text-white transition-colors cursor-pointer"
                >
                  Tampilkan Semua Aplikasi
                </button>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
                {filteredApps.map((app) => {
                  const hasDirectFile = Boolean(app.downloadUrl.trim());
                  return (
                    <article
                      key={app.id}
                      className="border border-[#DFE4E0] bg-white flex flex-col justify-between p-6 hover:border-[#9AA59F] transition-colors"
                    >
                      <div>
                        <div className="flex items-start gap-5">
                          <div className="w-24 h-20 shrink-0 overflow-hidden bg-[#F5F7F5] border border-[#DFE4E0]">
                            <SafeImage
                              src={app.thumbnailUrl || config.heroImageUrl}
                              alt={app.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            {/* Zero-pill clean unboxed metadata */}
                            <p className="text-xs text-[#4B5650] flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1.5">
                              <span className="font-medium text-[#14532D]">
                                {APP_CATEGORY_LABELS[app.category]}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{app.version}</span>
                              <span aria-hidden="true">·</span>
                              <span>{app.platform}</span>
                            </p>
                            <h3 className="font-serif text-xl text-[#111815] leading-snug">
                              {app.title}
                            </h3>
                          </div>
                        </div>

                        <p className="text-sm text-[#4B5650] leading-relaxed mt-4">
                          {app.summary}
                        </p>
                      </div>

                      <div className="mt-6 pt-4 border-t border-[#ECEFEC] flex flex-wrap items-center justify-between gap-4">
                        <div className="text-xs text-[#4B5650] font-mono tabular-nums flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span>{app.fileSize}</span>
                          <span aria-hidden="true" className="font-sans text-[#9AA59F]">
                            ·
                          </span>
                          <span className="font-sans">
                            Rilis {formatIndonesianDate(app.releaseDate)}
                          </span>
                          <span aria-hidden="true" className="font-sans text-[#9AA59F]">
                            ·
                          </span>
                          <span>{app.downloadCount.toLocaleString('id-ID')} unduhan</span>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSelectedApp(app)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111815] border border-[#DFE4E0] hover:border-[#111815] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Info className="w-3.5 h-3.5" />
                            Detail
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDownloadTrigger(app)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#14532D] hover:bg-[#0E3D21] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            {hasDirectFile ? 'Unduh File' : 'Panduan & Unduh'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Informasi Kegiatan Terbaru (Editorial 3-Tier Salience) */}
        <section id="kegiatan" className="py-16 lg:py-24 border-b border-[#DFE4E0] bg-[#F5F7F5]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#DFE4E0]">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-[#4B5650] mb-2">
                  02. Kabar &amp; Agenda Yayasan
                </p>
                <h2 className="font-serif text-3xl lg:text-4xl font-normal text-[#111815] tracking-tight">
                  Informasi Kegiatan Terbaru
                </h2>
              </div>

              {/* Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter kategori kegiatan"
                className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#DFE4E0]"
              >
                {ACTIVITY_FILTERS.map((cat) => {
                  const active = activityFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActivityFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#14532D] text-white'
                          : 'text-[#4B5650] hover:text-[#111815] hover:bg-[#F5F7F5]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredActivities.length === 0 ? (
              <div className="mt-10 py-14 px-6 border border-[#DFE4E0] bg-white text-center">
                <p className="font-serif text-xl text-[#111815] mb-2">
                  Belum ada kegiatan pada kategori ini
                </p>
                <button
                  type="button"
                  onClick={() => setActivityFilter('Semua')}
                  className="mt-3 px-4 py-2 text-sm font-medium border border-[#111815] text-[#111815] hover:bg-[#111815] hover:text-white transition-colors cursor-pointer"
                >
                  Lihat Semua Kegiatan
                </button>
              </div>
            ) : (
              <div className="mt-10 space-y-12">
                {/* Tier 1: Lead Story */}
                {leadActivity && (
                  <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#DFE4E0]">
                    <div className="lg:col-span-7 min-h-[260px] sm:min-h-[340px] overflow-hidden bg-[#ECEFEC]">
                      <SafeImage
                        src={leadActivity.imageUrl}
                        alt={leadActivity.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-[#4B5650] flex flex-wrap items-center gap-x-2 gap-y-1 mb-3">
                          <span className="font-medium text-[#14532D]">
                            {leadActivity.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatIndonesianDate(leadActivity.eventDate)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{leadActivity.location}</span>
                        </p>
                        <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[#111815] leading-snug mb-4">
                          {leadActivity.title}
                        </h3>
                        <p className="text-sm sm:text-base text-[#4B5650] leading-relaxed">
                          {leadActivity.summary}
                        </p>
                      </div>

                      <div className="mt-8 pt-5 border-t border-[#ECEFEC] flex items-center justify-between gap-4">
                        <span className="text-xs text-[#66736C]">{leadActivity.authorName}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedActivity(leadActivity)}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:text-[#0E3D21] underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Baca Selengkapnya
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                )}

                {/* Tier 2: Secondary Features Grid */}
                {secondaryActivities.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {secondaryActivities.map((post) => (
                      <article
                        key={post.id}
                        className="bg-white border border-[#DFE4E0] flex flex-col justify-between group"
                      >
                        <div>
                          <div className="aspect-[4/3] overflow-hidden bg-[#ECEFEC] border-b border-[#DFE4E0]">
                            <SafeImage
                              src={post.imageUrl}
                              alt={post.title}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            />
                          </div>
                          <div className="p-5">
                            <p className="text-xs text-[#4B5650] flex flex-wrap items-center gap-x-1.5 mb-2">
                              <span className="font-medium text-[#14532D]">{post.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatIndonesianDate(post.eventDate)}</span>
                            </p>
                            <h3 className="font-serif text-lg text-[#111815] leading-snug mb-2.5">
                              {post.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-[#4B5650] leading-relaxed line-clamp-3">
                              {post.summary}
                            </p>
                          </div>
                        </div>

                        <div className="px-5 pb-5 pt-2">
                          <button
                            type="button"
                            onClick={() => setSelectedActivity(post)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#111815] hover:text-[#14532D] underline underline-offset-4 cursor-pointer"
                          >
                            Baca artikel
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {/* Tier 3: Compact Archive List */}
                {archiveActivities.length > 0 && (
                  <div className="bg-white border border-[#DFE4E0] divide-y divide-[#DFE4E0]">
                    {archiveActivities.map((post) => (
                      <div
                        key={post.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-[#4B5650] mb-0.5">
                            <span className="font-medium text-[#14532D]">{post.category}</span>
                            {' · '}
                            {formatIndonesianDate(post.eventDate)}
                            {' · '}
                            {post.location}
                          </p>
                          <h4 className="font-serif text-base text-[#111815] truncate">
                            {post.title}
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedActivity(post)}
                          className="text-xs font-medium text-[#14532D] underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                        >
                          Buka
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Galeri Foto Kegiatan */}
        <section id="galeri" className="py-16 lg:py-24 border-b border-[#DFE4E0] bg-white">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#DFE4E0]">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-[#4B5650] mb-2">
                  03. Arsip Dokumentasi Visual
                </p>
                <h2 className="font-serif text-3xl lg:text-4xl font-normal text-[#111815] tracking-tight">
                  Foto-Foto Kegiatan
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Filter kategori galeri foto"
                className="flex flex-wrap items-center gap-1 p-1 bg-[#F5F7F5] border border-[#DFE4E0]"
              >
                {GALLERY_FILTERS.map((cat) => {
                  const active = galleryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setGalleryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#14532D] text-white'
                          : 'text-[#4B5650] hover:text-[#111815] hover:bg-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredGallery.length === 0 ? (
              <div className="mt-10 py-14 border border-[#DFE4E0] bg-[#F5F7F5] text-center">
                <p className="text-sm text-[#4B5650]">Belum ada foto dokumentasi pada kategori ini.</p>
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredGallery.map((photo, index) => (
                  <figure key={photo.id} className="group flex flex-col">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(index)}
                      className="block w-full aspect-[4/3] overflow-hidden bg-[#ECEFEC] border border-[#DFE4E0] text-left cursor-pointer focus-visible:ring-2 focus-visible:ring-[#14532D]"
                    >
                      <SafeImage
                        src={photo.imageUrl}
                        alt={photo.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </button>
                    <figcaption className="mt-3 pt-2">
                      <p className="text-xs text-[#66736C] flex items-center gap-2 mb-1">
                        <span className="font-mono tabular-nums">
                          Fig. {String(index + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{photo.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatIndonesianDate(photo.takenDate)}</span>
                      </p>
                      <h3 className="font-serif text-base text-[#111815] leading-snug">
                        {photo.title}
                      </h3>
                      {photo.caption && (
                        <p className="text-xs text-[#4B5650] italic font-serif mt-1 leading-relaxed">
                          {photo.caption}
                        </p>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Section 4: Pendaftaran Siswa Baru (PPDB) */}
        <section id="ppdb" className="py-16 lg:py-24 bg-[#0B2917] text-white">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-6">
                <p className="text-xs font-medium tracking-[0.02em] text-[#C8DDD0] mb-3">
                  04. Pendaftaran Peserta Didik Baru · Tahun Ajaran {config.ppdbYear} · Status:{' '}
                  {config.ppdbStatus}
                </p>
                <h2 className="font-serif text-3xl lg:text-4xl font-normal text-white leading-tight tracking-tight mb-5">
                  {config.ppdbTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#DCE8E0] leading-relaxed tracking-[0.01em] max-w-[58ch] mb-8">
                  {config.ppdbDescription}
                </p>

                <div className="flex flex-wrap items-center gap-3.5">
                  {config.ppdbLink.trim() ? (
                    <a
                      href={config.ppdbLink.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 bg-white text-[#0B2917] text-sm font-semibold hover:bg-[#ECF3EE] transition-colors whitespace-nowrap shrink-0"
                    >
                      Buka Formulir Pendaftaran
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowInquiryForm(true)}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-white text-[#0B2917] text-sm font-semibold hover:bg-[#ECF3EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Kirim Minat Pendaftaran
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 border border-white/35 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp Panitia
                  </a>

                  {config.ppdbBrochureUrl.trim() && (
                    <a
                      href={config.ppdbBrochureUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#DCE8E0] underline underline-offset-4 hover:text-white whitespace-nowrap shrink-0"
                    >
                      <FileText className="w-4 h-4" />
                      Unduh Brosur
                    </a>
                  )}
                </div>

                {!hasCustomPpdbLink && isAdmin && (
                  <p className="mt-4 text-xs text-[#B6D0C0]">
                    Catatan Admin: Perbarui link Google Form / portal PPDB Anda di menu{' '}
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="underline text-white cursor-pointer"
                    >
                      Dashboard Admin → Pendaftaran PPDB
                    </button>
                    .
                  </p>
                )}

                <div className="mt-8 pt-6 border-t border-white/15">
                  <button
                    type="button"
                    onClick={() => setShowInquiryForm((v) => !v)}
                    className="text-sm font-medium text-white underline underline-offset-4 hover:text-[#DCE8E0] cursor-pointer"
                  >
                    {showInquiryForm
                      ? 'Sembunyikan formulir pertanyaan langsung'
                      : 'Ingin bertanya langsung? Kirim pesan minat pendaftaran di sini'}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-8 border-t lg:border-t-0 lg:border-l border-white/15 pt-8 lg:pt-0 lg:pl-10">
                <div>
                  <h3 className="font-serif text-lg text-white mb-4">Jadwal &amp; Gelombang</h3>
                  <ul className="space-y-3 text-sm text-[#DCE8E0] leading-relaxed">
                    {scheduleLines.map((line, idx) => (
                      <li key={idx} className="pb-3 border-b border-white/10 last:border-b-0">
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-serif text-lg text-white mb-4">Persyaratan Berkas</h3>
                  <ul className="space-y-3 text-sm text-[#DCE8E0] leading-relaxed">
                    {requirementLines.map((line, idx) => (
                      <li key={idx} className="pb-3 border-b border-white/10 last:border-b-0">
                        <span className="font-mono text-xs text-[#9AC0A8] mr-2">
                          0{idx + 1}.
                        </span>
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Optional Authenticated Inquiry Form (PII-isolated) */}
            {showInquiryForm && (
              <div className="mt-10 bg-white text-[#111815] p-6 sm:p-8 border border-[#DFE4E0]">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#DFE4E0]">
                  <div>
                    <h3 className="font-serif text-xl text-[#111815]">
                      Formulir Pertanyaan &amp; Minat PPDB {config.ppdbYear}
                    </h3>
                    <p className="text-xs text-[#4B5650] mt-1">
                      Data kontak Anda tersimpan aman dan hanya dapat dilihat oleh akun Anda serta
                      panitia admin {config.name}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInquiryForm(false)}
                    aria-label="Tutup formulir"
                    className="p-2 text-[#4B5650] hover:text-[#111815] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {!user ? (
                  <div className="py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <p className="text-sm text-[#4B5650] max-w-xl">
                      Untuk menjaga kerahasiaan data pribadi (nomor telepon &amp; nama siswa) serta
                      memantau status tindak lanjut panitia, silakan masuk dengan akun Google Anda.
                    </p>
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      Masuk dengan Google
                    </button>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleInquirySubmit(e)} className="mt-6 space-y-5">
                    {inquiryError && (
                      <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                        {inquiryError}
                      </div>
                    )}
                    {inquirySuccess && (
                      <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534]">
                        Terima kasih. Pesan Anda telah diterima panitia PPDB {config.name}.
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#111815] mb-1.5">
                          Nama Calon Siswa
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder="Contoh: Muhammad Rayyan"
                          className="w-full px-3 py-2 text-sm border border-[#DFE4E0] focus:border-[#14532D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#111815] mb-1.5">
                          Nama Orang Tua / Wali
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={parentName}
                          onChange={(e) => setParentName(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#DFE4E0] focus:border-[#14532D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#111815] mb-1.5">
                          Jenjang Tujuan
                        </label>
                        <select
                          value={educationLevel}
                          onChange={(e) => setEducationLevel(e.target.value as EducationLevel)}
                          className="w-full px-3 py-2 text-sm border border-[#DFE4E0] bg-white focus:border-[#14532D]"
                        >
                          {EDUCATION_LEVELS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {lvl}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#111815] mb-1.5">
                          Nomor WhatsApp / Telepon
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={30}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0812xxxxxxxx"
                          className="w-full px-3 py-2 text-sm border border-[#DFE4E0] focus:border-[#14532D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#111815] mb-1.5">
                          Email Aktif
                        </label>
                        <input
                          type="email"
                          required
                          maxLength={160}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#DFE4E0] focus:border-[#14532D]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#111815] mb-1.5">
                        Catatan / Pertanyaan
                      </label>
                      <textarea
                        rows={3}
                        maxLength={1000}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Tuliskan jadwal kunjungan yang diinginkan atau pertanyaan mengenai biaya/beasiswa..."
                        className="w-full px-3 py-2 text-sm border border-[#DFE4E0] focus:border-[#14532D]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <span className="text-xs text-[#66736C]">
                        Masuk sebagai {user.email}
                      </span>
                      <button
                        type="submit"
                        disabled={inquirySubmitting}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        {inquirySubmitting ? 'Mengirim...' : 'Kirim ke Panitia PPDB'}
                      </button>
                    </div>

                    {myInquiries.length > 0 && (
                      <div className="mt-6 pt-5 border-t border-[#DFE4E0]">
                        <p className="text-xs font-semibold text-[#111815] mb-3">
                          Riwayat Pesan Anda
                        </p>
                        <div className="divide-y divide-[#ECEFEC] border border-[#DFE4E0]">
                          {myInquiries.map((row) => (
                            <div
                              key={row.id}
                              className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <span className="font-medium text-[#111815]">
                                  {row.studentName}
                                </span>
                                {' · '}
                                <span className="text-[#4B5650]">{row.educationLevel}</span>
                              </div>
                              <span className="font-medium text-[#14532D]">
                                Status: {INQUIRY_STATUS_LABELS[row.status]}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </form>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Section 5: Profil Yayasan & Sambutan */}
        <section id="profil" className="py-16 lg:py-24 bg-[#F5F7F5] border-b border-[#DFE4E0]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <figure className="bg-white border border-[#DFE4E0]">
                  <div className="aspect-[4/3] overflow-hidden bg-[#ECEFEC]">
                    <SafeImage
                      src={config.aboutImageUrl}
                      alt={`Kegiatan pembinaan karakter ${config.name}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="px-4 py-3 border-t border-[#DFE4E0] text-xs font-serif italic text-[#4B5650]">
                    Pembinaan karakter dan halaqah tahfidz — {config.name}
                  </figcaption>
                </figure>

                {/* Editorial Pull Quote — top/bottom hairline dividers (NO thick left bar) */}
                <blockquote className="mt-8 py-6 border-t border-b border-[#C6CFC8]">
                  <p className="font-serif italic text-xl text-[#111815] leading-relaxed">
                    “{config.chairmanQuote}”
                  </p>
                  <footer className="mt-4 text-xs text-[#4B5650]">
                    <span className="font-semibold text-[#111815]">{config.chairmanName}</span>
                    {' · '}
                    <span>{config.chairmanTitle}</span>
                  </footer>
                </blockquote>
              </div>

              <div className="lg:col-span-7">
                <p className="text-xs font-medium text-[#4B5650] mb-2">
                  05. Profil Lembaga
                </p>
                <h2 className="font-serif text-3xl lg:text-4xl font-normal text-[#111815] tracking-tight mb-6">
                  {config.aboutTitle}
                </h2>
                <p className="text-base text-[#4B5650] leading-relaxed max-w-[66ch] whitespace-pre-line mb-10">
                  {config.aboutBody}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-[#DFE4E0]">
                  <div>
                    <h3 className="font-serif text-xl text-[#111815] mb-3">Visi</h3>
                    <p className="text-sm text-[#4B5650] leading-relaxed">{config.vision}</p>
                  </div>
                  <div>
                    <h3 className="font-serif text-xl text-[#111815] mb-3">Misi</h3>
                    <ol className="space-y-2.5 text-sm text-[#4B5650] leading-relaxed">
                      {missionLines.map((line, i) => (
                        <li key={i} className="flex gap-2.5">
                          <span className="font-mono text-xs text-[#14532D] pt-0.5 tabular-nums shrink-0">
                            0{i + 1}.
                          </span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="bg-white text-[#4B5650]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5 mb-2.5">
              <BrandLogo logoUrl={config.logoUrl} name={config.name} size="md" />
              <p className="font-serif text-xl font-semibold text-[#111815]">{config.name}</p>
            </div>
            <p className="text-sm text-[#4B5650] leading-relaxed max-w-sm mb-4">
              {config.tagline}
            </p>
            <address className="not-italic text-xs text-[#66736C] space-y-1 leading-relaxed">
              <p>{config.address}</p>
              <p className="font-mono tabular-nums">
                Telp: {config.phone} · Email: {config.email}
              </p>
              <p>Jam Layanan: {config.officeHours}</p>
            </address>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold text-[#111815] mb-3">Navigasi Portal</p>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="#aplikasi" className="hover:text-[#111815] transition-colors">
                  Download Aplikasi Ujian Siswa
                </a>
              </li>
              <li>
                <a href="#aplikasi" className="hover:text-[#111815] transition-colors">
                  Download Aplikasi Guru
                </a>
              </li>
              <li>
                <a href="#kegiatan" className="hover:text-[#111815] transition-colors">
                  Informasi Kegiatan Terbaru
                </a>
              </li>
              <li>
                <a href="#galeri" className="hover:text-[#111815] transition-colors">
                  Galeri Foto Kegiatan
                </a>
              </li>
              <li>
                <a href="#ppdb" className="hover:text-[#111815] transition-colors">
                  Pendaftaran Siswa Baru (PPDB)
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold text-[#111815] mb-3">Pengelolaan &amp; Indeks</p>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-[#14532D] underline underline-offset-4 cursor-pointer"
                >
                  Masuk Dashboard Admin
                </button>
              </li>
              <li>
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#111815] transition-colors"
                >
                  Peta Situs (sitemap.xml)
                </a>
              </li>
              <li>
                <a
                  href="/robots.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#111815] transition-colors"
                >
                  Robots.txt
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#DFE4E0]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#66736C]">
            <p>© {new Date().getFullYear()} {config.name}. Seluruh hak cipta dilindungi.</p>
            <p>
              Portal Resmi Pendidikan &amp; Layanan Digital · Dikembangkan oleh{' '}
              <span className="font-medium text-[#111815]">Suhendra</span>
            </p>
          </div>
        </div>
      </footer>

      {/* Modal 1: App Detail & Download Dialog */}
      {selectedApp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="app-modal-title"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedApp(null)}
        >
          <div
            className="bg-white border border-[#DFE4E0] max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#DFE4E0]">
              <div>
                <p className="text-xs text-[#4B5650] mb-1">
                  <span className="font-medium text-[#14532D]">
                    {APP_CATEGORY_LABELS[selectedApp.category]}
                  </span>
                  {' · '}
                  <span className="font-mono tabular-nums">{selectedApp.version}</span>
                </p>
                <h3 id="app-modal-title" className="font-serif text-2xl text-[#111815]">
                  {selectedApp.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                aria-label="Tutup dialog"
                className="p-2 text-[#4B5650] hover:text-[#111815] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 py-4 border-b border-[#ECEFEC] text-xs">
              <div>
                <dt className="text-[#66736C]">Platform</dt>
                <dd className="font-medium text-[#111815] mt-0.5">{selectedApp.platform}</dd>
              </div>
              <div>
                <dt className="text-[#66736C]">Ukuran File</dt>
                <dd className="font-mono tabular-nums text-[#111815] mt-0.5">
                  {selectedApp.fileSize}
                </dd>
              </div>
              <div>
                <dt className="text-[#66736C]">Nama File</dt>
                <dd className="font-mono text-[#111815] mt-0.5 break-all">
                  {selectedApp.fileName}
                </dd>
              </div>
              <div>
                <dt className="text-[#66736C]">Tanggal Rilis</dt>
                <dd className="text-[#111815] mt-0.5">
                  {formatIndonesianDate(selectedApp.releaseDate)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 space-y-5 text-sm text-[#4B5650] leading-relaxed">
              <div>
                <h4 className="text-xs font-semibold text-[#111815] mb-1.5">Deskripsi</h4>
                <p>{selectedApp.summary}</p>
              </div>

              {selectedApp.requirements && (
                <div>
                  <h4 className="text-xs font-semibold text-[#111815] mb-1.5">
                    Persyaratan Perangkat
                  </h4>
                  <p>{selectedApp.requirements}</p>
                </div>
              )}

              {selectedApp.changelog && (
                <div>
                  <h4 className="text-xs font-semibold text-[#111815] mb-1.5">
                    Catatan Pembaruan
                  </h4>
                  <ul className="space-y-1.5 list-disc pl-5">
                    {selectedApp.changelog
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                  </ul>
                </div>
              )}

              {!selectedApp.downloadUrl.trim() && (
                <div className="p-4 bg-[#F5F7F5] border border-[#DFE4E0] text-xs text-[#4B5650]">
                  File instalasi (<span className="font-mono">{selectedApp.fileName}</span>) belum
                  ditautkan oleh admin. Anda dapat mengunduh ringkasan panduan instalasi di bawah,
                  atau masuk ke{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedApp(null);
                      onOpenAdmin();
                    }}
                    className="font-medium text-[#14532D] underline cursor-pointer"
                  >
                    Dashboard Admin
                  </button>{' '}
                  untuk mengunggah file / menempelkan tautan Google Drive.
                </div>
              )}
            </div>

            <div className="mt-7 pt-5 border-t border-[#DFE4E0] flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="px-4 py-2 text-sm font-medium border border-[#DFE4E0] text-[#111815] hover:border-[#111815] cursor-pointer"
              >
                Tutup
              </button>
              {selectedApp.downloadUrl.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    void handleDownloadTrigger(selectedApp);
                    setSelectedApp(null);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Unduh {selectedApp.version}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    downloadInstallGuideText(selectedApp, config);
                    showToastMessage('Panduan instalasi berhasil diunduh.');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  Unduh Panduan (.txt)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Editorial Activity Reading View */}
      {selectedActivity && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="activity-modal-title"
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setSelectedActivity(null)}
        >
          <article
            className="bg-white border border-[#DFE4E0] max-w-3xl w-full max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-[#DFE4E0] px-6 py-3.5 flex items-center justify-between gap-4">
              <p className="text-xs text-[#4B5650] truncate">
                <span className="font-medium text-[#14532D]">{selectedActivity.category}</span>
                {' · '}
                {formatIndonesianDate(selectedActivity.eventDate)}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopyShareUrl()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#DFE4E0] text-[#111815] hover:border-[#111815] cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? 'Tersalin' : 'Salin Link'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedActivity(null)}
                  aria-label="Tutup artikel"
                  className="p-1.5 text-[#4B5650] hover:text-[#111815] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="aspect-[16/9] bg-[#ECEFEC] overflow-hidden border-b border-[#DFE4E0]">
              <SafeImage
                src={selectedActivity.imageUrl}
                alt={selectedActivity.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="px-6 sm:px-12 py-8 sm:py-10 max-w-2xl mx-auto">
              <h2
                id="activity-modal-title"
                className="font-serif text-2xl sm:text-3xl font-normal text-[#111815] leading-snug mb-3"
              >
                {selectedActivity.title}
              </h2>
              <p className="text-xs text-[#66736C] pb-6 border-b border-[#DFE4E0]">
                Oleh {selectedActivity.authorName} · Lokasi: {selectedActivity.location}
              </p>

              <div className="mt-6 space-y-4 text-base text-[#27312C] leading-[1.8]">
                {selectedActivity.content
                  .split('\n')
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((paragraph, idx) => (
                    <p
                      key={idx}
                      className={
                        idx === 0
                          ? 'first-letter:text-5xl first-letter:font-serif first-letter:float-left first-letter:mr-3 first-letter:leading-[0.9] first-letter:text-[#14532D]'
                          : ''
                      }
                    >
                      {paragraph}
                    </p>
                  ))}
              </div>
            </div>
          </article>
        </div>
      )}

      {/* Modal 3: Gallery Lightbox */}
      {lightboxIndex !== null && filteredGallery[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Penampil foto kegiatan"
          className="fixed inset-0 z-50 bg-[#0B120E]/92 text-white flex flex-col justify-between p-4 sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="flex items-center justify-between gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs font-mono tabular-nums text-white/80">
              {String(lightboxIndex + 1).padStart(2, '0')} /{' '}
              {String(filteredGallery.length).padStart(2, '0')} ·{' '}
              {filteredGallery[lightboxIndex].category}
            </p>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Tutup galeri"
              className="p-2 text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div
            className="flex-1 flex items-center justify-center gap-4 my-4 min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {filteredGallery.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + filteredGallery.length) % filteredGallery.length
                  )
                }
                aria-label="Foto sebelumnya"
                className="p-2.5 border border-white/25 text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <div className="max-w-4xl max-h-[70vh] overflow-hidden bg-black">
              <SafeImage
                src={filteredGallery[lightboxIndex].imageUrl}
                alt={filteredGallery[lightboxIndex].title}
                className="max-h-[70vh] w-auto object-contain mx-auto"
              />
            </div>
            {filteredGallery.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % filteredGallery.length)}
                aria-label="Foto berikutnya"
                className="p-2.5 border border-white/25 text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          <div
            className="max-w-3xl mx-auto text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-serif text-lg text-white">
              {filteredGallery[lightboxIndex].title}
            </p>
            {filteredGallery[lightboxIndex].caption && (
              <p className="text-xs sm:text-sm text-white/80 mt-1">
                {filteredGallery[lightboxIndex].caption}
              </p>
            )}
            <p className="text-xs text-white/60 mt-1.5">
              {formatIndonesianDate(filteredGallery[lightboxIndex].takenDate)}
              {filteredGallery[lightboxIndex].photographer
                ? ` · ${filteredGallery[lightboxIndex].photographer}`
                : ''}
            </p>
          </div>
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#111815] text-white text-xs sm:text-sm px-4 py-3 border border-white/15 max-w-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
