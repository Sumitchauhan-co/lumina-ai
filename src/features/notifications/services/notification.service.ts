import {
	applicationDefault,
	cert,
	getApps,
	initializeApp,
} from 'firebase-admin/app';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';
import { and, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import { pushSubscriptionsTable } from '@/db/notification.schema';

export interface PushNotification {
	userId: string;
	conversationId?: string | null;
	title: string;
	body: string;
}

const getMessagingClient = (): Messaging | null => {
	const existingApp = getApps().find(
		(app) => app.name === 'lumina-notifications',
	);
	if (existingApp) return getMessaging(existingApp);

	const projectId =
		process.env.FIREBASE_ADMIN_PROJECT_ID ??
		process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
	const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
	const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(
		/\\n/g,
		'\n',
	);

	if (!projectId) {
		console.warn('Firebase push is disabled: set FIREBASE_ADMIN_PROJECT_ID.');
		return null;
	}

	if (clientEmail && privateKey) {
		const app = initializeApp(
			{
				credential: cert({ projectId, clientEmail, privateKey }),
				projectId,
			},
			'lumina-notifications',
		);
		return getMessaging(app);
	}

	if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
		const app = initializeApp(
			{ credential: applicationDefault(), projectId },
			'lumina-notifications',
		);
		return getMessaging(app);
	}

	console.warn(
		'Firebase push is disabled: configure service-account credentials or GOOGLE_APPLICATION_CREDENTIALS.',
	);
	return null;
};

export const savePushSubscription = async (userId: string, token: string) => {
	const now = new Date();
	await getDb()
		.insert(pushSubscriptionsTable)
		.values({ userId, token, updatedAt: now })
		.onConflictDoUpdate({
			target: pushSubscriptionsTable.token,
			set: { userId, updatedAt: now },
		});
};

export const removePushSubscription = async (userId: string, token: string) =>
	getDb()
		.delete(pushSubscriptionsTable)
		.where(
			and(
				eq(pushSubscriptionsTable.userId, userId),
				eq(pushSubscriptionsTable.token, token),
			),
		);

const removeInvalidTokens = async (userId: string, tokens: string[]) => {
	if (!tokens.length) return;
	await getDb()
		.delete(pushSubscriptionsTable)
		.where(
			and(
				eq(pushSubscriptionsTable.userId, userId),
				inArray(pushSubscriptionsTable.token, tokens),
			),
		);
};

export const dispatchPushNotification = async (
	notification: PushNotification,
) => {
	const subscriptions = await getDb()
		.select({ token: pushSubscriptionsTable.token })
		.from(pushSubscriptionsTable)
		.where(eq(pushSubscriptionsTable.userId, notification.userId));
	if (!subscriptions.length) return { status: 'no-subscriptions' as const };

	const messaging = getMessagingClient();
	if (!messaging) return { status: 'push-unavailable' as const };

	const target = new URL(
		'/home',
		process.env.NEXT_PUBLIC_URL ?? 'http://localhost:3000',
	);
	if (notification.conversationId) {
		target.searchParams.set('conversationId', notification.conversationId);
	}

	const tokens = subscriptions.map(({ token }) => token);
	const invalidTokens: string[] = [];
	let sendSuccessCount = 0;
	let sendFailureCount = 0;
	const messageData = {
		link: target.toString(),
		conversationId: notification.conversationId ?? '',
		title: notification.title,
		body: notification.body,
	};

	for (let offset = 0; offset < tokens.length; offset += 500) {
		const batch = tokens.slice(offset, offset + 500);
		const result = await messaging.sendEachForMulticast({
			tokens: batch,
			data: messageData,
			webpush: { headers: { TTL: '3600' } },
		});
		sendSuccessCount += result.successCount;

		result.responses.forEach((response, index) => {
			if (!response.success) {
				if (
					response.error?.code ===
						'messaging/registration-token-not-registered' ||
					response.error?.code === 'messaging/invalid-registration-token'
				) {
					invalidTokens.push(batch[index]);
				} else {
					sendFailureCount += 1;
				}
			}
		});
	}

	await removeInvalidTokens(notification.userId, invalidTokens);
	if (sendFailureCount > 0) {
		console.error(
			`Firebase push delivery failed for ${sendFailureCount} subscription(s).`,
		);
	}
	if (sendSuccessCount === 0) {
		throw new Error('Firebase push delivery failed for all subscriptions.');
	}
	return { status: 'sent' as const };
};
