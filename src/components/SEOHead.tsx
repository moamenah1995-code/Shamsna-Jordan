import React, { useEffect } from 'react';
import {
  normalizeSitePath,
  resolveClientCanonicalOrigin,
} from '../data/siteSeoConfig';

export interface SEOHeadFaqItem {
  question: string;
  answer: string;
}

export interface SEOHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  keywords?: string;
  ogType?: 'website' | 'article';
  faqs?: SEOHeadFaqItem[];
  noIndex?: boolean;
  serviceContext?: {
    name: string;
    description: string;
    areaServed: string | string[];
  };
}

const DEFAULT_KEYWORDS =
  'حاسبة الطاقة الشمسية في الأردن, تكلفة تركيب الطاقة الشمسية للمنازل والمصانع في الأردن, نظام صافي الفوترة الأردن, أسعار ألواح الطاقة الشمسية والبطاريات في الأردن, شمسنا الأردن, JEPCO, IDECO, EDCO';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertJsonLd(scriptId: string, data: Record<string, unknown>) {
  let scriptTag = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!scriptTag) {
    scriptTag = document.createElement('script');
    scriptTag.id = scriptId;
    scriptTag.type = 'application/ld+json';
    document.head.appendChild(scriptTag);
  }
  scriptTag.text = JSON.stringify(data);
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  canonicalPath,
  keywords = DEFAULT_KEYWORDS,
  ogType = 'website',
  faqs,
  noIndex = false,
  serviceContext,
}) => {
  useEffect(() => {
    document.title = title;

    const origin = resolveClientCanonicalOrigin();
    const normalizedPath = normalizeSitePath(
      canonicalPath || window.location.pathname || '/'
    );
    const canonicalHref = `${origin}${normalizedPath}`;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', keywords);
    upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:locale', 'ar_JO');
    upsertMeta('property', 'og:site_name', 'شمسنا الأردن');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalHref);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    let canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.rel = 'canonical';
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.href = canonicalHref;

    if (faqs && faqs.length > 0) {
      upsertJsonLd('faq-json-ld', {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    if (serviceContext) {
      upsertJsonLd('service-json-ld', {
        '@context': 'https://schema.org',
        '@type': 'ProfessionalService',
        name: serviceContext.name,
        description: serviceContext.description,
        url: canonicalHref,
        inLanguage: 'ar',
        areaServed: serviceContext.areaServed,
        priceRange: 'JOD',
        serviceType: [
          'تصميم ودراسة جدوى أنظمة الطاقة الشمسية',
          'تقييم أسطح المنازل والمصانع بالخرائط والأقمار الصناعية',
          'أنظمة الطاقة الشمسية المتصلة بالشبكة والهجينة والمستقلة',
        ],
      });
    }
  }, [title, description, canonicalPath, keywords, ogType, faqs, noIndex, serviceContext]);

  return null;
};

export default SEOHead;
