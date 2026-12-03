'use client';

import {
	Edit2,
	Loader2,
	LoaderCircle,
	MessageCircle,
	MessageSquareX,
	MoreHorizontal,
	Trash2,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';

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

const MAX_RENAME_INPUT_HEIGHT = 144;

function resizeRenameTextarea(el: HTMLTextAreaElement | null) {
	if (!el) return;
	el.style.height = 'auto';
	const nextHeight = Math.min(el.scrollHeight, MAX_RENAME_INPUT_HEIGHT);
	el.style.height = `${nextHeight}px`;
	el.style.overflowY =
		el.scrollHeight > MAX_RENAME_INPUT_HEIGHT ? 'auto' : 'hidden';
}

function NoChatHistoryFound() {
	return (
		<div
			role="status"
			className="mx-1 my-2 flex items-center justify-center gap-2 rounded-xl bg-zinc-950 px-3 py-2.5 text-xs font-normal text-zinc-400"
		>
			<MessageSquareX className="h-4 w-4 shrink-0 text-zinc-400" />
			<span>No chat history found</span>
		</div>
	);
}

export function ChatSectionLoadingSpinner({
	label = 'Loading conversation…',
}: {
	label?: string;
}) {
	return (
		<div
			role="status"
			aria-live="polite"
			className="flex min-h-96 flex-1 flex-col items-center justify-center gap-4 text-muted-foreground"
		>
			<LoaderCircle
				className="h-10 w-10 animate-spin text-blue-600 dark:text-blue-400"
				aria-hidden="true"
			/>
			<p>{label}</p>
		</div>
	);
}

interface ChatHistoryListProps {
	sidebarOpen: boolean;
	setSidebarOpen: (open: boolean) => void;
	histories: ChatHistorySection[];
	hasMoreConversations: boolean;
	isLoadingMoreConversations: boolean;
	onLoadMoreConversations: () => void;
	handleSelectChat: (id: string) => void;
	handleStartEdit: (e: React.SyntheticEvent, chat: ChatItem) => void;
	handleSaveEdit: (
		e: React.MouseEvent | React.KeyboardEvent,
		id: string,
	) => void;
	handleDeleteChat: (e: React.MouseEvent, id: string) => void;
	editingChatId: string | null;
	editTitle: string;
	setEditTitle: (title: string) => void;
	isLoadingChat?: boolean;
	selectingChatId?: string | null;
}

export function ChatHistoryList({
	sidebarOpen,
	setSidebarOpen,
	histories,
	hasMoreConversations,
	isLoadingMoreConversations,
	onLoadMoreConversations,
	handleSelectChat,
	handleStartEdit,
	handleSaveEdit,
	handleDeleteChat,
	editingChatId,
	editTitle,
	setEditTitle,
	isLoadingChat = false,
	selectingChatId: externalSelectingChatId = null,
}: ChatHistoryListProps) {
	const [openMenuChatId, setOpenMenuChatId] = useState<string | null>(null);
	const [pendingDeleteChat, setPendingDeleteChat] = useState<ChatItem | null>(
		null,
	);
	const [localSelectingChatId, setLocalSelectingChatId] = useState<
		string | null
	>(null);
	const renameTextareaRef = useRef<HTMLTextAreaElement | null>(null);

	const activeSelectingChatId = externalSelectingChatId ?? localSelectingChatId;
	const hasAnyChats = histories.some((section) => section.chats.length > 0);

	const syncRenameHeight = useCallback(() => {
		resizeRenameTextarea(renameTextareaRef.current);
	}, []);

	useEffect(() => {
		if (!editingChatId) return;
		const frame = window.requestAnimationFrame(syncRenameHeight);
		return () => window.cancelAnimationFrame(frame);
	}, [editingChatId, editTitle, syncRenameHeight]);

	useEffect(() => {
		if (!localSelectingChatId) return;
		const selectedChat = histories
			.flatMap((section) => section.chats)
			.find((chat) => chat.id === localSelectingChatId);
		if (!selectedChat || selectedChat.active || !isLoadingChat) {
			setLocalSelectingChatId(null);
		}
	}, [histories, isLoadingChat, localSelectingChatId]);

	const closeRenamePopover = (e?: React.SyntheticEvent) => {
		e?.stopPropagation();
		setEditTitle('');
		handleStartEdit(
			e ?? ({ stopPropagation: () => {} } as unknown as React.MouseEvent),
			{ id: '', title: '', model: '' },
		);
		setOpenMenuChatId(null);
	};

	const onChatRowClick = (e: React.MouseEvent, chatId: string) => {
		e.stopPropagation();
		if (!sidebarOpen) {
			setSidebarOpen(true);
			return;
		}
		if (openMenuChatId === chatId || editingChatId === chatId) {
			return;
		}
		setLocalSelectingChatId(chatId);
		handleSelectChat(chatId);
	};

	return (
		<>
			<div
				onClick={() => !sidebarOpen && setSidebarOpen(true)}
				className={`scrollbar-thin scrollbar-thumb-zinc-800 flex-1 space-y-2 overflow-y-auto px-2.5 py-1 ${!sidebarOpen ? 'flex cursor-pointer flex-col items-center' : ''}`}
			>
				{!hasAnyChats ? (
					sidebarOpen && !isLoadingMoreConversations ? (
						<NoChatHistoryFound />
					) : null
				) : (
					histories.map((section: ChatHistorySection, idx: number) => (
						<div
							key={idx}
							className={`space-y-0.5 ${!sidebarOpen ? 'flex w-full flex-col items-center' : ''}`}
						>
							{sidebarOpen && (
								<div className="mt-1 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
									{section.timeframe}
								</div>
							)}
							{section.chats.map((chat: ChatItem) => {
								const isMenuOpen = openMenuChatId === chat.id;
								const isRenamingThisChat = editingChatId === chat.id;
								const isChatLoading =
									activeSelectingChatId === chat.id ||
									(isLoadingChat && Boolean(chat.active));

								return (
									<div
										key={chat.id}
										onClick={(e) => onChatRowClick(e, chat.id)}
										aria-busy={isChatLoading}
										className={`group relative flex cursor-pointer items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-all ${!sidebarOpen ? 'h-11 w-11 justify-center p-0' : 'w-full'} ${
											chat.active && sidebarOpen
												? 'border border-border bg-accent font-medium text-accent-foreground shadow-sm dark:bg-zinc-800/90 dark:text-white'
												: 'text-muted-foreground hover:bg-muted hover:text-foreground dark:hover:bg-zinc-800/40 dark:hover:text-white'
										} `}
										title={!sidebarOpen ? chat.title : undefined}
									>
										<div className="flex flex-1 items-center justify-center gap-2.5 overflow-hidden">
											{isChatLoading ? (
												<LoaderCircle
													className="h-4 w-4 shrink-0 animate-spin text-blue-600 dark:text-blue-400"
													aria-hidden="true"
												/>
											) : (
												<MessageCircle
													className={`h-4 w-4 shrink-0 ${chat.active && sidebarOpen ? 'text-indigo-400' : 'text-muted-foreground'}`}
												/>
											)}

											{sidebarOpen && (
												<span className="flex-1 truncate text-xs sm:text-sm">
													{chat.title}
												</span>
											)}
										</div>

										{sidebarOpen && (
											<div onClick={(e) => e.stopPropagation()}>
												<Popover
													open={isMenuOpen}
													onOpenChange={(nextOpen) => {
														setOpenMenuChatId(nextOpen ? chat.id : null);
														if (!nextOpen && isRenamingThisChat) {
															closeRenamePopover();
														}
													}}
												>
													<PopoverTrigger
														type="button"
														aria-label="Chat options"
														className={`rounded-lg p-1 text-muted-foreground transition outline-none hover:bg-muted hover:text-foreground dark:hover:bg-zinc-800 dark:hover:text-white ${
															isMenuOpen
																? 'bg-muted text-foreground opacity-100 dark:bg-zinc-800 dark:text-white'
																: 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
														}`}
														title="Chat Options"
													>
														<MoreHorizontal className="h-4 w-4" />
													</PopoverTrigger>

													<PopoverContent
														side="right"
														align="start"
														sideOffset={8}
														className={`${
															isRenamingThisChat
																? 'w-88 border-0 p-5 ring-0 outline-none focus:border-0 focus:ring-0 focus:outline-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-none'
																: 'w-36 border-0 p-1 ring-0 outline-none'
														} rounded-2xl bg-card text-foreground shadow-2xl backdrop-blur-xl dark:bg-zinc-900 dark:text-zinc-200`}
													>
														{isRenamingThisChat ? (
															<div
																className="space-y-4"
																onClick={(e) => e.stopPropagation()}
															>
																<div className="space-y-2">
																	<label
																		htmlFor={`rename-chat-${chat.id}`}
																		className="block text-sm font-semibold text-foreground dark:text-white"
																	>
																		Rename Conversation
																	</label>
																	<textarea
																		ref={renameTextareaRef}
																		id={`rename-chat-${chat.id}`}
																		rows={1}
																		value={editTitle}
																		onChange={(e) => {
																			setEditTitle(e.target.value);
																			syncRenameHeight();
																		}}
																		onKeyDown={(e) => {
																			if (e.key === 'Enter' && !e.shiftKey) {
																				e.preventDefault();
																				if (editTitle.trim()) {
																					handleSaveEdit(e, chat.id);
																					setOpenMenuChatId(null);
																				}
																			} else if (e.key === 'Escape') {
																				closeRenamePopover(e);
																			}
																		}}
																		placeholder="Enter conversation name"
																		className="max-h-36 min-h-10 w-full resize-none rounded-xl border-0 bg-muted/80 px-3.5 py-2.5 text-sm leading-5 text-foreground shadow-none ring-0 outline-none focus:border-0 focus:ring-0 focus:outline-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-none dark:bg-zinc-950 dark:text-white"
																		autoFocus
																	/>
																</div>

																<div className="flex items-center justify-end gap-2.5 pt-1">
																	<Button
																		type="button"
																		variant="ghost"
																		size="default"
																		onClick={(e) => closeRenamePopover(e)}
																		className="border-0 px-4 py-2 text-sm font-medium text-muted-foreground shadow-none ring-0 outline-none hover:bg-muted hover:text-foreground focus:border-0 focus:ring-0 focus:outline-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-none dark:hover:bg-zinc-800 dark:hover:text-white"
																	>
																		Cancel
																	</Button>
																	<Button
																		type="button"
																		size="default"
																		disabled={!editTitle.trim()}
																		onClick={(e) => {
																			handleSaveEdit(e, chat.id);
																			setOpenMenuChatId(null);
																		}}
																		className="border-0 bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-none ring-0 outline-none hover:bg-indigo-500 focus:border-0 focus:ring-0 focus:outline-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-none"
																	>
																		Okay
																	</Button>
																</div>
															</div>
														) : (
															<>
																<button
																	type="button"
																	onClick={(e) => handleStartEdit(e, chat)}
																	className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-foreground transition hover:bg-muted hover:text-foreground dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
																>
																	<Edit2 className="h-3.5 w-3.5" /> Rename
																</button>
																<button
																	type="button"
																	onClick={(e) => {
																		e.stopPropagation();
																		setOpenMenuChatId(null);
																		setPendingDeleteChat(chat);
																	}}
																	className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-rose-400 transition hover:bg-rose-500/10"
																>
																	<Trash2 className="h-3.5 w-3.5" /> Delete
																</button>
															</>
														)}
													</PopoverContent>
												</Popover>
											</div>
										)}
									</div>
								);
							})}
						</div>
					))
				)}
				{hasMoreConversations && (
					<button
						type="button"
						onClick={(event) => {
							event.stopPropagation();
							onLoadMoreConversations();
						}}
						disabled={isLoadingMoreConversations}
						aria-label="Load 10 more conversations"
						title="Load 10 more conversations"
						className={`group flex items-center justify-center gap-2 rounded-xl px-2.5 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-wait disabled:opacity-60 dark:hover:bg-zinc-800/40 dark:hover:text-white ${
							sidebarOpen ? 'w-full' : 'h-11 w-11 p-0'
						}`}
					>
						{isLoadingMoreConversations ? (
							<Loader2 className="h-4 w-4 shrink-0 animate-spin" />
						) : (
							<MoreHorizontal className="h-4 w-4 shrink-0" />
						)}
						{sidebarOpen && (
							<span className="text-xs">
								{isLoadingMoreConversations ? 'Loading...' : 'Load 10 more'}
							</span>
						)}
					</button>
				)}
			</div>

			<AlertDialog
				open={Boolean(pendingDeleteChat)}
				onOpenChange={(open) => {
					if (!open) setPendingDeleteChat(null);
				}}
			>
				<AlertDialogContent onClick={(e) => e.stopPropagation()}>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete conversation?</AlertDialogTitle>
						<AlertDialogDescription>
							Are you sure you want to delete{' '}
							<span className="font-semibold text-foreground">
								{pendingDeleteChat?.title || 'this conversation'}
							</span>
							? This action cannot be undone.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel onClick={() => setPendingDeleteChat(null)}>
							Cancel
						</AlertDialogCancel>
						<AlertDialogAction
							onClick={(e) => {
								if (pendingDeleteChat) {
									handleDeleteChat(e, pendingDeleteChat.id);
								}
								setPendingDeleteChat(null);
							}}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							Delete
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
