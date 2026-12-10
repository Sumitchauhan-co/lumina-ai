import { z } from 'zod';
import { searchConversations } from '@/features/chat/services/chat.service';
import ApiError, { handleApiError } from '@/utils/apiError';
import { authenticate } from '@/utils/authenticate';
import { NextResponse } from 'next/server';

const searchQuerySchema = z.object({
	q: z.string().trim().min(1).max(200),
});

export const GET = authenticate(async (request, { user }) => {
	try {
		const parsedQuery = searchQuerySchema.safeParse({
			q: new URL(request.url).searchParams.get('q'),
		});
		if (!parsedQuery.success) {
			throw ApiError.badRequest(
				'Search query must contain between 1 and 200 characters.',
			);
		}

		const results = await searchConversations(user.id, parsedQuery.data.q);
		return NextResponse.json({ results });
	} catch (error) {
		return handleApiError(error);
	}
});
