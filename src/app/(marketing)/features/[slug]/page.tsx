import {
	ArrowLeft,
	ArrowRight,
	ArrowUpRight,
	Calendar,
	CheckCircle2,
	Layers,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SEO_PAGES } from '@/data/seo-pages';
import { absoluteUrl, getSeoPage } from '@/lib/seo';

type FeaturePageProps = {
	params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
	return SEO_PAGES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
	params,
}: FeaturePageProps): Promise<Metadata> {
	const { slug } = await params;
	const page = await getSeoPage(slug);
	if (!page) notFound();

	const path = `/features/${page.slug}`;
	const image = `${path}/opengraph-image`;

	return {
		title: page.title,
		description: page.description,
		alternates: {
			canonical: path,
		},
		openGraph: {
			type: 'article',
			title: page.title,
			description: page.description,
			url: path,
			images: [
				{
					url: image,
					width: 1200,
					height: 630,
					alt: `${page.title} - Lumina AI`,
				},
			],
		},
		twitter: {
			card: 'summary_large_image',
			title: page.title,
			description: page.description,
			images: [image],
		},
	};
}

export default async function FeaturePage({ params }: FeaturePageProps) {
	const { slug } = await params;
	const page = await getSeoPage(slug);
	if (!page) notFound();

	const url = absoluteUrl(`/features/${page.slug}`);
	const relatedPages = SEO_PAGES.filter((item) => item.slug !== page.slug);

	const jsonLd = [
		{
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			name: page.title,
			description: page.description,
			url,
			isPartOf: {
				'@type': 'WebSite',
				name: 'Lumina AI',
				url: absoluteUrl('/'),
			},
		},
		{
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{
					'@type': 'ListItem',
					position: 1,
					name: 'Home',
					item: absoluteUrl('/'),
				},
				{
					'@type': 'ListItem',
					position: 2,
					name: page.title,
					item: url,
				},
			],
		},
	];

	return (
		<div className="relative min-h-screen w-full overflow-hidden bg-background text-foreground">
			{/* Ambient Blue-Indigo Top Accent */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute -top-28 left-1/2 z-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl dark:bg-indigo-500/15"
			/>

			<main className="relative z-10 mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{
						__html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
					}}
				/>

				{/* Breadcrumb & Back Link */}
				<div className="mb-10 flex flex-wrap items-center justify-between gap-4">
					<nav
						aria-label="Breadcrumb"
						className="flex items-center text-sm text-muted-foreground"
					>
						<Link
							href="/"
							className="transition-colors hover:text-foreground"
						>
							Home
						</Link>
						<span
							aria-hidden="true"
							className="mx-2.5 text-border"
						>
							/
						</span>
						<Link
							href="/#features"
							className="transition-colors hover:text-foreground"
						>
							Features
						</Link>
						<span
							aria-hidden="true"
							className="mx-2.5 text-border"
						>
							/
						</span>
						<span
							aria-current="page"
							className="font-medium text-foreground"
						>
							{page.title}
						</span>
					</nav>

					<Link
						href="/#features"
						className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
					>
						<ArrowLeft className="h-3.5 w-3.5" />
						<span>All features</span>
					</Link>
				</div>

				{/* Main Feature Article */}
				<article>
					<div className="flex flex-wrap items-center gap-3">
						<span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 dark:border-blue-400/25 dark:bg-blue-500/15 dark:text-blue-300">
							<Layers className="h-3.5 w-3.5" />
							<span>Lumina AI Feature Guide</span>
						</span>

						<span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
							<Calendar className="h-3.5 w-3.5" />
							<time dateTime={page.lastModified}>
								Updated {page.lastModified}
							</time>
						</span>
					</div>

					<h1 className="mt-5 max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
						{page.title}
					</h1>

					<p className="mt-4 max-w-3xl text-base font-medium leading-relaxed text-foreground/85 sm:text-xl">
						{page.summary}
					</p>

					<p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
						{page.description}
					</p>

					{/* Key Highlights Grid */}
					<div className="mt-10">
						<h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
							Key Highlights
						</h2>
						<ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
							{page.details.map((detail) => (
								<li
									key={detail}
									className="flex items-start gap-3 rounded-2xl border border-border/80 bg-card/90 p-5 shadow-xs backdrop-blur-xs"
								>
									<CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
									<span className="text-sm leading-6 text-foreground/90">
										{detail}
									</span>
								</li>
							))}
						</ul>
					</div>

					{/* Primary Action Bar */}
					<div className="mt-10 flex flex-col items-stretch gap-3 rounded-2xl border border-border/80 bg-card/60 p-6 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<p className="text-base font-semibold text-foreground">
								Ready to try {page.title}?
							</p>
							<p className="mt-0.5 text-sm text-muted-foreground">
								Jump straight into the workspace or create an account to save
								your sessions.
							</p>
						</div>

						<div className="flex flex-col gap-3 sm:flex-row sm:shrink-0">
							<Link
								href="/home"
								className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:from-blue-500 hover:to-indigo-500 dark:shadow-indigo-950/50"
							>
								<span>Open workspace</span>
								<ArrowUpRight className="h-4 w-4" />
							</Link>

							<Link
								href="/sign-up"
								className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-background/85 px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted/80 dark:bg-zinc-900/75 dark:hover:bg-zinc-800/80"
							>
								Create a free account
							</Link>
						</div>
					</div>
				</article>

				{/* Other Features Navigation */}
				<section
					aria-labelledby="more-features-heading"
					className="mt-16 border-t border-border/70 pt-12"
				>
					<h2
						id="more-features-heading"
						className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
					>
						More in Lumina AI
					</h2>
					<div className="mt-5 grid gap-4 sm:grid-cols-3">
						{relatedPages.map((item) => (
							<Link
								key={item.slug}
								href={`/features/${item.slug}`}
								className="group flex flex-col justify-between rounded-2xl border border-border/80 bg-card/70 p-5 transition-all hover:-translate-y-0.5 hover:border-blue-500/50 hover:bg-card"
							>
								<div>
									<h3 className="text-base font-semibold text-foreground transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400">
										{item.title}
									</h3>
									<p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
										{item.summary}
									</p>
								</div>
								<span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
									<span>Explore</span>
									<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
								</span>
							</Link>
						))}
					</div>
				</section>
			</main>
		</div>
	);
}
