import { MetadataRoute } from 'next';
import { TOOLS, CATEGORIES } from '@/lib/tools-registry';
import { SITE_CONFIG } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const currentDate = new Date();

  // Root Homepage
  const rootRoute: MetadataRoute.Sitemap[0] = {
    url: SITE_CONFIG.url,
    lastModified: currentDate,
    changeFrequency: 'daily',
    priority: 1.0,
  };

  // Category Hubs
  const hubRoutes: MetadataRoute.Sitemap = CATEGORIES.map((cat) => ({
    url: `${SITE_CONFIG.url}/${cat.id}`,
    lastModified: currentDate,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  // All 62 Tool Routes
  const toolRoutes: MetadataRoute.Sitemap = TOOLS.map((tool) => ({
    url: `${SITE_CONFIG.url}${tool.path}`,
    lastModified: currentDate,
    changeFrequency: 'weekly',
    priority: tool.badge === 'Popular' || tool.badge === 'Pro' ? 0.85 : 0.8,
  }));

  return [rootRoute, ...hubRoutes, ...toolRoutes];
}
