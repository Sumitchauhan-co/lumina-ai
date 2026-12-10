import axios from 'axios';
import { useRouter } from 'next/navigation';
import {
	useCallback,
	useEffect,
	useRef,
	useState,
	type KeyboardEvent,
	type MouseEvent,
	type RefObject,
	type SyntheticEvent,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { LLMModel } from '@/components/chat/PromptInput';
import type {
	ChatAttachmentInput,
	ChatAttachmentPreview,
	ConversationSearchResult,
} from '@/features/chat/models/chat.model';
import { usePushNotifications } from '@/features/notifications/hooks/usePushNotifications';
import { useAuthStore, useChatStore } from '@/store/store';
import api from '@/utils/api';

export interface ChatConversation {
	id: string;
	title: string;
	defaultModel: string;
	updatedAt: string;
}

export interface ChatMessageRecord {
	id: string;
	role: 'user' | 'assistant' | 'system' | 'tool';
	content: string;
	model: string | null;
	createdAt: string;
}

export interface ChatConversationDetails extends ChatConversation {
	messages: ChatMessageRecord[];
}

export interface WorkspaceMessage {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	timestamp: string;
	model?: string;
	attachments?: ChatAttachmentPreview[];
}

export interface WorkspaceChatItem {
	id: string;
	title: string;
	model: string;
	active?: boolean;
}

export interface WorkspaceChatHistorySection {
	timeframe: string;
	chats: WorkspaceChatItem[];
}

interface ApiEnvelope<T> {
	success: boolean;
	message?: string;
	data: T;
}

interface ConversationPage {
	conversations: ChatConversation[];
	hasMore: boolean;
	nextOffset: number;
}

export type ChatStreamEvent =
	| { type: 'meta'; conversationId: string; model: string }
	| { type: 'title'; conversationId: string; title: string }
	| { type: 'delta'; content: string }
	| { type: 'done'; usage?: { totalTokens?: number } }
	| { type: 'error'; message: string; code?: string };

export interface SendChatMessageInput {
	conversationId?: string;
	content: string;
	attachments?: ChatAttachmentInput[];
	model: string;
	signal?: AbortSignal;
	onEvent: (event: ChatStreamEvent) => void;
}

export class ChatRequestError extends Error {
	code?: string;
	details: Record<string, unknown> | null;

	constructor(
		message: string,
		code?: string,
		details: Record<string, unknown> | null = null,
	) {
		super(message);
		this.name = 'ChatRequestError';
		this.code = code;
		this.details = details;
	}
}

export const AVAILABLE_CHAT_MODELS: LLMModel[] = [
	{
		id: 'openai/gpt-4o-mini',
		name: 'GPT-4o Mini',
		description: 'Fast answers for everyday tasks.',
		tier: 'Free',
	},
	{
		id: 'openai/gpt-4o',
		name: 'GPT-4o',
		description: 'Flagship reasoning for complex work.',
		tier: 'Pro',
	},
	{
		id: 'anthropic/claude-haiku-4.5',
		name: 'Claude Haiku 4.5',
		description: 'Quick, capable responses for writing and analysis.',
		tier: 'Pro',
	},
	{
		id: 'google/gemini-2.5-flash',
		name: 'Gemini 2.5 Flash',
		description: 'Fast multimodal reasoning for complex requests.',
		tier: 'Pro',
	},
];

const MAX_TEXT_FILE_LENGTH = 20_000;
const TEXT_FILE_EXTENSIONS = new Set([
	'.txt',
	'.md',
	'.csv',
	'.json',
	'.ts',
	'.tsx',
	'.js',
	'.jsx',
	'.py',
	'.cpp',
	'.c',
	'.h',
	'.sql',
	'.html',
	'.css',
]);

const asRecord = (value: unknown): Record<string, unknown> | null =>
	typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;

const errorFrom = (error: unknown): ChatRequestError => {
	if (error instanceof ChatRequestError) return error;
	if (!axios.isAxiosError(error)) {
		return new ChatRequestError(
			error instanceof Error ? error.message : 'The chat request failed.',
		);
	}

	let payload: unknown = error.response?.data;
	if (typeof payload === 'string') {
		try {
			payload = JSON.parse(payload) as unknown;
		} catch {
			payload = null;
		}
	}
	const record = asRecord(payload);
	const details = asRecord(record?.errors);
	return new ChatRequestError(
		typeof record?.message === 'string'
			? record.message
			: 'The chat request failed. Please try again.',
		typeof details?.code === 'string' ? details.code : undefined,
		details,
	);
};

const readFileAsDataUrl = (file: File, mimeType?: string) =>
	new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === 'string') {
				resolve(
					mimeType
						? reader.result.replace(
								/^data:[^;,]*;base64,/,
								`data:${mimeType};base64,`,
							)
						: reader.result,
				);
			} else reject(new Error(`Could not read ${file.name}.`));
		};
		reader.onerror = () =>
			reject(reader.error ?? new Error(`Could not read ${file.name}.`));
		reader.readAsDataURL(file);
	});

const serializeAttachment = async (
	file: File,
): Promise<ChatAttachmentInput> => {
	const extension = file.name.includes('.')
		? file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
		: '';

	if (file.type === 'application/pdf' || (!file.type && extension === '.pdf')) {
		return {
			type: 'pdf',
			filename: file.name,
			mimeType: 'application/pdf',
			size: file.size,
			dataUrl: await readFileAsDataUrl(file, 'application/pdf'),
		};
	}
	if (file.type.startsWith('image/')) {
		return {
			type: 'image',
			filename: file.name,
			mimeType: file.type,
			size: file.size,
			dataUrl: await readFileAsDataUrl(file),
		};
	}
	if (TEXT_FILE_EXTENSIONS.has(extension)) {
		const text = await file.text();
		const truncated = text.length > MAX_TEXT_FILE_LENGTH;
		return {
			type: 'text',
			filename: file.name,
			mimeType: file.type || 'text/plain',
			size: file.size,
			text: `${text.slice(0, MAX_TEXT_FILE_LENGTH)}${truncated ? '\n[File content truncated at 20,000 characters.]' : ''}`,
		};
	}
	throw new Error(`${file.name} is not a supported file type.`);
};

const formatTime = (value: string | Date) => {
	const date = value instanceof Date ? value : new Date(value);
	return Number.isNaN(date.getTime())
		? ''
		: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const toHistory = (
	conversations: ChatConversation[],
	activeId: string | null,
): WorkspaceChatHistorySection[] => {
	if (!conversations.length) return [];
	return [
		{
			timeframe: 'Recent',
			chats: conversations.map((conversation) => ({
				id: conversation.id,
				title: conversation.title || 'New conversation',
				model: conversation.defaultModel,
				active: conversation.id === activeId,
			})),
		},
	];
};

const conversationKeys = {
	all: ['chat', 'conversations'] as const,
	detail: (id: string) => ['chat', 'conversation', id] as const,
	search: (query: string) =>
		['chat', 'conversations', 'search', query] as const,
};

export function useConversations(enabled = true) {
	return useQuery({
		queryKey: conversationKeys.all,
		enabled,
		queryFn: async () => {
			const response =
				await api.get<ApiEnvelope<ChatConversation[]>>('/api/conversations');
			return Array.isArray(response.data?.data) ? response.data.data : [];
		},
	});
}

export function useConversation(conversationId: string | null) {
	return useQuery({
		queryKey: conversationKeys.detail(conversationId ?? ''),
		enabled: Boolean(conversationId),
		queryFn: async () => {
			if (!conversationId) return null;
			const response = await api.get<ApiEnvelope<ChatConversationDetails>>(
				`/api/conversations/${conversationId}`,
			);
			return response.data?.data ?? null;
		},
	});
}

export function useSearchConversations(query: string, enabled = true) {
	const trimmed = query.trim();
	return useQuery({
		queryKey: conversationKeys.search(trimmed),
		enabled: enabled && trimmed.length >= 2,
		staleTime: 30_000,
		queryFn: async ({ signal }) => {
			const response = await api.get<{ results: ConversationSearchResult[] }>(
				'/api/conversations/search',
				{ params: { q: trimmed }, signal },
			);
			return Array.isArray(response.data?.results) ? response.data.results : [];
		},
	});
}

export function useCreateConversation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (input: { title?: string; defaultModel?: string }) => {
			const response = await api.post<ApiEnvelope<ChatConversation>>(
				'/api/conversations',
				input,
			);
			return response.data.data;
		},
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
	});
}

export function useRenameConversation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (input: { conversationId: string; title: string }) => {
			const response = await api.patch<ApiEnvelope<ChatConversation>>(
				`/api/conversations/${input.conversationId}`,
				{ title: input.title },
			);
			return response.data.data;
		},
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
	});
}

export function useEditChatMessage() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (input: {
			conversationId: string;
			messageId: string;
			content: string;
		}) => {
			const response = await api.patch<
				ApiEnvelope<{
					prompt: { id: string; content: string };
					deletedMessageIds: string[];
				}>
			>(
				`/api/conversations/${input.conversationId}/messages/${input.messageId}`,
				{ content: input.content },
			);
			return response.data.data;
		},
		onSuccess: async (_result, input) => {
			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: conversationKeys.detail(input.conversationId),
				}),
				queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
			]);
		},
	});
}

export function useDeleteConversation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (conversationId: string) => {
			await api.delete(`/api/conversations/${conversationId}`);
			return conversationId;
		},
		onSuccess: async (conversationId) => {
			queryClient.removeQueries({
				queryKey: conversationKeys.detail(conversationId),
			});
			await queryClient.invalidateQueries({ queryKey: conversationKeys.all });
		},
	});
}

const parseSseFrame = (frame: string): ChatStreamEvent | null => {
	const eventType = frame.match(/^event:\s*(.+)$/m)?.[1]?.trim();
	const data = frame
		.split(/\r?\n/)
		.filter((line) => line.startsWith('data:'))
		.map((line) => line.slice(5).trim())
		.join('\n');
	if (!data || data === '[DONE]') return null;
	const payload = asRecord(JSON.parse(data) as unknown);
	if (!payload) return null;

	if (eventType === 'meta' && typeof payload.conversationId === 'string') {
		return {
			type: 'meta',
			conversationId: payload.conversationId,
			model: typeof payload.model === 'string' ? payload.model : '',
		};
	}
	if (
		eventType === 'title' &&
		typeof payload.conversationId === 'string' &&
		typeof payload.title === 'string'
	) {
		return {
			type: 'title',
			conversationId: payload.conversationId,
			title: payload.title,
		};
	}
	if (eventType === 'delta' && typeof payload.content === 'string') {
		return { type: 'delta', content: payload.content };
	}
	if (eventType === 'done') {
		const usage = asRecord(payload.usage);
		return {
			type: 'done',
			usage:
				typeof usage?.totalTokens === 'number'
					? { totalTokens: usage.totalTokens }
					: undefined,
		};
	}
	if (eventType === 'error') {
		const details = asRecord(payload.errors);
		return {
			type: 'error',
			message:
				typeof payload.message === 'string'
					? payload.message
					: 'The chat response could not be completed.',
			code: typeof details?.code === 'string' ? details.code : undefined,
		};
	}
	return null;
};

export function useSendChatMessage() {
	return useMutation({
		mutationFn: async (input: SendChatMessageInput) => {
			let consumedTextLength = 0;
			let buffer = '';
			let streamFailure: ChatRequestError | null = null;
			const consume = (text: string, flush = false) => {
				const freshText = text.slice(consumedTextLength);
				consumedTextLength = text.length;
				buffer += freshText;
				let delimiter = buffer.search(/\r?\n\r?\n/);
				while (delimiter !== -1) {
					const separator = buffer.slice(delimiter).match(/^\r?\n\r?\n/);
					const frame = buffer.slice(0, delimiter);
					buffer = buffer.slice(delimiter + (separator?.[0].length ?? 2));
					try {
						const event = parseSseFrame(frame);
						if (event?.type === 'error') {
							streamFailure = new ChatRequestError(event.message, event.code);
							input.onEvent(event);
						} else if (event) {
							input.onEvent(event);
						}
					} catch (error) {
						streamFailure = errorFrom(error);
					}
					delimiter = buffer.search(/\r?\n\r?\n/);
				}
				if (flush && buffer.trim()) {
					try {
						const event = parseSseFrame(buffer);
						if (event?.type === 'error') {
							streamFailure = new ChatRequestError(event.message, event.code);
							input.onEvent(event);
						} else if (event) input.onEvent(event);
					} catch (error) {
						streamFailure = errorFrom(error);
					}
					buffer = '';
				}
			};

			try {
				const response = await api.post<string>(
					'/api/chat',
					{
						...(input.conversationId
							? { conversationId: input.conversationId }
							: {}),
						content: input.content,
						...(input.attachments?.length
							? { attachments: input.attachments }
							: {}),
						model: input.model,
					},
					{
						responseType: 'text',
						signal: input.signal,
						onDownloadProgress: (progress) => {
							const xhr = progress.event?.currentTarget;
							if (
								typeof XMLHttpRequest !== 'undefined' &&
								xhr instanceof XMLHttpRequest &&
								typeof xhr.responseText === 'string'
							) {
								consume(xhr.responseText);
							}
						},
					},
				);
				consume(response.data, true);
			} catch (error) {
				throw streamFailure ?? errorFrom(error);
			}
			if (streamFailure) throw streamFailure;
			return true;
		},
	});
}

export function useChatWorkspace(
	messagesEndRef: RefObject<HTMLDivElement | null>,
) {
	const router = useRouter();
	const clearAuth = useAuthStore((state) => state.clearAuth);
	const isHydrated = useAuthStore((state) => state.isHydrated);
	const fetchUser = useAuthStore((state) => state.fetchUser);
	const planType = useAuthStore((state) => state.planType);
	const passStatus = useAuthStore((state) => state.passStatus);
	const monthlyTokenAllowance = useAuthStore(
		(state) => state.monthlyTokenAllowance,
	);
	const tokensUsedThisMonth = useAuthStore(
		(state) => state.tokensUsedThisMonth,
	);
	const currentChatId = useChatStore((state) => state.activeChatId);
	const setCurrentChatId = useChatStore((state) => state.setActiveChatId);

	const [sidebarOpen, setSidebarOpen] = useState(true);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [histories, setHistories] = useState<WorkspaceChatHistorySection[]>([]);
	const [hasMoreConversations, setHasMoreConversations] = useState(false);
	const [isLoadingMoreConversations, setIsLoadingMoreConversations] =
		useState(false);
	const [isLoadingConversation, setIsLoadingConversation] = useState(false);
	const [messages, setMessages] = useState<WorkspaceMessage[]>([]);
	const [selectedModel, setSelectedModel] = useState<LLMModel>(
		AVAILABLE_CHAT_MODELS[0],
	);
	const [inputPrompt, setInputPrompt] = useState('');
	const [promptHeight, setPromptHeight] = useState(0);
	const [attachments, setAttachments] = useState<File[]>([]);
	const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
	const [editingContent, setEditingContent] = useState('');
	const [isGenerating, setIsGenerating] = useState(false);
	const [editingChatId, setEditingChatId] = useState<string | null>(null);
	const [editTitle, setEditTitle] = useState('');

	const sendChatMessage = useSendChatMessage();
	const editChatMessage = useEditChatMessage();
	const deleteConversation = useDeleteConversation();
	const renameConversation = useRenameConversation();

	const activeRequest = useRef<AbortController | null>(null);
	const conversationRequest = useRef<AbortController | null>(null);
	const conversationSelectionRevision = useRef(0);
	const conversationsRef = useRef<ChatConversation[]>([]);
	const loadedConversationIds = useRef(new Set<string>());
	const conversationOffset = useRef(0);
	const loadingMoreConversations = useRef(false);

	useEffect(() => {
		const handleExpiredSession = () => {
			clearAuth();
			router.replace('/sign-in');
		};
		window.addEventListener('lumina:auth-expired', handleExpiredSession);
		return () =>
			window.removeEventListener('lumina:auth-expired', handleExpiredSession);
	}, [clearAuth, router]);

	const hasProAccess = planType === 'pro' && passStatus === 'active';
	const availableModels = AVAILABLE_CHAT_MODELS.map((model) => ({
		...model,
		disabled: model.tier === 'Pro' && !hasProAccess,
	}));

	const updateHistory = useCallback(
		(items: ChatConversation[], activeId: string | null) => {
			conversationsRef.current = items;
			setHistories(toHistory(items, activeId));
		},
		[],
	);

	const loadConversationList = useCallback(
		async (activeId: string | null = null) => {
			const response = await api.get<ApiEnvelope<ConversationPage>>(
				'/api/conversations?offset=0',
			);
			const page = response.data.data;
			const items = Array.isArray(page.conversations) ? page.conversations : [];
			const resolvedActiveId = useChatStore.getState().activeChatId ?? activeId;
			updateHistory(items, resolvedActiveId);
			setHasMoreConversations(page.hasMore);
			loadedConversationIds.current = new Set(
				items.map((conversation) => conversation.id),
			);
			conversationOffset.current = page.nextOffset;
			return items;
		},
		[updateHistory],
	);

	const handleLoadMoreConversations = useCallback(async () => {
		if (!hasMoreConversations || loadingMoreConversations.current) return;

		loadingMoreConversations.current = true;
		setIsLoadingMoreConversations(true);
		try {
			const offset = conversationOffset.current;
			const response = await api.get<ApiEnvelope<ConversationPage>>(
				`/api/conversations?offset=${offset}`,
			);
			const page = response.data.data;
			const currentConversations = conversationsRef.current;
			const existingIds = new Set(currentConversations.map(({ id }) => id));
			for (const conversation of page.conversations) {
				loadedConversationIds.current.add(conversation.id);
			}
			const newConversations = page.conversations.filter(
				({ id }) => !existingIds.has(id),
			);
			const nextConversations = [...currentConversations, ...newConversations];
			updateHistory(nextConversations, useChatStore.getState().activeChatId);
			setHasMoreConversations(page.hasMore);
			conversationOffset.current = page.nextOffset;
		} catch {
			toast.error('Could not load more conversations. Please try again.');
		} finally {
			loadingMoreConversations.current = false;
			setIsLoadingMoreConversations(false);
		}
	}, [hasMoreConversations, updateHistory]);

	const openConversation = useCallback(
		async (conversationId: string) => {
			conversationSelectionRevision.current += 1;
			const revision = conversationSelectionRevision.current;
			conversationRequest.current?.abort();
			const requestController = new AbortController();
			conversationRequest.current = requestController;
			activeRequest.current?.abort();
			setAttachments([]);
			setEditingMessageId(null);
			setEditingContent('');
			activeRequest.current = null;
			setIsGenerating(false);
			setCurrentChatId(conversationId);
			setMobileMenuOpen(false);
			setIsLoadingConversation(true);
			try {
				const response = await api.get<ApiEnvelope<ChatConversationDetails>>(
					`/api/conversations/${conversationId}`,
					{ signal: requestController.signal },
				);
				if (
					requestController.signal.aborted ||
					revision !== conversationSelectionRevision.current
				) {
					return;
				}

				const conversation = response.data.data;
				const loadedConversation: ChatConversation = {
					id: conversation.id,
					title: conversation.title,
					defaultModel: conversation.defaultModel,
					updatedAt: conversation.updatedAt,
				};
				const existingConversations = conversationsRef.current;
				const isAlreadyLoaded = existingConversations.some(
					(item) => item.id === conversationId,
				);
				if (isAlreadyLoaded) {
					updateHistory(existingConversations, conversationId);
				} else {
					updateHistory(
						[loadedConversation, ...existingConversations],
						conversationId,
					);
				}
				setSelectedModel(() => {
					const hasPro =
						useAuthStore.getState().planType === 'pro' &&
						useAuthStore.getState().passStatus === 'active';
					const requestedModel = AVAILABLE_CHAT_MODELS.find(
						(model) => model.id === conversation.defaultModel,
					);
					return requestedModel?.tier === 'Pro' && !hasPro
						? AVAILABLE_CHAT_MODELS[0]
						: (requestedModel ?? AVAILABLE_CHAT_MODELS[0]);
				});
				setMessages(
					(Array.isArray(conversation.messages) ? conversation.messages : [])
						.filter(
							(message) =>
								(message.role === 'user' || message.role === 'assistant') &&
								typeof message.content === 'string',
						)
						.map((message) => ({
							id: message.id,
							role: message.role as WorkspaceMessage['role'],
							content: message.content,
							timestamp: formatTime(message.createdAt),
							model: message.model ?? undefined,
						})),
				);
			} catch {
				if (
					!requestController.signal.aborted &&
					conversationRequest.current === requestController &&
					revision === conversationSelectionRevision.current
				) {
					toast.error('Could not load this conversation. Please try again.');
				}
			} finally {
				if (
					conversationRequest.current === requestController &&
					revision === conversationSelectionRevision.current
				) {
					conversationRequest.current = null;
					setIsLoadingConversation(false);
				}
			}
		},
		[setCurrentChatId, updateHistory],
	);

	const pushNotifications = usePushNotifications(
		currentChatId,
		openConversation,
	);

	useEffect(() => {
		if (!isHydrated) return;
		let cancelled = false;
		const initialize = async () => {
			const selectionRevision = conversationSelectionRevision.current;
			try {
				await fetchUser();
				const items = await loadConversationList();
				const requestedConversationId = new URLSearchParams(
					window.location.search,
				).get('conversationId');
				const activeStoreChatId = useChatStore.getState().activeChatId;
				const initialConversationId =
					activeStoreChatId ?? requestedConversationId ?? items[0]?.id ?? null;
				if (
					!cancelled &&
					initialConversationId &&
					selectionRevision === conversationSelectionRevision.current
				) {
					await openConversation(initialConversationId);
				}
			} catch {
				if (!cancelled) {
					const currentUser = useAuthStore.getState().user;
					if (!currentUser) router.replace('/sign-in');
					else toast.error('Could not load your conversations.');
				}
			}
		};
		void initialize();
		return () => {
			cancelled = true;
			activeRequest.current?.abort();
			activeRequest.current = null;
			conversationRequest.current?.abort();
			conversationRequest.current = null;
		};
	}, [fetchUser, isHydrated, loadConversationList, openConversation, router]);

	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	}, [messages, isGenerating, messagesEndRef]);

	const handleNewChat = useCallback(() => {
		activeRequest.current?.abort();
		setAttachments([]);
		setEditingMessageId(null);
		setEditingContent('');
		activeRequest.current = null;
		conversationSelectionRevision.current += 1;
		conversationRequest.current?.abort();
		conversationRequest.current = null;
		setIsLoadingConversation(false);
		setCurrentChatId(null);
		setMessages([]);
		setIsGenerating(false);
		setMobileMenuOpen(false);
		setSelectedModel(AVAILABLE_CHAT_MODELS[0]);
		updateHistory(conversationsRef.current, null);
	}, [setCurrentChatId, updateHistory]);

	const handleStopGenerating = useCallback(() => {
		activeRequest.current?.abort();
		activeRequest.current = null;
		setIsGenerating(false);
		if (useAuthStore.getState().user) {
			void useAuthStore
				.getState()
				.fetchUser()
				.catch(() => null);
		}
	}, []);

	const handleSendMessage = useCallback(
		async (submittedText: string = inputPrompt) => {
			const content = submittedText.trim();
			const selectedAttachments = [...attachments];
			if ((!content && selectedAttachments.length === 0) || isGenerating)
				return;
			const wordCount = content.split(/\s+/u).filter(Boolean).length;
			if (wordCount > 1_000) {
				toast.error('A message can contain up to 1,000 words.');
				return;
			}

			setIsGenerating(true);
			const assistantId = crypto.randomUUID();
			const controller = new AbortController();
			activeRequest.current = controller;

			try {
				const preparedAttachments = await Promise.all(
					selectedAttachments.map(serializeAttachment),
				);
				if (controller.signal.aborted) return;

				setInputPrompt('');
				setAttachments([]);
				const userMessage: WorkspaceMessage = {
					id: crypto.randomUUID(),
					role: 'user',
					content,
					timestamp: formatTime(new Date()),
					attachments: preparedAttachments.map((attachment) => ({
						type: attachment.type,
						filename: attachment.filename,
						mimeType: attachment.mimeType,
						size: attachment.size,
						...(attachment.type === 'image'
							? { dataUrl: attachment.dataUrl }
							: {}),
					})),
				};
				setMessages((current) => [
					...current,
					userMessage,
					{
						id: assistantId,
						role: 'assistant',
						content: '',
						timestamp: formatTime(new Date()),
						model: selectedModel.id,
					},
				]);

				const activeConversationAtStart = useChatStore.getState().activeChatId;
				await sendChatMessage.mutateAsync({
					...(activeConversationAtStart
						? { conversationId: activeConversationAtStart }
						: {}),
					content,
					...(preparedAttachments.length
						? { attachments: preparedAttachments }
						: {}),
					model: selectedModel.id,
					signal: controller.signal,
					onEvent: (event) => {
						if (event.type === 'meta') {
							setCurrentChatId(event.conversationId);
							const existingRecord = conversationsRef.current.find(
								(item) => item.id === event.conversationId,
							);
							const record: ChatConversation = existingRecord
								? {
										...existingRecord,
										defaultModel: event.model || existingRecord.defaultModel,
										updatedAt: new Date().toISOString(),
									}
								: {
										id: event.conversationId,
										title: 'New Chat',
										defaultModel: event.model || selectedModel.id,
										updatedAt: new Date().toISOString(),
									};
							const items = [
								record,
								...conversationsRef.current.filter(
									(item) => item.id !== record.id,
								),
							];
							if (
								!activeConversationAtStart &&
								!loadedConversationIds.current.has(record.id)
							) {
								conversationOffset.current += 1;
								loadedConversationIds.current.add(record.id);
							}
							updateHistory(items, record.id);
						} else if (event.type === 'title') {
							const existingRecord = conversationsRef.current.find(
								(item) => item.id === event.conversationId,
							);
							if (existingRecord?.title === 'New Chat') {
								updateHistory(
									conversationsRef.current.map((item) =>
										item.id === event.conversationId
											? { ...item, title: event.title }
											: item,
									),
									event.conversationId,
								);
							}
						} else if (event.type === 'delta') {
							setMessages((current) =>
								current.map((message) =>
									message.id === assistantId
										? { ...message, content: message.content + event.content }
										: message,
								),
							);
						}
					},
				});
			} catch (error) {
				if (
					error instanceof Error &&
					['AbortError', 'CanceledError'].includes(error.name)
				)
					return;
				if (
					error instanceof ChatRequestError &&
					error.code === 'MONTHLY_QUOTA_EXCEEDED'
				) {
					toast.error(
						planType === 'pro'
							? `You have used your ${monthlyTokenAllowance.toLocaleString()} monthly tokens.`
							: `You have used your ${monthlyTokenAllowance.toLocaleString()} lifetime free tokens. Upgrade to Pro for a monthly allowance.`,
						{
							action: {
								label: 'Upgrade to Pro',
								onClick: () => router.push('/dashboard'),
							},
						},
					);
				} else {
					toast.error(
						error instanceof Error ? error.message : 'The AI response failed.',
					);
				}
				setMessages((current) =>
					current.filter(
						(message) =>
							message.id !== assistantId ||
							message.content ||
							message.role === 'user',
					),
				);
			} finally {
				const wasCurrentRequest = activeRequest.current === controller;
				if (wasCurrentRequest) {
					activeRequest.current = null;
					setIsGenerating(false);
				}
				if (wasCurrentRequest && useAuthStore.getState().user) {
					void useAuthStore
						.getState()
						.fetchUser()
						.catch(() => null);
				}
			}
		},
		[
			attachments,
			inputPrompt,
			isGenerating,
			monthlyTokenAllowance,
			planType,
			router,
			selectedModel.id,
			sendChatMessage,
			setCurrentChatId,
			updateHistory,
		],
	);

	const handleStartEditMessage = useCallback((message: WorkspaceMessage) => {
		setEditingMessageId(message.id);
		setEditingContent(message.content);
	}, []);

	const handleCancelEditMessage = useCallback(() => {
		setEditingMessageId(null);
		setEditingContent('');
	}, []);

	const handleSaveEditMessage = useCallback(async () => {
		const content = editingContent.trim();
		const activeId = useChatStore.getState().activeChatId;
		if (!activeId || !editingMessageId || !content) return;
		if (content.split(/\s+/u).filter(Boolean).length > 1_000) {
			toast.error('A message can contain up to 1,000 words.');
			return;
		}

		try {
			const result = await editChatMessage.mutateAsync({
				conversationId: activeId,
				messageId: editingMessageId,
				content,
			});
			const deletedIds = new Set(result.deletedMessageIds);
			setMessages((current) =>
				current
					.filter((message) => !deletedIds.has(message.id))
					.map((message) =>
						message.id === result.prompt.id
							? { ...message, content: result.prompt.content }
							: message,
					),
			);
			handleCancelEditMessage();
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: 'Could not update this prompt.',
			);
		}
	}, [
		editChatMessage,
		editingContent,
		editingMessageId,
		handleCancelEditMessage,
	]);

	const handleSelectChat = useCallback(
		(chatId: string) => {
			if (!chatId) return;
			void openConversation(chatId);
		},
		[openConversation],
	);

	const handleDeleteChat = useCallback(
		async (event: MouseEvent, chatId: string) => {
			event.stopPropagation();
			try {
				await deleteConversation.mutateAsync(chatId);
				const items = conversationsRef.current.filter(
					(conversation) => conversation.id !== chatId,
				);
				if (loadedConversationIds.current.delete(chatId)) {
					conversationOffset.current = Math.max(
						0,
						conversationOffset.current - 1,
					);
				}
				const activeId = useChatStore.getState().activeChatId;
				const deletingCurrentConversation = activeId === chatId;
				updateHistory(items, deletingCurrentConversation ? null : activeId);
				if (deletingCurrentConversation) {
					conversationSelectionRevision.current += 1;
					conversationRequest.current?.abort();
					conversationRequest.current = null;
					setAttachments([]);
					setCurrentChatId(null);
					setIsLoadingConversation(false);
					setMessages([]);
					setSelectedModel(AVAILABLE_CHAT_MODELS[0]);
				}
			} catch {
				toast.error('Unable to delete this conversation.');
			}
		},
		[deleteConversation, setCurrentChatId, updateHistory],
	);

	const handleStartEdit = useCallback(
		(event: SyntheticEvent, chat: WorkspaceChatItem) => {
			event.stopPropagation();
			if (!chat.id) {
				setEditingChatId(null);
				return;
			}
			setEditingChatId(chat.id);
			setEditTitle(chat.title);
		},
		[],
	);

	const handleSaveEdit = useCallback(
		async (event: MouseEvent | KeyboardEvent, chatId: string) => {
			event.stopPropagation();
			const title = editTitle.trim();
			if (!title) return;
			try {
				await renameConversation.mutateAsync({ conversationId: chatId, title });
				const items = conversationsRef.current.map((conversation) =>
					conversation.id === chatId
						? { ...conversation, title }
						: conversation,
				);
				updateHistory(items, useChatStore.getState().activeChatId);
			} catch {
				toast.error('Unable to rename this conversation.');
			} finally {
				setEditingChatId(null);
			}
		},
		[editTitle, renameConversation, updateHistory],
	);

	const handleSelectModel = useCallback((model: LLMModel) => {
		if (!model.disabled) setSelectedModel(model);
	}, []);

	const handleOpenDashboard = useCallback(() => {
		router.push('/dashboard');
	}, [router]);

	return {
		sidebarOpen,
		setSidebarOpen,
		mobileMenuOpen,
		setMobileMenuOpen,
		histories,
		hasMoreConversations,
		isLoadingMoreConversations,
		isLoadingConversation,
		currentChatId,
		messages,
		selectedModel,
		availableModels,
		hasProAccess,
		inputPrompt,
		setInputPrompt,
		promptHeight,
		setPromptHeight,
		attachments,
		setAttachments,
		editingMessageId,
		editingContent,
		setEditingContent,
		isSavingEdit: editChatMessage.isPending,
		isGenerating,
		editingChatId,
		editTitle,
		setEditTitle,
		tokenUsage: {
			used: tokensUsedThisMonth,
			limit: monthlyTokenAllowance,
		},
		pushNotifications,
		handleLoadMoreConversations,
		handleNewChat,
		handleSelectChat,
		handleStopGenerating,
		handleSendMessage,
		handleStartEditMessage,
		handleCancelEditMessage,
		handleSaveEditMessage,
		handleDeleteChat,
		handleStartEdit,
		handleSaveEdit,
		handleSelectModel,
		handleOpenDashboard,
	};
}
