'use client';

import { Bell, BellOff, Menu, Zap } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import {
	useCallback,
	useEffect,
	useRef,
	useState,
	type KeyboardEvent,
	type MouseEvent,
	type SyntheticEvent,
} from 'react';
import Chat from '@/components/chat/chat';
import Sidebar from '@/components/chat/ChatSidebar';
import PromptInput, { type LLMModel } from '@/components/chat/PromptInput';
import { ModeToggle } from '@/components/mode-toggle';
import {
	ChatRequestError,
	useEditChatMessage,
	useSendChatMessage,
} from '@/features/chat/hooks/chat';
import { usePagePresence } from '@/features/notifications/hooks/usePagePresence';
import { usePushNotifications } from '@/features/notifications/hooks/usePushNotifications';
import type {
	ChatAttachmentInput,
	ChatAttachmentPreview,
} from '@/features/chat/models/chat.model';
import { useAuthStore } from '@/store/store';
import api from '@/utils/api';

interface ApiEnvelope<T> {
	success: boolean;
	message?: string;
	data: T;
}

interface ConversationRecord {
	id: string;
	title: string;
	defaultModel: string;
	updatedAt: string;
}

export interface Message {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	timestamp: string;
	model?: string;
	attachments?: ChatAttachmentPreview[];
}

export interface ChatItem {
	id: string;
	title: string;
	model: string;
	active?: boolean;
}

export interface ChatHistorySection {
	timeframe: string;
	chats: ChatItem[];
}

interface ChatApiMessage {
	id: string;
	role: 'user' | 'assistant' | 'system' | 'tool';
	content: string;
	model: string | null;
	createdAt: string;
}

const AVAILABLE_MODELS: LLMModel[] = [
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
			}
			else reject(new Error(`Could not read ${file.name}.`));
		};
		reader.onerror = () =>
			reject(reader.error ?? new Error(`Could not read ${file.name}.`));
		reader.readAsDataURL(file);
	});

const serializeAttachment = async (file: File): Promise<ChatAttachmentInput> => {
	const extension = file.name.includes('.')
		? file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
		: '';

	if (
		file.type === 'application/pdf' ||
		(!file.type && extension === '.pdf')
	) {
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
	conversations: ConversationRecord[],
	activeId: string | null,
) => {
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

export default function ChatWorkspace() {
	const router = useRouter();
	const pathname = usePathname() ?? '/';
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
	const [sidebarOpen, setSidebarOpen] = useState(true);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [conversations, setConversations] = useState<ConversationRecord[]>([]);
	const [histories, setHistories] = useState<ChatHistorySection[]>([]);
	const [currentChatId, setCurrentChatId] = useState<string | null>(null);
	const [messages, setMessages] = useState<Message[]>([]);
	const [selectedModel, setSelectedModel] = useState<LLMModel>(
		AVAILABLE_MODELS[0],
	);
	const [inputPrompt, setInputPrompt] = useState('');
	const [attachments, setAttachments] = useState<File[]>([]);
	const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
	const [editingContent, setEditingContent] = useState('');
	const [isGenerating, setIsGenerating] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [quotaReached, setQuotaReached] = useState(false);
	const [editingChatId, setEditingChatId] = useState<string | null>(null);
	const [editTitle, setEditTitle] = useState('');
	const sendChatMessage = useSendChatMessage();
	const editChatMessage = useEditChatMessage();
	const messagesEndRef = useRef<HTMLDivElement | null>(null);
	const activeRequest = useRef<AbortController | null>(null);
	const pushNotifications = usePushNotifications();

	usePagePresence(pathname, currentChatId);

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
	const availableModels = AVAILABLE_MODELS.map((model) => ({
		...model,
		disabled: model.tier === 'Pro' && !hasProAccess,
	}));

	const updateHistory = useCallback(
		(items: ConversationRecord[], activeId: string | null) => {
			setConversations(items);
			setHistories(toHistory(items, activeId));
		},
		[],
	);

	const loadConversationList = useCallback(
		async (activeId: string | null = null) => {
			const response =
				await api.get<ApiEnvelope<ConversationRecord[]>>('/api/conversations');
			const items = Array.isArray(response.data.data) ? response.data.data : [];
			updateHistory(items, activeId);
			return items;
		},
		[updateHistory],
	);

	const openConversation = useCallback(async (conversationId: string) => {
		activeRequest.current?.abort();
		setAttachments([]);
		setEditingMessageId(null);
		setEditingContent('');
		activeRequest.current = null;
		setIsGenerating(false);
		setErrorMessage(null);
		setQuotaReached(false);
		setCurrentChatId(conversationId);
		setMobileMenuOpen(false);
		try {
			const response = await api.get<
				ApiEnvelope<{
					id: string;
					title: string;
					defaultModel: string;
					messages: ChatApiMessage[];
				}>
			>(`/api/conversations/${conversationId}`);
			const conversation = response.data.data;
			setSelectedModel(
				(() => {
					const hasProAccess =
						useAuthStore.getState().planType === 'pro' &&
						useAuthStore.getState().passStatus === 'active';
					const requestedModel = AVAILABLE_MODELS.find(
						(model) => model.id === conversation.defaultModel,
					);
					return requestedModel?.tier === 'Pro' && !hasProAccess
						? AVAILABLE_MODELS[0]
						: (requestedModel ?? AVAILABLE_MODELS[0]);
				})(),
			);
			setMessages(
				(Array.isArray(conversation.messages) ? conversation.messages : [])
					.filter(
						(message) =>
							(message.role === 'user' || message.role === 'assistant') &&
							typeof message.content === 'string',
					)
					.map((message) => ({
						id: message.id,
						role: message.role as Message['role'],
						content: message.content,
						timestamp: formatTime(message.createdAt),
						model: message.model ?? undefined,
					})),
			);
			setHistories((items) =>
				items.map((section) => ({
					...section,
					chats: section.chats.map((chat) => ({
						...chat,
						active: chat.id === conversationId,
					})),
				})),
			);
		} catch {
			setErrorMessage('Could not load this conversation. Please try again.');
		}
	}, []);

	useEffect(() => {
		if (!isHydrated) return;
		let cancelled = false;
		const initialize = async () => {
			try {
				await fetchUser();
				const items = await loadConversationList();
				const requestedConversationId = new URLSearchParams(
					window.location.search,
				).get('conversationId');
				const requestedConversation = items.find(
					(item) => item.id === requestedConversationId,
				);
				const initialConversation = requestedConversation ?? items[0];
				if (!cancelled && initialConversation) {
					await openConversation(initialConversation.id);
				}
			} catch {
				if (!cancelled) {
					const currentUser = useAuthStore.getState().user;
					if (!currentUser) router.replace('/sign-in');
					else setErrorMessage('Could not load your conversations.');
				}
			}
		};
		void initialize();
		return () => {
			cancelled = true;
			activeRequest.current?.abort();
			activeRequest.current = null;
		};
	}, [fetchUser, isHydrated, loadConversationList, openConversation, router]);

	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	}, [messages, isGenerating]);

	const handleNewChat = () => {
		activeRequest.current?.abort();
		setAttachments([]);
		setEditingMessageId(null);
		setEditingContent('');
		activeRequest.current = null;
		setCurrentChatId(null);
		setMessages([]);
		setErrorMessage(null);
		setIsGenerating(false);
		setMobileMenuOpen(false);
		setSelectedModel(AVAILABLE_MODELS[0]);
		setHistories(toHistory(conversations, null));
	};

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

	const handleSendMessage = async (submittedText: string = inputPrompt) => {
		const content = submittedText.trim();
		const selectedAttachments = [...attachments];
		if ((!content && selectedAttachments.length === 0) || isGenerating) return;
		const wordCount = content.split(/\s+/u).filter(Boolean).length;
		if (wordCount > 1_000) {
			setErrorMessage('A message can contain up to 1,000 words.');
			return;
		}

		setErrorMessage(null);
		setQuotaReached(false);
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
			const userMessage: Message = {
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

			await sendChatMessage.mutateAsync({
				...(currentChatId ? { conversationId: currentChatId } : {}),
				content,
				...(preparedAttachments.length
					? { attachments: preparedAttachments }
					: {}),
				model: selectedModel.id,
				signal: controller.signal,
				onEvent: (event) => {
					if (event.type === 'meta') {
						setCurrentChatId(event.conversationId);
						const titleSource =
							content || preparedAttachments[0]?.filename || 'File attachment';
						const title =
							titleSource.length > 52
								? `${titleSource.slice(0, 52)}…`
								: titleSource;
						const record: ConversationRecord = {
							id: event.conversationId,
							title,
							defaultModel: event.model || selectedModel.id,
							updatedAt: new Date().toISOString(),
						};
						void api
							.patch(`/api/conversations/${record.id}`, { title })
							.catch(() => null);
						const items = [
							record,
							...conversations.filter((item) => item.id !== record.id),
						];
						setConversations(items);
						setHistories(toHistory(items, record.id));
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
				setQuotaReached(true);
				setErrorMessage(
					`You have used your ${monthlyTokenAllowance.toLocaleString()} monthly tokens. Upgrade to Pro for a larger allowance.`,
				);
			} else {
				setErrorMessage(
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
	};

	const handleStartEditMessage = (message: Message) => {
		setErrorMessage(null);
		setEditingMessageId(message.id);
		setEditingContent(message.content);
	};

	const handleCancelEditMessage = () => {
		setEditingMessageId(null);
		setEditingContent('');
	};

	const handleSaveEditMessage = async () => {
		const content = editingContent.trim();
		if (!currentChatId || !editingMessageId || !content) return;
		if (content.split(/\s+/u).filter(Boolean).length > 1_000) {
			setErrorMessage('A message can contain up to 1,000 words.');
			return;
		}

		setErrorMessage(null);
		try {
			const result = await editChatMessage.mutateAsync({
				conversationId: currentChatId,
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
			setErrorMessage(
				error instanceof Error
					? error.message
					: 'Could not update this prompt.',
			);
		}
	};

	const handleSelectChat = (chatId: string) => void openConversation(chatId);

	const handleDeleteChat = async (event: React.MouseEvent, chatId: string) => {
		event.stopPropagation();
		try {
			await api.delete(`/api/conversations/${chatId}`);
			const items = conversations.filter(
				(conversation) => conversation.id !== chatId,
			);
			const deletingCurrentConversation = currentChatId === chatId;
			updateHistory(items, deletingCurrentConversation ? null : currentChatId);
			if (deletingCurrentConversation) {
				setAttachments([]);
				setCurrentChatId(null);
				setMessages([]);
				setSelectedModel(AVAILABLE_MODELS[0]);
			}
		} catch {
			setErrorMessage('Unable to delete this conversation.');
		}
	};

	const handleStartEdit = (event: SyntheticEvent, chat: ChatItem) => {
		event.stopPropagation();
		if (!chat.id) {
			setEditingChatId(null);
			return;
		}
		setEditingChatId(chat.id);
		setEditTitle(chat.title);
	};

	const handleSaveEdit = async (
		event: MouseEvent | KeyboardEvent,
		chatId: string,
	) => {
		event.stopPropagation();
		const title = editTitle.trim();
		if (!title) return;
		try {
			await api.patch(`/api/conversations/${chatId}`, { title });
			const items = conversations.map((conversation) =>
				conversation.id === chatId ? { ...conversation, title } : conversation,
			);
			updateHistory(items, currentChatId);
		} catch {
			setErrorMessage('Unable to rename this conversation.');
		} finally {
			setEditingChatId(null);
		}
	};

	return (
		<div className="flex h-dvh w-full overflow-hidden bg-background font-sans text-foreground antialiased">
			<Sidebar
				sidebarOpen={sidebarOpen}
				setSidebarOpen={setSidebarOpen}
				mobileMenuOpen={mobileMenuOpen}
				setMobileMenuOpen={setMobileMenuOpen}
				histories={histories}
				tokenUsage={{ used: tokensUsedThisMonth, limit: monthlyTokenAllowance }}
				handleNewChat={handleNewChat}
				handleSelectChat={handleSelectChat}
				handleStartEdit={handleStartEdit}
				handleSaveEdit={handleSaveEdit}
				handleDeleteChat={handleDeleteChat}
				editingChatId={editingChatId}
				editTitle={editTitle}
				setEditTitle={setEditTitle}
			/>
			<main className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-background">
				<header className="z-10 flex h-16 shrink-0 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
					<div className="flex min-w-0 items-center gap-3">
						<button
							type="button"
							onClick={() => setMobileMenuOpen(true)}
							className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
							aria-label="Open conversation history"
						>
							<Menu className="h-5 w-5" />
						</button>
						<span className="truncate text-sm font-semibold sm:text-base">
							{selectedModel.name}
						</span>
					</div>
					<div className="flex items-center gap-2">
						<button
							type="button"
							disabled={pushNotifications.isLoading}
							onClick={() =>
								void (pushNotifications.enabled
									? pushNotifications.disable()
									: pushNotifications.enable())
							}
							className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
							title={
								pushNotifications.enabled
									? 'Turn off notifications'
									: 'Enable notifications when you are away'
							}
						>
							{pushNotifications.enabled ? (
								<Bell className="h-3.5 w-3.5" />
							) : (
								<BellOff className="h-3.5 w-3.5" />
							)}
							<span className="hidden sm:inline">
								{pushNotifications.isLoading
									? 'Updating...'
									: pushNotifications.enabled
										? 'Notifications on'
										: 'Enable notifications'}
							</span>
						</button>
						{!hasProAccess && (
							<button
								type="button"
								onClick={() => router.push('/dashboard')}
								className="hidden cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 transition hover:bg-amber-500/20 sm:flex dark:text-amber-300"
							>
								<Zap className="h-3.5 w-3.5" /> Upgrade Pro
							</button>
						)}
						<ModeToggle />
					</div>
				</header>
				{pushNotifications.error && (
					<div
						role="alert"
						className="mx-4 mt-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive sm:mx-6"
					>
						{pushNotifications.error}
					</div>
				)}
				{errorMessage && (
					<div
						role="alert"
						className="mx-4 mt-3 flex items-center justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive sm:mx-6"
					>
						<span>{errorMessage}</span>
						{quotaReached && (
							<button
								type="button"
								onClick={() => router.push('/dashboard')}
								className="shrink-0 cursor-pointer rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600"
							>
								Upgrade to Pro
							</button>
						)}
					</div>
				)}
				<Chat
					messages={messages}
					isGenerating={isGenerating}
					selectedModel={selectedModel}
					editingMessageId={editingMessageId}
					editingContent={editingContent}
					isSavingEdit={editChatMessage.isPending}
					onStartEdit={handleStartEditMessage}
					onEditingContentChange={setEditingContent}
					onSaveEdit={() => void handleSaveEditMessage()}
					onCancelEdit={handleCancelEditMessage}
					handleSendMessage={(prompt) => void handleSendMessage(prompt)}
					messagesEndRef={messagesEndRef}
				/>
				<PromptInput
					inputPrompt={inputPrompt}
					setInputPrompt={setInputPrompt}
					attachments={attachments}
					onAttachmentsChange={setAttachments}
					handleSendMessage={() => void handleSendMessage()}
					handleStopGenerating={handleStopGenerating}
					isGenerating={isGenerating}
					selectedModel={selectedModel}
					models={availableModels}
					onSelectModel={(model) => {
						if (!model.disabled) setSelectedModel(model);
					}}
				/>
			</main>
		</div>
	);
}
