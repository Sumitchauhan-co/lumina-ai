importScripts(
	'https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js',
	'https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js',
);

const configValue = new URL(self.location.href).searchParams.get('config');

if (configValue) {
	firebase.initializeApp(JSON.parse(configValue));
	const messaging = firebase.messaging();

	messaging.onBackgroundMessage(async (payload) => {
		const data = payload.data ?? {};
		const windows = await self.clients.matchAll({
			type: 'window',
			includeUncontrolled: true,
		});
		const hasVisibleWindow = windows.some(
			(client) => client.visibilityState === 'visible',
		);
		if (hasVisibleWindow) return;

		return self.registration.showNotification(data.title || 'Lumina AI', {
			body: data.body || 'You have an update.',
			icon: '/icon.png',
			data: {
				link: data.link || '/home',
				conversationId: data.conversationId || '',
			},
		});
	});

	self.addEventListener('notificationclick', (event) => {
		event.notification.close();
		const conversationId = event.notification.data?.conversationId;
		const link =
			event.notification.data?.link ||
			(conversationId
				? `/home?conversationId=${encodeURIComponent(conversationId)}`
				: '/home');
		const target = new URL(link, self.location.origin);

		event.waitUntil(
			self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(
				async (clients) => {
					const existingClient = clients.find(
						(client) => new URL(client.url).origin === target.origin,
					);
					if (existingClient) {
						await existingClient.navigate(target.href);
						await existingClient.focus();
						return;
					}
					await self.clients.openWindow(target.href);
				},
			),
		);
	});
}
