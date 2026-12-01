import { ArrowLeft, Calendar, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

export interface LegalSection {
	id: string;
	title: string;
	content: string[];
	bullets?: string[];
}

interface LegalPageLayoutProps {
	badge: string;
	title: string;
	summary: string;
	lastUpdated: string;
	sections: LegalSection[];
}

export function LegalPageLayout({
	badge,
	title,
	summary,
	lastUpdated,
	sections,
}: LegalPageLayoutProps) {
	return (
		<div className="relative min-h-screen w-full overflow-hidden bg-background text-foreground">
			{/* Ambient Blue-Indigo Top Accent */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute -top-28 left-1/2 z-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl dark:bg-indigo-500/15"
			/>

			<main className="relative z-10 mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
				{/* Top Breadcrumb & Back Link */}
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
						<span
							aria-current="page"
							className="font-medium text-foreground"
						>
							{title}
						</span>
					</nav>

					<Link
						href="/"
						className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
					>
						<ArrowLeft className="h-3.5 w-3.5" />
						<span>Back to home</span>
					</Link>
				</div>

				{/* Header */}
				<header className="max-w-3xl border-b border-border/70 pb-8">
					<div className="flex flex-wrap items-center gap-3">
						<span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 dark:border-blue-400/25 dark:bg-blue-500/15 dark:text-blue-300">
							<ShieldCheck className="h-3.5 w-3.5" />
							<span>{badge}</span>
						</span>

						<span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
							<Calendar className="h-3.5 w-3.5" />
							<time>Last updated: {lastUpdated}</time>
						</span>
					</div>

					<h1 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
						{title}
					</h1>

					<p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
						{summary}
					</p>
				</header>

				{/* Content Grid with Quick Table of Contents */}
				<div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
					{/* Sticky Sidebar Index */}
					<aside
						aria-label="On this page"
						className="rounded-2xl border border-border/80 bg-card/70 p-5 backdrop-blur-xs lg:sticky lg:top-24 lg:col-span-4 dark:border-zinc-800/90 dark:bg-zinc-950/80"
					>
						<p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
							Contents
						</p>
						<ul className="mt-3.5 space-y-2.5">
							{sections.map((section, index) => (
								<li key={section.id}>
									<a
										href={`#${section.id}`}
										className="flex items-baseline gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-blue-600 sm:text-sm dark:hover:text-blue-400"
									>
										<span className="font-mono text-[11px] text-muted-foreground/70">
											0{index + 1}.
										</span>
										<span>{section.title}</span>
									</a>
								</li>
							))}
						</ul>

						{/* Cross-links between legal documents */}
						<div className="mt-6 border-t border-border/70 pt-4">
							<p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
								Related Policies
							</p>
							<div className="mt-2.5 flex flex-wrap gap-2">
								<Link
									href="/privacy"
									className="rounded-lg border border-border/80 bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground/90 transition-colors hover:border-blue-500/40 hover:text-blue-600 dark:bg-zinc-900/70 dark:hover:text-blue-400"
								>
									Privacy
								</Link>
								<Link
									href="/terms"
									className="rounded-lg border border-border/80 bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground/90 transition-colors hover:border-blue-500/40 hover:text-blue-600 dark:bg-zinc-900/70 dark:hover:text-blue-400"
								>
									Terms
								</Link>
								<Link
									href="/cookies"
									className="rounded-lg border border-border/80 bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground/90 transition-colors hover:border-blue-500/40 hover:text-blue-600 dark:bg-zinc-900/70 dark:hover:text-blue-400"
								>
									Cookies
								</Link>
							</div>
						</div>
					</aside>

					{/* Policy Sections */}
					<article className="space-y-6 lg:col-span-8">
						{sections.map((section, index) => (
							<section
								key={section.id}
								id={section.id}
								className="scroll-mt-24 rounded-2xl border border-border/80 bg-card/80 p-6 shadow-xs backdrop-blur-xs sm:p-7 dark:border-zinc-800/90 dark:bg-zinc-950/80"
							>
								<div className="flex items-center gap-2.5">
									<span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-blue-500/25 bg-blue-500/10 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
										{index + 1}
									</span>
									<h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
										{section.title}
									</h2>
								</div>

								<div className="mt-4 space-y-3 text-sm leading-7 text-muted-foreground sm:text-base">
									{section.content.map((paragraph) => (
										<p key={paragraph}>{paragraph}</p>
									))}
								</div>

								{section.bullets && section.bullets.length > 0 && (
									<ul className="mt-4 space-y-2 border-t border-border/60 pt-4 text-sm leading-6 text-foreground/90 dark:border-zinc-800/80">
										{section.bullets.map((bullet) => (
											<li
												key={bullet}
												className="flex items-start gap-2.5"
											>
												<span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400" />
												<span>{bullet}</span>
											</li>
										))}
									</ul>
								)}
							</section>
						))}
					</article>
				</div>
			</main>
		</div>
	);
}
