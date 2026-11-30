import { MetadataRoute } from 'next';
import { ACTIVE_USER_CATEGORIES, READY_TOOLS } from '@banao/tool-registry';
import { absoluteUrl } from '../lib/site';

/**
 * Every page that should be found in search, once, on the one real address. Private screens (account, forms, polls,
 * trips, games, the offline page) are left out on purpose. No "last modified" dates are given: the honest date of a
 * page is when its words changed, which a build cannot know, and a date that is always "now" teaches Google to ignore it.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const core: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), changeFrequency: 'weekly', priority: 1.0 },
    { url: absoluteUrl('/studio'), changeFrequency: 'monthly', priority: 0.7 },
    { url: absoluteUrl('/discover'), changeFrequency: 'daily', priority: 0.6 },
    { url: absoluteUrl('/legal/data-guarantee'), changeFrequency: 'yearly', priority: 0.4 },
    { url: absoluteUrl('/legal/privacy'), changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/legal/terms'), changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/legal/cookies'), changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/legal/acceptable-use'), changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/legal/open-source'), changeFrequency: 'yearly', priority: 0.3 }
  ];

  const categories: MetadataRoute.Sitemap = ACTIVE_USER_CATEGORIES.map((c) => ({
    url: absoluteUrl(`/categories/${c.id}`),
    changeFrequency: 'monthly',
    priority: 0.8
  }));

  const tools: MetadataRoute.Sitemap = READY_TOOLS.map((tool) => ({
    url: absoluteUrl(`/tool/${tool.slug}`),
    changeFrequency: 'monthly',
    priority: 0.9
  }));

  return [...core, ...categories, ...tools];
}
