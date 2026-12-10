import { z } from 'zod';

export const pushSubscriptionSchema = z.object({
	token: z.string().trim().min(20).max(4096),
});
