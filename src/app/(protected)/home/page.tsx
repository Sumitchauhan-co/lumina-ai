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

export default function HomePage() {
	return (
		<main className="flex min-h-0 flex-1 flex-col">
			<Suspense
				fallback={
					<div className="flex min-h-96 items-center justify-center text-muted-foreground">
						Loading your interactive workspace…
					</div>
				}
			>
				<ChatWorkspace />
			</Suspense>
		</main>
	);
}
