import type { Metadata } from 'next';
import { LegalPageLayout, type LegalSection } from '@/components/legal/Layout';

export const metadata: Metadata = {
	title: 'Cookie Policy | Lumina AI',
	description:
		'Understand how Lumina AI uses essential cookies and local browser storage for authentication, theme preferences, and PWA performance.',
	alternates: {
		canonical: '/cookies',
	},
};

const COOKIE_SECTIONS: LegalSection[] = [
	{
		id: 'what-are-cookies',
		title: 'What Are Cookies & Local Storage?',
		content: [
			'Cookies and browser local storage are small data records saved on your device when you visit a web application. Lumina AI uses them to keep you signed in, remember your light or dark theme selection, and support offline-ready Progressive Web App (PWA) caching.',
		],
	},
	{
		id: 'types-we-use',
		title: 'Categories We Use',
		content: [
			'Lumina AI focuses on strictly necessary and functional storage required for the workspace to operate smoothly.',
		],
		bullets: [
			'Essential Authentication Cookies: Maintain active login sessions and protect against cross-site request forgery (CSRF).',
			'Preference Storage: Remember your selected UI theme (light or dark mode) and workspace layout settings.',
			'PWA & Runtime Cache: Cache static assets and Pyodide runtime files locally so subsequent loads remain fast.',
		],
	},
	{
		id: 'managing-cookies',
		title: 'Managing Browser Storage & Cookies',
		content: [
			'You can clear or block cookies and site data at any time through your browser settings. Note that disabling essential session cookies will prevent you from staying signed in to your Lumina AI account.',
		],
	},
];

export default function CookiePolicyPage() {
	return (
		<LegalPageLayout
			badge="Legal & Cookies"
			title="Cookie Policy"
			summary="Details on the essential session cookies and browser storage Lumina AI relies on for authentication, theme persistence, and PWA speed."
			lastUpdated="December 2026"
			sections={COOKIE_SECTIONS}
		/>
	);
}
