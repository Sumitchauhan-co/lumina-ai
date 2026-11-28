import {
	applicationDefault,
	cert,
	getApps,
	initializeApp,
} from 'firebase-admin/app';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';
import { and, eq, gt, inArray, isNull, lte } from 'drizzle-orm';
import { getDb } from '@/db';
import {
	pushSubscriptionsTable,
	userPresenceTable,
} from '@/db/notification.schema';
import type { PresenceUpdateInput } from '@/features/notifications/models/notification.model';

const PRESENCE_TTL_MS = 45_000;

export interface PresenceAwareNotification {
	userId: string;
	page: string;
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

export const updateUserPresence = async (
	userId: string,
	input: PresenceUpdateInput,
) => {
	const db = getDb();
	if (!input.active) {
		await db
			.delete(userPresenceTable)
			.where(
				and(
					eq(userPresenceTable.userId, userId),
					eq(userPresenceTable.tabId, input.tabId),
				),
			);
		return;
	}

	const now = new Date();
	await db
		.delete(userPresenceTable)
		.where(
			and(
				eq(userPresenceTable.userId, userId),
				lte(userPresenceTable.expiresAt, now),
			),
		);

	await db
		.insert(userPresenceTable)
		.values({
			userId,
			tabId: input.tabId,
			page: input.page,
			conversationId: input.conversationId ?? null,
			expiresAt: new Date(now.getTime() + PRESENCE_TTL_MS),
			updatedAt: now,
		})
		.onConflictDoUpdate({
			target: [userPresenceTable.userId, userPresenceTable.tabId],
			set: {
				page: input.page,
				conversationId: input.conversationId ?? null,
				expiresAt: new Date(now.getTime() + PRESENCE_TTL_MS),
				updatedAt: now,
			},
		});
};

export const hasActivePresence = async (
	userId: string,
	page: string,
	conversationId?: string | null,
) => {
	const db = getDb();
	const now = new Date();
	await db
		.delete(userPresenceTable)
		.where(
			and(
				eq(userPresenceTable.userId, userId),
				lte(userPresenceTable.expiresAt, now),
			),
		);

	const scopeCondition = conversationId
		? eq(userPresenceTable.conversationId, conversationId)
		: isNull(userPresenceTable.conversationId);
	const [presence] = await db
		.select({ tabId: userPresenceTable.tabId })
		.from(userPresenceTable)
		.where(
			and(
				eq(userPresenceTable.userId, userId),
				eq(userPresenceTable.page, page),
				gt(userPresenceTable.expiresAt, now),
				scopeCondition,
			),
		)
		.limit(1);

	return Boolean(presence);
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

export const dispatchPresenceAwareNotification = async (
	notification: PresenceAwareNotification,
) => {
	const subscriptions = await getDb()
		.select({ token: pushSubscriptionsTable.token })
		.from(pushSubscriptionsTable)
		.where(eq(pushSubscriptionsTable.userId, notification.userId));
	if (!subscriptions.length) {
		const active = await hasActivePresence(
			notification.userId,
			notification.page,
			notification.conversationId,
		);
		return active
			? { status: 'delivered-in-app' as const }
			: { status: 'no-subscriptions' as const };
	}

	const messaging = getMessagingClient();
	if (!messaging) {
		const active = await hasActivePresence(
			notification.userId,
			notification.page,
			notification.conversationId,
		);
		return active
			? { status: 'delivered-in-app' as const }
			: { status: 'push-unavailable' as const };
	}
	const active = await hasActivePresence(
		notification.userId,
		notification.page,
		notification.conversationId,
	);

	const target = new URL(
		notification.page,
		process.env.NEXT_PUBLIC_URL ??
			(process.env.NEXT_PUBLIC_URL
				? `https://${process.env.NEXT_PUBLIC_URL}`
				: 'http://localhost:3000'),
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
		page: notification.page,
		conversationId: notification.conversationId ?? '',
		title: notification.title,
		body: notification.body,
		inAppOnly: String(active),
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
	return active
		? { status: 'delivered-in-app' as const }
		: { status: 'sent' as const };
};
