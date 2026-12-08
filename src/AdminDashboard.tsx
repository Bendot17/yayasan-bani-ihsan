import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Shield,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  APP_CATEGORY_LABELS,
  CAMPUS_IMAGES,
  DEFAULT_SITE_CONFIG,
  formatIndonesianDate,
  INQUIRY_STATUS_LABELS,
  toSafeSlug,
} from '../data/defaults';
import { BOOTSTRAP_ADMIN_EMAIL } from '../firebase';
import {
  addAdminUser,
  deleteActivityPost,
  deleteAppRelease,
  deleteGalleryPhoto,
  deleteInquiry,
  fetchAdminPortalData,
  removeAdminUser,
  saveActivityPost,
  saveAppRelease,
  saveGalleryPhoto,
  saveSiteConfig,
  seedInitialDatabaseContent,
  updateInquiryStatus,
  uploadFileToServer,
} from '../services/portalService';
import type {
  ActivityCategory,
  ActivityPost,
  AdminUser,
  AdmissionInquiry,
  AppCategory,
  AppRelease,
  GalleryCategory,
  GalleryPhoto,
  InquiryStatus,
  PpdbStatus,
  SiteConfig,
} from '../types/portal';
import { BrandLogo } from './BrandLogo';
import { AppFileUploaderField, PhotoPickerField } from './MediaUploadControls';
import { SafeImage } from './SafeImage';

type AdminTab =
  | 'overview'
  | 'appearance'
  | 'apps'
  | 'ppdb'
  | 'activities'
  | 'gallery'
  | 'seo'
  | 'admins';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onExitAdmin: () => void;
  onDataMutated: () => Promise<void>;
}

const NAV_ITEMS: Array<{ key: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { key: 'appearance', label: 'Tampilan & Foto', icon: SlidersHorizontal },
  { key: 'apps', label: 'Aplikasi & File', icon: Download },
  { key: 'ppdb', label: 'Pendaftaran PPDB', icon: UserPlus },
  { key: 'activities', label: 'Kegiatan Terbaru', icon: Newspaper },
  { key: 'gallery', label: 'Galeri Foto', icon: ImageIcon },
  { key: 'seo', label: 'SEO & Google', icon: Globe },
  { key: 'admins', label: 'Kelola Admin', icon: Users },
];

const TAB_LABELS: Record<AdminTab, string> = {
  overview: 'Ringkasan',
  appearance: 'Tampilan & Foto',
  apps: 'Aplikasi & File',
  ppdb: 'Pendaftaran PPDB',
  activities: 'Kegiatan Terbaru',
  gallery: 'Galeri Foto',
  seo: 'SEO & Google Search',
  admins: 'Kelola Admin',
};

const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'Akademik',
  'Keagamaan',
  'Prestasi',
  'Pengumuman',
  'Ekstrakurikuler',
];

const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Akademik',
  'Keagamaan',
  'Prestasi',
  'Fasilitas',
  'Kegiatan',
];

const INQUIRY_STATUSES: InquiryStatus[] = ['baru', 'dihubungi', 'terdaftar', 'selesai'];

function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

export function AdminDashboard({
  user,
  authReady,
  isAdmin,
  onSignIn,
  onSignOut,
  onExitAdmin,
  onDataMutated,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [hasRemoteConfig, setHasRemoteConfig] = useState(false);
  const [apps, setApps] = useState<AppRelease[]>([]);
  const [activities, setActivities] = useState<ActivityPost[]>([]);
  const [gallery, setGallery] = useState<GalleryPhoto[]>([]);
  const [inquiries, setInquiries] = useState<AdmissionInquiry[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);

  // Modal editors
  const [editingApp, setEditingApp] = useState<Partial<AppRelease> | null>(null);
  const [editingActivity, setEditingActivity] = useState<Partial<ActivityPost> | null>(null);
  const [editingPhoto, setEditingPhoto] = useState<Partial<GalleryPhoto> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'app' | 'activity' | 'gallery' | 'inquiry' | 'admin';
    id: string;
    label: string;
  } | null>(null);

  // Add admin form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [copiedUid, setCopiedUid] = useState(false);
  const [copiedSitemap, setCopiedSitemap] = useState(false);
  const bulkPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const [bulkUploadProgress, setBulkUploadProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3500);
  };

  const loadAll = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      const data = await fetchAdminPortalData();
      setConfig(data.config);
      setHasRemoteConfig(data.hasRemoteConfig);
      setApps(data.apps);
      setActivities(data.activities);
      setGallery(data.gallery);
      setInquiries(data.inquiries);
      setAdmins(data.admins);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal memuat data dashboard.');
    } finally {
      setLoading(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadAll();
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, user, isAdmin, loadAll]);

  const totalDownloads = useMemo(
    () => apps.reduce((sum, a) => sum + (a.downloadCount || 0), 0),
    [apps]
  );

  const needsSeed =
    !hasRemoteConfig ||
    apps.length === 0 ||
    activities.length === 0 ||
    gallery.length === 0;

  const newInquiryCount = useMemo(
    () => inquiries.filter((i) => i.status === 'baru').length,
    [inquiries]
  );

  const handleSeedInitial = async () => {
    setSeeding(true);
    setErrorBanner(null);
    try {
      const count = await seedInitialDatabaseContent({
        hasRemoteConfig,
        appsCount: apps.length,
        activitiesCount: activities.length,
        galleryCount: gallery.length,
      });
      await loadAll();
      await onDataMutated();
      notify(
        count > 0
          ? `${count} data awal Yayasan Bani Ihsan berhasil disimpan ke Firestore.`
          : 'Seluruh koleksi sudah memiliki data.'
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menyimpan data awal.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveConfig = async (
    e: FormEvent,
    successLabel = 'Pengaturan berhasil disimpan.',
    section: 'all' | 'appearance' | 'ppdb' | 'seo' = 'all'
  ) => {
    e.preventDefault();
    setSaving(true);
    setErrorBanner(null);
    try {
      await saveSiteConfig(config, hasRemoteConfig, section);
      setHasRemoteConfig(true);
      await onDataMutated();
      notify(successLabel);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveApp = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;
    setSaving(true);
    setErrorBanner(null);
    try {
      await saveAppRelease(
        {
          title: editingApp.title || 'Aplikasi Baru',
          slug: toSafeSlug(editingApp.slug || editingApp.title || 'aplikasi', 'app'),
          category: (editingApp.category || 'ujian_siswa') as AppCategory,
          version: editingApp.version || 'v1.0.0',
          platform: editingApp.platform || 'Android (APK)',
          fileSize: editingApp.fileSize || '15 MB',
          fileName: editingApp.fileName || 'aplikasi-bani-ihsan.apk',
          downloadUrl: editingApp.downloadUrl || '',
          thumbnailUrl: editingApp.thumbnailUrl || CAMPUS_IMAGES.computerExam,
          summary: editingApp.summary || 'Aplikasi resmi Yayasan Bani Ihsan.',
          changelog: editingApp.changelog || '',
          requirements: editingApp.requirements || '',
          releaseDate: editingApp.releaseDate || todayIso(),
          isPublished: editingApp.isPublished ?? true,
          isFeatured: editingApp.isFeatured ?? false,
          downloadCount: Number(editingApp.downloadCount ?? 0),
          sortOrder: Number(editingApp.sortOrder ?? apps.length + 1),
        },
        editingApp.id
      );
      setEditingApp(null);
      await loadAll();
      await onDataMutated();
      notify('Data aplikasi & tautan unduhan berhasil disimpan.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menyimpan aplikasi.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveActivity = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingActivity) return;
    setSaving(true);
    setErrorBanner(null);
    try {
      await saveActivityPost(
        {
          title: editingActivity.title || 'Kegiatan Yayasan',
          category: (editingActivity.category || 'Akademik') as ActivityCategory,
          summary: editingActivity.summary || 'Ringkasan kegiatan Yayasan Bani Ihsan.',
          content:
            editingActivity.content ||
            editingActivity.summary ||
            'Dokumentasi dan laporan kegiatan Yayasan Bani Ihsan.',
          imageUrl: editingActivity.imageUrl || CAMPUS_IMAGES.heroCampus,
          eventDate: editingActivity.eventDate || todayIso(),
          location: editingActivity.location || 'Kampus Yayasan Bani Ihsan',
          authorName: editingActivity.authorName || user?.displayName || 'Tim Humas Bani Ihsan',
          isPublished: editingActivity.isPublished ?? true,
          isFeatured: editingActivity.isFeatured ?? false,
        },
        editingActivity.id
      );
      setEditingActivity(null);
      await loadAll();
      await onDataMutated();
      notify('Informasi kegiatan berhasil disimpan.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menyimpan kegiatan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePhoto = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPhoto) return;
    setSaving(true);
    setErrorBanner(null);
    try {
      await saveGalleryPhoto(
        {
          title: editingPhoto.title || 'Dokumentasi Kegiatan',
          caption: editingPhoto.caption || '',
          category: (editingPhoto.category || 'Kegiatan') as GalleryCategory,
          imageUrl: editingPhoto.imageUrl || CAMPUS_IMAGES.graduation,
          takenDate: editingPhoto.takenDate || todayIso(),
          photographer: editingPhoto.photographer || 'Dokumentasi Humas',
          isPublished: editingPhoto.isPublished ?? true,
          sortOrder: Number(editingPhoto.sortOrder ?? gallery.length + 1),
        },
        editingPhoto.id
      );
      setEditingPhoto(null);
      await loadAll();
      await onDataMutated();
      notify('Foto galeri berhasil disimpan.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menyimpan foto galeri.');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkUploadPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selected.length === 0) return;

    const files = selected.slice(0, 20);
    setErrorBanner(null);
    setBulkUploadProgress({ current: 0, total: files.length });

    let successCount = 0;
    let firstError: string | null = null;
    const baseOrder = gallery.length;
    const dateStr = todayIso();

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setBulkUploadProgress({ current: i + 1, total: files.length });
        try {
          const uploaded = await uploadFileToServer(file, 'image');
          const cleanTitle =
            file.name
              .replace(/\.[^.]+$/, '')
              .replace(/[_-]+/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 140) || `Dokumentasi Kegiatan ${baseOrder + i + 1}`;

          await saveGalleryPhoto({
            title: cleanTitle,
            caption: '',
            category: 'Kegiatan',
            imageUrl: uploaded.url,
            takenDate: dateStr,
            photographer: 'Dokumentasi Humas',
            isPublished: true,
            sortOrder: baseOrder + successCount + 1,
          });
          successCount++;
        } catch (err) {
          if (!firstError) {
            firstError = err instanceof Error ? err.message : 'Gagal mengunggah foto.';
          }
          // Stop early if hosting does not support direct upload yet
          if (firstError.includes('VITE_CLOUDINARY_CLOUD_NAME')) break;
        }
      }

      if (successCount > 0) {
        await loadAll();
        await onDataMutated();
        notify(`Berhasil mengunggah ${successCount} foto ke galeri.`);
      }
      if (firstError) {
        setErrorBanner(
          successCount > 0
            ? `${successCount} dari ${files.length} foto berhasil diunggah. Sebagian gagal: ${firstError}`
            : firstError
        );
      }
    } finally {
      setBulkUploadProgress(null);
    }
  };

  const handleExecuteDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    setErrorBanner(null);
    try {
      if (confirmDelete.kind === 'app') await deleteAppRelease(confirmDelete.id);
      if (confirmDelete.kind === 'activity') await deleteActivityPost(confirmDelete.id);
      if (confirmDelete.kind === 'gallery') await deleteGalleryPhoto(confirmDelete.id);
      if (confirmDelete.kind === 'inquiry') await deleteInquiry(confirmDelete.id);
      if (confirmDelete.kind === 'admin') await removeAdminUser(confirmDelete.id);
      setConfirmDelete(null);
      await loadAll();
      await onDataMutated();
      notify(`"${confirmDelete.label}" telah dihapus.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menghapus data.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorBanner(null);
    try {
      await addAdminUser({
        uid: newAdminUid,
        email: newAdminEmail,
        displayName: newAdminName,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      await loadAll();
      notify('Akun admin baru berhasil ditambahkan.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menambahkan admin.');
    } finally {
      setSaving(false);
    }
  };

  const handleInquiryStatusChange = async (id: string, status: InquiryStatus) => {
    setErrorBanner(null);
    try {
      await updateInquiryStatus(id, status);
      setInquiries((prev) => prev.map((row) => (row.id === id ? { ...row, status } : row)));
      notify(`Status pesan diperbarui menjadi "${INQUIRY_STATUS_LABELS[status]}".`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal memperbarui status pesan.');
    }
  };

  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';

  // Auth / Access Gates
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F7F5] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-[#4B5650]">
          <Loader2 className="w-5 h-5 animate-spin text-[#14532D]" />
          Memeriksa sesi admin...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F7F5] flex flex-col justify-center items-center px-5 py-12">
        <div className="max-w-md w-full bg-white border border-[#DFE4E0] p-8 sm:p-10">
          <div className="flex items-center gap-3 mb-4">
            <BrandLogo logoUrl={config.logoUrl} name={config.name} size="lg" />
            <p className="text-xs font-medium text-[#14532D]">Portal Pengelolaan</p>
          </div>
          <h1 className="font-serif text-3xl font-normal text-[#111815] mb-3">
            Dashboard Admin {config.name}
          </h1>
          <p className="text-sm text-[#4B5650] leading-relaxed mb-8">
            Masuk menggunakan akun Google admin terverifikasi untuk memperbarui foto tampilan,
            mengunggah file Aplikasi Ujian Siswa &amp; Aplikasi Guru, mengatur link pendaftaran PPDB,
            serta memublikasikan kegiatan terbaru.
          </p>

          <button
            type="button"
            onClick={() => void onSignIn()}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Masuk dengan Google
          </button>

          <div className="mt-6 pt-5 border-t border-[#ECEFEC] flex items-center justify-between text-xs text-[#66736C]">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-[#111815] hover:text-[#14532D] underline underline-offset-4 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Website
            </button>
            <span>Akses khusus pengelola</span>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F5F7F5] flex flex-col justify-center items-center px-5 py-12">
        <div className="max-w-lg w-full bg-white border border-[#DFE4E0] p-8 sm:p-10">
          <div className="flex items-center gap-2 text-[#78350F] mb-3">
            <Shield className="w-5 h-5" />
            <span className="text-xs font-semibold">Akses Terbatas</span>
          </div>
          <h1 className="font-serif text-2xl text-[#111815] mb-2">
            Akun ini belum terdaftar sebagai Admin
          </h1>
          <p className="text-sm text-[#4B5650] leading-relaxed mb-6">
            Anda masuk sebagai <strong className="text-[#111815]">{user.email}</strong>. Hubungi
            admin utama yayasan (<span className="font-mono text-xs">{BOOTSTRAP_ADMIN_EMAIL}</span>)
            untuk mendaftarkan UID akun Anda pada menu <em>Kelola Admin</em>.
          </p>

          <div className="p-3 bg-[#F5F7F5] border border-[#DFE4E0] flex items-center justify-between gap-3 mb-6">
            <div className="min-w-0">
              <p className="text-[11px] text-[#66736C]">UID Akun Anda</p>
              <p className="text-xs font-mono text-[#111815] truncate">{user.uid}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(user.uid);
                setCopiedUid(true);
                window.setTimeout(() => setCopiedUid(false), 2000);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#DFE4E0] bg-white hover:border-[#111815] cursor-pointer shrink-0"
            >
              {copiedUid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUid ? 'Tersalin' : 'Salin UID'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium border border-[#DFE4E0] text-[#111815] hover:border-[#111815] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Website
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#111815] text-white hover:bg-[#27312C] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Ganti Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#111815] flex">
      {/* Desktop Sidebar (260px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:shrink-0 bg-white border-r border-[#DFE4E0] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-[#DFE4E0]">
          <button
            type="button"
            onClick={onExitAdmin}
            className="flex items-center gap-2.5 min-w-0 font-serif text-lg font-semibold text-[#111815] tracking-tight text-left cursor-pointer"
          >
            <BrandLogo logoUrl={config.logoUrl} name={config.name} size="md" />
            <span className="truncate">{config.name}</span>
          </button>
        </div>

        <nav aria-label="Navigasi dashboard admin" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'text-[#4B5650] hover:text-[#111815] hover:bg-[#F5F7F5]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.key === 'ppdb' && newInquiryCount > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-white/90' : 'text-[#14532D] font-semibold'
                    }`}
                  >
                    {newInquiryCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DFE4E0] space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111815] truncate">
              {user.displayName || 'Administrator'}
            </p>
            <p className="text-[11px] text-[#66736C] truncate">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExitAdmin}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium border border-[#DFE4E0] text-[#111815] hover:border-[#111815] cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Lihat Web
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium border border-[#DFE4E0] text-[#4B5650] hover:text-[#991B1B] hover:border-[#991B1B] cursor-pointer whitespace-nowrap"
              title="Keluar akun admin"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
          <p className="text-[11px] text-[#66736C] pt-2 border-t border-[#ECEFEC]">
            Pengembang: <span className="font-medium text-[#111815]">Suhendra</span>
          </p>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden flex"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-72 bg-white h-full border-r border-[#DFE4E0] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 flex items-center justify-between gap-2 border-b border-[#DFE4E0]">
              <span className="flex items-center gap-2.5 min-w-0 font-serif font-semibold text-base text-[#111815]">
                <BrandLogo logoUrl={config.logoUrl} name={config.name} size="sm" />
                <span className="truncate">{config.name}</span>
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Tutup sidebar"
                className="p-2 text-[#4B5650]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-[#14532D] text-white' : 'text-[#4B5650] hover:bg-[#F5F7F5]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#DFE4E0] space-y-2.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onExitAdmin}
                  className="flex-1 py-2 text-xs font-medium border border-[#DFE4E0]"
                >
                  Lihat Web
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="px-3 py-2 text-xs font-medium border border-[#DFE4E0] text-[#991B1B]"
                >
                  Keluar
                </button>
              </div>
              <p className="text-[11px] text-[#66736C] pt-2 border-t border-[#ECEFEC]">
                Pengembang: <span className="font-medium text-[#111815]">Suhendra</span>
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar with Breadcrumbs */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#DFE4E0] px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu dashboard"
              className="lg:hidden p-2 border border-[#DFE4E0] text-[#111815] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <p className="text-sm text-[#4B5650] truncate">
              <span>Admin</span>
              <span aria-hidden="true" className="mx-2 text-[#9AA59F]">
                /
              </span>
              <strong className="font-semibold text-[#111815]">{TAB_LABELS[activeTab]}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DFE4E0] text-[#111815] hover:border-[#111815] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#14532D] text-white hover:bg-[#0E3D21] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Buka Website
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1200px] w-full mx-auto space-y-6">
          {errorBanner && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm text-[#991B1B] flex items-start justify-between gap-4">
              <span className="break-words">{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                aria-label="Tutup pesan galat"
                className="p-0.5 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Guarded Seed Prompt (Only shown when Firestore collections are still empty) */}
          {!loading && needsSeed && (
            <div className="bg-white border border-[#14532D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#111815]">
                  Inisialisasi Database Firestore Yayasan Bani Ihsan
                </p>
                <p className="text-xs text-[#4B5650] mt-1 leading-relaxed">
                  Saat ini halaman publik menampilkan konten bawaan. Klik tombol di samping untuk
                  menyimpan data awal (Profil, Aplikasi Ujian Siswa, Aplikasi Guru, 5 Kegiatan, dan
                  6 Foto Galeri) ke database agar dapat Anda ubah dan tambahkan kapan saja.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSeedInitial()}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14532D] text-white text-xs sm:text-sm font-medium hover:bg-[#0E3D21] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {seeding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Database className="w-4 h-4" />
                )}
                {seeding ? 'Menyimpan...' : 'Simpan Data Awal'}
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-normal text-[#111815]">
                  Selamat datang, {user.displayName?.split(' ')[0] || 'Admin'}
                </h1>
                <p className="text-sm text-[#4B5650] mt-1">
                  Kelola tampilan foto, rilis file aplikasi ujian &amp; guru, link PPDB, berita
                  kegiatan, serta optimasi pencarian Google dari satu panel.
                </p>
              </div>

              {/* 4-Column Tabular KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE4E0] divide-y sm:divide-y-0 sm:divide-x divide-[#DFE4E0]">
                <div className="p-5">
                  <p className="text-xs text-[#66736C]">Aplikasi Tersimpan</p>
                  <p className="font-mono text-3xl font-medium text-[#111815] tabular-nums mt-2">
                    {loading ? '—' : apps.length}
                  </p>
                  <p className="text-[11px] text-[#4B5650] mt-1 tabular-nums">
                    {totalDownloads.toLocaleString('id-ID')} total unduhan tercatat
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#66736C]">Artikel Kegiatan</p>
                  <p className="font-mono text-3xl font-medium text-[#111815] tabular-nums mt-2">
                    {loading ? '—' : activities.length}
                  </p>
                  <p className="text-[11px] text-[#4B5650] mt-1">
                    {activities.filter((a) => a.isPublished).length} terbit di publik
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#66736C]">Foto Galeri</p>
                  <p className="font-mono text-3xl font-medium text-[#111815] tabular-nums mt-2">
                    {loading ? '—' : gallery.length}
                  </p>
                  <p className="text-[11px] text-[#4B5650] mt-1">
                    {gallery.filter((g) => g.isPublished).length} tampil di galeri
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#66736C]">Pesan PPDB Masuk</p>
                  <p className="font-mono text-3xl font-medium text-[#111815] tabular-nums mt-2">
                    {loading ? '—' : inquiries.length}
                  </p>
                  <p className="text-[11px] text-[#14532D] font-medium mt-1">
                    {newInquiryCount} belum dihubungi · Status: {config.ppdbStatus}
                  </p>
                </div>
              </div>

              {/* Quick Actions Matrix */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('appearance')}
                  className="bg-white border border-[#DFE4E0] p-5 text-left hover:border-[#14532D] transition-colors cursor-pointer"
                >
                  <p className="text-xs font-medium text-[#14532D] mb-1">Tampilan &amp; Foto</p>
                  <p className="font-serif text-lg text-[#111815]">Ubah Foto Hero &amp; Profil</p>
                  <p className="text-xs text-[#4B5650] mt-1.5 leading-relaxed">
                    Ganti foto utama kampus, sambutan ketua yayasan, visi misi, dan kontak resmi.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('apps')}
                  className="bg-white border border-[#DFE4E0] p-5 text-left hover:border-[#14532D] transition-colors cursor-pointer"
                >
                  <p className="text-xs font-medium text-[#14532D] mb-1">Aplikasi &amp; File</p>
                  <p className="font-serif text-lg text-[#111815]">
                    Perbarui APK Ujian &amp; Guru
                  </p>
                  <p className="text-xs text-[#4B5650] mt-1.5 leading-relaxed">
                    Unggah file .apk / .exe / .pdf baru atau tempel tautan langsung Google Drive.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ppdb')}
                  className="bg-white border border-[#DFE4E0] p-5 text-left hover:border-[#14532D] transition-colors cursor-pointer"
                >
                  <p className="text-xs font-medium text-[#14532D] mb-1">Pendaftaran Siswa</p>
                  <p className="font-serif text-lg text-[#111815]">Atur Link PPDB {config.ppdbYear}</p>
                  <p className="text-xs text-[#4B5650] mt-1.5 leading-relaxed">
                    Tautkan formulir pendaftaran daring, jadwal gelombang, dan pantau pesan wali.
                  </p>
                </button>
              </div>

              {/* Compact Recent Apps Table */}
              <div className="bg-white border border-[#DFE4E0]">
                <div className="px-5 py-4 border-b border-[#DFE4E0] flex items-center justify-between gap-4">
                  <h2 className="text-sm font-semibold text-[#111815]">
                    Status File Aplikasi Terpasang
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('apps')}
                    className="text-xs font-medium text-[#14532D] underline underline-offset-4 cursor-pointer"
                  >
                    Kelola semua
                  </button>
                </div>
                {apps.length === 0 ? (
                  <p className="px-5 py-8 text-xs text-[#66736C] text-center">
                    Belum ada aplikasi tersimpan di Firestore. Klik “Simpan Data Awal” di atas atau
                    tambah aplikasi baru.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#DFE4E0] bg-[#F5F7F5] text-[#4B5650]">
                          <th className="py-2.5 px-5 font-medium">Aplikasi</th>
                          <th className="py-2.5 px-4 font-medium">Kategori</th>
                          <th className="py-2.5 px-4 font-medium">Versi</th>
                          <th className="py-2.5 px-4 font-medium">Status File</th>
                          <th className="py-2.5 px-5 font-medium text-right">Unduhan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEFEC]">
                        {apps.map((app) => (
                          <tr key={app.id} className="hover:bg-[#F9FAF9]">
                            <td className="py-3 px-5 font-medium text-[#111815]">{app.title}</td>
                            <td className="py-3 px-4 text-[#4B5650]">
                              {APP_CATEGORY_LABELS[app.category]}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[#4B5650]">
                              {app.version}
                            </td>
                            <td className="py-3 px-4">
                              {app.downloadUrl.trim() ? (
                                <span className="text-[#166534] font-medium">File terpasang</span>
                              ) : (
                                <span className="text-[#92400E]">Menunggu file / link</span>
                              )}
                            </td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums text-[#111815]">
                              {app.downloadCount.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: TAMPILAN & FOTO */}
          {activeTab === 'appearance' && (
            <form
              onSubmit={(e) =>
                void handleSaveConfig(
                  e,
                  'Tampilan & foto yayasan berhasil diperbarui.',
                  'appearance'
                )
              }
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl text-[#111815]">Tampilan Website &amp; Foto</h1>
                  <p className="text-xs sm:text-sm text-[#4B5650] mt-1">
                    Unggah foto baru dari komputer, tempel URL gambar, atau pilih dari foto kampus.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Simpan Perubahan
                </button>
              </div>

              {/* Identitas & Hero */}
              <section className="bg-white border border-[#DFE4E0] p-6 space-y-5">
                <h2 className="text-sm font-semibold text-[#111815] pb-3 border-b border-[#ECEFEC]">
                  Identitas Utama &amp; Bagian Hero
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Nama Yayasan
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={config.name}
                      onChange={(e) => setConfig({ ...config, name: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0] focus:border-[#14532D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Tagline Singkat
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={config.tagline}
                      onChange={(e) => setConfig({ ...config, tagline: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0] focus:border-[#14532D]"
                    />
                  </div>
                </div>

                <PhotoPickerField
                  label="Logo Yayasan (Opsional — tampil di header, dashboard & ikon tab browser)"
                  value={config.logoUrl ?? ''}
                  onChange={(url) => setConfig({ ...config, logoUrl: url })}
                  previewAspect="logo"
                  hidePresets
                  helperText="Format PNG transparan / JPG / WebP rasio persegi (1:1). Jika dikosongkan, tampil monogram inisial resmi yayasan."
                />

                <div>
                  <label className="block text-xs font-medium text-[#111815] mb-1.5">
                    Judul Besar (Hero Headline)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={config.heroTitle}
                    onChange={(e) => setConfig({ ...config, heroTitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFE4E0] focus:border-[#14532D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#111815] mb-1.5">
                    Deskripsi Hero
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={450}
                    value={config.heroSubtitle}
                    onChange={(e) => setConfig({ ...config, heroSubtitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFE4E0] focus:border-[#14532D]"
                  />
                </div>

                <PhotoPickerField
                  label="Foto Utama Kampus (Hero 16:9)"
                  value={config.heroImageUrl}
                  onChange={(url) => setConfig({ ...config, heroImageUrl: url })}
                  required
                  previewAspect="wide"
                  helperText="Rekomendasi rasio 16:9 (format JPG/PNG/WEBP, maks. 8 MB)."
                />

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[#ECEFEC]">
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Jumlah Siswa Aktif
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      value={config.statsStudents}
                      onChange={(e) => setConfig({ ...config, statsStudents: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Jumlah Guru &amp; Staf
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      value={config.statsTeachers}
                      onChange={(e) => setConfig({ ...config, statsTeachers: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Unit Pendidikan
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      value={config.statsUnits}
                      onChange={(e) => setConfig({ ...config, statsUnits: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Tahun Berdiri
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      value={config.statsFounded}
                      onChange={(e) => setConfig({ ...config, statsFounded: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                    />
                  </div>
                </div>
              </section>

              {/* Profil, Sambutan & Visi Misi */}
              <section className="bg-white border border-[#DFE4E0] p-6 space-y-5">
                <h2 className="text-sm font-semibold text-[#111815] pb-3 border-b border-[#ECEFEC]">
                  Profil Yayasan, Foto Sekunder &amp; Visi Misi
                </h2>

                <PhotoPickerField
                  label="Foto Profil Yayasan (4:3)"
                  value={config.aboutImageUrl}
                  onChange={(url) => setConfig({ ...config, aboutImageUrl: url })}
                  required
                  previewAspect="card"
                />

                <div>
                  <label className="block text-xs font-medium text-[#111815] mb-1.5">
                    Judul Bagian Profil
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={config.aboutTitle}
                    onChange={(e) => setConfig({ ...config, aboutTitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#111815] mb-1.5">
                    Narasi Profil Yayasan
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={2500}
                    value={config.aboutBody}
                    onChange={(e) => setConfig({ ...config, aboutBody: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Nama Ketua Yayasan
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={config.chairmanName}
                      onChange={(e) => setConfig({ ...config, chairmanName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Jabatan
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={config.chairmanTitle}
                      onChange={(e) => setConfig({ ...config, chairmanTitle: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#111815] mb-1.5">
                    Kutipan Sambutan
                  </label>
                  <textarea
                    rows={2}
                    required
                    maxLength={600}
                    value={config.chairmanQuote}
                    onChange={(e) => setConfig({ ...config, chairmanQuote: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">Visi</label>
                    <textarea
                      rows={4}
                      required
                      maxLength={600}
                      value={config.vision}
                      onChange={(e) => setConfig({ ...config, vision: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Misi (1 poin per baris)
                    </label>
                    <textarea
                      rows={4}
                      required
                      maxLength={1500}
                      value={config.mission}
                      onChange={(e) => setConfig({ ...config, mission: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>
                </div>
              </section>

              {/* Kontak Resmi */}
              <section className="bg-white border border-[#DFE4E0] p-6 space-y-4">
                <h2 className="text-sm font-semibold text-[#111815] pb-3 border-b border-[#ECEFEC]">
                  Alamat &amp; Kontak Resmi
                </h2>
                <div>
                  <label className="block text-xs font-medium text-[#111815] mb-1.5">
                    Alamat Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={400}
                    value={config.address}
                    onChange={(e) => setConfig({ ...config, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Telepon
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={config.phone}
                      onChange={(e) => setConfig({ ...config, phone: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      WhatsApp (awalan 62)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={config.whatsapp}
                      onChange={(e) => setConfig({ ...config, whatsapp: e.target.value })}
                      placeholder="6281234567890"
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Email Resmi
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={config.email}
                      onChange={(e) => setConfig({ ...config, email: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Jam Layanan
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={config.officeHours}
                      onChange={(e) => setConfig({ ...config, officeHours: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>
                </div>
              </section>
            </form>
          )}

          {/* TAB 3: APLIKASI UJIAN & GURU */}
          {activeTab === 'apps' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl text-[#111815]">
                    Manajemen Aplikasi &amp; File Unduhan
                  </h1>
                  <p className="text-xs sm:text-sm text-[#4B5650] mt-1">
                    Kelola Aplikasi Ujian Siswa, Aplikasi Guru, serta panduan PDF. Anda bisa
                    mengunggah file langsung atau menautkan link Google Drive.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingApp({
                      title: '',
                      slug: '',
                      category: 'ujian_siswa',
                      version: 'v1.0.0',
                      platform: 'Android (APK)',
                      fileSize: '15.0 MB',
                      fileName: 'Aplikasi-BaniIhsan.apk',
                      downloadUrl: '',
                      thumbnailUrl: CAMPUS_IMAGES.computerExam,
                      summary: '',
                      changelog: '',
                      requirements: 'Android 8.0+ atau Windows 10/11',
                      releaseDate: todayIso(),
                      isPublished: true,
                      isFeatured: false,
                      downloadCount: 0,
                      sortOrder: apps.length + 1,
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Aplikasi
                </button>
              </div>

              <div className="bg-white border border-[#DFE4E0] overflow-x-auto">
                {apps.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#4B5650]">
                    Belum ada aplikasi tersimpan di database. Klik <strong>Simpan Data Awal</strong>{' '}
                    atau <strong>Tambah Aplikasi</strong>.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#DFE4E0] bg-[#F5F7F5] text-[#4B5650] text-xs">
                        <th className="py-3 px-4 font-medium">Aplikasi</th>
                        <th className="py-3 px-4 font-medium">Kategori</th>
                        <th className="py-3 px-4 font-medium">Versi / Ukuran</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-4 font-medium text-right">Unduhan</th>
                        <th className="py-3 px-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEFEC]">
                      {apps.map((app) => (
                        <tr key={app.id} className="hover:bg-[#F9FAF9]">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3 min-w-[220px]">
                              <div className="w-14 h-10 bg-[#ECEFEC] border border-[#DFE4E0] overflow-hidden shrink-0">
                                <SafeImage
                                  src={app.thumbnailUrl || config.heroImageUrl}
                                  alt={app.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-[#111815] truncate">{app.title}</p>
                                <p className="text-[11px] font-mono text-[#66736C] truncate">
                                  {app.fileName}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#4B5650] whitespace-nowrap">
                            {APP_CATEGORY_LABELS[app.category]}
                            <br />
                            <span className="text-[11px] text-[#66736C]">{app.platform}</span>
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#111815] whitespace-nowrap">
                            {app.version}
                            <br />
                            <span className="text-[11px] text-[#66736C]">{app.fileSize}</span>
                          </td>
                          <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                            <span
                              className={
                                app.isPublished
                                  ? 'text-[#166534] font-medium'
                                  : 'text-[#66736C]'
                              }
                            >
                              {app.isPublished ? 'Publik' : 'Draf'}
                            </span>
                            {' · '}
                            <span
                              className={
                                app.downloadUrl.trim() ? 'text-[#111815]' : 'text-[#92400E]'
                              }
                            >
                              {app.downloadUrl.trim() ? 'Ada file' : 'Belum ditautkan'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">
                            {app.downloadCount.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingApp({ ...app })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#DFE4E0] hover:border-[#111815] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Ubah
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({ kind: 'app', id: app.id, label: app.title })
                                }
                                aria-label={`Hapus ${app.title}`}
                                className="p-1.5 text-[#66736C] border border-[#DFE4E0] hover:text-[#991B1B] hover:border-[#991B1B] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: PENDAFTARAN PPDB & PESAN MASUK */}
          {activeTab === 'ppdb' && (
            <div className="space-y-8">
              <form
                onSubmit={(e) =>
                  void handleSaveConfig(
                    e,
                    'Pengaturan & link pendaftaran PPDB berhasil disimpan.',
                    'ppdb'
                  )
                }
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="font-serif text-2xl text-[#111815]">
                      Link Pendaftaran Siswa Baru (PPDB)
                    </h1>
                    <p className="text-xs sm:text-sm text-[#4B5650] mt-1">
                      Atur tautan formulir pendaftaran resmi (Google Form / portal sekolah), status,
                      jadwal gelombang, dan brosur PDF.
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-4 h-4" />
                    Simpan Pengaturan PPDB
                  </button>
                </div>

                <div className="bg-white border border-[#DFE4E0] p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#111815] mb-1.5">
                        Tahun Ajaran
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={30}
                        value={config.ppdbYear}
                        onChange={(e) => setConfig({ ...config, ppdbYear: e.target.value })}
                        placeholder="2026/2027"
                        className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#111815] mb-1.5">
                        Status Pendaftaran
                      </label>
                      <select
                        value={config.ppdbStatus}
                        onChange={(e) =>
                          setConfig({ ...config, ppdbStatus: e.target.value as PpdbStatus })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DFE4E0] bg-white"
                      >
                        <option value="Dibuka">Dibuka</option>
                        <option value="Segera Dibuka">Segera Dibuka</option>
                        <option value="Ditutup">Ditutup</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#111815] mb-1.5">
                        WhatsApp Panitia (62...)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={config.whatsapp}
                        onChange={(e) => setConfig({ ...config, whatsapp: e.target.value })}
                        className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      URL Link Pendaftaran Utama (Google Form / Portal PPDB)
                    </label>
                    <input
                      type="text"
                      maxLength={1000}
                      value={config.ppdbLink}
                      onChange={(e) => setConfig({ ...config, ppdbLink: e.target.value })}
                      placeholder="https://forms.gle/..."
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                    />
                    <p className="text-[11px] text-[#66736C] mt-1">
                      Tautan ini terhubung ke tombol “Daftar Siswa” di header, hero, dan bagian PPDB.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      URL Brosur PPDB (Opsional — PDF / Google Drive)
                    </label>
                    <input
                      type="text"
                      maxLength={1000}
                      value={config.ppdbBrochureUrl}
                      onChange={(e) => setConfig({ ...config, ppdbBrochureUrl: e.target.value })}
                      placeholder="https://drive.google.com/..."
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFE4E0]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Judul Bagian PPDB
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={config.ppdbTitle}
                      onChange={(e) => setConfig({ ...config, ppdbTitle: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Penjelasan Singkat PPDB
                    </label>
                    <textarea
                      rows={3}
                      required
                      maxLength={800}
                      value={config.ppdbDescription}
                      onChange={(e) => setConfig({ ...config, ppdbDescription: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#111815] mb-1.5">
                        Jadwal Gelombang (1 poin per baris)
                      </label>
                      <textarea
                        rows={4}
                        maxLength={800}
                        value={config.ppdbSchedule}
                        onChange={(e) => setConfig({ ...config, ppdbSchedule: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#111815] mb-1.5">
                        Persyaratan Berkas (1 poin per baris)
                      </label>
                      <textarea
                        rows={4}
                        maxLength={1200}
                        value={config.ppdbRequirements}
                        onChange={(e) => setConfig({ ...config, ppdbRequirements: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                      />
                    </div>
                  </div>
                </div>
              </form>

              {/* Incoming Parent Inquiries Table */}
              <div className="bg-white border border-[#DFE4E0]">
                <div className="px-5 py-4 border-b border-[#DFE4E0] flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#111815]">
                      Pesan Minat &amp; Pertanyaan PPDB ({inquiries.length})
                    </h2>
                    <p className="text-[11px] text-[#66736C]">
                      Data pribadi wali murid terisolasi — hanya dapat dilihat oleh admin terverifikasi.
                    </p>
                  </div>
                </div>

                {inquiries.length === 0 ? (
                  <p className="p-8 text-center text-xs text-[#66736C]">
                    Belum ada pesan minat pendaftaran yang masuk melalui formulir website.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#DFE4E0] bg-[#F5F7F5] text-[#4B5650]">
                          <th className="py-2.5 px-4 font-medium">Calon Siswa / Wali</th>
                          <th className="py-2.5 px-4 font-medium">Jenjang</th>
                          <th className="py-2.5 px-4 font-medium">Kontak</th>
                          <th className="py-2.5 px-4 font-medium">Catatan</th>
                          <th className="py-2.5 px-4 font-medium">Status</th>
                          <th className="py-2.5 px-4 font-medium text-right">Hapus</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEFEC]">
                        {inquiries.map((inq) => (
                          <tr key={inq.id}>
                            <td className="py-3 px-4">
                              <p className="font-medium text-[#111815]">{inq.studentName}</p>
                              <p className="text-[11px] text-[#66736C]">Wali: {inq.parentName}</p>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">{inq.educationLevel}</td>
                            <td className="py-3 px-4 font-mono text-[11px]">
                              <p>{inq.phone}</p>
                              <p className="text-[#66736C]">{inq.email}</p>
                            </td>
                            <td className="py-3 px-4 max-w-xs text-[#4B5650]">
                              {inq.notes || '—'}
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={inq.status}
                                onChange={(e) =>
                                  void handleInquiryStatusChange(
                                    inq.id,
                                    e.target.value as InquiryStatus
                                  )
                                }
                                className="px-2 py-1 text-xs border border-[#DFE4E0] bg-white"
                              >
                                {INQUIRY_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {INQUIRY_STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    kind: 'inquiry',
                                    id: inq.id,
                                    label: inq.studentName,
                                  })
                                }
                                aria-label={`Hapus pesan ${inq.studentName}`}
                                className="p-1.5 text-[#66736C] hover:text-[#991B1B] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: KEGIATAN TERBARU */}
          {activeTab === 'activities' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl text-[#111815]">
                    Informasi Kegiatan Terbaru
                  </h1>
                  <p className="text-xs sm:text-sm text-[#4B5650] mt-1">
                    Publikasikan berita, agenda ujian, pengumuman PPDB, dan prestasi siswa.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingActivity({
                      title: '',
                      category: 'Akademik',
                      summary: '',
                      content: '',
                      imageUrl: CAMPUS_IMAGES.heroCampus,
                      eventDate: todayIso(),
                      location: 'Kampus Yayasan Bani Ihsan',
                      authorName: user.displayName || 'Tim Humas Bani Ihsan',
                      isPublished: true,
                      isFeatured: false,
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Tulis Kegiatan Baru
                </button>
              </div>

              <div className="bg-white border border-[#DFE4E0] divide-y divide-[#ECEFEC]">
                {activities.length === 0 ? (
                  <p className="p-10 text-center text-sm text-[#4B5650]">
                    Belum ada berita kegiatan tersimpan di database.
                  </p>
                ) : (
                  activities.map((post) => (
                    <div
                      key={post.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-24 h-16 bg-[#ECEFEC] border border-[#DFE4E0] overflow-hidden shrink-0">
                          <SafeImage
                            src={post.imageUrl}
                            alt={post.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-[#4B5650] mb-1">
                            <span className="font-medium text-[#14532D]">{post.category}</span>
                            {' · '}
                            {formatIndonesianDate(post.eventDate)}
                            {' · '}
                            <span
                              className={
                                post.isPublished ? 'text-[#166534]' : 'text-[#92400E]'
                              }
                            >
                              {post.isPublished ? 'Terbit' : 'Draf'}
                            </span>
                          </p>
                          <h3 className="font-serif text-base text-[#111815] truncate">
                            {post.title}
                          </h3>
                          <p className="text-xs text-[#66736C] truncate mt-0.5">{post.summary}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => setEditingActivity({ ...post })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#DFE4E0] hover:border-[#111815] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({ kind: 'activity', id: post.id, label: post.title })
                          }
                          aria-label={`Hapus ${post.title}`}
                          className="p-1.5 text-[#66736C] border border-[#DFE4E0] hover:text-[#991B1B] hover:border-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 6: GALERI FOTO */}
          {activeTab === 'gallery' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl text-[#111815]">Galeri Foto Kegiatan</h1>
                  <p className="text-xs sm:text-sm text-[#4B5650] mt-1">
                    Tambahkan atau ganti dokumentasi foto kegiatan yang tampil di halaman depan.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={bulkPhotoInputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleBulkUploadPhotos(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={bulkUploadProgress !== null}
                    onClick={() => bulkPhotoInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 border border-[#14532D] bg-white text-[#14532D] text-sm font-medium hover:bg-[#F0FDF4] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {bulkUploadProgress ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {bulkUploadProgress
                      ? `Mengunggah ${bulkUploadProgress.current}/${bulkUploadProgress.total}...`
                      : 'Unggah Banyak Foto'}
                  </button>
                  <button
                    type="button"
                    disabled={bulkUploadProgress !== null}
                    onClick={() =>
                      setEditingPhoto({
                        title: '',
                        caption: '',
                        category: 'Kegiatan',
                        imageUrl: CAMPUS_IMAGES.graduation,
                        takenDate: todayIso(),
                        photographer: 'Dokumentasi Humas',
                        isPublished: true,
                        sortOrder: gallery.length + 1,
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Foto
                  </button>
                </div>
              </div>

              {gallery.length === 0 ? (
                <div className="bg-white border border-[#DFE4E0] p-10 text-center text-sm text-[#4B5650]">
                  Belum ada foto tersimpan di database.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {gallery.map((photo) => (
                    <div key={photo.id} className="bg-white border border-[#DFE4E0] flex flex-col">
                      <div className="aspect-[4/3] bg-[#ECEFEC] overflow-hidden border-b border-[#DFE4E0]">
                        <SafeImage
                          src={photo.imageUrl}
                          alt={photo.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-[11px] text-[#4B5650] mb-1">
                            <span className="font-medium text-[#14532D]">{photo.category}</span>
                            {' · '}
                            {formatIndonesianDate(photo.takenDate)}
                            {' · '}
                            {photo.isPublished ? 'Publik' : 'Tersembunyi'}
                          </p>
                          <h3 className="font-serif text-base text-[#111815] leading-snug">
                            {photo.title}
                          </h3>
                          {photo.caption && (
                            <p className="text-xs text-[#66736C] mt-1 line-clamp-2">
                              {photo.caption}
                            </p>
                          )}
                        </div>
                        <div className="mt-4 pt-3 border-t border-[#ECEFEC] flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingPhoto({ ...photo })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#DFE4E0] hover:border-[#111815] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                kind: 'gallery',
                                id: photo.id,
                                label: photo.title,
                              })
                            }
                            aria-label={`Hapus foto ${photo.title}`}
                            className="p-1.5 text-[#66736C] border border-[#DFE4E0] hover:text-[#991B1B] hover:border-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: SEO & GOOGLE SEARCH */}
          {activeTab === 'seo' && (
            <form
              onSubmit={(e) =>
                void handleSaveConfig(
                  e,
                  'Pengaturan SEO & metadata Google berhasil disimpan.',
                  'seo'
                )
              }
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl text-[#111815]">
                    SEO &amp; Tampil di Pencarian Google
                  </h1>
                  <p className="text-xs sm:text-sm text-[#4B5650] mt-1">
                    Website ini sudah dilengkapi OpenGraph, Twitter Card, Schema.org JSON-LD,{' '}
                    <span className="font-mono">robots.txt</span>, dan{' '}
                    <span className="font-mono">sitemap.xml</span> otomatis.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  Simpan SEO
                </button>
              </div>

              {/* Live Google SERP Preview */}
              <div className="bg-white border border-[#DFE4E0] p-6">
                <p className="text-xs font-semibold text-[#4B5650] mb-4">
                  Pratinjau Tampilan di Google Search
                </p>
                <div className="max-w-2xl space-y-1">
                  <p className="text-xs text-[#202124] font-sans truncate">
                    {config.name} — <span className="text-[#4D5156]">{originUrl || 'https://yayasanbaniihsan.sch.id'}/</span>
                  </p>
                  <p className="text-xl text-[#1A0DAB] font-sans font-normal leading-snug">
                    {config.seoTitle || config.name}
                  </p>
                  <p className="text-sm text-[#4D5156] font-sans leading-relaxed">
                    {config.seoDescription}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#DFE4E0] p-6 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#111815]">
                      Meta Title (Judul di Google)
                    </label>
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        config.seoTitle.length >= 30 && config.seoTitle.length <= 65
                          ? 'text-[#166534]'
                          : 'text-[#92400E]'
                      }`}
                    >
                      {config.seoTitle.length} / 60 karakter ideal
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={config.seoTitle}
                    onChange={(e) => setConfig({ ...config, seoTitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#111815]">
                      Meta Description (Deskripsi di Google)
                    </label>
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        config.seoDescription.length >= 110 && config.seoDescription.length <= 165
                          ? 'text-[#166534]'
                          : 'text-[#92400E]'
                      }`}
                    >
                      {config.seoDescription.length} / 160 karakter ideal
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    required
                    maxLength={300}
                    value={config.seoDescription}
                    onChange={(e) => setConfig({ ...config, seoDescription: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#111815] mb-1.5">
                    Kata Kunci Pencarian (pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={config.seoKeywords}
                    onChange={(e) => setConfig({ ...config, seoKeywords: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                  />
                </div>

                <PhotoPickerField
                  label="Foto Share Media Sosial (OpenGraph / WhatsApp Preview)"
                  value={config.seoOgImageUrl || config.heroImageUrl}
                  onChange={(url) => setConfig({ ...config, seoOgImageUrl: url })}
                  previewAspect="wide"
                />
              </div>

              {/* Technical SEO Endpoints & Google Search Console Checklist */}
              <div className="bg-white border border-[#DFE4E0] p-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#111815]">
                  <FileCode2 className="w-4 h-4 text-[#14532D]" />
                  Panduan Agar Cepat Muncul di Pencarian Google
                </div>
                <ol className="space-y-2.5 text-xs sm:text-sm text-[#4B5650] leading-relaxed list-decimal pl-5">
                  <li>
                    Pastikan website sudah dipublikasikan (<em>Deploy / Share</em>) atau dihubungkan
                    ke domain resmi yayasan (mis. <span className="font-mono">yayasanbaniihsan.sch.id</span>).
                  </li>
                  <li>
                    Buka{' '}
                    <a
                      href="https://search.google.com/search-console"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#14532D] underline font-medium"
                    >
                      Google Search Console
                    </a>{' '}
                    dan tambahkan alamat domain website Anda.
                  </li>
                  <li>
                    Pada menu <strong>Peta Situs (Sitemaps)</strong>, kirimkan URL sitemap otomatis
                    berikut:
                  </li>
                </ol>

                <div className="p-3 bg-[#F5F7F5] border border-[#DFE4E0] flex flex-wrap items-center justify-between gap-3">
                  <code className="text-xs font-mono text-[#111815] break-all">
                    {originUrl}/sitemap.xml
                  </code>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(`${originUrl}/sitemap.xml`);
                        setCopiedSitemap(true);
                        window.setTimeout(() => setCopiedSitemap(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#DFE4E0] bg-white hover:border-[#111815] cursor-pointer"
                    >
                      {copiedSitemap ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedSitemap ? 'Tersalin' : 'Salin'}
                    </button>
                    <a
                      href="/sitemap.xml"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 text-xs font-medium text-[#14532D] underline"
                    >
                      Buka XML
                    </a>
                    <a
                      href="/robots.txt"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 text-xs font-medium text-[#14532D] underline"
                    >
                      Robots.txt
                    </a>
                  </div>
                </div>

                <p className="text-xs text-[#66736C]">
                  Data terstruktur <strong>Schema.org JSON-LD</strong> aktif otomatis untuk entitas{' '}
                  <span className="font-mono">EducationalOrganization</span>,{' '}
                  <span className="font-mono">SoftwareApplication</span> (aplikasi ujian &amp; guru),
                  dan <span className="font-mono">NewsArticle</span> (kegiatan terbaru).
                </p>
              </div>
            </form>
          )}

          {/* TAB 8: KELOLA ADMIN */}
          {activeTab === 'admins' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-serif text-2xl text-[#111815]">Kelola Akun Admin</h1>
                <p className="text-xs sm:text-sm text-[#4B5650] mt-1">
                  Tambahkan operator sekolah atau tim IT yayasan untuk membantu memperbarui foto,
                  file aplikasi, dan berita kegiatan.
                </p>
              </div>

              <form
                onSubmit={(e) => void handleAddAdmin(e)}
                className="bg-white border border-[#DFE4E0] p-6 space-y-4"
              >
                <h2 className="text-sm font-semibold text-[#111815]">Tambah Admin Baru</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Firebase Auth UID
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={128}
                      value={newAdminUid}
                      onChange={(e) => setNewAdminUid(e.target.value)}
                      placeholder="Didapat saat calon admin login"
                      className="w-full px-3 py-2 text-xs font-mono border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Email Google
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="operator@gmail.com"
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111815] mb-1.5">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      placeholder="Nama operator / guru"
                      className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#14532D] text-white text-xs sm:text-sm font-medium hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Berikan Akses Admin
                </button>
              </form>

              <div className="bg-white border border-[#DFE4E0] divide-y divide-[#ECEFEC]">
                <div className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs sm:text-sm">
                  <div>
                    <p className="font-medium text-[#111815]">Admin Utama Yayasan</p>
                    <p className="text-xs font-mono text-[#66736C]">{BOOTSTRAP_ADMIN_EMAIL}</p>
                  </div>
                  <span className="text-xs text-[#14532D] font-medium">Akses Permanen</span>
                </div>
                {admins.map((adm) => (
                  <div
                    key={adm.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs sm:text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#111815] truncate">{adm.displayName}</p>
                      <p className="text-xs font-mono text-[#66736C] truncate">
                        {adm.email} · UID: {adm.uid}
                      </p>
                    </div>
                    {adm.uid !== user.uid && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({ kind: 'admin', id: adm.id, label: adm.email })
                        }
                        className="px-3 py-1.5 text-xs border border-[#DFE4E0] text-[#991B1B] hover:border-[#991B1B] cursor-pointer shrink-0"
                      >
                        Cabut Akses
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal Editor: AppRelease */}
      {editingApp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setEditingApp(null)}
        >
          <form
            onSubmit={(e) => void handleSaveApp(e)}
            className="bg-white border border-[#DFE4E0] max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DFE4E0]">
              <h2 className="font-serif text-xl text-[#111815]">
                {editingApp.id ? 'Ubah Aplikasi & File' : 'Tambah Aplikasi Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                aria-label="Tutup"
                className="p-1.5 text-[#4B5650] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">
                  Nama Aplikasi *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={editingApp.title || ''}
                  onChange={(e) =>
                    setEditingApp({
                      ...editingApp,
                      title: e.target.value,
                      slug: editingApp.id ? editingApp.slug : toSafeSlug(e.target.value, 'app'),
                    })
                  }
                  placeholder="Exambro Ujian Siswa Bani Ihsan"
                  className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Kategori *</label>
                <select
                  value={editingApp.category || 'ujian_siswa'}
                  onChange={(e) =>
                    setEditingApp({ ...editingApp, category: e.target.value as AppCategory })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DFE4E0] bg-white"
                >
                  <option value="ujian_siswa">Aplikasi Ujian Siswa</option>
                  <option value="aplikasi_guru">Aplikasi Guru</option>
                  <option value="panduan">Panduan &amp; Utilitas</option>
                </select>
              </div>
            </div>

            <AppFileUploaderField
              downloadUrl={editingApp.downloadUrl || ''}
              fileName={editingApp.fileName || ''}
              fileSize={editingApp.fileSize || ''}
              onChangeUrl={(url) => setEditingApp({ ...editingApp, downloadUrl: url })}
              onUploadedMeta={(meta) =>
                setEditingApp({
                  ...editingApp,
                  downloadUrl: meta.url,
                  fileName: meta.fileName,
                  fileSize: meta.fileSize,
                })
              }
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Versi *</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={editingApp.version || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, version: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DFE4E0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Platform *</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={editingApp.platform || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, platform: e.target.value })}
                  placeholder="Android (APK)"
                  className="w-full px-3 py-2 text-xs border border-[#DFE4E0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Ukuran *</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={editingApp.fileSize || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, fileSize: e.target.value })}
                  placeholder="18.4 MB"
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DFE4E0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Tgl Rilis *</label>
                <input
                  type="date"
                  required
                  value={editingApp.releaseDate || todayIso()}
                  onChange={(e) => setEditingApp({ ...editingApp, releaseDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DFE4E0]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#111815] mb-1">
                  Nama File Unduhan *
                </label>
                <input
                  type="text"
                  required
                  maxLength={180}
                  value={editingApp.fileName || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, fileName: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DFE4E0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Urutan Tampil</label>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={editingApp.sortOrder ?? 1}
                  onChange={(e) =>
                    setEditingApp({ ...editingApp, sortOrder: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DFE4E0]"
                />
              </div>
            </div>

            <PhotoPickerField
              label="Foto Thumbnail Aplikasi"
              value={editingApp.thumbnailUrl || ''}
              onChange={(url) => setEditingApp({ ...editingApp, thumbnailUrl: url })}
              previewAspect="card"
            />

            <div>
              <label className="block text-xs font-medium text-[#111815] mb-1">Ringkasan *</label>
              <textarea
                rows={2}
                required
                minLength={5}
                maxLength={450}
                value={editingApp.summary || ''}
                onChange={(e) => setEditingApp({ ...editingApp, summary: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111815] mb-1">
                Persyaratan Perangkat
              </label>
              <input
                type="text"
                maxLength={400}
                value={editingApp.requirements || ''}
                onChange={(e) => setEditingApp({ ...editingApp, requirements: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111815] mb-1">
                Catatan Pembaruan / Changelog (1 poin per baris)
              </label>
              <textarea
                rows={3}
                maxLength={1500}
                value={editingApp.changelog || ''}
                onChange={(e) => setEditingApp({ ...editingApp, changelog: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
              />
            </div>

            <div className="flex items-center gap-6 pt-1 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingApp.isPublished ?? true}
                  onChange={(e) => setEditingApp({ ...editingApp, isPublished: e.target.checked })}
                  className="accent-[#14532D]"
                />
                Tampilkan di halaman publik
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingApp.isFeatured ?? false}
                  onChange={(e) => setEditingApp({ ...editingApp, isFeatured: e.target.checked })}
                  className="accent-[#14532D]"
                />
                Tandai sebagai rilis utama
              </label>
            </div>

            <div className="pt-4 border-t border-[#DFE4E0] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="px-4 py-2 text-sm border border-[#DFE4E0] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#14532D] text-white hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Simpan Aplikasi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Editor: ActivityPost */}
      {editingActivity && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setEditingActivity(null)}
        >
          <form
            onSubmit={(e) => void handleSaveActivity(e)}
            className="bg-white border border-[#DFE4E0] max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DFE4E0]">
              <h2 className="font-serif text-xl text-[#111815]">
                {editingActivity.id ? 'Ubah Informasi Kegiatan' : 'Tulis Kegiatan Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingActivity(null)}
                aria-label="Tutup"
                className="p-1.5 text-[#4B5650] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111815] mb-1">
                Judul Kegiatan *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={180}
                value={editingActivity.title || ''}
                onChange={(e) => setEditingActivity({ ...editingActivity, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Kategori *</label>
                <select
                  value={editingActivity.category || 'Akademik'}
                  onChange={(e) =>
                    setEditingActivity({
                      ...editingActivity,
                      category: e.target.value as ActivityCategory,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DFE4E0] bg-white"
                >
                  {ACTIVITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Tanggal *</label>
                <input
                  type="date"
                  required
                  value={editingActivity.eventDate || todayIso()}
                  onChange={(e) =>
                    setEditingActivity({ ...editingActivity, eventDate: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DFE4E0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Lokasi *</label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={editingActivity.location || ''}
                  onChange={(e) =>
                    setEditingActivity({ ...editingActivity, location: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                />
              </div>
            </div>

            <PhotoPickerField
              label="Foto Sampul Kegiatan"
              value={editingActivity.imageUrl || ''}
              onChange={(url) => setEditingActivity({ ...editingActivity, imageUrl: url })}
              required
              previewAspect="wide"
            />

            <div>
              <label className="block text-xs font-medium text-[#111815] mb-1">
                Ringkasan Singkat *
              </label>
              <textarea
                rows={2}
                required
                minLength={5}
                maxLength={450}
                value={editingActivity.summary || ''}
                onChange={(e) =>
                  setEditingActivity({ ...editingActivity, summary: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111815] mb-1">
                Isi Berita / Laporan Lengkap *
              </label>
              <textarea
                rows={6}
                required
                minLength={10}
                maxLength={5000}
                value={editingActivity.content || ''}
                onChange={(e) =>
                  setEditingActivity({ ...editingActivity, content: e.target.value })
                }
                placeholder="Pisahkan paragraf dengan menekan Enter..."
                className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Penulis *</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={editingActivity.authorName || ''}
                  onChange={(e) =>
                    setEditingActivity({ ...editingActivity, authorName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingActivity.isPublished ?? true}
                  onChange={(e) =>
                    setEditingActivity({ ...editingActivity, isPublished: e.target.checked })
                  }
                  className="accent-[#14532D]"
                />
                Publikasikan ke halaman utama
              </label>
            </div>

            <div className="pt-4 border-t border-[#DFE4E0] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingActivity(null)}
                className="px-4 py-2 text-sm border border-[#DFE4E0] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#14532D] text-white hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Simpan Kegiatan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Editor: GalleryPhoto */}
      {editingPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setEditingPhoto(null)}
        >
          <form
            onSubmit={(e) => void handleSavePhoto(e)}
            className="bg-white border border-[#DFE4E0] max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DFE4E0]">
              <h2 className="font-serif text-xl text-[#111815]">
                {editingPhoto.id ? 'Ubah Foto Galeri' : 'Tambah Foto Kegiatan'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                aria-label="Tutup"
                className="p-1.5 text-[#4B5650] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <PhotoPickerField
              label="File / URL Foto"
              value={editingPhoto.imageUrl || ''}
              onChange={(url) => setEditingPhoto({ ...editingPhoto, imageUrl: url })}
              required
              previewAspect="card"
            />

            <div>
              <label className="block text-xs font-medium text-[#111815] mb-1">Judul Foto *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={140}
                value={editingPhoto.title || ''}
                onChange={(e) => setEditingPhoto({ ...editingPhoto, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111815] mb-1">
                Keterangan / Caption
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={editingPhoto.caption || ''}
                onChange={(e) => setEditingPhoto({ ...editingPhoto, caption: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Kategori *</label>
                <select
                  value={editingPhoto.category || 'Kegiatan'}
                  onChange={(e) =>
                    setEditingPhoto({
                      ...editingPhoto,
                      category: e.target.value as GalleryCategory,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DFE4E0] bg-white"
                >
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Tanggal *</label>
                <input
                  type="date"
                  required
                  value={editingPhoto.takenDate || todayIso()}
                  onChange={(e) => setEditingPhoto({ ...editingPhoto, takenDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DFE4E0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">Urutan</label>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={editingPhoto.sortOrder ?? 1}
                  onChange={(e) =>
                    setEditingPhoto({ ...editingPhoto, sortOrder: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DFE4E0]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium text-[#111815] mb-1">
                  Fotografer / Sumber
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={editingPhoto.photographer || ''}
                  onChange={(e) =>
                    setEditingPhoto({ ...editingPhoto, photographer: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DFE4E0]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPhoto.isPublished ?? true}
                  onChange={(e) =>
                    setEditingPhoto({ ...editingPhoto, isPublished: e.target.checked })
                  }
                  className="accent-[#14532D]"
                />
                Tampilkan di galeri publik
              </label>
            </div>

            <div className="pt-4 border-t border-[#DFE4E0] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                className="px-4 py-2 text-sm border border-[#DFE4E0] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#14532D] text-white hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Simpan Foto
              </button>
            </div>
          </form>
        </div>
      )}

      {/* In-App Delete Confirmation Dialog */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="bg-white border border-[#DFE4E0] max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-xl text-[#111815]">Konfirmasi Penghapusan</h3>
            <p className="text-sm text-[#4B5650] leading-relaxed">
              Apakah Anda yakin ingin menghapus{' '}
              <strong className="text-[#111815]">{confirmDelete.label}</strong>? Tindakan ini tidak
              dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm border border-[#DFE4E0] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleExecuteDelete()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#991B1B] text-white hover:bg-[#7F1D1D] disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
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
