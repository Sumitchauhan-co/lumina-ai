'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
	type ChatHistorySection,
	type ChatItem,
	ChatHistoryList,
} from './ChatHistoryList';
import { type SidebarTokenUsage, ChatSidebarFooter } from './ChatSidebarFooter';
import { ChatSidebarHeader } from './ChatSidebarHeader';
import { toast } from 'sonner';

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
	const hasShownNoResultsToast = useRef(false);

	const searchTerms = searchTerm
		.toLowerCase()
		.trim()
		.split(/\s+/)
		.filter(Boolean);

	const visibleHistories = histories
		.map((section) => ({
			...section,
			chats: section.chats.filter((chat) => {
				const title = chat.title.toLowerCase();
				return searchTerms.every((term) => title.includes(term));
			}),
		}))
		.filter((section) => section.chats.length > 0);
	const noSearchResults =
		searchTerms.length > 0 &&
		histories.length > 0 &&
		!hasMoreConversations &&
		visibleHistories.length === 0;

	useEffect(() => {
		if (!noSearchResults) {
			hasShownNoResultsToast.current = false;
			return;
		}
		if (hasShownNoResultsToast.current) return;
		toast.info('No conversations found.');
		hasShownNoResultsToast.current = true;
	}, [noSearchResults]);

	return (
		<>
			{mobileMenuOpen && (
				<div
					className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity lg:hidden"
					onClick={() => setMobileMenuOpen(false)}
				/>
			)}

			<aside
				className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border/80 bg-sidebar transition-all duration-300 ease-in-out select-none lg:static ${mobileMenuOpen ? 'w-72 translate-x-0' : '-translate-x-full lg:translate-x-0'} ${sidebarOpen ? 'lg:w-72' : 'lg:w-20'} `}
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

				<ChatHistoryList
					sidebarOpen={sidebarOpen}
					setSidebarOpen={setSidebarOpen}
					histories={visibleHistories}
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
