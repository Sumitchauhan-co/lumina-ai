export type SeoPageIconName =
	| 'messages'
	| 'terminal'
	| 'sparkles'
	| 'bar-chart';

export interface SeoPage {
	slug: string;
	title: string;
	summary: string;
	description: string;
	details: string[];
	lastModified: string;
	icon?: SeoPageIconName;
}

export const SEO_PAGES = [
	{
		slug: 'multi-model-ai',
		title: 'Multi-Model AI',
		summary:
			'Work with several leading AI models from one conversation workspace.',
		description:
			'Compare and use GPT-4o Mini, GPT-4o, Claude Haiku 4.5, and Gemini 2.5 Flash in Lumina AI. Choose a model for quick questions, writing, analysis, or more involved reasoning.',
		details: [
			'Switch between supported models in the chat workspace.',
			'Keep conversations and model choices together in one place.',
			'Access to individual models depends on your workspace plan.',
		],
		lastModified: '2026-12-01',
		icon: 'messages',
	},
	{
		slug: 'sandbox',
		title: 'Browser-Based Python Sandbox',
		summary:
			'Explore Python code in an in-browser Pyodide environment alongside your AI conversation.',
		description:
			'Use Lumina AI’s browser-based Python sandbox to experiment with code while chatting with AI. Pyodide runs Python in the browser, so you can explore code without setting up a local Python runtime.',
		details: [
			'Run supported Python code in a browser-based Pyodide runtime.',
			'Ask AI models to explain, refine, or help write code.',
			'Keep code exploration alongside your conversation workspace.',
		],
		lastModified: '2026-12-01',
		icon: 'terminal',
	},
	{
		slug: 'prompt-starters',
		title: 'Prompt Starters and Templates',
		summary: 'Get moving with ready-to-use prompt starters for common tasks.',
		description:
			'Start a Lumina AI conversation with prompt starters for common workflows. Prompt templates help shape requests for writing, research, coding, and other everyday tasks.',
		details: [
			'Choose a starter prompt to quickly begin a conversation.',
			'Use templates to frame writing, research, and coding requests.',
			'Adjust each prompt to fit your own context and goals.',
		],
		lastModified: '2026-12-01',
		icon: 'sparkles',
	},
	{
		slug: 'workspace-analytics',
		title: 'Workspace Usage Analytics',
		summary:
			'See your current plan and track monthly token usage in your workspace.',
		description:
			'Lumina AI’s workspace dashboard summarizes your subscription plan, lifetime free token balance or monthly Pro allowance, usage, and remaining balance.',
		details: [
			'Review your current subscription plan and status.',
			'Track free lifetime tokens or usage against your monthly Pro allowance.',
			'Check remaining tokens from the workspace dashboard.',
		],
		lastModified: '2026-12-01',
		icon: 'bar-chart',
	},
] satisfies readonly SeoPage[];
