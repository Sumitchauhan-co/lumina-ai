'use client';

import { onMessage } from 'firebase/messaging';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getBrowserMessaging } from '@/integration/firebase/firebase';

export default function QueryProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const [queryClient] = useState(() => new QueryClient());
	const router = useRouter();

	useEffect(() => {
		let cancelled = false;
		let unsubscribe: (() => void) | undefined;

		void getBrowserMessaging()
			.then((messaging) => {
				if (!messaging || cancelled) return;
				unsubscribe = onMessage(messaging, (payload) => {
					if (
						document.visibilityState !== 'visible' ||
						window.location.pathname === '/home'
					) {
						return;
					}

					const conversationId = payload.data?.conversationId;
					toast.info(
						payload.data?.title || 'Lumina AI',
						{
							description: payload.data?.body || 'You have an update.',
							...(conversationId
								? {
										action: {
											label: 'Open',
											onClick: () =>
												router.push(
													`/home?conversationId=${encodeURIComponent(conversationId)}`,
												),
										},
									}
								: {}),
						},
					);
				});
			})
			.catch((error: unknown) => {
				console.error('Unable to initialize foreground FCM handling:', error);
			});

		return () => {
			cancelled = true;
			unsubscribe?.();
		};
	}, [router]);

	return (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
}
