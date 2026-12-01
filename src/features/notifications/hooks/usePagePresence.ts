'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { getAccessToken, useAuthStore } from '@/store/store';
import api from '@/utils/api';

interface PresenceScope {
	page: string;
	conversationId: string | null;
}

interface PresenceUpdate extends PresenceScope {
	tabId: string;
	active: boolean;
}

export function usePagePresence(page: string, conversationId: string | null) {
	const userId = useAuthStore((state) => state.user?.id);
	const scopeRef = useRef<PresenceScope>({ page, conversationId });
	const syncPresenceRef = useRef<(() => void) | null>(null);
	const { mutateAsync: updatePresence } = useMutation({
		mutationFn: async (payload: PresenceUpdate) => {
			await api.post('/api/presence', payload);
		},
	});

	useEffect(() => {
		if (!userId) return;

		const tabId = crypto.randomUUID();
		let lastActive: boolean | null = null;
		let requestQueue = Promise.resolve();

		const isActivelyViewing = () =>
			document.visibilityState === 'visible' && document.hasFocus();

		const sendPresence = (active: boolean, keepalive = false) => {
			const scope = scopeRef.current;
			const payload = {
				tabId,
				page: scope.page,
				conversationId: scope.conversationId,
				active,
			};

			if (keepalive) {
				const token = getAccessToken();
				void fetch('/api/presence', {
					method: 'POST',
					keepalive: true,
					credentials: 'include',
					headers: {
						'Content-Type': 'application/json',
						...(token ? { Authorization: `Bearer ${token}` } : {}),
					},
					body: JSON.stringify(payload),
				}).catch((error: unknown) => {
					console.warn('Unable to send the presence leave signal.', error);
				});
				return;
			}

			requestQueue = requestQueue
				.then(() => updatePresence(payload))
				.then(() => undefined)
				.catch((error: unknown) => {
					console.warn('Unable to update page presence.', error);
				});
		};

		const syncPresence = (force = false) => {
			const active = isActivelyViewing();
			if (!force && active === lastActive) return;
			lastActive = active;
			sendPresence(active);
		};
		const handlePresenceChange = () => syncPresence();

		const handleLeave = () => {
			lastActive = false;
			sendPresence(false, true);
		};
		const heartbeat = () => {
			if (isActivelyViewing()) {
				lastActive = true;
				sendPresence(true);
			} else {
				syncPresence();
			}
		};

		syncPresence(true);
		syncPresenceRef.current = () => syncPresence(true);
		document.addEventListener('visibilitychange', handlePresenceChange);
		window.addEventListener('focus', handlePresenceChange);
		window.addEventListener('blur', handlePresenceChange);
		window.addEventListener('pagehide', handleLeave);
		window.addEventListener('beforeunload', handleLeave);
		const heartbeatId = window.setInterval(heartbeat, 20_000);

		return () => {
			window.clearInterval(heartbeatId);
			document.removeEventListener('visibilitychange', handlePresenceChange);
			window.removeEventListener('focus', handlePresenceChange);
			window.removeEventListener('blur', handlePresenceChange);
			window.removeEventListener('pagehide', handleLeave);
			window.removeEventListener('beforeunload', handleLeave);
			syncPresenceRef.current = null;
			sendPresence(false);
		};
	}, [updatePresence, userId]);

	useEffect(() => {
		scopeRef.current = { page, conversationId };
		syncPresenceRef.current?.();
	}, [page, conversationId]);
}
