import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Public pages worth indexing; everything behind a sign-in is kept out of search. */
const PUBLIC_PATHS = ['/', '/signup', '/login', '/certificate-verify']
const PRIVATE_PATHS = [
  '/dashboard', '/application', '/settings', '/certificate/', '/certificate-request', '/bank-transfer',
  '/successful', '/adminspec', '/officialscreen', '/approveapplications', '/signatures', '/staff',
  '/downloadreport', '/official', '/resetpassword', '/officialresetpassword', '/verify-email',
  '/request-email-verify', '/cert-validation', '/certificate-confirmation',
]

/**
 * SEO files that need the site's address: fills %SITE_URL% in index.html and writes robots.txt and
 * sitemap.xml. The address comes from VITE_SITE_URL, else Vercel's production domain. Without
 * either, links stay relative and the sitemap is skipped.
 */
const seo = (siteUrl) => ({
  name: 'seo-files',
  transformIndexHtml: (html) =>
    siteUrl
      ? html.replaceAll('%SITE_URL%', siteUrl)
      : html
          .replace(/\s*<link rel="canonical"[^>]*>/, '')
          .replace(/\s*<meta property="og:url"[^>]*>/, '')
          .replaceAll('%SITE_URL%', ''),
  generateBundle() {
    const robots = ['User-agent: *', 'Allow: /', ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`)]
    if (siteUrl) robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`)
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `${robots.join('\n')}\n` })
    if (!siteUrl) return
    const urls = PUBLIC_PATHS.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`).join('\n')
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    })
  },
})

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') }
  const vercelDomain = env.VERCEL_PROJECT_PRODUCTION_URL
  const siteUrl = (env.VITE_SITE_URL || (vercelDomain ? `https://${vercelDomain}` : '')).replace(/\/+$/, '')

  return {
    plugins: [react(), tailwindcss(), seo(siteUrl)],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
  }
})
