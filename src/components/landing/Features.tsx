import {
	ArrowUpRight,
	BarChart3,
	Layers,
	MessageSquare,
	Sparkles,
	Terminal,
} from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { SEO_PAGES, type SeoPageIconName } from '@/data/seo-pages';
import { cn } from '@/lib/utils';

const FEATURE_ICON_MAP: Record<
	SeoPageIconName,
	React.ComponentType<{ className?: string }>
> = {
	messages: MessageSquare,
	terminal: Terminal,
	sparkles: Sparkles,
	'bar-chart': BarChart3,
};

export function Features() {
	return (
		<main className="mx-auto w-full max-w-6xl space-y-10 px-4 py-10 sm:space-y-12 sm:px-6 sm:py-14">
			<section
				id="features"
				aria-labelledby="features-heading"
				className="scroll-mt-24"
			>
				<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<div className="max-w-2xl">
						<p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
							<Layers className="h-3.5 w-3.5" />
							<span>Features</span>
						</p>
						<h2
							id="features-heading"
							className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-4xl"
						>
							Explore Lumina AI features
						</h2>
						<p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
							Dive into dedicated guides for each feature in Lumina AI.
						</p>
					</div>
				</div>

				<div className="mt-8 grid gap-5 sm:grid-cols-2">
					{SEO_PAGES.map((page, index) => {
						const IconComponent =
							(page.icon && FEATURE_ICON_MAP[page.icon]) || Sparkles;

						return (
							<Link
								key={page.slug}
								href={`/features/${page.slug}`}
								className={cn(
									'group relative flex flex-col justify-between rounded-2xl border border-border/80 bg-card/80 p-6 transition-all duration-200',
									'hover:-translate-y-0.5 hover:border-blue-500/50 hover:bg-card hover:shadow-lg hover:shadow-blue-600/5 dark:hover:shadow-indigo-950/30',
								)}
							>
								<div>
									<div className="mb-4 flex items-center justify-between gap-3">
										<span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
											<IconComponent className="h-4 w-4" />
										</span>
										<span className="text-xs font-medium text-muted-foreground">
											0{index + 1}
										</span>
									</div>

									<h3 className="text-lg font-semibold tracking-tight text-foreground transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400">
										{page.title}
									</h3>
									<p className="mt-2.5 text-sm leading-6 text-muted-foreground">
										{page.description}
									</p>
								</div>

								<div className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
									<span>Read feature guide</span>
									<ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
								</div>
							</Link>
						);
					})}
				</div>
			</section>
		</main>
	);
}

export default Features;
