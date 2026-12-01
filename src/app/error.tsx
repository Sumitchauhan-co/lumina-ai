'use client';

import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface GlobalRouteErrorProps {
	error: Error & { digest?: string };
	reset: () => void;
}

export default function Error({ error, reset }: GlobalRouteErrorProps) {
	useEffect(() => {
		console.error('Unhandled route error:', error);
	}, [error]);

	return (
		<div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-16">
			<div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-6 text-center shadow-lg shadow-blue-950/5 sm:p-8 dark:border-zinc-800/90 dark:bg-zinc-950/90 dark:shadow-black/40">
				<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/25 bg-blue-500/10 text-blue-600 dark:text-blue-400">
					<AlertTriangle className="h-6 w-6" />
				</div>

				<p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
					Something went wrong
				</p>

				<h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
					We hit an unexpected snag
				</h1>

				<p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
					A rendering error occurred while loading this view. You can try
					reloading the segment or return to the home page.
				</p>

				{error.digest && (
					<p className="mt-3 rounded-lg border border-border/70 bg-muted/50 px-3 py-1.5 font-mono text-[11px] text-muted-foreground dark:border-zinc-800">
						Error ID: {error.digest}
					</p>
				)}

				<div className="mt-6 flex flex-wrap items-center justify-center gap-3">
					<button
						type="button"
						onClick={reset}
						className={cn(
							buttonVariants({ size: 'lg' }),
							'h-10 cursor-pointer bg-gradient-to-r from-blue-600 to-indigo-600 px-5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:from-blue-500 hover:to-indigo-500 hover:text-white dark:shadow-indigo-950/50',
						)}
					>
						<RotateCcw className="mr-1.5 h-4 w-4" />
						<span>Try again</span>
					</button>

					<Link
						href="/"
						className={cn(
							buttonVariants({ variant: 'outline', size: 'lg' }),
							'h-10 px-5 text-sm font-semibold',
						)}
					>
						<Home className="mr-1.5 h-4 w-4" />
						<span>Go home</span>
					</Link>
				</div>
			</div>
		</div>
	);
}
