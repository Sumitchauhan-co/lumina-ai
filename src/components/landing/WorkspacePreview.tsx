'use client';

import {
	ArrowUpRight,
	BarChart3,
	Bot,
	Gauge,
	MessageSquare,
	Sparkles,
	Terminal,
} from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type PreviewTabId = 'chat' | 'python' | 'prompts' | 'usage';

interface PreviewTab {
	id: PreviewTabId;
	label: string;
	badge: string;
	icon: React.ComponentType<{ className?: string }>;
	title: string;
	description: string;
}

const PREVIEW_TABS: PreviewTab[] = [
	{
		id: 'chat',
		label: 'Multi-Model Chat',
		badge: '4 Models',
		icon: MessageSquare,
		title: 'Switch models mid-thread without losing context',
		description:
			'Pick GPT-4o Mini for quick answers, GPT-4o for deep reasoning, Claude Haiku 4.5 for writing, or Gemini 2.5 Flash for multimodal tasks.',
	},
	{
		id: 'python',
		label: 'Python Sandbox',
		badge: 'Pyodide',
		icon: Terminal,
		title: 'Run Python right in your browser',
		description:
			'Test scripts, inspect outputs, and iterate on code alongside your AI conversation with zero local environment setup.',
	},
	{
		id: 'prompts',
		label: 'Prompt Starters',
		badge: 'Templates',
		icon: Sparkles,
		title: 'Start faster with structured prompt starters',
		description:
			'Launch focused threads for debugging, summarizing, drafting, or research and tailor them to your exact task.',
	},
	{
		id: 'usage',
		label: 'Usage & Tokens',
		badge: 'Monthly Plan',
		icon: BarChart3,
		title: 'Keep track of your plan and token allowance',
		description:
			'Monitor your lifetime free balance or monthly Pro tokens from a single clean summary view inside your workspace.',
	},
];

export function Preview() {
	const [activeTab, setActiveTab] = useState<PreviewTabId>('chat');

	const current =
		PREVIEW_TABS.find((tab) => tab.id === activeTab) ?? PREVIEW_TABS[0];
	const ActiveIcon = current.icon;

	return (
		<section
			id="workspace"
			aria-labelledby="preview-heading"
			className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14"
		>
			{/* Section Header */}
			<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
				<div className="max-w-2xl">
					<p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
						<Gauge className="h-3.5 w-3.5" />
						<span>Workspace Preview</span>
					</p>
					<h2
						id="preview-heading"
						className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-4xl"
					>
						See how Lumina AI comes together
					</h2>
					<p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
						Preview the core tools built into one fast, installable workspace.
					</p>
				</div>

				<Link
					href="/home"
					className={cn(
						buttonVariants({ variant: 'outline', size: 'sm' }),
						'w-fit shrink-0 border-border/80 bg-card/70 font-medium backdrop-blur-xs hover:bg-muted',
					)}
				>
					<span>Open full workspace</span>
					<ArrowUpRight className="ml-1 h-3.5 w-3.5" />
				</Link>
			</div>

			{/* Mode Switcher Tabs */}
			<div
				role="tablist"
				aria-label="Lumina AI workspace views"
				className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
			>
				{PREVIEW_TABS.map((tab) => {
					const Icon = tab.icon;
					const isActive = tab.id === activeTab;

					return (
						<button
							key={tab.id}
							type="button"
							role="tab"
							aria-selected={isActive}
							onClick={() => setActiveTab(tab.id)}
							className={cn(
								'flex min-w-0 items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all sm:text-sm',
								isActive
									? 'border-blue-500/50 bg-blue-500/10 text-blue-700 shadow-xs dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300'
									: 'border-border/80 bg-card/60 text-muted-foreground hover:border-border hover:bg-card hover:text-foreground',
							)}
						>
							<span className="flex min-w-0 items-center gap-2 truncate">
								<Icon className="h-4 w-4 shrink-0" />
								<span className="truncate">{tab.label}</span>
							</span>
							<span className="hidden rounded-md bg-background/80 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground lg:inline-block dark:bg-zinc-900/80">
								{tab.badge}
							</span>
						</button>
					);
				})}
			</div>

			{/* Framed Workspace Mockup */}
			<div className="mt-4 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-lg shadow-blue-950/5 dark:border-zinc-800/90 dark:bg-zinc-950/90 dark:shadow-black/40">
				{/* Top Window Bar */}
				<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/40 px-4 py-3 dark:border-zinc-800/80 dark:bg-zinc-900/70">
					<div className="flex min-w-0 items-center gap-2">
						<span className="h-2.5 w-2.5 shrink-0 rounded-full bg-zinc-400/70 dark:bg-zinc-600" />
						<span className="h-2.5 w-2.5 shrink-0 rounded-full bg-zinc-400/70 dark:bg-zinc-600" />
						<span className="h-2.5 w-2.5 shrink-0 rounded-full bg-zinc-400/70 dark:bg-zinc-600" />
						<span className="ml-2 truncate text-xs font-medium text-muted-foreground">
							lumina.ai / {current.label.toLowerCase()}
						</span>
					</div>

					<span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
						<ActiveIcon className="h-3 w-3" />
						<span>{current.badge}</span>
					</span>
				</div>

				{/* Preview Body */}
				<div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-center">
					{/* Left Summary Column */}
					<div className="min-w-0 space-y-4 lg:col-span-5">
						<div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/25 bg-blue-500/10 text-blue-600 dark:text-blue-400">
							<ActiveIcon className="h-5 w-5" />
						</div>
						<h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
							{current.title}
						</h3>
						<p className="text-sm leading-relaxed text-muted-foreground">
							{current.description}
						</p>
					</div>

					{/* Right Interactive Stage */}
					<div className="w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-border/80 bg-background/90 p-4 sm:p-5 lg:col-span-7 dark:border-zinc-800 dark:bg-zinc-900/70">
						{activeTab === 'chat' && (
							<div className="min-w-0 space-y-3 text-sm">
								<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5 dark:border-zinc-800">
									<span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
										<Bot className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
										<span>Active Model: GPT-4o / Claude Haiku 4.5</span>
									</span>
									<span className="text-xs text-muted-foreground">
										Single thread
									</span>
								</div>
								<div className="rounded-lg bg-muted/60 p-3 text-foreground/90 dark:bg-zinc-800/70">
									Compare tradeoffs between streaming responses and batch jobs
									for a Next.js AI endpoint.
								</div>
								<div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3 text-xs leading-6 text-muted-foreground sm:text-sm">
									Use streaming for interactive chat UIs so time-to-first-token
									stays low, and route heavy multi-step processing to background
									tasks.
								</div>
							</div>
						)}

						{activeTab === 'python' && (
							<div className="w-full min-w-0 max-w-full space-y-3 font-mono text-xs sm:text-sm">
								<div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2 font-sans dark:border-zinc-800">
									<span className="truncate font-semibold text-foreground">
										sandbox.py (Browser Runtime)
									</span>
									<span className="shrink-0 rounded bg-blue-500/15 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300">
										Ready
									</span>
								</div>
								<pre className="w-full min-w-0 max-w-full overflow-x-auto rounded-lg bg-zinc-950 p-3.5 text-left text-zinc-100">
									<code>{`tokens = [1240, 890, 1520, 640]
avg_tokens = sum(tokens) / len(tokens)
print(f"Average tokens/turn: {avg_tokens:.1f}")`}</code>
								</pre>
								<div className="w-full min-w-0 overflow-x-auto rounded-lg border border-border/70 bg-muted/50 px-3.5 py-2.5 text-left text-xs text-foreground/90 dark:border-zinc-800 dark:bg-zinc-950/80">
									&gt; Average tokens/turn: 1072.5
								</div>
							</div>
						)}

						{activeTab === 'prompts' && (
							<div className="grid min-w-0 gap-3 sm:grid-cols-2">
								{[
									{
										tag: 'Code Review',
										prompt:
											'Audit this route handler for edge cases and types.',
									},
									{
										tag: 'Technical Outline',
										prompt:
											'Structure a clear architecture guide with tradeoffs.',
									},
									{
										tag: 'Data Check',
										prompt: 'Write a quick Python check to inspect anomalies.',
									},
									{
										tag: 'Refinement',
										prompt: 'Tighten this explanation without losing accuracy.',
									},
								].map((item) => (
									<div
										key={item.tag}
										className="min-w-0 rounded-lg border border-border/70 bg-muted/40 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60"
									>
										<span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
											{item.tag}
										</span>
										<p className="mt-1.5 text-xs leading-5 text-foreground/90">
											{item.prompt}
										</p>
									</div>
								))}
							</div>
						)}

						{activeTab === 'usage' && (
							<div className="min-w-0 space-y-4">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div>
										<p className="text-xs font-medium text-muted-foreground">
											Current Workspace Plan
										</p>
										<p className="text-base font-bold text-foreground">
											Monthly Token Allowance
										</p>
									</div>
									<span className="rounded-full border border-blue-500/25 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
										Active
									</span>
								</div>

								<div className="space-y-1.5">
									<div className="flex justify-between text-xs text-muted-foreground">
										<span>Tokens used this cycle</span>
										<span className="font-semibold text-foreground">
											62% used
										</span>
									</div>
									<div className="h-2.5 w-full overflow-hidden rounded-full bg-muted dark:bg-zinc-800">
										<div className="h-full w-[62%] rounded-full bg-gradient-to-r from-blue-600 to-indigo-600" />
									</div>
								</div>

								<div className="grid grid-cols-2 gap-3 pt-1">
									<div className="rounded-lg border border-border/70 bg-muted/40 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
										<p className="text-[11px] text-muted-foreground">
											Allowance status
										</p>
										<p className="mt-0.5 text-sm font-semibold text-foreground">
											Tracked per cycle
										</p>
									</div>
									<div className="rounded-lg border border-border/70 bg-muted/40 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
										<p className="text-[11px] text-muted-foreground">
											Remaining balance
										</p>
										<p className="mt-0.5 text-sm font-semibold text-foreground">
											Visible in dashboard
										</p>
									</div>
								</div>
							</div>
						)}
					</div>
				</div>
			</div>
		</section>
	);
}

export default Preview;
