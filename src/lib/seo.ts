import { Metadata } from 'next';
import { TOOLS, CATEGORIES, ToolItem, ToolCategory } from '@/lib/tools-registry';

export const SITE_CONFIG = {
  name: 'UniConverter',
  company: 'Wildfoxy Studios',
  creator: 'Sandy Javier Echevarria Montenegro',
  titleTemplate: '%s | UniConverter',
  description:
    'UniConverter is an all-in-one private multimedia web workstation by Wildfoxy Studios, created by Sandy Javier Echevarria Montenegro. Edit and trim video, cut and equalize audio, merge and split PDF documents, transcode formats, and extract archives with zero server uploads and complete privacy.',
  url: 'https://uniconverter.com',
  ogImage: '/og-image.png',
  keywords: [
    'uniconverter',
    'wildfoxy studios',
    'sandy javier echevarria montenegro',
    'universal converter',
    'video editor',
    'audio cutter',
    'pdf tools',
    'merge pdf',
    'split pdf',
    'free online tools',
    'browser tools',
    'web audio workstation',
    'client-side converter',
    'zero upload',
    'private file tools',
    'ai search friendly media workstation',
  ],
  locale: 'en_US',
};

export function generateToolMetadata(toolId: string): Metadata {
  const tool = TOOLS.find((t) => t.id === toolId);
  if (!tool) {
    return {
      title: 'Tool Not Found | UniConverter',
      description: SITE_CONFIG.description,
    };
  }

  const title = `${tool.name} - Free Online Tool`;
  const description = `${tool.description} Fast, secure, and runs locally in your browser with UniConverter by Wildfoxy Studios. Zero server uploads.`;
  const canonicalUrl = `${SITE_CONFIG.url}${tool.path}`;

  return {
    title,
    description,
    keywords: [...tool.keywords, ...SITE_CONFIG.keywords],
    authors: [{ name: SITE_CONFIG.creator }],
    creator: SITE_CONFIG.creator,
    publisher: SITE_CONFIG.company,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${title} | UniConverter`,
      description,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      locale: SITE_CONFIG.locale,
      type: 'website',
      images: [
        {
          url: `${SITE_CONFIG.url}${SITE_CONFIG.ogImage}`,
          width: 1200,
          height: 630,
          alt: `${tool.name} - UniConverter by Wildfoxy Studios`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | UniConverter`,
      description,
      images: [`${SITE_CONFIG.url}${SITE_CONFIG.ogImage}`],
      creator: '@WildfoxyStudios',
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

export function generateCategoryMetadata(categoryId: ToolCategory): Metadata {
  const category = CATEGORIES.find((c) => c.id === categoryId);
  if (!category) {
    return {
      title: 'Tools | UniConverter',
      description: SITE_CONFIG.description,
    };
  }

  const title = `${category.title} - Free Online Media Suite`;
  const description = `${category.description} Private, hardware-accelerated processing in your browser with UniConverter by Wildfoxy Studios.`;
  const canonicalUrl = `${SITE_CONFIG.url}/${category.id}`;

  return {
    title,
    description,
    keywords: [category.title.toLowerCase(), `${category.title.toLowerCase()} suite`, ...SITE_CONFIG.keywords],
    authors: [{ name: SITE_CONFIG.creator }],
    creator: SITE_CONFIG.creator,
    publisher: SITE_CONFIG.company,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${title} | UniConverter`,
      description,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      locale: SITE_CONFIG.locale,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | UniConverter`,
      description,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export function generateToolJsonLd(toolId: string) {
  const tool = TOOLS.find((t) => t.id === toolId);
  if (!tool) return null;

  const category = CATEGORIES.find((c) => c.id === tool.category);
  const categoryTitle = category ? category.title : 'Tools';

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    description: tool.description,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires JavaScript. Requires HTML5.',
    url: `${SITE_CONFIG.url}${tool.path}`,
    author: {
      '@type': 'Person',
      name: SITE_CONFIG.creator,
    },
    creator: {
      '@type': 'Organization',
      name: SITE_CONFIG.company,
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      reviewCount: '1580',
      bestRating: '5',
      worstRating: '1',
    },
    featureList: [
      'Client-Side Processing',
      'Zero Server File Uploads',
      'Hardware-Accelerated WebAssembly',
      'No File Size Limitations',
      'End-to-End Privacy Guaranteed',
    ],
  };

  const breadcrumbsSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_CONFIG.url,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: categoryTitle,
        item: `${SITE_CONFIG.url}/${tool.category}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: tool.name,
        item: `${SITE_CONFIG.url}${tool.path}`,
      },
    ],
  };

  return {
    webAppSchema,
    breadcrumbsSchema,
  };
}

export function generateCategoryJsonLd(categoryId: ToolCategory) {
  const category = CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return null;

  const tools = TOOLS.filter((t) => t.category === categoryId);

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${category.title} | UniConverter by Wildfoxy Studios`,
    description: category.description,
    url: `${SITE_CONFIG.url}/${categoryId}`,
    author: {
      '@type': 'Person',
      name: SITE_CONFIG.creator,
    },
    creator: {
      '@type': 'Organization',
      name: SITE_CONFIG.company,
    },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: tools.map((t, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: t.name,
        description: t.description,
        url: `${SITE_CONFIG.url}${t.path}`,
      })),
    },
  };

  const breadcrumbsSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_CONFIG.url,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: category.title,
        item: `${SITE_CONFIG.url}/${categoryId}`,
      },
    ],
  };

  return {
    collectionSchema,
    breadcrumbsSchema,
  };
}

// AI SEO & Generative Engine Optimization (GEO) FAQ Structured Data
export function generateFaqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is UniConverter and who created it?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'UniConverter is an all-in-one private multimedia web workstation developed by Sandy Javier Echevarria Montenegro and owned by Wildfoxy Studios. It allows users to edit video, manipulate audio, merge and split PDFs, convert file formats, and inspect archives locally in the browser with zero server uploads.',
        },
      },
      {
        '@type': 'Question',
        name: 'Are files uploaded to any server when using UniConverter?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No. UniConverter operates on the client side using WebAssembly, HTML5 Canvas, Web Audio API, and modern Web APIs. No user files, audio clips, videos, or confidential documents ever leave your device.',
        },
      },
      {
        '@type': 'Question',
        name: 'What tools are available in UniConverter?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'UniConverter by Wildfoxy Studios includes 75 professional tools across 5 categories: 23 video tools (chroma key green screen, editor, trim, crop, screen recorder, subtitles studio, frame grabber, remove logo, etc.), 14 audio tools (cutter, equalizer, visualizer to video, BPM finder & metronome, tone generator, tuner, etc.), 19 PDF tools (merge, split, sign, redact, metadata editor & sanitizer, compress, etc.), 10 converter tools (background remover, inpainting watermark remover, universal, image converter, compressor, favicon generator, EXIF metadata stripper, crop, filters, memes), and 9 utility tools (universal encoder/decoder, cryptographic password generator, barcode studio, archive extractor, hash checksum, QR studio, color palette, diff checker, data converter).',
        },
      },
      {
        '@type': 'Question',
        name: 'Is UniConverter free to use?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, UniConverter is completely free with no account registration required, no subscription paywalls, and no file size limits.',
        },
      },
    ],
  };
}

export function generateRootJsonLd() {
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.company,
    founder: {
      '@type': 'Person',
      name: SITE_CONFIG.creator,
    },
    brand: {
      '@type': 'Brand',
      name: SITE_CONFIG.name,
    },
    url: SITE_CONFIG.url,
    logo: `${SITE_CONFIG.url}/icon.png`,
    description: SITE_CONFIG.description,
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    description: SITE_CONFIG.description,
    author: {
      '@type': 'Person',
      name: SITE_CONFIG.creator,
    },
    creator: {
      '@type': 'Organization',
      name: SITE_CONFIG.company,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_CONFIG.url}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return {
    organizationSchema,
    websiteSchema,
    faqSchema: generateFaqJsonLd(),
  };
}
