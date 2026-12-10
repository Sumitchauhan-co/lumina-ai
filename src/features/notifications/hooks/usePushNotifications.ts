'use client';

import { deleteToken, getToken, onMessage } from 'firebase/messaging';
import { useMutation } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
	firebaseConfig,
	getBrowserMessaging,
} from '@/integration/firebase/firebase';
import api from '@/utils/api';

const PREFERENCE_KEY = 'lumina-push-enabled';

const errorMessage = (error: unknown) =>
	error instanceof Error
		? error.message
		: 'Push notifications could not be configured.';

export function usePushNotifications(
	activeConversationId: string | null,
	openConversation: (conversationId: string) => void,
) {
	const [enabled, setEnabled] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const unsubscribeMessageRef = useRef<(() => void) | null>(null);
	const activeConversationIdRef = useRef(activeConversationId);
	const openConversationRef = useRef(openConversation);
	const { mutateAsync: saveSubscription } = useMutation({
		mutationFn: async (token: string) => {
			await api.post('/api/notifications/subscription', { token });
		},
	});
	const { mutateAsync: removeSubscription } = useMutation({
		mutationFn: async (token: string) => {
			await api.delete('/api/notifications/subscription', {
				data: { token },
			});
		},
	});

	useEffect(() => {
		activeConversationIdRef.current = activeConversationId;
		openConversationRef.current = openConversation;
	}, [activeConversationId, openConversation]);

	const configureNotifications = useCallback(
		async (requestPermission: boolean) => {
			setIsLoading(true);
			try {
				if (!('Notification' in window) || !('serviceWorker' in navigator)) {
					throw new Error(
						'This browser does not support web push notifications.',
					);
				}
				const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
				if (!vapidKey || !firebaseConfig.apiKey) {
					throw new Error(
						'Push notifications are not configured for this app.',
					);
				}

				let nextPermission = Notification.permission;
				if (requestPermission && nextPermission === 'default') {
					nextPermission = await Notification.requestPermission();
				}
				if (nextPermission !== 'granted') {
					throw new Error(
						nextPermission === 'denied'
							? 'Notifications are blocked in your browser settings.'
							: 'Notification permission was not granted.',
					);
				}

				const messaging = await getBrowserMessaging();
				if (!messaging) {
					throw new Error(
						'Firebase messaging is not supported in this browser.',
					);
				}

				const serviceWorkerUrl = new URL(
					'/firebase-messaging-sw.js',
					window.location.origin,
				);
				serviceWorkerUrl.searchParams.set(
					'config',
					JSON.stringify(firebaseConfig),
				);
				await navigator.serviceWorker.register(serviceWorkerUrl.toString());
				const registration = await navigator.serviceWorker.ready;
				const token = await getToken(messaging, {
					vapidKey,
					serviceWorkerRegistration: registration,
				});
				if (!token) throw new Error('Firebase did not issue a push token.');

				await saveSubscription(token);
				unsubscribeMessageRef.current?.();
				unsubscribeMessageRef.current = onMessage(messaging, (payload) => {
					if (document.visibilityState !== 'visible') return;

					const conversationId = payload.data?.conversationId;
					if (
						conversationId &&
						conversationId === activeConversationIdRef.current
					) {
						return;
					}

					const title = payload.data?.title || 'Lumina AI';
					const body = payload.data?.body || 'You have an update.';
					toast.info(title, {
						description: body,
						...(conversationId
							? {
									action: {
										label: 'Open',
										onClick: () =>
											openConversationRef.current(conversationId),
									},
								}
							: {}),
					});
				});
				window.localStorage.setItem(PREFERENCE_KEY, 'true');
				setEnabled(true);
			} catch (caughtError) {
				if (requestPermission) {
					window.localStorage.removeItem(PREFERENCE_KEY);
				}
				setEnabled(false);
				toast.error(errorMessage(caughtError));
			} finally {
				setIsLoading(false);
			}
		},
		[saveSubscription],
	);

	useEffect(() => {
		if (!('Notification' in window)) return;
		if (
			Notification.permission === 'granted' &&
			window.localStorage.getItem(PREFERENCE_KEY) === 'true'
		) {
			const registrationTimer = window.setTimeout(
				() => void configureNotifications(false),
				0,
			);
			return () => window.clearTimeout(registrationTimer);
		}
	}, [configureNotifications]);

	useEffect(
		() => () => {
			unsubscribeMessageRef.current?.();
		},
		[],
	);

	const enable = useCallback(
		() => configureNotifications(true),
		[configureNotifications],
	);

	const disable = useCallback(async () => {
		setIsLoading(true);
		try {
			const messaging = await getBrowserMessaging();
			if (!messaging) throw new Error('Firebase messaging is unavailable.');
			const registration = await navigator.serviceWorker.getRegistration('/');
			if (!registration)
				throw new Error('The notification worker is not registered.');
			const token = await getToken(messaging, {
				vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
				serviceWorkerRegistration: registration,
			});
			if (token) {
				await removeSubscription(token);
			}
			await deleteToken(messaging);
			unsubscribeMessageRef.current?.();
			unsubscribeMessageRef.current = null;
			window.localStorage.removeItem(PREFERENCE_KEY);
			setEnabled(false);
		} catch (caughtError) {
			toast.error(errorMessage(caughtError));
		} finally {
			setIsLoading(false);
		}
	}, [removeSubscription]);

	return { enabled, isLoading, enable, disable };
}
