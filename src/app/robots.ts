import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
	return {
		rules: {
			userAgent: '*',
			allow: ['/', '/features/'],
			disallow: [
				'/api/',
				'/dashboard',
				'/home',
				'/sign-in',
				'/sign-up',
				'/forgot-password',
				'/reset-password',
				'/oauth/',
			],
		},
		sitemap: absoluteUrl('/sitemap.xml'),
	};
}
