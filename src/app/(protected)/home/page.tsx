import { LoaderCircle } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import ChatWorkspace from '@/components/chat/ChatWorkspace';

export const metadata: Metadata = {
	title: 'Workspace Chat',
	robots: {
		index: false,
		follow: false,
	},
};

function WorkspaceFallback() {
	return (
		<div
			className="flex min-h-96 flex-1 flex-col items-center justify-center gap-4 text-muted-foreground"
			aria-live="polite"
		>
			<LoaderCircle
				className="h-10 w-10 animate-spin text-blue-600 dark:text-blue-400"
				aria-hidden="true"
			/>
			<p>Loading your interactive workspace…</p>
		</div>
	);
}

export default function HomePage() {
	return (
		<main className="flex min-h-0 flex-1 flex-col">
			<Suspense fallback={<WorkspaceFallback />}>
				<ChatWorkspace />
			</Suspense>
		</main>
	);
}
