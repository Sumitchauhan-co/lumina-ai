import { updateUserPresence } from '@/features/notifications/services/notification.service';
import { presenceUpdateSchema } from '@/features/notifications/models/notification.model';
import { authenticate } from '@/utils/authenticate';
import { validateBody } from '@/utils/validate';
import { NextResponse, type NextRequest } from 'next/server';

export const POST = authenticate(async (request: NextRequest, { user }) =>
	validateBody(presenceUpdateSchema)(request, async (input) => {
		await updateUserPresence(user.id, input);
		return NextResponse.json({ success: true });
	}),
);
