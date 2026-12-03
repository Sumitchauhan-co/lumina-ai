'use client';

import { ChevronRight, Code, Cpu, Database, Sliders } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '@/store/store';
import Lumina from '../icon';

interface PromptStarter {
	type: 'code' | 'database' | 'sliders' | 'cpu';
	title: string;
	desc: string;
	prompt: string;
}

const PROMPT_STARTERS: PromptStarter[] = [
	{
		type: 'code',
		title: 'Draft a Clear Email or Message',
		desc: 'Rewrite rough thoughts into a polite, concise note',
		prompt:
			'Help me write a clear, polite, and concise email or message. Ask me who it is for and what point I want to get across.',
	},
	{
		type: 'database',
		title: 'Summarize Notes or Articles',
		desc: 'Pull out key points, action items, and takeaways',
		prompt:
			'Summarize long notes or text into short bullet points with clear key takeaways and next steps.',
	},
	{
		type: 'sliders',
		title: 'Plan My Day or To-Do List',
		desc: 'Organize tasks by priority with realistic time blocks',
		prompt:
			'Help me organize my daily tasks into a practical priority list with simple time blocks.',
	},
	{
		type: 'cpu',
		title: 'Explain Anything Simply',
		desc: 'Break down a topic in plain language with examples',
		prompt:
			'Explain a topic in simple, everyday language with a quick real-world example—no jargon.',
	},
];

function getTimeBasedGreeting(): string {
	const hour = new Date().getHours();
	if (hour >= 5 && hour < 12) return 'Good morning';
	if (hour >= 12 && hour < 17) return 'Good afternoon';
	if (hour >= 17 && hour < 22) return 'Good evening';
	return 'Good night';
}

function StarterIcon({ type }: { type: PromptStarter['type'] }) {
	switch (type) {
		case 'code':
			return <Code className="h-4 w-4" />;
		case 'database':
			return <Database className="h-4 w-4" />;
		case 'sliders':
			return <Sliders className="h-4 w-4" />;
		case 'cpu':
			return <Cpu className="h-4 w-4" />;
	}
}

interface EmptyChatStartersProps {
	handleSendMessage: (prompt: string) => void;
}

export function EmptyChatStarters({
	handleSendMessage,
}: EmptyChatStartersProps) {
	const [greeting] = useState<string>(() => getTimeBasedGreeting());
	const user = useAuthStore((s) => s.user);

	return (
		<div className="animate-in fade-in mx-auto max-w-3xl space-y-8 py-8 duration-300 sm:py-12">
			<div className="space-y-3 text-center">
				<div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-400">
					<Lumina className="h-6 w-6" /> Lumina AI
				</div>
				<h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl dark:text-white">
					{greeting},{' '}
					<span className="bg-linear-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
						{user?.firstName || 'Unknown'}
					</span>
				</h1>
				<p className="mx-auto max-w-lg text-sm text-muted-foreground">
					What would you like to build or analyze today? Select a prompt starter
					below or type your custom query.
				</p>
			</div>

			<div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
				{PROMPT_STARTERS.map((starter) => (
					<button
						key={starter.title}
						type="button"
						onClick={() => handleSendMessage(starter.prompt)}
						className="group flex flex-col justify-between space-y-2 rounded-2xl border border-border/80 bg-card p-4 text-left transition-all hover:border-indigo-500/40 hover:bg-muted dark:bg-zinc-900/60 dark:hover:bg-zinc-800"
					>
						<div className="flex items-center justify-between">
							<div className="rounded-xl bg-muted p-2 text-indigo-400 transition group-hover:bg-indigo-600 group-hover:text-white dark:bg-zinc-800">
								<StarterIcon type={starter.type} />
							</div>
							<ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-400" />
						</div>
						<div>
							<h3 className="text-xs font-bold text-foreground transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-300">
								{starter.title}
							</h3>
							<p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
								{starter.desc}
							</p>
						</div>
					</button>
				))}
			</div>
		</div>
	);
}
