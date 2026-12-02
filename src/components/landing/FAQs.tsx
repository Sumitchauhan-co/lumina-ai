'use client';

import { ChevronDown, HelpCircle } from 'lucide-react';
import React, { useState } from 'react';
import { cn } from '@/lib/utils';

interface FaqItem {
	id: string;
	question: string;
	answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
	{
		id: 'models',
		question: 'Which AI models can I use in Lumina AI?',
		answer:
			'Lumina AI supports GPT-4o Mini for fast everyday questions, GPT-4o for complex reasoning and coding, Claude Haiku 4.5 for writing and structured analysis, and Gemini 2.5 Flash for multimodal requests. Model availability depends on your workspace plan.',
	},
	{
		id: 'tokens',
		question: 'How do the free tokens work?',
		answer:
			'Free accounts receive 1,000 tokens once for lifetime use, with no monthly reset. Pro accounts receive a separate monthly token allowance. You can check your plan status, used tokens, and remaining balance from the workspace usage view.',
	},
	{
		id: 'python-sandbox',
		question: 'Do I need Python installed locally to use the code sandbox?',
		answer:
			'No. Lumina AI runs a browser-based Pyodide environment alongside your conversation workspace, letting you test and inspect Python code directly in your browser without setting up a local runtime.',
	},
	{
		id: 'prompt-starters',
		question: 'What are prompt starters and how should I use them?',
		answer:
			'Prompt starters are ready-made templates for common workflows such as coding, writing, analysis, and research. Pick one to jump into a thread faster, then edit or refine it for your specific task.',
	},
	{
		id: 'pwa-account',
		question: 'Can I install Lumina AI as a PWA and keep my history?',
		answer:
			'Yes. Lumina AI works as a Progressive Web App across desktop and mobile browsers, and signing in lets you keep your workspace sessions and token tracking synced.',
	},
];

export function FAQs() {
	const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

	const handleToggle = (id: string) => {
		setOpenId((prev) => (prev === id ? null : id));
	};

	return (
		<section
			id="faqs"
			aria-labelledby="faqs-heading"
			className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
		>
			<div className="grid gap-8 lg:grid-cols-12 lg:items-start">
				{/* Left Heading Column */}
				<div className="lg:col-span-4">
					<p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
						<HelpCircle className="h-3.5 w-3.5" />
						<span>FAQs</span>
					</p>
					<h2
						id="faqs-heading"
						className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-4xl"
					>
						Common questions about Lumina AI
					</h2>
					<p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
						Quick answers on supported models, free and Pro tokens, browser
						Python execution, and workspace workflows.
					</p>
				</div>

				{/* Right Accordion List */}
				<div className="space-y-3 lg:col-span-8">
					{FAQ_ITEMS.map((item) => {
						const isOpen = openId === item.id;

						return (
							<div
								key={item.id}
								className={cn(
									'overflow-hidden rounded-2xl border border-border/80 bg-card/80 transition-colors dark:border-zinc-800/90 dark:bg-zinc-950/80',
									isOpen &&
										'border-blue-500/40 bg-card dark:border-blue-400/35 dark:bg-zinc-900/70',
								)}
							>
								<button
									type="button"
									aria-expanded={isOpen}
									aria-controls={`faq-panel-${item.id}`}
									onClick={() => handleToggle(item.id)}
									className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground transition-colors hover:text-blue-600 sm:px-6 sm:py-5 sm:text-base dark:hover:text-blue-400"
								>
									<span>{item.question}</span>
									<ChevronDown
										className={cn(
											'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
											isOpen && 'rotate-180 text-blue-600 dark:text-blue-400',
										)}
									/>
								</button>

								<div
									id={`faq-panel-${item.id}`}
									className={cn(
										'grid transition-all duration-200 ease-out',
										isOpen
											? 'grid-rows-[1fr] opacity-100'
											: 'grid-rows-[0fr] opacity-0',
									)}
								>
									<div className="overflow-hidden">
										<p className="border-t border-border/60 px-5 pt-3.5 pb-5 text-sm leading-relaxed text-muted-foreground sm:px-6 dark:border-zinc-800/80">
											{item.answer}
										</p>
									</div>
								</div>
							</div>
						);
					})}
				</div>
			</div>
		</section>
	);
}

export default FAQs;
