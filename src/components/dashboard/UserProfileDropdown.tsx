'use client';

import { ChevronDown, Loader2, LogIn, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/store/store';
import api from '@/utils/api';

export interface ProfileMenuAction {
	id: string;
	label: string;
	icon: React.ComponentType<{ className?: string }>;
	onSelect: () => void;
}

interface UserProfileDropdownProps {
	onAfterNavigate?: () => void;
	sidebarOpen?: boolean;
	extraItems?: ProfileMenuAction[];
	containerClassName?: string;
}

export function UserProfileDropdown({
	onAfterNavigate,
	sidebarOpen = true,
	extraItems = [],
	containerClassName = 'mt-auto border-t border-border bg-zinc-50/50 p-3 dark:bg-zinc-900/30',
}: UserProfileDropdownProps) {
	const router = useRouter();
	const user = useAuthStore((s) => s.user);
	const isHydrated = useAuthStore((s) => s.isHydrated);
	const planType = useAuthStore((s) => s.planType);
	const clearAuth = useAuthStore((s) => s.clearAuth);

	const [isSigningOut, setIsSigningOut] = useState(false);
	const [isMobileViewport, setIsMobileViewport] = useState(false);

	useEffect(() => {
		const mediaQuery = window.matchMedia('(max-width: 1023px)');
		const handleChange = () => setIsMobileViewport(mediaQuery.matches);
		handleChange();
		mediaQuery.addEventListener('change', handleChange);
		return () => mediaQuery.removeEventListener('change', handleChange);
	}, []);

	const userDisplayName = !isHydrated
		? 'Loading...'
		: user
			? [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email
			: 'Account';

	const userEmail = user?.email ?? 'Not signed in';

	const userInitials =
		[user?.firstName?.[0], user?.lastName?.[0]]
			.filter((initial): initial is string => Boolean(initial))
			.join('')
			.toUpperCase() || 'U';

	const handleSignout = async () => {
		if (isSigningOut) return;
		setIsSigningOut(true);
		try {
			await api.post('/api/auth/signout');
		} catch {
			// Clear local session even if the signout endpoint fails
		} finally {
			clearAuth();
			setIsSigningOut(false);
			onAfterNavigate?.();
			router.push('/sign-in');
		}
	};

	return (
		<div className={containerClassName}>
			<DropdownMenu>
				<DropdownMenuTrigger
					disabled={isSigningOut}
					render={
						<button
							type="button"
							onClick={(e) => {
								if (!sidebarOpen) {
									e.stopPropagation();
								}
							}}
							className={`group flex w-full cursor-pointer items-center overflow-hidden rounded-xl py-2 text-left transition-colors duration-200 hover:bg-zinc-200/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-900/60 ${
								sidebarOpen ? 'justify-between px-3' : 'justify-center px-0'
							}`}
						/>
					}
				>
					<div className="flex min-w-0 items-center gap-3 overflow-hidden">
						<div className="relative flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-indigo-500 to-purple-600 text-xs font-bold text-white ring-2 ring-indigo-500/30">
							{isSigningOut ? (
								<Loader2 className="h-3.5 w-3.5 animate-spin" />
							) : (
								userInitials
							)}
						</div>
						{sidebarOpen && (
							<div className="flex min-w-0 flex-col overflow-hidden text-left">
								<span className="truncate text-xs font-semibold text-foreground group-hover:text-foreground sm:text-sm dark:text-zinc-100 dark:group-hover:text-white">
									{userDisplayName}
								</span>
								<span className="flex items-center gap-1 text-[11px] font-medium text-indigo-400">
									{`${planType.toUpperCase()} Plan`}
								</span>
							</div>
						)}
					</div>
					{sidebarOpen && (
						<ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
					)}
				</DropdownMenuTrigger>

				<DropdownMenuContent
					side={isMobileViewport || !sidebarOpen ? 'top' : 'right'}
					align="end"
					sideOffset={12}
					className="w-56 rounded-xl border-border/80 bg-popover/95 p-1.5 shadow-md backdrop-blur-md duration-150 animate-in fade-in-50 slide-in-from-bottom-1"
				>
					{extraItems.length > 0 && (
						<>
							<DropdownMenuGroup className="flex flex-col gap-2 py-1">
								{extraItems.map((item) => {
									const Icon = item.icon;
									return (
										<DropdownMenuItem
											key={item.id}
											onClick={() => {
												item.onSelect();
												onAfterNavigate?.();
											}}
											className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted dark:hover:bg-zinc-800/70"
										>
											<Icon className="h-3.5 w-3.5 text-muted-foreground" />
											<span>{item.label}</span>
										</DropdownMenuItem>
									);
								})}
							</DropdownMenuGroup>
							<DropdownMenuSeparator className="my-1.5" />
						</>
					)}

					<DropdownMenuGroup>
						<DropdownMenuLabel className="px-3 py-2.5 font-normal">
							<div className="flex flex-col space-y-1">
								<p className="truncate text-xs leading-none font-bold text-foreground">
									{userDisplayName}
								</p>
								<p className="mt-0.5 truncate text-[10px] leading-none font-medium text-muted-foreground">
									{userEmail}
								</p>
							</div>
						</DropdownMenuLabel>
					</DropdownMenuGroup>

					<DropdownMenuSeparator className="my-1" />

					{user ? (
						<DropdownMenuItem
							disabled={isSigningOut}
							onClick={() => void handleSignout()}
							className="cursor-pointer gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-destructive transition-colors focus:bg-destructive/10 focus:text-destructive dark:focus:bg-destructive/20"
						>
							<LogOut className="h-3.5 w-3.5" />
							<span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
						</DropdownMenuItem>
					) : (
						<DropdownMenuItem
							onClick={() => {
								onAfterNavigate?.();
								router.push('/sign-in');
							}}
							className="cursor-pointer gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-900"
						>
							<LogIn className="h-3.5 w-3.5 text-muted-foreground" />
							<span>Sign in</span>
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}
