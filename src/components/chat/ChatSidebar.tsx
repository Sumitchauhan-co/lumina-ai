'use client';

import { useQuery } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import type { ConversationSearchResult } from '@/features/chat/models/chat.model';
import api from '@/utils/api';
import {
	type ChatHistorySection,
	type ChatItem,
	ChatHistoryList,
} from './ChatHistoryList';
import { type SidebarTokenUsage, ChatSidebarFooter } from './ChatSidebarFooter';
import { ChatSidebarHeader } from './ChatSidebarHeader';

interface ChatSidebarProps {
	sidebarOpen: boolean;
	setSidebarOpen: (open: boolean) => void;
	mobileMenuOpen: boolean;
	setMobileMenuOpen: (open: boolean) => void;
	histories: ChatHistorySection[];
	hasMoreConversations: boolean;
	isLoadingMoreConversations: boolean;
	onLoadMoreConversations: () => void;
	tokenUsage: SidebarTokenUsage;
	handleNewChat: () => void;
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
}

export default function ChatSidebar({
	sidebarOpen,
	setSidebarOpen,
	mobileMenuOpen,
	setMobileMenuOpen,
	histories,
	hasMoreConversations,
	isLoadingMoreConversations,
	onLoadMoreConversations,
	tokenUsage,
	handleNewChat,
	handleSelectChat,
	handleStartEdit,
	handleSaveEdit,
	handleDeleteChat,
	editingChatId,
	editTitle,
	setEditTitle,
}: ChatSidebarProps) {
	const [searchOpen, setSearchOpen] = useState(false);
	const [searchTerm, setSearchTerm] = useState('');
	const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
	const trimmedSearchTerm = searchTerm.trim();
	const isSearchMode = searchOpen && trimmedSearchTerm.length > 0;
	const isDebouncing = trimmedSearchTerm !== debouncedSearchTerm;

	useEffect(() => {
		const timeoutId = window.setTimeout(
			() => setDebouncedSearchTerm(trimmedSearchTerm),
			250,
		);
		return () => window.clearTimeout(timeoutId);
	}, [trimmedSearchTerm]);

	useEffect(() => {
		const handleSearchShortcut = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && searchOpen) {
				setSearchOpen(false);
				return;
			}
			if (
				(event.ctrlKey || event.metaKey) &&
				event.key.toLowerCase() === 'k'
			) {
				event.preventDefault();
				setSidebarOpen(true);
				setSearchOpen(true);
			}
		};
		window.addEventListener('keydown', handleSearchShortcut);
		return () => window.removeEventListener('keydown', handleSearchShortcut);
	}, [searchOpen, setSidebarOpen]);

	const searchQuery = useQuery({
		queryKey: ['conversations', 'search', debouncedSearchTerm],
		queryFn: async () => {
			const response = await api.get<{ results: ConversationSearchResult[] }>(
				'/api/conversations/search',
				{ params: { q: debouncedSearchTerm } },
			);
			return response.data.results;
		},
		enabled: searchOpen && debouncedSearchTerm.length >= 2,
		staleTime: 30_000,
	});

	const selectSearchResult = (conversationId: string) => {
		handleSelectChat(conversationId);
		setSearchOpen(false);
		setSearchTerm('');
	};

	return (
		<>
			{mobileMenuOpen && (
				<div
					className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity lg:hidden"
					onClick={() => setMobileMenuOpen(false)}
				/>
			)}

			<aside
				className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border/80 bg-sidebar transition-all duration-300 ease-in-out select-none lg:static ${mobileMenuOpen ? 'w-84 translate-x-0' : '-translate-x-full lg:translate-x-0'} ${sidebarOpen ? 'lg:w-72' : 'lg:w-16'}`}
			>
				<ChatSidebarHeader
					sidebarOpen={sidebarOpen}
					setSidebarOpen={setSidebarOpen}
					setMobileMenuOpen={setMobileMenuOpen}
					searchOpen={searchOpen}
					setSearchOpen={setSearchOpen}
					searchTerm={searchTerm}
					setSearchTerm={setSearchTerm}
					handleNewChat={handleNewChat}
				/>

				{isSearchMode ? (
					<div
						role="region"
						className="flex-1 space-y-2 overflow-y-auto px-2.5 py-2"
						aria-label="Conversation search results"
					>
						{trimmedSearchTerm.length < 2 ? (
							<p className="px-2 py-2 text-xs text-muted-foreground">
								Enter at least 2 characters to search.
							</p>
						) : isDebouncing || searchQuery.isFetching ? (
							<p role="status" className="px-2 py-2 text-xs text-muted-foreground">
								Searching conversations…
							</p>
						) : searchQuery.isError ? (
							<p role="alert" className="px-2 py-2 text-xs text-destructive">
								Could not search conversations. Please try again.
							</p>
						) : searchQuery.data?.length ? (
							searchQuery.data.map((result) => (
								<button
									key={result.id}
									type="button"
									onClick={() => selectSearchResult(result.id)}
									className="flex w-full flex-col items-start gap-1 rounded-xl px-2.5 py-2 text-left transition hover:bg-muted focus-visible:bg-muted focus-visible:outline-none dark:hover:bg-zinc-800/60 dark:focus-visible:bg-zinc-800/60"
									aria-label={`Open conversation: ${result.title}`}
								>
									<span className="w-full truncate text-sm font-medium text-foreground">
										{result.title}
									</span>
									{result.matchedSnippet && (
										<span className="line-clamp-2 text-xs text-muted-foreground">
											{result.matchedSnippet}
										</span>
									)}
								</button>
							))
						) : (
							<p role="status" className="px-2 py-2 text-xs text-muted-foreground">
								No matching conversations found.
							</p>
						)}
					</div>
				) : (
					<ChatHistoryList
						sidebarOpen={sidebarOpen}
						setSidebarOpen={setSidebarOpen}
						histories={histories}
						hasMoreConversations={hasMoreConversations}
						isLoadingMoreConversations={isLoadingMoreConversations}
						onLoadMoreConversations={onLoadMoreConversations}
						handleSelectChat={handleSelectChat}
						handleStartEdit={handleStartEdit}
						handleSaveEdit={handleSaveEdit}
						handleDeleteChat={handleDeleteChat}
						editingChatId={editingChatId}
						editTitle={editTitle}
						setEditTitle={setEditTitle}
					/>
				)}

				<ChatSidebarFooter
					sidebarOpen={sidebarOpen}
					setSidebarOpen={setSidebarOpen}
					setMobileMenuOpen={setMobileMenuOpen}
					tokenUsage={tokenUsage}
				/>
			</aside>
		</>
	);
}
