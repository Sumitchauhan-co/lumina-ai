import HeroSection from '@/components/landing/HeroSection';
import Navbar from '@/components/landing/Navbar';
import { SEO_PAGES } from '@/data/seo-pages';
import { absoluteUrl } from '@/lib/seo';
import Features from '@/components/landing/Features';
import Models from '@/components/landing/Models';
import Preview from '@/components/landing/WorkspacePreview';
import CTA from '@/components/landing/CTA';
import FAQs from '@/components/landing/FAQs';
import Footer from '../components/landing/Footer';

export default function LandingPage() {
	const jsonLd = {
		'@context': 'https://schema.org',
		'@type': 'WebApplication',
		name: 'Lumina AI',
		url: absoluteUrl('/'),
		applicationCategory: 'BusinessApplication',
		operatingSystem: 'Any',
		description:
			'An AI workspace for multi-model conversations, browser-based Python, prompt starters, and workspace usage insights.',
		featureList: SEO_PAGES.map((page) => page.title),
	};

	return (
		<div className="min-h-screen bg-background text-foreground">
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
				}}
			/>
			<Navbar />
			<HeroSection />
			<Features />
			<Models />
			<Preview />
			<CTA />
			<FAQs />
			<Footer />
		</div>
	);
}
