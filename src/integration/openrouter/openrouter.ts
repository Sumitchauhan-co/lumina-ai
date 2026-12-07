import { OpenRouter } from '@openrouter/sdk';
import type { ChatContentItems, ChatMessages } from '@openrouter/sdk/models';

const client = new OpenRouter({
	apiKey: process.env.OPENROUTER_API_KEY ?? '',
	httpReferer: process.env.NEXT_PUBLIC_URL,
	appTitle: 'Lumina AI',
});

export const ALLOWED_MODELS = {
	freeFast: 'openai/gpt-4o-mini',
	proOmni: 'openai/gpt-4o',
	proBalanced: 'anthropic/claude-haiku-4.5',
	proReasoning: 'google/gemini-2.5-flash',
} as const;

export type AllowedModelId =
	(typeof ALLOWED_MODELS)[keyof typeof ALLOWED_MODELS];

export type ChatCompletionContentPart =
	| { type: 'text'; text: string }
	| { type: 'image_url'; image_url: { url: string } }
	| { type: 'file'; file: { filename: string; file_data: string } };

export interface OpenRouterPromptMessage {
	role: 'system' | 'user' | 'assistant' | 'tool';
	content: string | ChatCompletionContentPart[];
}

export type OpenRouterChatMessage = Extract<
	ChatMessages,
	{ role: 'system' | 'user' | 'assistant' }
>;

export interface OpenRouterTokenUsage {
	promptTokens: number;
	completionTokens: number;
	totalTokens: number;
}

const textTokenCount = (text: string) =>
	text.length === 0
		? 0
		: Math.max(1, Math.ceil(Buffer.byteLength(text, 'utf8') / 4));

export const estimateTextTokens = textTokenCount;

export const estimatePromptTokenBudget = (
	messages: readonly Pick<OpenRouterPromptMessage, 'content'>[],
) =>
	messages.reduce((total, message) => {
		const contentTokens =
			typeof message.content === 'string'
				? textTokenCount(message.content)
				: message.content.reduce(
						(sum, part) =>
							sum +
							(part.type === 'text' ? textTokenCount(part.text) : 512),
						0,
					);
		return total + contentTokens + 6;
	}, 0);

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
	typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: undefined;

const tokenCount = (value: unknown): number | undefined =>
	typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
		? value
		: undefined;

const firstTokenCount = (
	record: Record<string, unknown>,
	keys: string[],
): number | undefined => {
	for (const key of keys) {
		const count = tokenCount(record[key]);
		if (count !== undefined) return count;
	}
	return undefined;
};

export const extractOpenRouterUsage = (
	value: unknown,
): OpenRouterTokenUsage | undefined => {
	const record = asRecord(value);
	if (!record) return undefined;
	const response = asRecord(record.response);
	const usage =
		asRecord(record.usage) ?? asRecord(response?.usage) ?? record;
	const promptTokens = firstTokenCount(usage, [
		'prompt_tokens',
		'promptTokens',
		'input_tokens',
		'inputTokens',
	]);
	const completionTokens = firstTokenCount(usage, [
		'completion_tokens',
		'completionTokens',
		'output_tokens',
		'outputTokens',
	]);
	if (promptTokens === undefined || completionTokens === undefined) {
		return undefined;
	}

	return {
		promptTokens,
		completionTokens,
		totalTokens:
			firstTokenCount(usage, ['total_tokens', 'totalTokens']) ??
			promptTokens + completionTokens,
	};
};

const toSdkContent = (parts: ChatCompletionContentPart[]): ChatContentItems[] =>
	parts.map((part) => {
		if (part.type === 'text') return part;
		if (part.type === 'image_url') {
			return { type: 'image_url', imageUrl: part.image_url };
		}
		return {
			type: 'file',
			file: {
				filename: part.file.filename,
				fileData: part.file.file_data,
			},
		};
	});

export const toOpenRouterChatMessages = (
	messages: readonly OpenRouterPromptMessage[],
): OpenRouterChatMessage[] =>
	messages.map((message) => {
		if (message.role === 'tool') {
			throw new Error('Tool messages are not supported in chat prompts');
		}
		if (message.role === 'user') {
			return {
				role: message.role,
				content:
					typeof message.content === 'string'
						? message.content
						: toSdkContent(message.content),
			};
		}
		if (typeof message.content !== 'string') {
			throw new Error('Only user messages can contain attachments');
		}
		return { role: message.role, content: message.content };
	});

export const createChatCompletionStream = (params: {
	model: string;
	messages: OpenRouterChatMessage[];
	maxCompletionTokens: number;
	hasPdfAttachment: boolean;
	signal?: AbortSignal;
}) =>
	client.chat.send(
		{
			chatRequest: {
				model: params.model,
				messages: params.messages,
				maxCompletionTokens: params.maxCompletionTokens,
				stream: true,
				streamOptions: { includeUsage: true },
				...(params.hasPdfAttachment
					? {
							plugins: [
								{ id: 'file-parser', pdf: { engine: 'cloudflare-ai' } },
							],
						}
					: {}),
			},
		},
		{ timeoutMs: 300_000, signal: params.signal },
	);
