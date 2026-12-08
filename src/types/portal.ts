import type { Timestamp } from 'firebase/firestore';

export type PpdbStatus = 'Dibuka' | 'Segera Dibuka' | 'Ditutup';
export type AppCategory = 'ujian_siswa' | 'aplikasi_guru' | 'panduan';
export type ActivityCategory = 'Akademik' | 'Keagamaan' | 'Prestasi' | 'Pengumuman' | 'Ekstrakurikuler';
export type GalleryCategory = 'Akademik' | 'Keagamaan' | 'Prestasi' | 'Fasilitas' | 'Kegiatan';
export type EducationLevel = 'RA / TK' | 'MI / SD' | 'MTs / SMP' | 'MA / SMA' | 'Tahfidz / Pesantren';
export type InquiryStatus = 'baru' | 'dihubungi' | 'terdaftar' | 'selesai';

export interface AdminUser {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: 'admin';
  addedBy: string;
  createdAt?: Timestamp | null;
}

export interface SiteConfig {
  name: string;
  logoUrl?: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  aboutTitle: string;
  aboutBody: string;
  aboutImageUrl: string;
  chairmanName: string;
  chairmanTitle: string;
  chairmanQuote: string;
  vision: string;
  mission: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  officeHours: string;
  ppdbYear: string;
  ppdbStatus: PpdbStatus;
  ppdbTitle: string;
  ppdbDescription: string;
  ppdbLink: string;
  ppdbBrochureUrl: string;
  ppdbSchedule: string;
  ppdbRequirements: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  seoOgImageUrl: string;
  statsStudents: string;
  statsTeachers: string;
  statsUnits: string;
  statsFounded: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  updatedBy?: string;
}

export interface AppRelease {
  id: string;
  title: string;
  slug: string;
  category: AppCategory;
  version: string;
  platform: string;
  fileSize: string;
  fileName: string;
  downloadUrl: string;
  thumbnailUrl: string;
  summary: string;
  changelog: string;
  requirements: string;
  releaseDate: string;
  isPublished: boolean;
  isFeatured: boolean;
  downloadCount: number;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  updatedBy?: string;
}

export interface ActivityPost {
  id: string;
  title: string;
  category: ActivityCategory;
  summary: string;
  content: string;
  imageUrl: string;
  eventDate: string;
  location: string;
  authorName: string;
  isPublished: boolean;
  isFeatured: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  updatedBy?: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string;
  category: GalleryCategory;
  imageUrl: string;
  takenDate: string;
  photographer: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  updatedBy?: string;
}

export interface AdmissionInquiry {
  id: string;
  ownerId: string;
  studentName: string;
  parentName: string;
  educationLevel: EducationLevel;
  phone: string;
  email: string;
  notes: string;
  status: InquiryStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PresetPhoto {
  label: string;
  url: string;
  aspect: string;
}
