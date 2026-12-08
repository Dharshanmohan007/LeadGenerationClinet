import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getRouteMetadata } from '../../config/seoMetadata';

function upsertMetaTag(selector, attrName, attrValue, content) {
  if (typeof document === 'undefined' || !document.head) return;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function syncCanonicalTag(href) {
  if (typeof document === 'undefined' || !document.head) return;
  const existing = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    existing?.remove();
    return;
  }
  const link = existing || document.createElement('link');
  link.setAttribute('rel', 'canonical');
  link.setAttribute('href', href);
  if (!existing) {
    document.head.appendChild(link);
  }
}

/**
 * Synchronizes document title, meta description, robots directive, canonical link,
 * and Open Graph metadata cleanly on React Router route changes.
 */
export default function SeoHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = getRouteMetadata(pathname);
    document.title = meta.title;
    upsertMetaTag('meta[name="description"]', 'name', 'description', meta.description);
    upsertMetaTag('meta[name="robots"]', 'name', 'robots', meta.robots);
    upsertMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMetaTag(
      'meta[property="og:description"]',
      'property',
      'og:description',
      meta.description
    );

    if (meta.canonicalUrl) {
      syncCanonicalTag(meta.canonicalUrl);
      upsertMetaTag('meta[property="og:url"]', 'property', 'og:url', meta.canonicalUrl);
    } else {
      syncCanonicalTag(null);
    }
  }, [pathname]);

  return null;
}
