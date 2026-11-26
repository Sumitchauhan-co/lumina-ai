import { z } from 'zod';

export const presenceUpdateSchema = z.object({
	tabId: z.string().uuid(),
	page: z.string().trim().min(1).max(512).startsWith('/'),
	conversationId: z.string().uuid().nullable().optional(),
	active: z.boolean(),
});

export const pushSubscriptionSchema = z.object({
	token: z.string().trim().min(20).max(4096),
});

export type PresenceUpdateInput = z.infer<typeof presenceUpdateSchema>;
