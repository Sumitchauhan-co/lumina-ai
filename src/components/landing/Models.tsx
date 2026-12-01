import { Bot, Cpu } from 'lucide-react';
import React from 'react';

const SUPPORTED_MODELS = [
	{
		name: 'GPT-4o Mini',
		role: 'Fast everyday questions',
		badge: 'Low latency',
	},
	{
		name: 'GPT-4o',
		role: 'Complex reasoning & coding',
		badge: 'Deep reasoning',
	},
	{
		name: 'Claude Haiku 4.5',
		role: 'Writing & structured analysis',
		badge: 'Crisp prose',
	},
	{
		name: 'Gemini 2.5 Flash',
		role: 'Multimodal requests & context',
		badge: 'Multimodal',
	},
];

export default function Models() {
	return (
		<main className="mx-auto w-full max-w-6xl space-y-10 px-4 py-10 sm:space-y-12 sm:px-6 sm:py-14">
			<section
				id="models"
				aria-labelledby="models-heading"
				className="scroll-mt-24 border-t border-border/70 pt-14 sm:pt-16"
			>
				<div className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-xs sm:p-8">
					<div className="max-w-3xl">
						<p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
							<Cpu className="h-3.5 w-3.5" />
							<span>Supported Models</span>
						</p>
						<h2
							id="models-heading"
							className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
						>
							Choose a model for the task
						</h2>
						<p className="mt-3 text-sm leading-7 text-muted-foreground sm:text-base">
							Lumina currently supports GPT-4o Mini for fast everyday questions,
							GPT-4o for complex reasoning, Claude Haiku 4.5 for writing and
							analysis, and Gemini 2.5 Flash for multimodal requests. Model
							access depends on your workspace plan.
						</p>
					</div>

					<div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
						{SUPPORTED_MODELS.map((model) => (
							<div
								key={model.name}
								className="rounded-xl border border-border/70 bg-background/80 p-4 dark:bg-zinc-900/60"
							>
								<div className="flex items-center justify-between gap-2">
									<span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
										<Bot className="h-4 w-4 text-blue-600 dark:text-blue-400" />
										{model.name}
									</span>
								</div>
								<p className="mt-2 text-xs leading-5 text-muted-foreground">
									{model.role}
								</p>
								<span className="mt-3 inline-block rounded-md border border-indigo-500/20 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
									{model.badge}
								</span>
							</div>
						))}
					</div>
				</div>
			</section>
		</main>
	);
}
