'use client';

import { FileText, Pencil } from 'lucide-react';
import Image from 'next/image';
import type { ChatAttachmentPreview } from '@/features/chat/models/chat.model';

export interface ChatMessage {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	model?: string;
	timestamp: string;
	attachments?: ChatAttachmentPreview[];
}

const formatFileSize = (size: number) => {
	if (size < 1024) return `${size} B`;
	if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
	return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

interface UserMessageItemProps {
	message: ChatMessage;
	isGenerating: boolean;
	isEditingThisMessage: boolean;
	editingMessageId: string | null;
	editingContent: string;
	isSavingEdit: boolean;
	onStartEdit: (message: ChatMessage) => void;
	onEditingContentChange: (content: string) => void;
	onSaveEdit: () => void;
	onCancelEdit: () => void;
}

export function UserMessageItem({
	message,
	isGenerating,
	isEditingThisMessage,
	editingMessageId,
	editingContent,
	isSavingEdit,
	onStartEdit,
	onEditingContentChange,
	onSaveEdit,
	onCancelEdit,
}: UserMessageItemProps) {
	return (
		<div className="flex flex-col items-end space-y-1">
			<div
				className={`flex items-start gap-2 ${
					isEditingThisMessage ? 'w-full' : 'max-w-full sm:max-w-[85%]'
				}`}
			>
				{!isEditingThisMessage && (
					<button
						type="button"
						disabled={isGenerating || isSavingEdit || editingMessageId !== null}
						onClick={() => onStartEdit(message)}
						className="mt-2 rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
						title="Edit prompt"
						aria-label="Edit prompt"
					>
						<Pencil className="h-4 w-4" />
					</button>
				)}
				<div
					className={`min-w-0 rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 p-3 text-sm leading-relaxed text-white shadow-sm sm:text-base ${
						isEditingThisMessage ? 'w-full flex-1' : 'flex-1'
					}`}
				>
					{isEditingThisMessage ? (
						<div className="w-full space-y-2">
							<textarea
								value={editingContent}
								onChange={(event) => onEditingContentChange(event.target.value)}
								rows={Math.min(
									10,
									Math.max(2, editingContent.split('\n').length),
								)}
								autoFocus
								className="block w-full resize-none border-0 bg-transparent p-0 font-sans text-sm leading-relaxed text-white shadow-none ring-0 outline-none focus:border-0 focus:ring-0 focus:outline-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-none sm:text-base"
							/>
							<div className="flex justify-end gap-2 pt-1">
								<button
									type="button"
									disabled={isSavingEdit}
									onClick={onCancelEdit}
									className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
								>
									Cancel
								</button>
								<button
									type="button"
									disabled={isSavingEdit || !editingContent.trim()}
									onClick={onSaveEdit}
									className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-white/90 disabled:opacity-50"
								>
									{isSavingEdit ? 'Saving...' : 'Save'}
								</button>
							</div>
						</div>
					) : (
						message.content && (
							<div className="font-sans whitespace-pre-wrap">
								{message.content}
							</div>
						)
					)}
					{message.attachments && message.attachments.length > 0 && (
						<div className="mt-2 flex flex-wrap gap-2">
							{message.attachments.map((attachment, attachmentIndex) => (
								<div
									key={`${attachment.filename}-${attachmentIndex}`}
									className="flex max-w-full items-center gap-2 rounded-xl border border-white/20 bg-black/10 p-2"
								>
									{attachment.type === 'image' && attachment.dataUrl ? (
										<Image
											src={attachment.dataUrl}
											alt={attachment.filename}
											width={56}
											height={56}
											unoptimized
											className="h-14 w-14 shrink-0 rounded-lg object-cover"
										/>
									) : (
										<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/10">
											<FileText className="h-5 w-5" />
										</div>
									)}
									<div className="min-w-0">
										<p className="max-w-48 truncate text-xs font-semibold">
											{attachment.filename}
										</p>
										<p className="text-[10px] text-white/75">
											{attachment.type === 'pdf'
												? 'PDF'
												: attachment.mimeType || 'File'}{' '}
											· {formatFileSize(attachment.size)}
										</p>
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			</div>
			<div className="pr-1 text-[11px] text-muted-foreground">
				{message.timestamp}
			</div>
		</div>
	);
}
