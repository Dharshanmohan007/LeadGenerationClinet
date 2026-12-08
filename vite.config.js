import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {
  NOT_FOUND_METADATA,
  ROUTE_METADATA,
  SITE_ORIGIN,
  STATIC_PUBLIC_HTML_ROUTES,
} from './src/config/seoMetadata.js';

function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildRouteHtml(templateHtml, meta, routePath) {
  const titleSafe = escapeHtmlAttr(meta.title);
  const descSafe = escapeHtmlAttr(meta.description);
  const robotsSafe = escapeHtmlAttr(meta.robots);
  const urlSafe = meta.canonicalPath
    ? escapeHtmlAttr(`${SITE_ORIGIN}${meta.canonicalPath}`)
    : '';

  let html = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${titleSafe}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/i,
      `<meta name="description" content="${descSafe}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[\s\S]*?"\s*\/>/i,
      `<meta name="robots" content="${robotsSafe}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/i,
      `<meta property="og:title" content="${titleSafe}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/i,
      `<meta property="og:description" content="${descSafe}" />`
    );

  if (urlSafe) {
    html = html
      .replace(
        /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/>/i,
        `<link rel="canonical" href="${urlSafe}" />`
      )
      .replace(
        /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/>/i,
        `<meta property="og:url" content="${urlSafe}" />`
      );
  } else {
    html = html
      .replace(/<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/>\s*/i, '')
      .replace(/<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/>\s*/i, '');
  }

  // On non-home pages, remove homepage-specific FAQPage/Service graph to avoid duplicate schema claims
  if (routePath && routePath !== '/') {
    html = html.replace(
      /<!-- Structured Data:[\s\S]*?<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/i,
      ''
    );
  }

  return html;
}

function muktivaStaticRouteHtmlPlugin() {
  return {
    name: 'muktiva-static-route-html',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;

      const templateHtml = fs.readFileSync(indexPath, 'utf8');

      for (const routePath of STATIC_PUBLIC_HTML_ROUTES) {
        const meta = ROUTE_METADATA[routePath];
        if (!meta) continue;
        const slug = routePath.replace(/^\//, '');
        const outFile = path.join(distDir, `${slug}.html`);
        fs.writeFileSync(outFile, buildRouteHtml(templateHtml, meta, routePath), 'utf8');
      }

      const notFoundPath = path.join(distDir, '404.html');
      fs.writeFileSync(
        notFoundPath,
        buildRouteHtml(templateHtml, NOT_FOUND_METADATA, '/404'),
        'utf8'
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), muktivaStaticRouteHtmlPlugin()],
  envPrefix: 'VITE_',
  build: {
    sourcemap: false,
    minify: 'oxc',
    cssMinify: 'lightningcss',
    reportCompressedSize: true,
  },
});
