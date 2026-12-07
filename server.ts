import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const BOOTSTRAP_ADMIN_EMAIL = 'sh270078@gmail.com';

const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig | null {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf-8');
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return null;
  }
}

const firebaseConfig = loadFirebaseConfig();

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_APP_EXTS = new Set(['.apk', '.exe', '.msi', '.dmg', '.zip', '.pdf']);
const ALL_ALLOWED_EXTS = new Set([...ALLOWED_IMAGE_EXTS, ...ALLOWED_APP_EXTS]);

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.apk': 'application/vnd.android.package-archive',
  '.exe': 'application/octet-stream',
  '.msi': 'application/x-msi',
  '.dmg': 'application/octet-stream',
  '.zip': 'application/zip',
  '.pdf': 'application/pdf',
};

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_APP_BYTES = 45 * 1024 * 1024; // 45 MB

function getBaseUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeBaseName(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9\-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return cleaned || 'file';
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function verifyAdminToken(idToken: string): Promise<{ uid: string; email: string } | null> {
  if (!firebaseConfig?.apiKey || !firebaseConfig?.projectId) return null;
  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) return null;
    const data = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean; disabled?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.email || !user.emailVerified || user.disabled) {
      return null;
    }

    if (user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
      return { uid: user.localId, email: user.email };
    }

    // Check /admins/{uid} document using the caller's own Firebase Auth Bearer token
    const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(user.localId)}`;
    const adminRes = await fetch(adminDocUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (adminRes.ok) {
      return { uid: user.localId, email: user.email };
    }
    return null;
  } catch {
    return null;
  }
}

function injectSeoUrls(html: string, baseUrl: string): string {
  const heroAbsolute = `${baseUrl}/src/assets/images/hero_campus_banihsan_1796639619753.jpg`;
  return html
    .replace(
      '<!-- CANONICAL_URL -->',
      `<link rel="canonical" href="${escapeXml(baseUrl)}/" />\n    <meta property="og:url" content="${escapeXml(baseUrl)}/" />`
    )
    .replaceAll(
      'content="/src/assets/images/hero_campus_banihsan_1796639619753.jpg"',
      `content="${escapeXml(heroAbsolute)}"`
    );
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'yayasan-bani-ihsan' });
  });

  // Dynamic robots.txt for Google Search Console indexing
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n');
    res.type('text/plain; charset=utf-8').send(body);
  });

  // Dynamic XML Sitemap for Google Search Console
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const today = new Date().toISOString().split('T')[0];
    const routes = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'daily' },
      { loc: `${baseUrl}/#aplikasi`, priority: '0.9', changefreq: 'weekly' },
      { loc: `${baseUrl}/#kegiatan`, priority: '0.9', changefreq: 'daily' },
      { loc: `${baseUrl}/#galeri`, priority: '0.8', changefreq: 'weekly' },
      { loc: `${baseUrl}/#ppdb`, priority: '0.95', changefreq: 'weekly' },
      { loc: `${baseUrl}/#profil`, priority: '0.7', changefreq: 'monthly' },
    ];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...routes.map(
        (r) =>
          `  <url>\n    <loc>${escapeXml(r.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
      ),
      '</urlset>',
    ].join('\n');
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // Safe uploaded files serving
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    const safeName = path.basename(rawName);
    if (!/^[a-zA-Z0-9._\-]+$/.test(safeName)) {
      res.status(400).json({ error: 'Nama file tidak valid.' });
      return;
    }
    const ext = path.extname(safeName).toLowerCase();
    if (!ALL_ALLOWED_EXTS.has(ext)) {
      res.status(403).json({ error: 'Tipe file tidak diizinkan.' });
      return;
    }
    const fullPath = path.resolve(UPLOADS_DIR, safeName);
    if (!fullPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(fullPath)) {
      res.status(404).json({ error: 'File tidak ditemukan.' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
    res.type(mime);

    if (!ALLOWED_IMAGE_EXTS.has(ext)) {
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    }
    res.sendFile(fullPath);
  });

  // Admin-authenticated file upload (images or APK/EXE/MSI/DMG/ZIP/PDF)
  app.post(
    '/api/upload',
    express.raw({ type: '*/*', limit: '46mb' }),
    async (req: Request, res: Response) => {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!token) {
        res.status(401).json({ error: 'Autentikasi admin diperlukan untuk mengunggah file.' });
        return;
      }

      const admin = await verifyAdminToken(token);
      if (!admin) {
        res.status(403).json({ error: 'Akses ditolak. Hanya akun admin terverifikasi yang dapat mengunggah file.' });
        return;
      }

      const rawHeaderName = String(req.headers['x-file-name'] || 'upload');
      let decodedName = rawHeaderName;
      try {
        decodedName = decodeURIComponent(rawHeaderName);
      } catch {
        decodedName = rawHeaderName;
      }

      const originalBase = path.basename(decodedName);
      const ext = path.extname(originalBase).toLowerCase();
      const uploadKind = String(req.headers['x-upload-kind'] || 'auto').toLowerCase();

      if (!ALL_ALLOWED_EXTS.has(ext)) {
        res.status(400).json({
          error: 'Format file tidak didukung. Gunakan JPG, PNG, WEBP untuk foto atau APK, EXE, MSI, DMG, ZIP, PDF untuk aplikasi.',
        });
        return;
      }

      if (uploadKind === 'image' && !ALLOWED_IMAGE_EXTS.has(ext)) {
        res.status(400).json({ error: 'Foto harus berformat JPG, PNG, atau WEBP.' });
        return;
      }

      if (uploadKind === 'app' && !ALLOWED_APP_EXTS.has(ext)) {
        res.status(400).json({ error: 'File aplikasi harus berformat APK, EXE, MSI, DMG, ZIP, atau PDF.' });
        return;
      }

      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        res.status(400).json({ error: 'File kosong atau tidak terbaca.' });
        return;
      }

      const maxBytes = ALLOWED_IMAGE_EXTS.has(ext) ? MAX_IMAGE_BYTES : MAX_APP_BYTES;
      if (buf.length > maxBytes) {
        res.status(413).json({
          error: `Ukuran file melebihi batas maksimal (${formatByteSize(maxBytes)}). Untuk file lebih besar, gunakan tautan Google Drive atau cloud.`,
        });
        return;
      }

      // Basic magic-byte sanity verification for images
      if (ext === '.png' && (buf[0] !== 0x89 || buf[1] !== 0x50)) {
        res.status(400).json({ error: 'Isi file PNG tidak valid.' });
        return;
      }
      if ((ext === '.jpg' || ext === '.jpeg') && (buf[0] !== 0xff || buf[1] !== 0xd8)) {
        res.status(400).json({ error: 'Isi file JPEG tidak valid.' });
        return;
      }

      const stem = sanitizeBaseName(path.basename(originalBase, ext));
      const uniqueId = crypto.randomBytes(6).toString('hex');
      const storedName = `${stem}-${uniqueId}${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, storedName);

      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Path file tidak valid.' });
        return;
      }

      fs.writeFileSync(targetPath, buf);

      res.status(201).json({
        url: `/uploads/${storedName}`,
        fileName: originalBase.slice(0, 180),
        storedName,
        sizeBytes: buf.length,
        sizeLabel: formatByteSize(buf.length),
        kind: ALLOWED_IMAGE_EXTS.has(ext) ? 'image' : 'app',
      });
    }
  );

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response, next) => {
      try {
        const url = req.originalUrl;
        const templatePath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = injectSeoUrls(template, getBaseUrl(req));
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(template);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));

    app.use('*', (req: Request, res: Response) => {
      const indexPath = path.resolve(distDir, 'index.html');
      const html = fs.readFileSync(indexPath, 'utf-8');
      res
        .status(200)
        .set({ 'Content-Type': 'text/html; charset=utf-8' })
        .send(injectSeoUrls(html, getBaseUrl(req)));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yayasan Bani Ihsan portal listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
