import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_APPS,
  DEFAULT_GALLERY,
  DEFAULT_SITE_CONFIG,
  isSafeUrlValue,
  toSafeSlug,
} from '../data/defaults';
import type {
  ActivityPost,
  AdminUser,
  AdmissionInquiry,
  AppRelease,
  GalleryPhoto,
  InquiryStatus,
  SiteConfig,
} from '../types/portal';

function clampStr(value: string, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

function normalizeUrlInput(raw: string): string {
  let cleaned = String(raw ?? '').trim().replace(/\s+/g, '');
  if (!cleaned) return '';
  if (/^https?:\/\//i.test(cleaned)) {
    cleaned = cleaned.replace(/^https?:\/\//i, (m) => m.toLowerCase());
  } else if (!cleaned.startsWith('/') && /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  return cleaned.slice(0, 2000);
}

function assertValidUrl(url: string, label: string, required = false): string {
  const cleaned = normalizeUrlInput(url);
  if (!isSafeUrlValue(cleaned, required)) {
    throw new Error(
      `${label} harus berupa URL valid (diawali https://, http://, atau path /...) tanpa spasi.`
    );
  }
  return cleaned;
}

function assertOptionalEmail(email: string, label = 'Email resmi'): string {
  const cleaned = clampStr(email, 160);
  if (!cleaned) return '';
  if (cleaned.length < 5 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleaned)) {
    throw new Error(`${label} tidak valid (contoh: info@yayasanbaniihsan.sch.id).`);
  }
  return cleaned;
}

export interface UploadResult {
  url: string;
  fileName: string;
  storedName: string;
  sizeBytes: number;
  sizeLabel: string;
  kind: 'image' | 'app';
}

const CLOUDINARY_MAX_BYTES = 10 * 1024 * 1024; // 10 MB (batas gratis Cloudinary)
const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp)$/i;
const ALLOWED_APP_EXT = /\.(apk|exe|msi|dmg|zip|pdf)$/i;

function getCloudinaryConfig(): { cloudName: string; uploadPreset: string } | null {
  const env = import.meta.env as Record<string, string | undefined>;
  const cloudName = (env.VITE_CLOUDINARY_CLOUD_NAME ?? '').trim();
  const uploadPreset = (env.VITE_CLOUDINARY_UPLOAD_PRESET ?? '').trim();
  if (!cloudName || !uploadPreset) return null;
  if (!/^[a-z0-9_-]+$/i.test(cloudName)) return null;
  return { cloudName, uploadPreset };
}

export function isDirectCloudUploadEnabled(): boolean {
  return getCloudinaryConfig() !== null;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function uploadFileToServer(
  file: File,
  kind: 'image' | 'app'
): Promise<UploadResult> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan masuk sebagai admin terlebih dahulu untuk mengunggah file.');
  }

  if (kind === 'image' && !ALLOWED_IMAGE_EXT.test(file.name) && !file.type.startsWith('image/')) {
    throw new Error('Format foto harus JPG, JPEG, PNG, atau WebP.');
  }
  if (kind === 'app' && !ALLOWED_APP_EXT.test(file.name)) {
    throw new Error('Format file aplikasi harus .apk, .exe, .msi, .dmg, .zip, atau .pdf.');
  }

  const cloudinary = getCloudinaryConfig();
  if (cloudinary) {
    if (file.size > CLOUDINARY_MAX_BYTES) {
      throw new Error(
        `Ukuran file (${formatFileSize(file.size)}) melebihi batas gratis Cloudinary 10 MB. Kompres file atau tempel link Google Drive / GitHub Release.`
      );
    }

    const resourceType = kind === 'image' ? 'image' : 'raw';
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      cloudinary.cloudName
    )}/${resourceType}/upload`;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', cloudinary.uploadPreset);
    formData.append(
      'folder',
      kind === 'image' ? 'yayasan-bani-ihsan/photos' : 'yayasan-bani-ihsan/apps'
    );

    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    const data = (await res.json().catch(() => ({}))) as {
      secure_url?: string;
      public_id?: string;
      bytes?: number;
      error?: { message?: string };
    };

    if (!res.ok || !data.secure_url) {
      const detail = data.error?.message ? ` (${data.error.message})` : '';
      throw new Error(
        `Gagal mengunggah ke Cloudinary${detail}. Pastikan Upload Preset bertipe Unsigned dan opsi PDF/ZIP delivery aktif di Cloudinary.`
      );
    }

    const finalBytes = typeof data.bytes === 'number' ? data.bytes : file.size;
    return {
      url: data.secure_url,
      fileName: file.name,
      storedName: data.public_id || file.name,
      sizeBytes: finalBytes,
      sizeLabel: formatFileSize(finalBytes),
      kind,
    };
  }

  const idToken = await user.getIdToken();
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': file.type || 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name),
      'X-Upload-Kind': kind,
    },
    body: file,
  });

  if (res.status === 404 || res.status === 405) {
    throw new Error(
      'Upload langsung di Vercel belum aktif. Atur VITE_CLOUDINARY_CLOUD_NAME dan VITE_CLOUDINARY_UPLOAD_PRESET di Environment Variables Vercel (lalu Redeploy), atau tempel link Google Drive di kolom URL.'
    );
  }

  const payload = (await res.json().catch(() => ({}))) as Partial<UploadResult> & {
    error?: string;
  };
  if (!res.ok || !payload.url) {
    throw new Error(payload.error || 'Gagal mengunggah file ke server.');
  }
  return payload as UploadResult;
}

export async function checkIsAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface PublicPortalData {
  config: SiteConfig;
  apps: AppRelease[];
  activities: ActivityPost[];
  gallery: GalleryPhoto[];
  hasRemoteConfig: boolean;
  hasRemoteApps: boolean;
  hasRemoteActivities: boolean;
  hasRemoteGallery: boolean;
}

export async function fetchPublicPortalData(): Promise<PublicPortalData> {
  let config: SiteConfig = DEFAULT_SITE_CONFIG;
  let hasRemoteConfig = false;
  try {
    const cfgSnap = await getDoc(doc(db, 'settings', 'site_config'));
    if (cfgSnap.exists()) {
      config = { ...DEFAULT_SITE_CONFIG, ...(cfgSnap.data() as Partial<SiteConfig>) };
      hasRemoteConfig = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/site_config');
  }

  let apps: AppRelease[] = DEFAULT_APPS;
  let hasRemoteApps = false;
  try {
    const q = query(
      collection(db, 'apps'),
      where('isPublished', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      apps = snap.docs
        .map((d) => ({ ...(d.data() as Omit<AppRelease, 'id'>), id: d.id }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      hasRemoteApps = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'apps');
  }

  let activities: ActivityPost[] = DEFAULT_ACTIVITIES;
  let hasRemoteActivities = false;
  try {
    const q = query(
      collection(db, 'activities'),
      where('isPublished', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      activities = snap.docs
        .map((d) => ({ ...(d.data() as Omit<ActivityPost, 'id'>), id: d.id }))
        .sort((a, b) => b.eventDate.localeCompare(a.eventDate));
      hasRemoteActivities = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activities');
  }

  let gallery: GalleryPhoto[] = DEFAULT_GALLERY;
  let hasRemoteGallery = false;
  try {
    const q = query(
      collection(db, 'gallery'),
      where('isPublished', '==', true),
      limit(60)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      gallery = snap.docs
        .map((d) => ({ ...(d.data() as Omit<GalleryPhoto, 'id'>), id: d.id }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      hasRemoteGallery = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'gallery');
  }

  return {
    config,
    apps,
    activities,
    gallery,
    hasRemoteConfig,
    hasRemoteApps,
    hasRemoteActivities,
    hasRemoteGallery,
  };
}

export interface AdminPortalData {
  config: SiteConfig;
  hasRemoteConfig: boolean;
  apps: AppRelease[];
  activities: ActivityPost[];
  gallery: GalleryPhoto[];
  inquiries: AdmissionInquiry[];
  admins: AdminUser[];
}

export async function fetchAdminPortalData(): Promise<AdminPortalData> {
  let config: SiteConfig = DEFAULT_SITE_CONFIG;
  let hasRemoteConfig = false;
  try {
    const cfgSnap = await getDoc(doc(db, 'settings', 'site_config'));
    if (cfgSnap.exists()) {
      config = { ...DEFAULT_SITE_CONFIG, ...(cfgSnap.data() as Partial<SiteConfig>) };
      hasRemoteConfig = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/site_config');
  }

  let apps: AppRelease[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'apps'), limit(60)));
    apps = snap.docs
      .map((d) => ({ ...(d.data() as Omit<AppRelease, 'id'>), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'apps');
  }

  let activities: ActivityPost[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'activities'), limit(60)));
    activities = snap.docs
      .map((d) => ({ ...(d.data() as Omit<ActivityPost, 'id'>), id: d.id }))
      .sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activities');
  }

  let gallery: GalleryPhoto[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'gallery'), limit(80)));
    gallery = snap.docs
      .map((d) => ({ ...(d.data() as Omit<GalleryPhoto, 'id'>), id: d.id }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'gallery');
  }

  let inquiries: AdmissionInquiry[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'inquiries'), limit(80)));
    inquiries = snap.docs
      .map((d) => ({ ...(d.data() as Omit<AdmissionInquiry, 'id'>), id: d.id }))
      .sort((a, b) => {
        const ta = (a.createdAt as Timestamp | undefined)?.toMillis?.() ?? 0;
        const tb = (b.createdAt as Timestamp | undefined)?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }

  let admins: AdminUser[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(30)));
    admins = snap.docs.map((d) => ({ ...(d.data() as Omit<AdminUser, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }

  return { config, hasRemoteConfig, apps, activities, gallery, inquiries, admins };
}

export type SiteConfigSection = 'all' | 'appearance' | 'ppdb' | 'seo';

export async function saveSiteConfig(
  input: SiteConfig,
  existsInDb: boolean,
  section: SiteConfigSection = 'all'
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi admin diperlukan.');

  const ref = doc(db, 'settings', 'site_config');

  if (existsInDb && section === 'seo') {
    const seoTitle = clampStr(input.seoTitle, 120);
    if (!seoTitle) throw new Error('Meta Title (Judul di Google) wajib diisi.');
    const seoOgImageUrl = assertValidUrl(
      input.seoOgImageUrl,
      'Foto Preview SEO (OG Image)',
      false
    );
    try {
      await updateDoc(ref, {
        seoTitle,
        seoDescription: clampStr(input.seoDescription, 300),
        seoKeywords: clampStr(input.seoKeywords, 500),
        seoOgImageUrl,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings/site_config');
    }
  }

  if (existsInDb && section === 'ppdb') {
    const ppdbLink = assertValidUrl(input.ppdbLink, 'Link Pendaftaran PPDB', false);
    const ppdbBrochureUrl = assertValidUrl(input.ppdbBrochureUrl, 'Link Brosur PPDB', false);
    const whatsappClean = clampStr(input.whatsapp.replace(/[^\d+]/g, ''), 40);
    try {
      await updateDoc(ref, {
        ppdbYear: clampStr(input.ppdbYear, 30),
        ppdbStatus: input.ppdbStatus,
        whatsapp: whatsappClean,
        ppdbLink,
        ppdbBrochureUrl,
        ppdbTitle: clampStr(input.ppdbTitle, 160),
        ppdbDescription: clampStr(input.ppdbDescription, 800),
        ppdbSchedule: clampStr(input.ppdbSchedule, 800),
        ppdbRequirements: clampStr(input.ppdbRequirements, 1200),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings/site_config');
    }
  }

  const name = clampStr(input.name, 120);
  const heroTitle = clampStr(input.heroTitle, 160);
  const seoTitle = clampStr(input.seoTitle, 120) || name;
  if (!name) throw new Error('Nama Yayasan wajib diisi.');
  if (!heroTitle) throw new Error('Judul Besar (Hero Headline) wajib diisi.');

  const logoUrl = assertValidUrl(input.logoUrl ?? '', 'Logo Yayasan', false);
  const heroImageUrl = assertValidUrl(input.heroImageUrl, 'Foto Hero', true);
  const aboutImageUrl = assertValidUrl(input.aboutImageUrl, 'Foto Profil Yayasan', true);
  const email = assertOptionalEmail(input.email, 'Email Resmi');
  const whatsappClean = clampStr(input.whatsapp.replace(/[^\d+]/g, ''), 40);

  if (existsInDb && section === 'appearance') {
    try {
      await updateDoc(ref, {
        name,
        logoUrl,
        tagline: clampStr(input.tagline, 200),
        heroTitle,
        heroSubtitle: clampStr(input.heroSubtitle, 450),
        heroImageUrl,
        aboutTitle: clampStr(input.aboutTitle, 160),
        aboutBody: clampStr(input.aboutBody, 2500),
        aboutImageUrl,
        chairmanName: clampStr(input.chairmanName, 120),
        chairmanTitle: clampStr(input.chairmanTitle, 120),
        chairmanQuote: clampStr(input.chairmanQuote, 600),
        vision: clampStr(input.vision, 600),
        mission: clampStr(input.mission, 1500),
        address: clampStr(input.address, 400),
        phone: clampStr(input.phone, 40),
        whatsapp: whatsappClean,
        email,
        officeHours: clampStr(input.officeHours, 160),
        statsStudents: clampStr(input.statsStudents, 30),
        statsTeachers: clampStr(input.statsTeachers, 30),
        statsUnits: clampStr(input.statsUnits, 30),
        statsFounded: clampStr(input.statsFounded, 30),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings/site_config');
    }
  }

  const ppdbLink = assertValidUrl(input.ppdbLink, 'Link Pendaftaran PPDB', false);
  const ppdbBrochureUrl = assertValidUrl(input.ppdbBrochureUrl, 'Link Brosur PPDB', false);
  const seoOgImageUrl = assertValidUrl(input.seoOgImageUrl, 'Foto Preview SEO (OG Image)', false);

  const sanitized = {
    name,
    logoUrl,
    tagline: clampStr(input.tagline, 200),
    heroTitle,
    heroSubtitle: clampStr(input.heroSubtitle, 450),
    heroImageUrl,
    aboutTitle: clampStr(input.aboutTitle, 160),
    aboutBody: clampStr(input.aboutBody, 2500),
    aboutImageUrl,
    chairmanName: clampStr(input.chairmanName, 120),
    chairmanTitle: clampStr(input.chairmanTitle, 120),
    chairmanQuote: clampStr(input.chairmanQuote, 600),
    vision: clampStr(input.vision, 600),
    mission: clampStr(input.mission, 1500),
    address: clampStr(input.address, 400),
    phone: clampStr(input.phone, 40),
    whatsapp: whatsappClean,
    email,
    officeHours: clampStr(input.officeHours, 160),
    ppdbYear: clampStr(input.ppdbYear, 30),
    ppdbStatus: input.ppdbStatus,
    ppdbTitle: clampStr(input.ppdbTitle, 160),
    ppdbDescription: clampStr(input.ppdbDescription, 800),
    ppdbLink,
    ppdbBrochureUrl,
    ppdbSchedule: clampStr(input.ppdbSchedule, 800),
    ppdbRequirements: clampStr(input.ppdbRequirements, 1200),
    seoTitle,
    seoDescription: clampStr(input.seoDescription, 300),
    seoKeywords: clampStr(input.seoKeywords, 500),
    seoOgImageUrl,
    statsStudents: clampStr(input.statsStudents, 30),
    statsTeachers: clampStr(input.statsTeachers, 30),
    statsUnits: clampStr(input.statsUnits, 30),
    statsFounded: clampStr(input.statsFounded, 30),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    if (existsInDb) {
      await updateDoc(ref, sanitized);
    } else {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existsInDb ? OperationType.UPDATE : OperationType.CREATE,
      'settings/site_config'
    );
  }
}

export async function saveAppRelease(
  input: Omit<AppRelease, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi admin diperlukan.');

  const slug = toSafeSlug(input.slug || input.title, 'app');
  const docId = existingId || `${slug}-${Date.now().toString(36).slice(-4)}`;
  const downloadUrl = assertValidUrl(input.downloadUrl, 'Link Download Aplikasi', false);
  const thumbnailUrl = assertValidUrl(input.thumbnailUrl, 'Foto Thumbnail Aplikasi', false);

  const sanitized = {
    title: clampStr(input.title, 140),
    slug: slug.slice(0, 100),
    category: input.category,
    version: clampStr(input.version, 40),
    platform: clampStr(input.platform, 60),
    fileSize: clampStr(input.fileSize, 40),
    fileName: clampStr(input.fileName, 180),
    downloadUrl,
    thumbnailUrl,
    summary: clampStr(input.summary, 450),
    changelog: clampStr(input.changelog, 1500),
    requirements: clampStr(input.requirements, 400),
    releaseDate: clampStr(input.releaseDate, 30),
    isPublished: Boolean(input.isPublished),
    isFeatured: Boolean(input.isFeatured),
    downloadCount: Math.max(0, Math.min(100000000, Math.floor(Number(input.downloadCount) || 0))),
    sortOrder: Math.max(0, Math.min(10000, Math.floor(Number(input.sortOrder) || 0))),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  const ref = doc(db, 'apps', docId);
  try {
    if (existingId) {
      await updateDoc(ref, sanitized);
    } else {
      await setDoc(ref, { ...sanitized, createdAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `apps/${docId}`
    );
  }
}

export async function deleteAppRelease(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'apps', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `apps/${id}`);
  }
}

export async function recordVerifiedAppDownload(appId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  try {
    await updateDoc(doc(db, 'apps', appId), {
      downloadCount: increment(1),
    });
  } catch {
    // Non-blocking telemetry increment — never block user file download
  }
}

export async function saveActivityPost(
  input: Omit<ActivityPost, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi admin diperlukan.');

  const docId =
    existingId || `${toSafeSlug(input.title, 'kegiatan').slice(0, 60)}-${Date.now().toString(36).slice(-4)}`;
  const imageUrl = assertValidUrl(input.imageUrl, 'Foto Kegiatan', true);

  const sanitized = {
    title: clampStr(input.title, 180),
    category: input.category,
    summary: clampStr(input.summary, 450),
    content: clampStr(input.content, 5000),
    imageUrl,
    eventDate: clampStr(input.eventDate, 40),
    location: clampStr(input.location, 140),
    authorName: clampStr(input.authorName, 100),
    isPublished: Boolean(input.isPublished),
    isFeatured: Boolean(input.isFeatured),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  const ref = doc(db, 'activities', docId);
  try {
    if (existingId) {
      await updateDoc(ref, sanitized);
    } else {
      await setDoc(ref, { ...sanitized, createdAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `activities/${docId}`
    );
  }
}

export async function deleteActivityPost(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'activities', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `activities/${id}`);
  }
}

export async function saveGalleryPhoto(
  input: Omit<GalleryPhoto, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi admin diperlukan.');

  const docId =
    existingId || `gal-${toSafeSlug(input.title, 'foto').slice(0, 50)}-${Date.now().toString(36).slice(-4)}`;
  const imageUrl = assertValidUrl(input.imageUrl, 'URL Foto Galeri', true);

  const sanitized = {
    title: clampStr(input.title, 140),
    caption: clampStr(input.caption, 400),
    category: input.category,
    imageUrl,
    takenDate: clampStr(input.takenDate, 40),
    photographer: clampStr(input.photographer, 100),
    isPublished: Boolean(input.isPublished),
    sortOrder: Math.max(0, Math.min(10000, Math.floor(Number(input.sortOrder) || 0))),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  const ref = doc(db, 'gallery', docId);
  try {
    if (existingId) {
      await updateDoc(ref, sanitized);
    } else {
      await setDoc(ref, { ...sanitized, createdAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `gallery/${docId}`
    );
  }
}

export async function deleteGalleryPhoto(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

export async function submitAdmissionInquiry(input: {
  studentName: string;
  parentName: string;
  educationLevel: AdmissionInquiry['educationLevel'];
  phone: string;
  email: string;
  notes: string;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Silakan masuk dengan akun Google terverifikasi untuk mengirim formulir pertanyaan.');
  }

  const docId = `inq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const ref = doc(db, 'inquiries', docId);
  try {
    await setDoc(ref, {
      ownerId: user.uid,
      studentName: clampStr(input.studentName, 120),
      parentName: clampStr(input.parentName, 120),
      educationLevel: input.educationLevel,
      phone: clampStr(input.phone, 30),
      email: clampStr(input.email, 160),
      notes: clampStr(input.notes, 1000),
      status: 'baru',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${docId}`);
  }
}

export async function fetchMyInquiries(uid: string): Promise<AdmissionInquiry[]> {
  try {
    const q = query(collection(db, 'inquiries'), where('ownerId', '==', uid), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<AdmissionInquiry, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
}

export async function updateInquiryStatus(id: string, status: InquiryStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
  }
}

export async function deleteInquiry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `inquiries/${id}`);
  }
}

export async function addAdminUser(input: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) throw new Error('Autentikasi admin diperlukan.');
  const targetUid = clampStr(input.uid, 128);
  if (!/^[a-zA-Z0-9_\-]+$/.test(targetUid)) {
    throw new Error('Format UID tidak valid.');
  }
  try {
    await setDoc(doc(db, 'admins', targetUid), {
      uid: targetUid,
      email: clampStr(input.email, 160),
      displayName: clampStr(input.displayName, 120),
      role: 'admin',
      addedBy: currentUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${targetUid}`);
  }
}

export async function removeAdminUser(targetUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${targetUid}`);
  }
}

/**
 * Explicit admin-triggered initialization of starter documents into Firestore.
 * Guarded so existing documents are never overwritten accidentally.
 */
export async function seedInitialDatabaseContent(current: {
  hasRemoteConfig: boolean;
  appsCount: number;
  activitiesCount: number;
  galleryCount: number;
}): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Autentikasi admin diperlukan.');

  const batch = writeBatch(db);
  let created = 0;

  if (!current.hasRemoteConfig) {
    batch.set(doc(db, 'settings', 'site_config'), {
      ...DEFAULT_SITE_CONFIG,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    created += 1;
  }

  if (current.appsCount === 0) {
    for (const app of DEFAULT_APPS) {
      const { id, ...rest } = app;
      batch.set(doc(db, 'apps', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
      created += 1;
    }
  }

  if (current.activitiesCount === 0) {
    for (const act of DEFAULT_ACTIVITIES) {
      const { id, ...rest } = act;
      batch.set(doc(db, 'activities', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
      created += 1;
    }
  }

  if (current.galleryCount === 0) {
    for (const photo of DEFAULT_GALLERY) {
      const { id, ...rest } = photo;
      batch.set(doc(db, 'gallery', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
      created += 1;
    }
  }

  if (created === 0) return 0;

  try {
    await batch.commit();
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}
