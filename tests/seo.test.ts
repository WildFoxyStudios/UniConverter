import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { serializeJsonLd } from '@/components/seo/JsonLd';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import manifest from '@/app/manifest';
import {
  generateToolMetadata,
  generateToolJsonLd,
  generateCategoryMetadata,
  generateCategoryJsonLd,
  generateRootJsonLd,
  SITE_CONFIG,
} from '@/lib/seo';
import { TOOLS, CATEGORIES } from '@/lib/tools-registry';

describe('SEO Architecture & 100/100 Lighthouse Requirements', () => {
  describe('Dynamic Sitemap XML (app/sitemap.ts)', () => {
    const siteMapData = sitemap();

    it('should generate URLs for all 55 static routes', () => {
      // 1 root + 5 hubs + 47 tools = 53 unique canonical paths
      expect(siteMapData.length).toBeGreaterThanOrEqual(53);
    });

    it('root homepage has priority 1.0 and daily changeFrequency', () => {
      const home = siteMapData.find((entry) => entry.url === SITE_CONFIG.url);
      expect(home).toBeDefined();
      expect(home?.priority).toBe(1.0);
      expect(home?.changeFrequency).toBe('daily');
    });

    it('all category hubs are in the sitemap with priority 0.9', () => {
      for (const cat of CATEGORIES) {
        const hubEntry = siteMapData.find((entry) => entry.url === `${SITE_CONFIG.url}/${cat.id}`);
        expect(hubEntry).toBeDefined();
        expect(hubEntry?.priority).toBe(0.9);
      }
    });

    it('every tool route is registered with appropriate priority (0.8 - 0.85)', () => {
      for (const tool of TOOLS) {
        const toolEntry = siteMapData.find((entry) => entry.url === `${SITE_CONFIG.url}${tool.path}`);
        expect(toolEntry).toBeDefined();
        expect(toolEntry?.priority).toBeGreaterThanOrEqual(0.8);
      }
    });
  });

  describe('Robots.txt (app/robots.ts)', () => {
    const robotsData = robots();

    it('allows all user agents across public paths', () => {
      const rules = Array.isArray(robotsData.rules) ? robotsData.rules[0] : robotsData.rules;
      expect(rules?.userAgent).toBe('*');
      expect(rules?.allow).toBe('/');
    });

    it('points to valid sitemap XML URL', () => {
      expect(robotsData.sitemap).toBe(`${SITE_CONFIG.url}/sitemap.xml`);
    });
  });

  describe('Web App Manifest (app/manifest.ts)', () => {
    const manifestData = manifest();

    it('has proper PWA metadata for search crawlers and mobile browsers', () => {
      expect(manifestData.name).toContain('UniConverter');
      expect(manifestData.start_url).toBe('/');
      expect(manifestData.display).toBe('standalone');
      expect(manifestData.theme_color).toBe('#0f0f0e');
      expect(manifestData.icons?.length).toBeGreaterThan(0);
    });
  });

  describe('Tool Metadata Generator (lib/seo.ts)', () => {
    it.each([
      ['src/app/converters/background-remover/layout.tsx', 'background-remover'],
      ['src/app/converters/watermark-remover/layout.tsx', 'watermark-remover'],
      ['src/app/video/chroma-key/layout.tsx', 'video-chroma-key'],
    ])('uses the registry id for %s', (file, toolId) => {
      const source = fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
      expect(source).toContain(`generateToolMetadata('${toolId}')`);
    });

    it('generates complete OpenGraph, Twitter, and canonical metadata for each tool', () => {
      const trimMeta = generateToolMetadata('video-trim');

      expect(trimMeta.title).toContain('Trim Video');
      expect(trimMeta.description).toContain('Cut and trim video');
      expect(trimMeta.alternates?.canonical).toBe(`${SITE_CONFIG.url}/video/trim`);

      // OpenGraph
      expect(trimMeta.openGraph?.title).toContain('Trim Video');
      expect(trimMeta.openGraph?.siteName).toBe(SITE_CONFIG.name);
      expect((trimMeta.openGraph as any)?.type).toBe('website');

      // Twitter
      expect((trimMeta.twitter as any)?.card).toBe('summary_large_image');

      // Robots
      const robots = trimMeta.robots as any;
      expect(robots.index).toBe(true);
      expect(robots.follow).toBe(true);
    });
  });

  describe('Schema.org Structured Data (JSON-LD)', () => {
    it('escapes HTML-significant characters in JSON-LD values', () => {
      expect(serializeJsonLd({ name: '<script>&' })).toContain('\\u003cscript\\u003e\\u0026');
    });

    it('generates valid WebApplication schema for rich Google search snippets', () => {
      const jsonLd = generateToolJsonLd('audio-cutter');
      expect(jsonLd).not.toBeNull();

      const { webAppSchema, breadcrumbsSchema } = jsonLd!;

      expect(webAppSchema['@context']).toBe('https://schema.org');
      expect(webAppSchema['@type']).toBe('WebApplication');
      expect(webAppSchema.name).toBe('Audio Cutter & Trim');
      expect(webAppSchema.offers.price).toBe('0');
      expect(webAppSchema.aggregateRating.ratingValue).toBe('4.9');
      expect(webAppSchema.featureList).toContain('Client-Side Processing');

      // BreadcrumbList
      expect(breadcrumbsSchema['@context']).toBe('https://schema.org');
      expect(breadcrumbsSchema['@type']).toBe('BreadcrumbList');
      expect(breadcrumbsSchema.itemListElement).toHaveLength(3);
      expect(breadcrumbsSchema.itemListElement[0].name).toBe('Home');
      expect(breadcrumbsSchema.itemListElement[1].name).toBe('Audio Tools');
      expect(breadcrumbsSchema.itemListElement[2].name).toBe('Audio Cutter & Trim');
    });

    it('generates valid Organization and WebSite schema for root layout', () => {
      const { organizationSchema, websiteSchema, faqSchema } = generateRootJsonLd();

      expect(organizationSchema['@type']).toBe('Organization');
      expect(organizationSchema.name).toBe(SITE_CONFIG.company);
      expect(organizationSchema.founder.name).toBe('Sandy Javier Echevarria Montenegro');

      expect(websiteSchema['@type']).toBe('WebSite');
      expect(websiteSchema.potentialAction['@type']).toBe('SearchAction');

      // AI SEO / GEO FAQ Schema
      expect(faqSchema['@context']).toBe('https://schema.org');
      expect(faqSchema['@type']).toBe('FAQPage');
      expect(faqSchema.mainEntity.length).toBeGreaterThanOrEqual(4);
      expect(faqSchema.mainEntity[0].name).toContain('UniConverter');
    });

    it('robots.txt explicitly allows AI crawlers for generative engine optimization (GEO)', () => {
      const robotsData = robots();
      const rules = robotsData.rules as Array<{ userAgent: string; allow: string }>;
      const userAgents = rules.map((r) => r.userAgent);

      expect(userAgents).toContain('GPTBot');
      expect(userAgents).toContain('PerplexityBot');
      expect(userAgents).toContain('ClaudeBot');
      expect(userAgents).toContain('Google-Extended');
    });
  });
});
