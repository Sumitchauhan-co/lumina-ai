'use client';

import { Bot } from 'lucide-react';
import React from 'react';
import { AssistantMessageItem } from './AssistantMessageItem';
import { EmptyChatStarters } from './EmptyChatStarters';
import { type ChatMessage, UserMessageItem } from './UserMessageItem';

interface SelectedModel {
	id: string;
	name: string;
}

interface ChatProps {
	conversationId: string | null;
	messages: ChatMessage[];
	isGenerating: boolean;
	selectedModel: SelectedModel;
	editingMessageId: string | null;
	editingContent: string;
	isSavingEdit: boolean;
	onStartEdit: (message: ChatMessage) => void;
	onEditingContentChange: (content: string) => void;
	onSaveEdit: () => void;
	onCancelEdit: () => void;
	handleSendMessage: (prompt: string) => void;
	messagesEndRef: React.RefObject<HTMLDivElement | null>;
	bottomInset: number;
}

export default function Chat({
	conversationId,
	messages,
	isGenerating,
	selectedModel,
	editingMessageId,
	editingContent,
	isSavingEdit,
	onStartEdit,
	onEditingContentChange,
	onSaveEdit,
	onCancelEdit,
	handleSendMessage,
	messagesEndRef,
	bottomInset,
}: ChatProps) {
	return (
		<div
			key={conversationId ?? 'new-chat'}
			className="scrollbar-thin scrollbar-thumb-zinc-800 absolute inset-0 space-y-6 overflow-y-auto p-4 md:p-6"
			style={{ paddingBottom: bottomInset + 24 }}
		>
			{messages.length === 0 ? (
				<EmptyChatStarters handleSendMessage={handleSendMessage} />
			) : (
				<div className="mx-auto max-w-3xl space-y-8 pb-6">
					{messages.map((msg, idx) => {
						const isMessageStreaming =
							isGenerating &&
							msg.role === 'assistant' &&
							idx === messages.length - 1;

						return (
							<div
								key={msg.id}
								className="w-full"
							>
								{msg.role === 'user' ? (
									<UserMessageItem
										message={msg}
										isGenerating={isGenerating}
										isEditingThisMessage={editingMessageId === msg.id}
										editingMessageId={editingMessageId}
										editingContent={editingContent}
										isSavingEdit={isSavingEdit}
										onStartEdit={onStartEdit}
										onEditingContentChange={onEditingContentChange}
										onSaveEdit={onSaveEdit}
										onCancelEdit={onCancelEdit}
									/>
								) : (
									<AssistantMessageItem
										message={msg}
										isMessageStreaming={isMessageStreaming}
										fallbackModelId={selectedModel.id}
									/>
								)}
							</div>
						);
					})}

					{isGenerating && (
						<div className="flex animate-pulse items-center gap-3 py-2 text-sm text-muted-foreground">
							<div className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
								<Bot className="h-4 w-4 animate-spin" />
							</div>
							<span>
								Generating streaming response via {selectedModel.name}...
							</span>
						</div>
					)}
					<div ref={messagesEndRef} />
				</div>
			)}
		</div>
	);
}
