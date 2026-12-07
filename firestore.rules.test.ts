/**
 * Security Rules Specification Verification Suite (Dirty Dozen)
 * Mirrors `security_spec.md` for Yayasan Bani Ihsan Firestore Rules.
 * Intended to be executed against the Firebase Rules Emulator when running security audits.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Unverified Admin Email Spoof',
    operation: 'update',
    path: '/settings/site_config',
    auth: { uid: 'spoof-uid', email: 'sh270078@gmail.com', email_verified: false },
    payload: { name: 'Hacked Yayasan' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-Assigned Admin Privilege Escalation',
    operation: 'create',
    path: '/admins/attacker-uid',
    auth: { uid: 'attacker-uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker-uid',
      email: 'attacker@example.com',
      displayName: 'Attacker',
      role: 'admin',
      addedBy: 'attacker-uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on AppRelease',
    operation: 'create',
    path: '/apps/ujian-shadow',
    auth: { uid: 'admin-uid', email: 'sh270078@gmail.com', email_verified: true },
    payload: { title: 'Exam App', ghostFlag: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Path ID Poisoning on ActivityPost',
    operation: 'create',
    path: '/activities/' + 'a'.repeat(160),
    auth: { uid: 'admin-uid', email: 'sh270078@gmail.com', email_verified: true },
    payload: { title: 'Long ID Attack' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Client Timestamp Forgery on ActivityPost',
    operation: 'create',
    path: '/activities/forged-time',
    auth: { uid: 'admin-uid', email: 'sh270078@gmail.com', email_verified: true },
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable createdAt Modification on AppRelease',
    operation: 'update',
    path: '/apps/ujian-siswa',
    auth: { uid: 'admin-uid', email: 'sh270078@gmail.com', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unpublished Draft Scraping via Unfiltered List',
    operation: 'list',
    path: '/activities',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'XSS javascript: URL Injection on AppRelease',
    operation: 'update',
    path: '/apps/ujian-siswa',
    auth: { uid: 'admin-uid', email: 'sh270078@gmail.com', email_verified: true },
    payload: { downloadUrl: 'javascript:alert(1)' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Poisoning on Download Counter (+999999)',
    operation: 'update',
    path: '/apps/ujian-siswa',
    auth: { uid: 'student-1', email: 'student@example.com', email_verified: true },
    payload: { downloadCount: 999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'PII Cross-User Read on AdmissionInquiry',
    operation: 'get',
    path: '/inquiries/user-a-inquiry',
    auth: { uid: 'user-b', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Identity Spoofing on AdmissionInquiry Create',
    operation: 'create',
    path: '/inquiries/spoof-inq',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-b', status: 'baru' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Status Shortcutting & Terminal State Bypass on AdmissionInquiry',
    operation: 'create',
    path: '/inquiries/shortcut-inq',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-a', status: 'terdaftar' },
    expected: 'PERMISSION_DENIED',
  },
];
