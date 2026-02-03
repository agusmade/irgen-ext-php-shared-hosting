
import * as fs from 'fs';
import * as path from 'path';
import type { PhpSharedHostingOptions } from '../index';

export function emitSyndication(outDir: string, posts: any[], options: Required<PhpSharedHostingOptions>) {
    const publicSiteDir = path.join(outDir, 'public/site');
    if (!fs.existsSync(publicSiteDir)) fs.mkdirSync(publicSiteDir, { recursive: true });

    const siteTitle = options.siteTitle || 'My Blog';
    const siteBaseUrl = options.siteBaseUrl || '';
    const siteBasePath = options.siteBasePath || '/site';
    const fullBaseUrl = siteBaseUrl.replace(/\/$/, '') + (siteBasePath === '/' ? '' : siteBasePath);

    // 1. RSS Feed
    const rssItems = posts.slice(0, 20).map(post => `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${fullBaseUrl}/posts/${post.slug}</link>
      <guid>${fullBaseUrl}/posts/${post.slug}</guid>
      <pubDate>${new Date(post.publishedAt || post.updatedAt).toUTCString()}</pubDate>
      <description>${escapeXml(post.summary || '')}</description>
    </item>`).join('');

    const rssContent = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(siteTitle)}</title>
    <link>${fullBaseUrl}</link>
    <description>${escapeXml(options.siteTagline || '')}</description>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${rssItems}
  </channel>
</rss>`;

    fs.writeFileSync(path.join(publicSiteDir, 'rss.xml'), rssContent, 'utf-8');

    // 2. Sitemap
    const sitemapEntries = posts.map(post => `
  <url>
    <loc>${fullBaseUrl}/posts/${post.slug}</loc>
    <lastmod>${new Date(post.updatedAt).toISOString().split('T')[0]}</lastmod>
    <changefreq>monthly</changefreq>
  </url>`).join('');

    const sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${fullBaseUrl}/</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  ${sitemapEntries}
</urlset>`;

    fs.writeFileSync(path.join(publicSiteDir, 'sitemap.xml'), sitemapContent, 'utf-8');
}

function escapeXml(unsafe: string): string {
    return unsafe.replace(/[<>&'"]/g, (c) => {
        switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
        }
        return c;
    });
}
