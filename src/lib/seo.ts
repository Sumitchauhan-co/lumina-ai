import { cache } from 'react';
import { SEO_PAGES } from '@/data/seo-pages';

function getSiteUrl(): URL {
	try {
		return new URL(process.env.NEXT_PUBLIC_URL || 'http://localhost:3000');
	} catch {
		return new URL('http://localhost:3000');
	}
}

export const siteUrl = getSiteUrl();

export function absoluteUrl(path: string): string {
	return new URL(path, siteUrl).toString();
}

export const LANDING_PAGE_LAST_MODIFIED = new Date('2026-12-01T00:00:00.000Z');

export const getSeoPage = cache(async (slug: string) => {
	return SEO_PAGES.find((page) => page.slug === slug) ?? null;
});
