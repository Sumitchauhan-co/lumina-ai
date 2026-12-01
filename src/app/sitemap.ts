import type { MetadataRoute } from 'next';
import { SEO_PAGES } from '@/data/seo-pages';
import { absoluteUrl, LANDING_PAGE_LAST_MODIFIED } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{
			url: absoluteUrl('/'),
			lastModified: LANDING_PAGE_LAST_MODIFIED,
		},
		...SEO_PAGES.map((page) => ({
			url: absoluteUrl(`/features/${page.slug}`),
			lastModified: new Date(page.lastModified),
		})),
	];
}
