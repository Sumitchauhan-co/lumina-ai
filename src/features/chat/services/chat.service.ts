import { getDb } from '@/db';
import { conversationsTable, messagesTable } from '@/db/chat.schema';
import { lifetimeTokenGrantsTable, usersTable } from '@/db/auth.schema';
import ApiError from '@/utils/apiError';
import { buildGuardrailedChatPrompt } from '@/utils/prompt';
import { FREE_LIFETIME_TOKEN_ALLOWANCE } from '@/config/billing';
import { hashLifetimeTokenGrantIdentity } from '@/utils/token';
import {
	ALLOWED_MODELS,
	estimatePromptTokenBudget,
	toOpenRouterChatMessages,
	type ChatCompletionContentPart,
	type OpenRouterChatMessage,
} from '@/integration/openrouter/openrouter';
import {
	type ChatMessage,
	type CreateConversationInput,
	type EditMessageInput,
	type RecordAssistantMessageInput,
	type SendMessageInput,
	type ChatAttachmentInput,
	type UpdateConversationInput,
	type ConversationSearchResult,
} from '@/features/chat/models/chat.model';
import {
	and,
	asc,
	desc,
	eq,
	inArray,
	lte,
	sql,
} from 'drizzle-orm';

const FREE_MODEL_DEFAULTS: string[] = [ALLOWED_MODELS.freeFast];
const PRO_MODEL_DEFAULTS: string[] = [
	ALLOWED_MODELS.proOmni,
	ALLOWED_MODELS.proBalanced,
	ALLOWED_MODELS.proReasoning,
];
const DEFAULT_MODEL = ALLOWED_MODELS.freeFast;
const DEFAULT_CONVERSATION_TITLE = 'New Chat';
const THIRTY_DAY_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_TEXT_ATTACHMENT_LENGTH = 20_000;
const MIN_COMPLETION_TOKENS = 32;

export const deriveInitialConversationTitle = (prompt: string): string => {
	const normalized = prompt
		.replace(/["'`“”‘’]/gu, '')
		.replace(/\s+/gu, ' ')
		.trim();
	if (!normalized) return DEFAULT_CONVERSATION_TITLE;

	const characters = Array.from(normalized);
	if (characters.length <= 60) return normalized;
	return `${characters.slice(0, 59).join('').trimEnd()}…`;
};

interface ConversationSearchRow extends ConversationSearchResult {
	[key: string]: unknown;
}

export type { ChatCompletionContentPart } from '@/integration/openrouter/openrouter';

export interface UserQuotaStatus {
	monthlyTokenAllowance: number;
	tokensUsedThisMonth: number;
	lastMonthlyReset: Date;
}

export interface PreparedChatCompletion {
	conversationId: string;
	model: string;
	messages: OpenRouterChatMessage[];
	quota: UserQuotaStatus;
	promptBudget: number;
	maxCompletionTokens: number;
	shouldGenerateTitle: boolean;
}

const toCompletionContent = (
	content: string,
	attachments: ChatAttachmentInput[],
): ChatCompletionContentPart[] => {
	const parts: ChatCompletionContentPart[] = [];
	if (content) parts.push({ type: 'text', text: content });

	for (const attachment of attachments) {
		if (attachment.type === 'image') {
			parts.push({
				type: 'image_url',
				image_url: { url: attachment.dataUrl },
			});
		} else if (attachment.type === 'pdf') {
			parts.push({
				type: 'file',
				file: {
					filename: attachment.filename,
					file_data: attachment.dataUrl,
				},
			});
		} else {
			const text = attachment.text.slice(0, MAX_TEXT_ATTACHMENT_LENGTH);
			parts.push({
				type: 'text',
				text: `\n\n--- Attached file: ${attachment.filename} ---\n${text}\n--- End of ${attachment.filename} ---`,
			});
		}
	}

	return parts;
};

const freeModels = (): Set<string> => new Set(FREE_MODEL_DEFAULTS);

const proModels = (): Set<string> => {
	const models = new Set(PRO_MODEL_DEFAULTS);
	for (const model of freeModels()) models.add(model);
	return models;
};

const expirePastDueProAccess = async (userId: string, now = new Date()) => {
	await getDb()
		.update(usersTable)
		.set({
			planType: 'free',
			passStatus: 'expired',
			passExpiryDate: now,
			monthlyTokenAllowance: FREE_LIFETIME_TOKEN_ALLOWANCE,
		})
		.where(
			and(
				eq(usersTable.id, userId),
				eq(usersTable.planType, 'pro'),
				eq(usersTable.passStatus, 'active'),
				lte(usersTable.passExpiryDate, now),
			),
		);
};

const throwIfQuotaExceeded = (quota: UserQuotaStatus) => {
	if (quota.tokensUsedThisMonth >= quota.monthlyTokenAllowance) {
		throw new ApiError(429, 'Token allowance exceeded', {
			code: 'MONTHLY_QUOTA_EXCEEDED',
			...quota,
		});
	}
};

const assertModelAccess = async (userId: string, model: string) => {
	const db = getDb();
	await expirePastDueProAccess(userId);
	const [user] = await db
		.select({ planType: usersTable.planType, passStatus: usersTable.passStatus })
		.from(usersTable)
		.where(eq(usersTable.id, userId))
		.limit(1);

	if (!user) throw ApiError.notFound('User not found');

	const hasProAccess = user.planType === 'pro' && user.passStatus === 'active';
	const allowedModels = hasProAccess ? proModels() : freeModels();

	if (allowedModels.has(model)) return;
	if (!hasProAccess) {
		throw ApiError.forbidden('This model requires an active Pro subscription', {
			code: 'MODEL_REQUIRES_PRO',
			model,
		});
	}

	throw ApiError.badRequest('The requested model is not configured', {
		code: 'MODEL_NOT_CONFIGURED',
		model,
	});
};

export const getUserQuotaStatus = async (
	userId: string,
): Promise<UserQuotaStatus> => {
	const db = getDb();
	const now = new Date();
	await checkAndResetUserQuotas(userId, now);

	const [user] = await db
		.select({
			planType: usersTable.planType,
			email: usersTable.email,
			monthlyTokenAllowance: usersTable.monthlyTokenAllowance,
			tokensUsedThisMonth: usersTable.tokensUsedThisMonth,
			freeTokensUsed: usersTable.freeTokensUsed,
			lastMonthlyReset: usersTable.lastMonthlyReset,
		})
		.from(usersTable)
		.where(eq(usersTable.id, userId))
		.limit(1);

	if (!user) throw ApiError.notFound('User not found');

	if (user.planType === 'pro') {
		return {
				monthlyTokenAllowance: user.monthlyTokenAllowance,
				tokensUsedThisMonth: user.tokensUsedThisMonth,
				lastMonthlyReset: user.lastMonthlyReset,
		};
	}

	const emailHash = hashLifetimeTokenGrantIdentity(user.email);
	await db
		.insert(lifetimeTokenGrantsTable)
		.values({ emailHash, tokensUsed: user.freeTokensUsed })
		.onConflictDoNothing();
	await db
		.update(lifetimeTokenGrantsTable)
		.set({
			tokensUsed: sql`greatest(${lifetimeTokenGrantsTable.tokensUsed}, ${user.freeTokensUsed})`,
			updatedAt: now,
		})
		.where(eq(lifetimeTokenGrantsTable.emailHash, emailHash));
	const [grant] = await db
		.select({ tokensUsed: lifetimeTokenGrantsTable.tokensUsed })
		.from(lifetimeTokenGrantsTable)
		.where(eq(lifetimeTokenGrantsTable.emailHash, emailHash))
		.limit(1);
	if (!grant) throw ApiError.internal('Unable to load the free token grant');

	return {
		monthlyTokenAllowance: FREE_LIFETIME_TOKEN_ALLOWANCE,
		tokensUsedThisMonth: grant.tokensUsed,
		lastMonthlyReset: user.lastMonthlyReset,
	};
};

export const checkAndResetUserQuotas = async (
	userId: string,
	now = new Date(),
) => {
	const db = getDb();
	const monthlyCutoff = new Date(now.getTime() - THIRTY_DAY_MS);

	await expirePastDueProAccess(userId, now);

	await db
		.update(usersTable)
		.set({ tokensUsedThisMonth: 0, lastMonthlyReset: now })
		.where(
			and(
				eq(usersTable.id, userId),
				eq(usersTable.planType, 'pro'),
				lte(usersTable.lastMonthlyReset, monthlyCutoff),
			),
		);
};

export const getConversationWithMessages = async (
	userId: string,
	conversationId: string,
) => {
	const db = getDb();
	const [conversation] = await db
		.select()
		.from(conversationsTable)
		.where(
			and(
				eq(conversationsTable.id, conversationId),
				eq(conversationsTable.userId, userId),
			),
		)
		.limit(1);

	if (!conversation) throw ApiError.notFound('Conversation not found');

	const messages = await db
		.select()
		.from(messagesTable)
		.where(
			and(
				eq(messagesTable.conversationId, conversationId),
				eq(messagesTable.userId, userId),
			),
		)
		.orderBy(asc(messagesTable.createdAt), asc(messagesTable.id));

	return { ...conversation, messages };
};

export const listConversations = async (userId: string) =>
	getDb()
		.select()
		.from(conversationsTable)
		.where(eq(conversationsTable.userId, userId))
		.orderBy(desc(conversationsTable.updatedAt));

export const listConversationsPage = async (
	userId: string,
	offset: number,
	pageSize: number,
) => {
	const results = await getDb()
		.select()
		.from(conversationsTable)
		.where(eq(conversationsTable.userId, userId))
		.orderBy(desc(conversationsTable.updatedAt), desc(conversationsTable.id))
		.limit(pageSize + 1)
		.offset(offset);
	const conversations = results.slice(0, pageSize);

	return {
		conversations,
		hasMore: results.length > pageSize,
		nextOffset: offset + conversations.length,
	};
};

export const searchConversations = async (
	userId: string,
	rawQuery: string,
	limit = 20,
): Promise<ConversationSearchResult[]> => {
	const query = rawQuery.trim();
	if (query.length < 2) return [];

	const escapedQuery = query.replace(/[\\%_]/gu, '\\$&');
	const pattern = `%${escapedQuery}%`;
	const resultLimit = Math.min(Math.max(Math.trunc(limit) || 1, 1), 50);
	const results = await getDb().execute<ConversationSearchRow>(sql`
		WITH search_context AS (
			SELECT
				${query}::text AS query_text,
				websearch_to_tsquery('simple', ${query}) AS search_terms
		),
		title_matches AS (
			SELECT
				conversations.id,
				conversations.title,
				conversations.updated_at,
				NULL::text AS matched_snippet,
				1 AS title_priority,
				ts_rank(
					to_tsvector('simple', conversations.title),
					search_context.search_terms
				) AS text_rank,
				public.similarity(conversations.title, search_context.query_text) AS trigram_rank
			FROM conversations
			CROSS JOIN search_context
			WHERE conversations.user_id = ${userId}
				AND conversations.title ILIKE ${pattern}
		),
		message_matches AS (
			SELECT
				conversations.id,
				conversations.title,
				conversations.updated_at,
				substring(
					messages.content
					FROM greatest(
						1,
						position(
							lower(search_context.query_text)
							IN lower(messages.content)
						) - 72
					)
					FOR 180
				) AS matched_snippet,
				0 AS title_priority,
				ts_rank(
					to_tsvector('simple', messages.content),
					search_context.search_terms
				) AS text_rank,
				public.similarity(messages.content, search_context.query_text) AS trigram_rank
			FROM conversations
			INNER JOIN messages
				ON messages.conversation_id = conversations.id
				AND messages.user_id = conversations.user_id
			CROSS JOIN search_context
			WHERE conversations.user_id = ${userId}
				AND messages.user_id = ${userId}
				AND messages.role IN ('user', 'assistant')
				AND messages.content ILIKE ${pattern}
		),
		matches AS (
			SELECT * FROM title_matches
			UNION ALL
			SELECT * FROM message_matches
		),
		ranked_matches AS (
			SELECT
				matches.*,
				row_number() OVER (
					PARTITION BY matches.id
					ORDER BY
						matches.title_priority DESC,
						matches.text_rank DESC,
						matches.trigram_rank DESC,
						matches.updated_at DESC
				) AS match_position
			FROM matches
		)
		SELECT
			ranked_matches.id,
			ranked_matches.title,
			ranked_matches.matched_snippet AS "matchedSnippet"
		FROM ranked_matches
		WHERE ranked_matches.match_position = 1
		ORDER BY
			ranked_matches.title_priority DESC,
			ranked_matches.text_rank DESC,
			ranked_matches.trigram_rank DESC,
			ranked_matches.updated_at DESC
		LIMIT ${resultLimit}
	`);

	return results.map((result) => ({
		id: result.id,
		title: result.title,
		matchedSnippet: result.matchedSnippet,
	}));
};

export const createConversation = async (
	userId: string,
	input: CreateConversationInput,
) => {
	const model = input.defaultModel ?? DEFAULT_MODEL;
	await assertModelAccess(userId, model);
	const [conversation] = await getDb()
		.insert(conversationsTable)
		.values({
			userId,
			title: input.title ?? 'New Chat',
			defaultModel: model,
		})
		.returning();

	if (!conversation) throw ApiError.internal('Unable to create conversation');
	return conversation;
};

export const updateConversation = async (
	userId: string,
	conversationId: string,
	input: UpdateConversationInput,
) => {
	if (input.title === undefined && input.defaultModel === undefined) {
		throw ApiError.badRequest('Provide a conversation title or model to update');
	}
	if (input.defaultModel) await assertModelAccess(userId, input.defaultModel);

	const [conversation] = await getDb()
		.update(conversationsTable)
		.set({ ...input, updatedAt: new Date() })
		.where(
			and(
				eq(conversationsTable.id, conversationId),
				eq(conversationsTable.userId, userId),
			),
		)
		.returning();

	if (!conversation) throw ApiError.notFound('Conversation not found');
	return conversation;
};

export const setInitialConversationTitleIfDefault = async (
	userId: string,
	conversationId: string,
	title: string,
): Promise<string | null> => {
	const normalizedTitle = title.trim();
	if (!normalizedTitle || normalizedTitle === DEFAULT_CONVERSATION_TITLE) {
		return null;
	}

	const [conversation] = await getDb()
		.update(conversationsTable)
		.set({ title: normalizedTitle, updatedAt: new Date() })
		.where(
			and(
				eq(conversationsTable.id, conversationId),
				eq(conversationsTable.userId, userId),
				eq(conversationsTable.title, DEFAULT_CONVERSATION_TITLE),
			),
		)
		.returning({ title: conversationsTable.title });

	return conversation?.title ?? null;
};

export const editConversationPrompt = async (
	userId: string,
	conversationId: string,
	messageId: string,
	input: EditMessageInput,
) => {
	const db = getDb();
	return db.transaction(async (tx) => {
		const [conversation] = await tx
			.select({ id: conversationsTable.id })
			.from(conversationsTable)
			.where(
				and(
					eq(conversationsTable.id, conversationId),
					eq(conversationsTable.userId, userId),
				),
			)
			.limit(1);
		if (!conversation) throw ApiError.notFound('Conversation not found');

		const messages = await tx
			.select({ id: messagesTable.id, role: messagesTable.role })
			.from(messagesTable)
			.where(
				and(
					eq(messagesTable.conversationId, conversationId),
					eq(messagesTable.userId, userId),
				),
			)
			.orderBy(asc(messagesTable.createdAt), asc(messagesTable.id));
		const promptIndex = messages.findIndex(
			(message) => message.id === messageId && message.role === 'user',
		);
		if (promptIndex < 0) throw ApiError.notFound('User prompt not found');

		const responseIds: string[] = [];
		for (const message of messages.slice(promptIndex + 1)) {
			if (message.role === 'user') break;
			if (message.role === 'assistant' || message.role === 'tool') {
				responseIds.push(message.id);
			}
		}

		const [updatedPrompt] = await tx
			.update(messagesTable)
			.set({ content: input.content })
			.where(
				and(
					eq(messagesTable.id, messageId),
					eq(messagesTable.conversationId, conversationId),
					eq(messagesTable.userId, userId),
					eq(messagesTable.role, 'user'),
				),
			)
			.returning({ id: messagesTable.id, content: messagesTable.content });
		if (!updatedPrompt) throw ApiError.notFound('User prompt not found');

		if (responseIds.length > 0) {
			await tx
				.delete(messagesTable)
				.where(
					and(
						eq(messagesTable.conversationId, conversationId),
						eq(messagesTable.userId, userId),
						inArray(messagesTable.id, responseIds),
					),
				);
		}

		await tx
			.update(conversationsTable)
			.set({ updatedAt: new Date() })
			.where(eq(conversationsTable.id, conversationId));

		return { prompt: updatedPrompt, deletedMessageIds: responseIds };
	});
};

export const deleteConversation = async (
	userId: string,
	conversationId: string,
) => {
	const [conversation] = await getDb()
		.delete(conversationsTable)
		.where(
			and(
				eq(conversationsTable.id, conversationId),
				eq(conversationsTable.userId, userId),
			),
		)
		.returning({ id: conversationsTable.id });

	if (!conversation) throw ApiError.notFound('Conversation not found');
	return conversation;
};

export const prepareChatCompletion = async (
	userId: string,
	input: SendMessageInput,
): Promise<PreparedChatCompletion> => {
	const quota = await getUserQuotaStatus(userId);
	throwIfQuotaExceeded(quota);

	const db = getDb();
	let conversationModel: string = DEFAULT_MODEL;

	if (input.conversationId) {
		const [conversation] = await db
			.select({ defaultModel: conversationsTable.defaultModel })
			.from(conversationsTable)
			.where(
				and(
					eq(conversationsTable.id, input.conversationId),
					eq(conversationsTable.userId, userId),
				),
			)
			.limit(1);

		if (!conversation) throw ApiError.notFound('Conversation not found');
		conversationModel = conversation.defaultModel;
	}

	const model = input.model ?? conversationModel;
	await assertModelAccess(userId, model);

	return db.transaction(async (tx) => {
		let conversationId = input.conversationId;
		let priorMessages: Array<{
			role: 'system' | 'user' | 'assistant' | 'tool';
			content: string;
		}> = [];
		let shouldGenerateTitle = !conversationId;

		if (conversationId) {
			const [conversation] = await tx
				.select({
					id: conversationsTable.id,
					title: conversationsTable.title,
				})
				.from(conversationsTable)
				.where(
					and(
						eq(conversationsTable.id, conversationId),
						eq(conversationsTable.userId, userId),
					),
				)
				.limit(1);
			if (!conversation) throw ApiError.notFound('Conversation not found');

			priorMessages = await tx
				.select({ role: messagesTable.role, content: messagesTable.content })
				.from(messagesTable)
				.where(
					and(
						eq(messagesTable.conversationId, conversationId),
						eq(messagesTable.userId, userId),
					),
				)
				.orderBy(asc(messagesTable.createdAt), asc(messagesTable.id));
			shouldGenerateTitle =
				conversation.title === DEFAULT_CONVERSATION_TITLE &&
				priorMessages.length === 0;
			priorMessages = priorMessages.filter((message) => message.role !== 'tool');
		}

		const messages = buildGuardrailedChatPrompt([
			...priorMessages,
			{ role: 'user', content: input.content },
		]);
		if (input.attachments?.length) {
			for (let index = messages.length - 1; index >= 0; index -= 1) {
				if (messages[index].role === 'user') {
					messages[index] = {
						...messages[index],
						content: toCompletionContent(
							input.content,
							input.attachments,
						),
					};
					break;
				}
			}
		}

		const promptBudget = estimatePromptTokenBudget(messages);
		const availableTokens =
			quota.monthlyTokenAllowance - quota.tokensUsedThisMonth - promptBudget;
		const maxCompletionTokens = Math.min(4096, availableTokens);
		if (maxCompletionTokens < MIN_COMPLETION_TOKENS) {
			throw new ApiError(
				429,
				'Token allowance exceeded. Upgrade to Pro to continue.',
				{ code: 'MONTHLY_QUOTA_EXCEEDED', ...quota },
			);
		}

		if (conversationId && input.model && input.model !== conversationModel) {
			await tx
				.update(conversationsTable)
				.set({ defaultModel: model })
				.where(eq(conversationsTable.id, conversationId));
		}
		if (!conversationId) {
			const [conversation] = await tx
				.insert(conversationsTable)
				.values({ userId, defaultModel: model })
				.returning({ id: conversationsTable.id });
			if (!conversation) throw ApiError.internal('Unable to create conversation');
			conversationId = conversation.id;
		}

		await tx.insert(messagesTable).values({
			conversationId,
			userId,
			role: 'user',
			content: input.content,
			model,
		});
		await tx
			.update(conversationsTable)
			.set({ updatedAt: new Date() })
			.where(eq(conversationsTable.id, conversationId));

		return {
			conversationId,
			model,
			messages: toOpenRouterChatMessages(messages),
			quota,
			promptBudget,
			maxCompletionTokens,
			shouldGenerateTitle,
		};
	});
};

export const finalizeAssistantCompletion = async (
	userId: string,
	input: RecordAssistantMessageInput,
) => {
	const promptTokens = input.promptTokens;
	const completionTokens = input.completionTokens;
	const totalTokens =
		input.totalTokens > 0 ? input.totalTokens : promptTokens + completionTokens;
	const db = getDb();
	await checkAndResetUserQuotas(userId);

	const message = await db.transaction(async (tx) => {
		const [account] = await tx
			.select({
				planType: usersTable.planType,
				email: usersTable.email,
				monthlyTokenAllowance: usersTable.monthlyTokenAllowance,
				tokensUsedThisMonth: usersTable.tokensUsedThisMonth,
				freeTokensUsed: usersTable.freeTokensUsed,
				lastMonthlyReset: usersTable.lastMonthlyReset,
			})
			.from(usersTable)
			.where(eq(usersTable.id, userId))
			.limit(1);
		if (!account) throw ApiError.notFound('User not found');

		let quota: UserQuotaStatus;
		if (account.planType === 'free') {
			const emailHash = hashLifetimeTokenGrantIdentity(account.email);
			await tx
				.insert(lifetimeTokenGrantsTable)
				.values({ emailHash, tokensUsed: account.freeTokensUsed })
				.onConflictDoNothing();
			await tx
				.update(lifetimeTokenGrantsTable)
				.set({
					tokensUsed: sql`greatest(${lifetimeTokenGrantsTable.tokensUsed}, ${account.freeTokensUsed})`,
					updatedAt: new Date(),
				})
				.where(eq(lifetimeTokenGrantsTable.emailHash, emailHash));

			const [grant] = await tx
				.update(lifetimeTokenGrantsTable)
				.set({
					tokensUsed: sql`${lifetimeTokenGrantsTable.tokensUsed} + ${totalTokens}`,
					updatedAt: new Date(),
				})
				.where(
					and(
						eq(lifetimeTokenGrantsTable.emailHash, emailHash),
						sql`${lifetimeTokenGrantsTable.tokensUsed} + ${totalTokens} <= ${FREE_LIFETIME_TOKEN_ALLOWANCE}`,
					),
				)
				.returning({ tokensUsed: lifetimeTokenGrantsTable.tokensUsed });
			if (!grant) {
				throw new ApiError(
					429,
					'Token allowance exceeded. Upgrade to Pro to continue.',
					{ code: 'MONTHLY_QUOTA_EXCEEDED' },
				);
			}

			const [updatedUser] = await tx
				.update(usersTable)
				.set({ freeTokensUsed: grant.tokensUsed })
				.where(
					and(
						eq(usersTable.id, userId),
						eq(usersTable.planType, 'free'),
					),
				)
				.returning({ lastMonthlyReset: usersTable.lastMonthlyReset });
			if (!updatedUser) {
				throw ApiError.conflict('Your plan changed while processing. Please retry.');
			}

			quota = {
				monthlyTokenAllowance: FREE_LIFETIME_TOKEN_ALLOWANCE,
				tokensUsedThisMonth: grant.tokensUsed,
				lastMonthlyReset: updatedUser.lastMonthlyReset,
			};
		} else {
			const [updatedUser] = await tx
				.update(usersTable)
				.set({
					tokensUsedThisMonth: sql`${usersTable.tokensUsedThisMonth} + ${totalTokens}`,
				})
				.where(
					and(
						eq(usersTable.id, userId),
						eq(usersTable.planType, 'pro'),
						sql`${usersTable.tokensUsedThisMonth} + ${totalTokens} <= ${usersTable.monthlyTokenAllowance}`,
					),
				)
				.returning({
					monthlyTokenAllowance: usersTable.monthlyTokenAllowance,
					tokensUsedThisMonth: usersTable.tokensUsedThisMonth,
					lastMonthlyReset: usersTable.lastMonthlyReset,
				});
			if (!updatedUser) {
				throw new ApiError(
					429,
					'Token allowance exceeded. Upgrade to Pro to continue.',
					{ code: 'MONTHLY_QUOTA_EXCEEDED' },
				);
			}
			quota = updatedUser;
		}

		const [conversation] = await tx
			.select({ id: conversationsTable.id })
			.from(conversationsTable)
			.where(
				and(
					eq(conversationsTable.id, input.conversationId),
					eq(conversationsTable.userId, userId),
				),
			)
			.limit(1);

		let assistantMessage: ChatMessage | undefined;
		if (conversation) {
			const [insertedMessage] = await tx
				.insert(messagesTable)
				.values({
					conversationId: input.conversationId,
					userId,
					role: 'assistant',
					content: input.content,
					model: input.model,
					promptTokens,
					completionTokens,
					totalTokens,
					metadata: input.metadata ?? undefined,
				})
				.returning();
			if (!insertedMessage) {
				throw ApiError.internal('Unable to persist assistant response');
			}
			assistantMessage = insertedMessage;

			await tx
				.update(conversationsTable)
				.set({ updatedAt: new Date() })
				.where(eq(conversationsTable.id, input.conversationId));
		}

		return {
			message: assistantMessage ?? null,
			quota,
		};
	});

	return message;
};
