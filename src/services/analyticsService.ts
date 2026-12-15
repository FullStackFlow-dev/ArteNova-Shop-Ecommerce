import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  AnalyticsEventType,
  Product,
  SeoGeoConfig,
  TrafficSource,
  VisitorDevice,
} from '../types';
import {
  appendLocalAnalyticsEvent,
  upsertLocalActiveSession,
} from './localAdminStore';

const SESSION_STORAGE_KEY = 'artenova_session_id_v1';

function cleanId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
}

export function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,128}$/.test(existing)) {
      return existing;
    }
    const generated = cleanId(
      `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    );
    sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return cleanId(`sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
  }
}

export function detectVisitorContext(): {
  device: VisitorDevice;
  source: TrafficSource;
  city: string;
  country: string;
} {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';

  let device: VisitorDevice = 'Desktop';
  if (/ipad|tablet/.test(ua) || (width >= 640 && width < 1024 && /mobi|android/.test(ua))) {
    device = 'Tablette';
  } else if (width < 768 || /iphone|android.*mobile|mobi/.test(ua)) {
    device = 'Mobile';
  }

  let source: TrafficSource = 'Direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = (params.get('utm_source') || params.get('ref') || '').toLowerCase();
    const ref = (document.referrer || '').toLowerCase();
    const combined = `${utm} ${ref}`;

    if (/chatgpt|openai|perplexity|claude|gemini|bing\.com\/chat|copilot/.test(combined)) {
      source = 'IA / GEO';
    } else if (/instagram|ig\.me/.test(combined)) {
      source = 'Instagram';
    } else if (/whatsapp|wa\.me/.test(combined)) {
      source = 'WhatsApp';
    } else if (/google\.|bing\.|duckduckgo|yahoo\./.test(combined)) {
      source = 'Google SEO';
    } else if (combined.trim().length > 0 && !combined.includes(window.location.hostname)) {
      source = 'Autre';
    }
  } catch {
    source = 'Direct';
  }

  let city = 'Dakar';
  let country = 'SN';
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Dakar')) {
      city = 'Dakar';
      country = 'SN';
    } else if (tz.includes('Abidjan')) {
      city = 'Abidjan';
      country = 'CI';
    } else if (tz.includes('Paris')) {
      city = 'Paris';
      country = 'FR';
    } else if (tz.includes('Casablanca')) {
      city = 'Casablanca';
      country = 'MA';
    } else if (tz.includes('New_York') || tz.includes('America')) {
      city = 'New York';
      country = 'US';
    } else if (tz.includes('London')) {
      city = 'Londres';
      country = 'GB';
    } else if (tz.includes('/')) {
      const part = tz.split('/').pop()?.replace(/_/g, ' ') || 'Dakar';
      city = part.slice(0, 60);
      country = tz.startsWith('Africa') ? 'SN' : 'INTL';
    }
  } catch {
    city = 'Dakar';
    country = 'SN';
  }

  return { device, source, city, country };
}

export async function trackAnalyticsEvent(params: {
  type: AnalyticsEventType;
  page?: string;
  productId?: string;
  productName?: string;
  category?: string;
  amount?: number;
  searchQuery?: string;
}): Promise<void> {
  try {
    const sessionId = getOrCreateSessionId();
    const ctx = detectVisitorContext();
    const eventId = cleanId(
      `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
    );
    const currentPage = (params.page || 'Accueil Boutique').slice(0, 160);
    const nowIso = new Date().toISOString();

    appendLocalAnalyticsEvent({
      id: eventId,
      sessionId,
      type: params.type,
      page: currentPage,
      ...(params.productId ? { productId: params.productId.slice(0, 128) } : {}),
      ...(params.productName ? { productName: params.productName.slice(0, 160) } : {}),
      ...(params.category ? { category: params.category.slice(0, 64) } : {}),
      ...(typeof params.amount === 'number' && params.amount >= 0
        ? { amount: Math.round(params.amount) }
        : {}),
      ...(params.searchQuery && params.searchQuery.trim()
        ? { searchQuery: params.searchQuery.trim().slice(0, 120) }
        : {}),
      source: ctx.source,
      device: ctx.device,
      city: ctx.city.slice(0, 80),
      country: ctx.country.slice(0, 16),
      createdAt: nowIso,
    });

    upsertLocalActiveSession({
      sessionId,
      currentPage,
      ...(params.productName ? { lastProduct: params.productName.slice(0, 160) } : {}),
      source: ctx.source,
      device: ctx.device,
      city: ctx.city.slice(0, 80),
      country: ctx.country.slice(0, 16),
      lastSeenAt: nowIso,
    });

    const eventPayload: Record<string, unknown> = {
      id: eventId,
      sessionId,
      type: params.type,
      page: currentPage,
      source: ctx.source,
      device: ctx.device,
      city: ctx.city.slice(0, 80),
      country: ctx.country.slice(0, 16),
      createdAt: serverTimestamp(),
    };

    if (params.productId) eventPayload.productId = params.productId.slice(0, 128);
    if (params.productName) eventPayload.productName = params.productName.slice(0, 160);
    if (params.category) eventPayload.category = params.category.slice(0, 64);
    if (typeof params.amount === 'number' && params.amount >= 0) {
      eventPayload.amount = Math.round(params.amount);
    }
    if (params.searchQuery && params.searchQuery.trim()) {
      eventPayload.searchQuery = params.searchQuery.trim().slice(0, 120);
    }

    const sessionPayload: Record<string, unknown> = {
      sessionId,
      currentPage,
      source: ctx.source,
      device: ctx.device,
      city: ctx.city.slice(0, 80),
      country: ctx.country.slice(0, 16),
      lastSeenAt: serverTimestamp(),
    };
    if (params.productName) {
      sessionPayload.lastProduct = params.productName.slice(0, 160);
    }

    await Promise.all([
      setDoc(doc(db, 'analyticsEvents', eventId), eventPayload),
      setDoc(doc(db, 'activeSessions', sessionId), sessionPayload),
    ]);
  } catch {
    // Non-blocking analytics: never break storefront UX
  }
}

function upsertMetaTag(
  attr: 'name' | 'property',
  key: string,
  content: string
): void {
  if (!content || typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applySeoGeoToDocument(config: SeoGeoConfig, products: Product[]): void {
  if (typeof document === 'undefined') return;

  if (config.siteTitle) {
    document.title = config.siteTitle;
    upsertMetaTag('property', 'og:title', config.siteTitle);
    upsertMetaTag('name', 'twitter:title', config.siteTitle);
  }

  if (config.metaDescription) {
    upsertMetaTag('name', 'description', config.metaDescription);
    upsertMetaTag('property', 'og:description', config.metaDescription);
    upsertMetaTag('name', 'twitter:description', config.metaDescription);
  }

  if (config.keywords) {
    upsertMetaTag('name', 'keywords', config.keywords);
  }

  if (config.ogImage) {
    upsertMetaTag('property', 'og:image', config.ogImage);
    upsertMetaTag('name', 'twitter:image', config.ogImage);
  }

  if (config.canonicalUrl) {
    let canonicalEl = document.querySelector('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', config.canonicalUrl);
    upsertMetaTag('property', 'og:url', config.canonicalUrl);
  }

  // Build rich Schema.org JSON-LD graph for SEO & GEO (Generative Engine Optimization)
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Store',
      '@id': `${config.canonicalUrl || 'https://artenovashop.sn'}/#store`,
      name: 'ArtéNova Shop',
      description: config.geoBrandSummary || config.metaDescription,
      url: config.canonicalUrl || 'https://artenovashop.sn',
      image: config.ogImage,
      telephone: '+221 77 845 32 10',
      email: 'contact@artenovashop.sn',
      priceRange: 'FCFA',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Dakar',
        addressCountry: 'SN',
      },
      areaServed: config.geoZones
        .filter((z) => z.active)
        .map((z) => ({
          '@type': 'Place',
          name: `${z.name} (${z.region})`,
        })),
    },
  ];

  if (config.geoFaq && config.geoFaq.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: config.geoFaq
        .filter((f) => f.question.trim() && f.answer.trim())
        .map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
    });
  }

  const featuredProducts = products.filter((p) => p.status !== 'deleted').slice(0, 8);
  if (featuredProducts.length > 0) {
    graph.push({
      '@type': 'ItemList',
      name: 'Catalogue ArtéNova Shop',
      itemListElement: featuredProducts.map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          name: p.name,
          description: p.description,
          image: p.image,
          category: p.category,
          sku: p.sku || p.id,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'XOF',
            price: p.price,
            availability:
              typeof p.stock === 'number' && p.stock <= 0
                ? 'https://schema.org/OutOfStock'
                : 'https://schema.org/InStock',
          },
        },
      })),
    });
  }

  let scriptEl = document.getElementById('artenova-jsonld');
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = 'artenova-jsonld';
    scriptEl.setAttribute('type', 'application/ld+json');
    document.head.appendChild(scriptEl);
  }
  scriptEl.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}
