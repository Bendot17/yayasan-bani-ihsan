import { useEffect } from 'react';
import type { ActivityPost, AppRelease, SiteConfig } from '../types/portal';

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

function toAbsoluteUrl(url: string, origin: string): string {
  if (!url) return origin;
  if (/^https?:\/\//i.test(url)) return url;
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function useSeoHead(
  config: SiteConfig,
  apps: AppRelease[],
  activities: ActivityPost[],
  isAdminView: boolean
) {
  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${window.location.pathname}`;
    const title = isAdminView
      ? `Dashboard Admin – ${config.name}`
      : config.seoTitle || `${config.name} – Portal Pendidikan, Aplikasi & PPDB`;
    const description =
      config.seoDescription ||
      `Portal resmi ${config.name}. Unduh aplikasi ujian siswa, aplikasi guru, akses PPDB, dan informasi kegiatan terbaru.`;
    const ogImage = toAbsoluteUrl(config.seoOgImageUrl || config.heroImageUrl, origin);

    document.title = title;

    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[name="keywords"]', { name: 'keywords', content: config.seoKeywords });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: isAdminView
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1',
    });

    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: config.name });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: ogImage });

    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: ogImage });

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const logoAbs = config.logoUrl?.trim() ? toAbsoluteUrl(config.logoUrl.trim(), origin) : '';
    if (logoAbs) {
      let iconLink = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!iconLink) {
        iconLink = document.createElement('link');
        iconLink.rel = 'icon';
        document.head.appendChild(iconLink);
      }
      iconLink.href = logoAbs;
    }

    // Update Schema.org JSON-LD graph
    const publishedApps = apps.filter((a) => a.isPublished).slice(0, 6);
    const publishedNews = activities.filter((a) => a.isPublished).slice(0, 5);

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'EducationalOrganization',
          name: config.name,
          url: origin,
          description: config.aboutBody.slice(0, 260),
          email: config.email,
          telephone: config.phone,
          image: ogImage,
          ...(logoAbs ? { logo: logoAbs } : {}),
          address: {
            '@type': 'PostalAddress',
            streetAddress: config.address,
            addressCountry: 'ID',
          },
        },
        {
          '@type': 'WebSite',
          name: config.name,
          url: origin,
          inLanguage: 'id-ID',
          description,
        },
        ...publishedApps.map((app) => ({
          '@type': 'SoftwareApplication',
          name: app.title,
          softwareVersion: app.version,
          operatingSystem: app.platform,
          applicationCategory: 'EducationalApplication',
          fileSize: app.fileSize,
          datePublished: app.releaseDate,
          description: app.summary,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'IDR',
          },
        })),
        ...publishedNews.map((post) => ({
          '@type': 'NewsArticle',
          headline: post.title,
          datePublished: post.eventDate,
          description: post.summary,
          image: toAbsoluteUrl(post.imageUrl, origin),
          author: {
            '@type': 'Organization',
            name: post.authorName || config.name,
          },
          publisher: {
            '@type': 'Organization',
            name: config.name,
          },
        })),
      ],
    };

    let script = document.getElementById('yayasan-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'yayasan-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(jsonLd);
  }, [config, apps, activities, isAdminView]);
}
