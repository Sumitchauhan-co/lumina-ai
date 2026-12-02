import type { Metadata } from 'next';
import { LegalPageLayout, type LegalSection } from '@/components/legal/Layout';

export const metadata: Metadata = {
	title: 'Privacy Policy | Lumina AI',
	description:
		'Learn how Lumina AI handles your account details, AI chat conversations, browser Python sandbox sessions, and monthly token tracking.',
	alternates: {
		canonical: '/privacy',
	},
};

const PRIVACY_SECTIONS: LegalSection[] = [
	{
		id: 'information-we-collect',
		title: 'Information We Collect',
		content: [
			'When you create an account or sign in to Lumina AI (including via email/password or OAuth providers such as GitHub and Google), we collect basic profile details such as your name, email address, and authentication identifiers.',
			'When you use the workspace, we store your conversation threads, selected model preferences, and token usage counters so your history and free lifetime or Pro monthly balance stay synced across sessions.',
		],
		bullets: [
			'Account profile information (name, email, and OAuth provider ID)',
			'Conversation prompts, AI responses, and thread metadata',
			'Subscription plan status and monthly token usage metrics',
		],
	},
	{
		id: 'how-we-use-data',
		title: 'How We Use Your Information',
		content: [
			'We use collected information strictly to operate, maintain, and secure your Lumina AI workspace—including routing prompts to your chosen LLM provider, enforcing free lifetime and Pro monthly token allowances, and syncing saved conversations.',
		],
		bullets: [
			'Deliver multi-model AI responses across supported models',
			'Track your free lifetime tokens or Pro monthly allowance',
			'Prevent abuse, unauthorized access, and service disruptions',
		],
	},
	{
		id: 'ai-providers-and-sandbox',
		title: 'Third-Party AI Providers & Browser Sandbox',
		content: [
			'Prompts submitted in chat are transmitted securely to the selected third-party model provider (such as OpenAI, Anthropic, or Google) solely to generate your response.',
			'Code executed inside Lumina AI’s Pyodide Python sandbox runs directly inside your browser’s WebAssembly runtime rather than on a remote execution server.',
		],
	},
	{
		id: 'data-retention-and-rights',
		title: 'Data Retention & Your Controls',
		content: [
			'You can review, manage, or delete your conversation history from your workspace at any time. You can also permanently delete your account and associated workspace data directly from the Account section in your Dashboard whenever you choose. To prevent repeated free-token grants, we retain a pseudonymized email hash and the amount of the lifetime grant already used; this record is not linked to your deleted account.',
		],
	},
];

export default function PrivacyPage() {
	return (
		<LegalPageLayout
			badge="Legal & Privacy"
			title="Privacy Policy"
			summary="How Lumina AI collects, processes, and protects your account information, AI conversations, and workspace usage data."
			lastUpdated="December 2026"
			sections={PRIVACY_SECTIONS}
		/>
	);
}
