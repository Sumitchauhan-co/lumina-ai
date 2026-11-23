import { verifySubscriptionPaymentSchema } from '@/features/subscription/models/subscription.model';
import { verifySubscriptionPayment } from '@/features/subscription/services/subscription.service';
import { authenticate } from '@/utils/authenticate';
import { handleApiError } from '@/utils/apiError';
import ApiResponse from '@/utils/apiResponse';
import { validateBody } from '@/utils/validate';

export const POST = authenticate(async (request, { user }) =>
	validateBody(verifySubscriptionPaymentSchema)(request, async (input) => {
		try {
			return ApiResponse.ok(
				'Subscription payment verified successfully',
				await verifySubscriptionPayment(user.id, input),
			);
		} catch (error) {
			console.error('[billing] Verify API request failed', {
				userId: user.id,
				error: error instanceof Error ? error.message : error,
			});
			return handleApiError(error);
		}
	}),
);
