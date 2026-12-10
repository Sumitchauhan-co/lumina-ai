'use client';

import { PanelLeft, PanelLeftClose, Plus, Search, X } from 'lucide-react';
import React, { useCallback, useEffect, useRef } from 'react';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import Lumina from '../icon';

const MAX_SEARCH_INPUT_HEIGHT = 112;

function resizeSearchTextarea(el: HTMLTextAreaElement | null) {
	if (!el) return;
	el.style.height = 'auto';
	const nextHeight = Math.min(el.scrollHeight, MAX_SEARCH_INPUT_HEIGHT);
	el.style.height = `${nextHeight}px`;
	el.style.overflowY =
		el.scrollHeight > MAX_SEARCH_INPUT_HEIGHT ? 'auto' : 'hidden';
}

interface ChatSidebarHeaderProps {
	sidebarOpen: boolean;
	setSidebarOpen: (open: boolean) => void;
	setMobileMenuOpen: (open: boolean) => void;
	searchOpen: boolean;
	setSearchOpen: (open: boolean) => void;
	searchTerm: string;
	setSearchTerm: (term: string) => void;
	handleNewChat: () => void;
}

export function ChatSidebarHeader({
	sidebarOpen,
	setSidebarOpen,
	setMobileMenuOpen,
	searchOpen,
	setSearchOpen,
	searchTerm,
	setSearchTerm,
	handleNewChat,
}: ChatSidebarHeaderProps) {
	const searchTextareaRef = useRef<HTMLTextAreaElement | null>(null);

	const syncSearchHeight = useCallback(() => {
		resizeSearchTextarea(searchTextareaRef.current);
	}, []);

	useEffect(() => {
		if (!searchOpen) return;
		const frame = window.requestAnimationFrame(() => {
			syncSearchHeight();
			searchTextareaRef.current?.focus();
		});
		return () => window.cancelAnimationFrame(frame);
	}, [searchOpen, searchTerm, syncSearchHeight]);

	return (
		<>
			<div
				onClick={() => !sidebarOpen && setSidebarOpen(true)}
				className={`flex h-14 items-center ${sidebarOpen ? 'justify-between px-3.5' : 'cursor-pointer justify-center px-3'} border-b border-border/60`}
				title={!sidebarOpen ? 'Expand Sidebar' : undefined}
			>
				<div className="flex items-center gap-3 overflow-hidden">
					<Lumina size="sm" />
					{sidebarOpen && (
						<div className="flex flex-col overflow-hidden transition-all duration-200">
							<span className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-foreground dark:text-white">
								Lumina AI
							</span>
						</div>
					)}
				</div>

				<div className="flex items-center gap-1">
					{sidebarOpen && (
						<>
							<Popover
								open={searchOpen}
								onOpenChange={setSearchOpen}
							>
								<PopoverTrigger
									type="button"
									onClick={(e) => e.stopPropagation()}
									className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground dark:hover:bg-zinc-800/80 dark:hover:text-white ${
										searchOpen || searchTerm
											? 'bg-muted text-foreground dark:bg-zinc-800 dark:text-white'
											: ''
									}`}
									title="Search conversations"
									aria-label="Search conversations"
								>
									<Search className="h-5 w-5" />
								</PopoverTrigger>
								<PopoverContent
									align="end"
									sideOffset={8}
									className="w-72 max-w-[calc(100vw-2rem)] rounded-2xl border-0 bg-card p-2.5 text-foreground shadow-2xl ring-0 outline-none focus:outline-none dark:bg-zinc-900 dark:text-zinc-200"
								>
									<div className="relative flex items-start">
										<Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 shrink-0 text-muted-foreground" />
										<textarea
											ref={searchTextareaRef}
											rows={1}
											value={searchTerm}
											onChange={(e) => {
												setSearchTerm(e.target.value);
												syncSearchHeight();
											}}
											onKeyDown={(e) => {
												if (e.key === 'Enter' && !e.shiftKey) {
													e.preventDefault();
												} else if (e.key === 'Escape') {
													setSearchTerm('');
													setSearchOpen(false);
												}
											}}
											placeholder="Search conversations..."
											aria-label="Search conversations by name"
											className="max-h-28 min-h-9 w-full resize-none rounded-xl border-0 bg-muted/70 py-2 pr-3 pl-9 text-sm leading-5 text-foreground shadow-none ring-0 outline-none placeholder:text-muted-foreground focus:border-0 focus:ring-0 focus:outline-none dark:bg-zinc-950 dark:text-white"
											autoFocus
										/>
									</div>
								</PopoverContent>
							</Popover>
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation();
									setSearchTerm('');
									setSearchOpen(false);
									setSidebarOpen(false);
								}}
								className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground dark:hover:bg-zinc-800/80 dark:hover:text-white lg:flex"
								title="Collapse Sidebar"
							>
								<PanelLeftClose className="h-5 w-5" />
							</button>
						</>
					)}

					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation();
							setMobileMenuOpen(false);
						}}
						aria-label="Close sidebar"
						title="Close sidebar"
						className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground dark:hover:bg-zinc-800 dark:hover:text-white lg:hidden"
					>
						<X className="h-6 w-6" />
					</button>
				</div>

				{!sidebarOpen && (
					<div className="pointer-events-none absolute left-4 hidden text-muted-foreground opacity-0 transition-opacity hover:opacity-15 lg:flex">
						<PanelLeft className="h-4 w-4" />
					</div>
				)}
			</div>

			<div className={`p-2.5 ${!sidebarOpen ? 'flex justify-center' : ''}`}>
				<button
					type="button"
					onClick={handleNewChat}
					aria-label="New Conversation"
					className={`flex items-center justify-center rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 font-medium text-white shadow-md shadow-indigo-600/20 transition-all duration-150 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] ${
						sidebarOpen
							? 'w-full gap-2 px-3 py-2.5 text-sm'
							: 'aspect-square h-9 w-9 shrink-0 p-0 text-xs'
					}`}
					title="New Conversation"
				>
					<Plus className="h-4 w-4 shrink-0" />
					{sidebarOpen && (
						<span className="text-sm font-semibold">New Conversation</span>
					)}
				</button>
			</div>
		</>
	);
}
