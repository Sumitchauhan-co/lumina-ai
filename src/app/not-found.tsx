'use client';

import { ArrowLeft, Compass, Home, LayoutDashboard, LogIn } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const QUICK_LINKS = [
	{
		label: 'Home',
		href: '/',
		icon: Home,
	},
	{
		label: 'Workspace',
		href: '/home',
		icon: LayoutDashboard,
	},
	{
		label: 'Signin',
		href: '/sign-in',
		icon: LogIn,
	},
];

export default function NotFound() {
	const router = useRouter();
	const pathname = usePathname();

	return (
		<div className="flex min-h-[78vh] w-full items-center justify-center px-4 py-16 sm:px-6">
			<div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-6 text-center shadow-xl shadow-indigo-950/5 backdrop-blur-md sm:p-10 dark:border-zinc-800/90 dark:bg-zinc-950/90 dark:shadow-black/50">
				{/* Subtle blue light effect in the top-left corner inside the card */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute -top-14 -left-14 h-36 w-36 rounded-full bg-blue-500/20 blur-2xl dark:bg-blue-400/20"
				/>

				<div className="relative mx-auto inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-700 dark:text-indigo-300">
					<Compass className="h-3.5 w-3.5" />
					<span>Page Not Found</span>
				</div>

				<p className="relative mt-4 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-500 bg-clip-text text-6xl font-extrabold tracking-tighter text-transparent sm:text-7xl dark:from-blue-400 dark:via-indigo-400 dark:to-purple-400">
					404
				</p>

				<h1 className="relative mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					Lost in{' '}
					<span className="bg-gradient-to-r from-blue-600 to-indigo-500 bg-clip-text text-transparent dark:from-blue-400 dark:to-indigo-400">
						Lumina
					</span>{' '}
					World
				</h1>

				<p className="relative mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
					The route you requested doesn&apos;t exist or may have moved. Jump
					back to a valid destination below.
				</p>

				{pathname && (
					<div className="relative mx-auto mt-4 inline-flex max-w-full items-center gap-2 rounded-lg border border-border/70 bg-muted/60 px-3 py-1.5 font-mono text-xs text-muted-foreground dark:border-zinc-800 dark:bg-zinc-900/80">
						<span className="shrink-0 text-[11px] uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
							Path
						</span>
						<code className="truncate text-foreground/90">{pathname}</code>
					</div>
				)}

				{/* Primary Actions */}
				<div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
					<Link
						href="/"
						className={cn(
							buttonVariants({ size: 'lg' }),
							'h-10 w-fit bg-gradient-to-r from-blue-600 to-indigo-600 px-5 text-sm font-bold text-white shadow-md shadow-indigo-600/25 transition-all hover:from-blue-500 hover:to-indigo-500 hover:text-white dark:shadow-indigo-950/60',
						)}
					>
						<Home className="mr-1.5 h-4 w-4" />
						<span>Back to home</span>
					</Link>

					<button
						type="button"
						onClick={() => router.back()}
						className={cn(
							buttonVariants({ variant: 'outline', size: 'lg' }),
							'h-10 w-fit cursor-pointer px-5 text-sm font-semibold',
						)}
					>
						<ArrowLeft className="mr-1.5 h-4 w-4" />
						<span>Go back</span>
					</button>
				</div>

				{/* Quick Navigation Chips */}
				<div className="relative mt-8 border-t border-border/70 pt-6 dark:border-zinc-800/80">
					<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
						Quick destinations
					</p>
					<div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
						{QUICK_LINKS.map((item) => {
							const Icon = item.icon;
							return (
								<Link
									key={item.href}
									href={item.href}
									className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-border/80 bg-background/80 px-3 py-1.5 text-xs font-medium text-foreground/90 transition-colors hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-indigo-600 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:text-indigo-300"
								>
									<Icon className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
									<span>{item.label}</span>
								</Link>
							);
						})}
					</div>
				</div>
			</div>
		</div>
	);
}
