import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import {
  CANONICAL_SITE_ORIGIN,
  STATIC_SITE_PAGES,
  type StaticSeoPageMeta,
} from './src/data/siteSeoConfig.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildStaticFallbackBody(page: StaticSeoPageMeta): string {
  const highlightsHtml = page.highlights
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  const isCalculatorOrGuide =
    page.canonicalPath === '/calculator' ||
    page.canonicalPath === '/pro-calculator' ||
    page.canonicalPath.startsWith('/solar/') ||
    page.canonicalPath.startsWith('/cost-');

  const methodologyHtml = isCalculatorOrGuide
    ? `<section id="methodology" class="pt-6 border-t border-slate-200 space-y-3 text-sm text-slate-700">
            <h2 class="text-lg font-extrabold text-slate-900">المنهجية الهندسية والمراجع المعتمدة في حسابات "شمسنا الأردن"</h2>
            <p class="leading-relaxed">تستند حسابات المنصة إلى بيانات السنة المناخية النموذجية PVGIS 5.3 (ساعات ذروة شمسية بين 5.21 و6.15 ساعة/يوم، ومتوسط 5.45 ساعة/يوم في عمّان)، ومعامل أداء تشغيلي بين 0.76 و0.82، ولوائح شركات التوزيع الأردنية (JEPCO، IDECO، EDCO) وتعريفة صافي الفوترة المعتمدة. جميع التقديرات استرشادية ولا تغني عن الدراسة الميدانية المعتمدة من مهندس مختص.</p>
            <p class="text-xs text-slate-600">الإشراف الهندسي: م. مؤمنة أحمد العليمات — مهندسة طاقة كهربائية (الجامعة الهاشمية).</p>
          </section>`
    : '';

  return `<div id="root">
      <div dir="rtl" class="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <header class="bg-white border-b border-slate-200 px-4 py-4">
          <div class="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <a href="/" class="font-bold text-lg text-slate-900">شمسنا الأردن</a>
            <nav aria-label="التنقل الرئيسي" class="flex flex-wrap items-center gap-4 text-sm text-slate-700">
              <a href="/">الرئيسية</a>
              <a href="/calculator">الحاسبة الشمسية</a>
              <a href="/equipment">المعدات والقطع</a>
              <a href="/installation">خطوات التركيب</a>
              <a href="/faq">الأسئلة الشائعة</a>
              <a href="/about">من نحن واتصل بنا</a>
            </nav>
          </div>
        </header>
        <main class="flex-1 max-w-4xl mx-auto px-4 py-10 space-y-6">
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">${escapeHtml(page.h1)}</h1>
          <p class="text-base text-slate-700 leading-relaxed">${escapeHtml(page.intro)}</p>
          <ul class="list-disc pr-6 space-y-2 text-sm text-slate-700">${highlightsHtml}</ul>
          ${methodologyHtml}
          <nav aria-label="أدلة المحافظات والتكلفة" class="pt-4 border-t border-slate-200 flex flex-wrap gap-3 text-xs text-amber-800">
            <a href="/calculator">احسب نظامك الآن</a>
            <a href="/pro-calculator">الحاسبة الهندسية المتطورة</a>
            <a href="/battery-calculator">حاسبة بطاريات الليثيوم</a>
            <a href="/tilt-optimizer">حاسبة زاوية الميل المثلى</a>
            <a href="/solar/amman">طاقة شمسية في عمّان</a>
            <a href="/solar/irbid">طاقة شمسية في إربد</a>
            <a href="/solar/zarqa">طاقة شمسية في الزرقاء</a>
            <a href="/solar/aqaba">طاقة شمسية في العقبة</a>
            <a href="/cost-5kw-jordan">تكلفة نظام 5 كيلوواط</a>
          </nav>
        </main>
        <footer class="bg-slate-900 text-slate-300 px-4 py-6 text-xs text-center space-y-2">
          <nav aria-label="روابط الموقع الإلزامية" class="flex flex-wrap justify-center gap-4">
            <a href="/about">من نحن</a>
            <a href="/contact">اتصل بنا</a>
            <a href="/privacy">سياسة الخصوصية</a>
            <a href="/terms">شروط الاستخدام</a>
            <a href="/methodology">المنهجية الهندسية</a>
          </nav>
          <p>© 2026 شمسنا الأردن. جميع الحقوق محفوظة. الإشراف الهندسي: م. مؤمنة أحمد العليمات | engpvjo.com</p>
        </footer>
      </div>
    </div>`;
}

function renderPageHtml(templateHtml: string, page: StaticSeoPageMeta): string {
  const canonicalPath = page.canonicalPath === '/' ? '/' : page.canonicalPath;
  const canonicalUrl = `${CANONICAL_SITE_ORIGIN}${canonicalPath}`;
  const safeTitle = escapeHtml(page.title);
  const safeDesc = escapeHtml(page.description);
  const robotsContent = page.noIndex ? 'noindex, nofollow' : 'index, follow';

  let html = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${robotsContent}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replaceAll(`"url": "${CANONICAL_SITE_ORIGIN}/"`, `"url": "${canonicalUrl}"`);

  if (canonicalPath === '/') {
    const heroPreloadTag =
      '<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <link rel="preload" as="image" type="image/webp" imagesrcset="/assets/images/hero-rooftop-480.webp 480w, /assets/images/hero-rooftop-680.webp 680w, /assets/images/hero-rooftop-960.webp 960w" imagesizes="(max-width: 1024px) calc(100vw - 2rem), 560px" fetchpriority="high" />';
    html = html.replace(
      '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      heroPreloadTag
    );
  }

  html = html.replace(/<div id="root"><\/div>/i, buildStaticFallbackBody(page));
  return html;
}

function writeHtmlFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf-8');
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }

          // Copy CNAME to dist/ for GitHub Pages custom domain deployments
          const cnameSrc = path.resolve(__dirname, 'CNAME');
          if (fs.existsSync(distDir) && fs.existsSync(cnameSrc)) {
            fs.copyFileSync(cnameSrc, path.resolve(distDir, 'CNAME'));
          }

          // Generate multi-page static HTML entry files inside dist/ for GitHub Pages SEO & zero-404 routing
          const baseIndexPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(baseIndexPath)) {
            return;
          }
          const templateHtml = fs.readFileSync(baseIndexPath, 'utf-8');

          for (const page of STATIC_SITE_PAGES) {
            const pageHtml = renderPageHtml(templateHtml, page);
            if (page.canonicalPath === '/') {
              writeHtmlFile(path.resolve(distDir, 'index.html'), pageHtml);
              continue;
            }
            const relSlug = page.canonicalPath.replace(/^\/+/, '');
            // Emit both clean extensionless folder index (e.g. dist/calculator/index.html)
            // and direct .html file (e.g. dist/calculator.html)
            writeHtmlFile(path.resolve(distDir, `${relSlug}.html`), pageHtml);
            if (page.canonicalPath !== '/404') {
              writeHtmlFile(path.resolve(distDir, relSlug, 'index.html'), pageHtml);
            }
            for (const alias of page.aliases ?? []) {
              const aliasSlug = alias.replace(/^\/+/, '');
              if (aliasSlug && aliasSlug !== 'index') {
                writeHtmlFile(path.resolve(distDir, `${aliasSlug}.html`), pageHtml);
                writeHtmlFile(path.resolve(distDir, aliasSlug, 'index.html'), pageHtml);
              }
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
              return 'vendor-react';
            }
            if (id.includes('/recharts/') || id.includes('/d3-')) {
              return 'vendor-recharts';
            }
            if (id.includes('/leaflet/')) {
              return 'vendor-leaflet';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
