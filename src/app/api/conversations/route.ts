import {
	createConversation,
	listConversations,
	listConversationsPage,
} from '@/features/chat/services/chat.service';
import { createConversationSchema } from '@/features/chat/models/chat.model';
import { authenticate } from '@/utils/authenticate';
import ApiError, { handleApiError } from '@/utils/apiError';
import ApiResponse from '@/utils/apiResponse';
import { validateBody } from '@/utils/validate';

const CONVERSATION_PAGE_SIZE = 10;

export const GET = authenticate(async (request, { user }) => {
	try {
		const offsetParam = new URL(request.url).searchParams.get('offset');
		if (offsetParam === null) {
			return ApiResponse.ok(
				'Conversations fetched successfully',
				await listConversations(user.id),
			);
		}

		const offset = Number(offsetParam);
		if (!Number.isSafeInteger(offset) || offset < 0) {
			throw ApiError.badRequest('Conversation offset must be a non-negative integer');
		}

		return ApiResponse.ok(
			'Conversation page fetched successfully',
			await listConversationsPage(
				user.id,
				offset,
				CONVERSATION_PAGE_SIZE,
			),
		);
	} catch (error) {
		return handleApiError(error);
	}
});

export const POST = authenticate(async (request, { user }) =>
	validateBody(createConversationSchema)(request, async (input) => {
		try {
			return ApiResponse.created(
				'Conversation created successfully',
				await createConversation(user.id, input),
			);
		} catch (error) {
			return handleApiError(error);
		}
	}),
);
