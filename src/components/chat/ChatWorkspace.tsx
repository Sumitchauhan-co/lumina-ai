'use client';

import { BellOff, Menu, Zap } from 'lucide-react';
import { useRef } from 'react';
import Chat from '@/components/chat/Chat';
import Sidebar from '@/components/chat/ChatSidebar';
import PromptInput from '@/components/chat/PromptInput';
import { ModeToggle } from '@/components/mode-toggle';
import { useChatWorkspace } from '@/features/chat/hooks/chat';
import Loader from '../loader';

export type {
	WorkspaceMessage as Message,
	WorkspaceChatItem as ChatItem,
	WorkspaceChatHistorySection as ChatHistorySection,
} from '@/features/chat/hooks/chat';

function ChatSectionSpinner() {
	return (
		<div
			role="status"
			aria-live="polite"
			className="flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground"
		>
			<Loader />
			<p className="text-sm">Loading conversation…</p>
		</div>
	);
}

export default function ChatWorkspace() {
	const messagesEndRef = useRef<HTMLDivElement | null>(null);
	const workspace = useChatWorkspace(messagesEndRef);

	return (
		<div className="flex h-dvh w-full overflow-hidden bg-background font-sans text-foreground antialiased">
			<Sidebar
				sidebarOpen={workspace.sidebarOpen}
				setSidebarOpen={workspace.setSidebarOpen}
				mobileMenuOpen={workspace.mobileMenuOpen}
				setMobileMenuOpen={workspace.setMobileMenuOpen}
				histories={workspace.histories}
				hasMoreConversations={workspace.hasMoreConversations}
				isLoadingMoreConversations={workspace.isLoadingMoreConversations}
				isLoadingChat={workspace.isLoadingConversation}
				onLoadMoreConversations={workspace.handleLoadMoreConversations}
				tokenUsage={workspace.tokenUsage}
				handleNewChat={workspace.handleNewChat}
				handleSelectChat={workspace.handleSelectChat}
				handleStartEdit={workspace.handleStartEdit}
				handleSaveEdit={workspace.handleSaveEdit}
				handleDeleteChat={workspace.handleDeleteChat}
				editingChatId={workspace.editingChatId}
				editTitle={workspace.editTitle}
				setEditTitle={workspace.setEditTitle}
			/>
			<main className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-transparent">
				<header className="z-10 flex h-16 shrink-0 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
					<div className="flex min-w-0 items-center gap-3">
						<button
							type="button"
							onClick={() => workspace.setMobileMenuOpen(true)}
							className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
							aria-label="Open conversation history"
						>
							<Menu className="h-5 w-5" />
						</button>
						<span className="truncate text-sm font-semibold sm:text-base">
							{workspace.selectedModel.name}
						</span>
					</div>
					<div className="flex items-center gap-2">
						{!workspace.pushNotifications.enabled && (
							<button
								type="button"
								disabled={workspace.pushNotifications.isLoading}
								onClick={() => void workspace.pushNotifications.enable()}
								className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
								title="Enable notifications when you are away"
							>
								<BellOff className="h-3.5 w-3.5" />
								<span className="hidden sm:inline">
									{workspace.pushNotifications.isLoading
										? 'Updating...'
										: 'Enable notifications'}
								</span>
							</button>
						)}
						{!workspace.hasProAccess && (
							<button
								type="button"
								onClick={workspace.handleOpenDashboard}
								className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-xs font-medium text-amber-700 transition hover:bg-amber-500/20 sm:px-3 dark:text-amber-300"
							>
								<Zap className="h-3.5 w-3.5 shrink-0" />
								<span>Upgrade Pro</span>
							</button>
						)}
						<ModeToggle />
					</div>
				</header>
				<div className="relative min-h-0 flex-1 overflow-hidden">
					{workspace.isLoadingConversation ? (
						<div className="absolute inset-0 flex">
							<ChatSectionSpinner />
						</div>
					) : (
						<Chat
							conversationId={workspace.currentChatId}
							messages={workspace.messages}
							isGenerating={workspace.isGenerating}
							selectedModel={workspace.selectedModel}
							editingMessageId={workspace.editingMessageId}
							editingContent={workspace.editingContent}
							isSavingEdit={workspace.isSavingEdit}
							onStartEdit={workspace.handleStartEditMessage}
							onEditingContentChange={workspace.setEditingContent}
							onSaveEdit={() => void workspace.handleSaveEditMessage()}
							onCancelEdit={workspace.handleCancelEditMessage}
							handleSendMessage={(prompt) =>
								void workspace.handleSendMessage(prompt)
							}
							messagesEndRef={messagesEndRef}
							bottomInset={workspace.promptHeight}
						/>
					)}
					<div className="absolute inset-x-0 bottom-0 z-20">
						<PromptInput
							inputPrompt={workspace.inputPrompt}
							setInputPrompt={workspace.setInputPrompt}
							attachments={workspace.attachments}
							onAttachmentsChange={workspace.setAttachments}
							handleSendMessage={() => void workspace.handleSendMessage()}
							handleStopGenerating={workspace.handleStopGenerating}
							isGenerating={workspace.isGenerating}
							selectedModel={workspace.selectedModel}
							onHeightChange={workspace.setPromptHeight}
							models={workspace.availableModels}
							onSelectModel={workspace.handleSelectModel}
						/>
					</div>
				</div>
			</main>
		</div>
	);
}