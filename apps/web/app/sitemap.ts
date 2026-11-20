import { MetadataRoute } from 'next';
import { READY_TOOLS } from '@banao/tool-registry';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://banaobuzz.com').replace(/\/$/, '');
  const now = new Date();

  const coreRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0
    },
    {
      url: `${baseUrl}/dashboard`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8
    },
    {
      url: `${baseUrl}/offline`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4
    },
    {
      url: `${baseUrl}/legal/privacy`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3
    },
    {
      url: `${baseUrl}/legal/terms`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3
    },
    {
      url: `${baseUrl}/legal/data-guarantee`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5
    },
    {
      url: `${baseUrl}/legal/cookies`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3
    },
    {
      url: `${baseUrl}/legal/acceptable-use`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3
    },
    {
      url: `${baseUrl}/legal/open-source`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4
    }
  ];

  const toolRoutes: MetadataRoute.Sitemap = READY_TOOLS.map((tool) => ({
    url: `${baseUrl}/tool/${tool.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.9
  }));

  return [...coreRoutes, ...toolRoutes];
}
