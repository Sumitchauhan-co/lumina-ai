import type { Metadata } from 'next';
import { Suspense } from 'react';
import ChatWorkspace from '@/components/chat/ChatWorkspace';
import Loader from '@/components/loader';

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
			<Loader />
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
