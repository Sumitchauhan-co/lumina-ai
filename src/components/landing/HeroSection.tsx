'use client';

import { ArrowUpRight, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { BackgroundGradient } from '@/components/ui/background-gradient';
import { BackgroundRippleEffect } from '@/components/ui/background-ripple-effect';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function HeroSection() {
	return (
		<section className="relative w-full overflow-hidden border-b border-blue-500/15 bg-background text-foreground">
			{/* Blue Ripple Grid */}
			<div
				aria-hidden="true"
				className="pointer-events-auto absolute inset-0 z-0 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_85%)]"
			>
				<BackgroundRippleEffect
					rows={12}
					cols={30}
					cellSize={56}
				/>
			</div>

			{/* Hero Content */}
			<div className="pointer-events-none relative z-10 mx-auto flex min-h-[32rem] w-full max-w-4xl flex-col items-center justify-center space-y-6 px-4 py-20 text-center sm:min-h-[36rem] sm:space-y-7 sm:px-6 sm:py-24 lg:min-h-[40rem] lg:py-28">
				<span className="pointer-events-auto inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-medium text-blue-700 backdrop-blur-xs dark:border-blue-400/25 dark:bg-blue-500/15 dark:text-blue-300">
					<Sparkles className="h-3.5 w-3.5 shrink-0" />
					<span>Multi-LLM AI assistant</span>
				</span>

				<motion.h1
					initial={{ opacity: 0.92, y: 12 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{
						delay: 0.12,
						duration: 0.45,
						ease: 'easeOut',
					}}
					className="bg-gradient-to-b from-foreground via-foreground to-foreground/75 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-5xl sm:leading-[1.12] lg:text-6xl"
				>
					Your AI workspace for chat, code, and clear insights
				</motion.h1>

				<p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg">
					Bring leading AI models together with a browser-based Python sandbox,
					useful prompt starters, and a simple view of your usage.
				</p>

				<div className="pointer-events-auto flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row sm:gap-4">
					<BackgroundGradient
						containerClassName="w-fit rounded-xl p-[2px]"
						className="w-fit rounded-[10px] bg-transparent"
					>
						<Link
							href="/home"
							className="group inline-flex h-11 w-fit items-center justify-center rounded-[10px] bg-transparent px-5 text-sm font-semibold text-white drop-shadow-xs transition-all hover:bg-white/10 sm:px-6"
						>
							<span>Start a conversation</span>
							<ArrowUpRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
						</Link>
					</BackgroundGradient>

					<Link
						href="/sign-up"
						className={cn(
							buttonVariants({ size: 'lg' }),
							'h-11 w-fit bg-gradient-to-r from-blue-600 to-indigo-600 px-5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:from-blue-500 hover:to-indigo-500 hover:text-white sm:px-6 dark:shadow-indigo-950/50',
						)}
					>
						Create a free account
					</Link>
				</div>
			</div>
		</section>
	);
}

export default HeroSection;
