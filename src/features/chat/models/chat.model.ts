import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { conversationsTable, messagesTable } from '@/db/chat.schema';

// ==================== ENUMS & TYPES ====================
export const messageRoles = ['system', 'user', 'assistant', 'tool'] as const;
export type MessageRole = (typeof messageRoles)[number];

// ==================== DRIZZLE-ZOD BASE SCHEMAS ====================
export const selectConversationSchema = createSelectSchema(conversationsTable);
export const insertConversationSchema = createInsertSchema(conversationsTable, {
	title: z.string().min(1, 'Title cannot be empty').max(255),
	defaultModel: z.string().min(1).max(120),
});

export const selectMessageSchema = createSelectSchema(messagesTable);
export const insertMessageSchema = createInsertSchema(messagesTable, {
	content: z.string().min(1, 'Message content cannot be empty'),
	model: z.string().max(120).optional().nullable(),
	promptTokens: z.number().int().min(0),
	completionTokens: z.number().int().min(0),
	totalTokens: z.number().int().min(0),
});

// ==================== API REQUEST VALIDATION SCHEMAS ====================

// 1. Create a new conversation
export const createConversationSchema = z.object({
	title: z.string().trim().min(1).max(255).optional(),
	defaultModel: z.string().trim().min(1).max(120).optional(),
});

// 2. Rename / update conversation settings
export const updateConversationSchema = z.object({
	title: z.string().trim().min(1, 'Title is required').max(255).optional(),
	defaultModel: z.string().trim().min(1).max(120).optional(),
});

export const editMessageSchema = z.object({
	content: z.string().trim().min(1, 'Prompt cannot be empty').max(32000),
}).superRefine(({ content }, context) => {
	if (content.split(/\s+/u).filter(Boolean).length > 1_000) {
		context.addIssue({
			code: 'custom',
			message: 'A message can contain up to 1,000 words.',
			path: ['content'],
		});
	}
});

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const MAX_ENCODED_FILE_LENGTH = 14_000_000;
const MAX_TEXT_FILE_LENGTH = 20_000;
const SUPPORTED_TEXT_FILENAME =
	/\.(txt|md|csv|json|ts|tsx|js|jsx|py|cpp|c|h|sql|html|css)$/i;

const attachmentFilename = z.string().min(1).max(255);
const attachmentSize = z.number().int().min(0).max(MAX_ATTACHMENT_SIZE);
const base64DataUrl = (mimeType: string) =>
	z
		.string()
		.max(MAX_ENCODED_FILE_LENGTH)
		.regex(new RegExp(`^data:${mimeType};base64,[A-Za-z0-9+/]*={0,2}$`));

const binaryAttachment = <
	T extends 'image' | 'pdf',
>(type: T, mimeTypePattern: string) =>
	z
		.object({
			type: z.literal(type),
			filename: attachmentFilename,
			mimeType: z.string().regex(new RegExp(mimeTypePattern, 'i')),
			size: attachmentSize,
			dataUrl: base64DataUrl(mimeTypePattern),
		})
		.superRefine((attachment, context) => {
			const base64 = attachment.dataUrl.slice(
				attachment.dataUrl.indexOf(',') + 1,
			);
			const dataUrlMimeType = attachment.dataUrl.slice(
				5,
				attachment.dataUrl.indexOf(';'),
			);
			const decodedSize = Buffer.from(base64, 'base64').byteLength;
			if (dataUrlMimeType.toLowerCase() !== attachment.mimeType.toLowerCase()) {
				context.addIssue({
					code: 'custom',
					message: 'Attachment MIME type does not match its data.',
					path: ['dataUrl'],
				});
			}
			if (decodedSize > MAX_ATTACHMENT_SIZE || decodedSize !== attachment.size) {
				context.addIssue({
					code: 'custom',
					message: 'Attachment size is invalid or exceeds 10 MB.',
					path: ['size'],
				});
			}
		});

export const chatAttachmentSchema = z.discriminatedUnion('type', [
	binaryAttachment('image', 'image/[a-zA-Z0-9.+-]+'),
	binaryAttachment('pdf', 'application/pdf'),
	z.object({
		type: z.literal('text'),
		filename: attachmentFilename,
		mimeType: z.string().max(120),
		size: attachmentSize,
		text: z.string().max(MAX_TEXT_FILE_LENGTH + 100),
	}).refine((attachment) => SUPPORTED_TEXT_FILENAME.test(attachment.filename), {
		message: 'Unsupported text attachment file type.',
		path: ['filename'],
	}),
]);

export type ChatAttachmentInput = z.infer<typeof chatAttachmentSchema>;

export interface ChatAttachmentPreview {
	type: 'image' | 'pdf' | 'text';
	filename: string;
	mimeType: string;
	size: number;
	dataUrl?: string;
}

// 3. Send a chat message / trigger completion
export const sendMessageSchema = z.object({
	conversationId: z.string().uuid('Invalid conversation ID').optional(),
	content: z.string().trim().max(32000),
	model: z.string().trim().min(1).max(120).optional(),
	attachments: z.array(chatAttachmentSchema).optional(),
}).superRefine(({ content, attachments }, context) => {
	const wordCount = content.split(/\s+/u).filter(Boolean).length;
	if (wordCount > 1_000) {
		context.addIssue({
			code: 'custom',
			message: 'A message can contain up to 1,000 words.',
			path: ['content'],
		});
	}
	if (!content && !attachments?.length) {
		context.addIssue({
			code: 'custom',
			message: 'A prompt or at least one attachment is required.',
			path: ['content'],
		});
	}
});

// 4. Record assistant usage & persist response
export const recordAssistantMessageSchema = z.object({
	conversationId: z.string().uuid('Invalid conversation ID'),
	content: z.string(),
	model: z.string().trim().min(1).max(120),
	promptTokens: z.number().int().min(0).default(0),
	completionTokens: z.number().int().min(0).default(0),
	totalTokens: z.number().int().min(0).default(0),
	metadata: z.record(z.string(), z.unknown()).optional().nullable(),
});

// ==================== TYPE EXPORTS ====================
export type Conversation = z.infer<typeof selectConversationSchema>;
export type NewConversation = z.infer<typeof insertConversationSchema>;
export type ChatMessage = z.infer<typeof selectMessageSchema>;
export type NewChatMessage = z.infer<typeof insertMessageSchema>;

export interface ConversationSearchResult {
	id: string;
	title: string;
	matchedSnippet: string | null;
}

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>;
export type EditMessageInput = z.infer<typeof editMessageSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type RecordAssistantMessageInput = z.infer<
	typeof recordAssistantMessageSchema
>;
