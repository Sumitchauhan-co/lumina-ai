import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { buttonVariants } from '@/components/ui/button';
import { ShineBorder } from '@/components/ui/shine-border';
import { cn } from '@/lib/utils';

export function CTA() {
	return (
		<section
			aria-labelledby="cta-heading"
			className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
		>
			<div className="flex flex-col items-center px-4 py-14 text-center sm:px-10 sm:py-20">
				<h2
					id="cta-heading"
					className="max-w-3xl text-2xl font-bold tracking-tight text-foreground sm:text-4xl"
				>
					Explore LLM models built for quick replies, deep reasoning, and
					writing
				</h2>

				<p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
					Jump in with{' '}
					<span className="font-semibold text-blue-600 dark:text-blue-400">
						500
					</span>{' '}
					free tokens every month to try supported models—including GPT-4o Mini,
					GPT-4o, Claude Haiku 4.5, and Gemini 2.5 Flash—and open your workspace
					whenever you are ready.
				</p>

				<div className="mt-9 flex flex-col items-center gap-4 sm:flex-row">
					<div className="relative inline-flex rounded-2xl p-1">
						<ShineBorder
							borderWidth={2}
							duration={22}
							shineColor={['#3b82f6', '#6366f1', '#93c5fd']}
							className="rounded-2xl opacity-90"
						/>
						<Link
							href="/home"
							className={cn(
								buttonVariants({ size: 'lg' }),
								'group relative z-10 h-11 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 font-semibold text-white transition-all hover:from-blue-500 hover:to-indigo-500',
							)}
						>
							<span>Start now</span>
							<ArrowUpRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
						</Link>
					</div>

					<Link
						href="/sign-up"
						className={cn(
							buttonVariants({ variant: 'outline', size: 'lg' }),
							'h-11 rounded-xl border-border bg-background/85 px-6 font-semibold text-foreground transition-colors hover:bg-muted/80 dark:bg-zinc-900/75 dark:hover:bg-zinc-800/80',
						)}
					>
						Create a free account
					</Link>
				</div>
			</div>
		</section>
	);
}

export default CTA;
