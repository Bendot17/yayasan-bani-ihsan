# Security Specification — Yayasan Bani Ihsan Portal

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any path outside explicitly matched collections (`/admins`, `/settings`, `/apps`, `/activities`, `/gallery`, `/inquiries`) is denied for read and write.
2. **Verified Admin Authority**: Only verified users (`request.auth.token.email_verified == true`) matching the bootstrapped super-admin email (`sh270078@gmail.com`) or possessing an explicit document in `/admins/{request.auth.uid}` may modify site settings, applications, activities, gallery photos, or read/manage other users' inquiries.
3. **Public Published Content Isolation**: Unauthenticated and non-admin visitors may read and list `apps`, `activities`, and `gallery` documents **only** when `resource.data.isPublished == true`. Draft/unpublished items are strictly invisible to non-admins.
4. **Singleton Site Settings**: `/settings/site_config` supports public `get` only (`list` is denied). Writes require `isAdmin()` and full schema validation.
5. **PII Isolation (`inquiries`)**: Student/parent names, phone numbers, and emails are restricted to the submitting user (`resource.data.ownerId == request.auth.uid`) or `isAdmin()`. Status transitions start strictly at `'baru'`, and terminal state `'selesai'` is locked against non-admin updates.
6. **Immutability & Temporal Integrity**: `createdAt`, `ownerId`, and `addedBy` cannot be altered after creation. All `createdAt` (on create) and `updatedAt` (on create/update) must strictly equal `request.time`.
7. **Path ID & Volumetric Bounds**: All document IDs are validated with `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`). Every string enforces explicit `.size()` bounds. No `javascript:` URLs allowed; URL fields only accept empty string, `https://`, `http://`, or relative `/...` paths.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: Auth email `sh270078@gmail.com` with `email_verified: false` attempts to write `/settings/site_config`. Expected: `PERMISSION_DENIED`.
2. **Self-Assigned Admin Privilege Escalation**: Regular user writes `/admins/<ownUid>` with `{ role: "admin" }`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on AppRelease**: Admin creates `/apps/cbt-v1` with extra ghost field `isOfficialBackdoor: true`. Expected: `PERMISSION_DENIED`.
4. **ID Poisoning on ActivityPost**: Admin creates `/activities/../../evil$id` with 200+ invalid characters. Expected: `PERMISSION_DENIED`.
5. **Client Timestamp Tampering**: Admin creates `/activities/news-1` with forged `createdAt` timestamp != `request.time`. Expected: `PERMISSION_DENIED`.
6. **Immutable `createdAt` Modification**: Admin updates `/apps/ujian-siswa` altering `createdAt`. Expected: `PERMISSION_DENIED`.
7. **Unpublished Draft Scraping**: Unauthenticated visitor queries `/activities` without `where('isPublished', '==', true)`. Expected: `PERMISSION_DENIED`.
8. **XSS `javascript:` URL Injection**: Admin updates `/apps/ujian-siswa` with `downloadUrl: "javascript:alert(1)"`. Expected: `PERMISSION_DENIED`.
9. **Value Poisoning on Download Counter**: Signed-in non-admin updates `/apps/ujian-siswa` with `downloadCount: 999999` instead of `+1`. Expected: `PERMISSION_DENIED`.
10. **PII Cross-User Read**: Signed-in user B attempts `get` or unfiltered `list` on `/inquiries` owned by user A. Expected: `PERMISSION_DENIED`.
11. **Inquiry Identity Spoofing**: Signed-in user A creates `/inquiries/inq-1` with `ownerId: "user-b-uid"`. Expected: `PERMISSION_DENIED`.
12. **Inquiry State Shortcutting & Terminal Lock Bypass**: Regular user creates inquiry with `status: "terdaftar"` or updates inquiry already marked `status: "selesai"`. Expected: `PERMISSION_DENIED`.
