import {
	removePushSubscription,
	savePushSubscription,
} from '@/features/notifications/services/notification.service';
import { pushSubscriptionSchema } from '@/features/notifications/models/notification.model';
import { authenticate } from '@/utils/authenticate';
import { validateBody } from '@/utils/validate';
import { NextResponse, type NextRequest } from 'next/server';

export const POST = authenticate(async (request: NextRequest, { user }) =>
	validateBody(pushSubscriptionSchema)(request, async ({ token }) => {
		await savePushSubscription(user.id, token);
		return NextResponse.json({ success: true });
	}),
);

export const DELETE = authenticate(async (request: NextRequest, { user }) =>
	validateBody(pushSubscriptionSchema)(request, async ({ token }) => {
		await removePushSubscription(user.id, token);
		return NextResponse.json({ success: true });
	}),
);
