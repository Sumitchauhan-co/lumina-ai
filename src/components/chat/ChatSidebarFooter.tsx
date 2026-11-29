'use client';

import { CreditCard, User, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React from 'react';
import { UserProfileDropdown } from '../dashboard/UserProfileDropdown';

export interface SidebarTokenUsage {
	used: number;
	limit: number;
}

interface ChatSidebarFooterProps {
	sidebarOpen: boolean;
	setSidebarOpen: (open: boolean) => void;
	setMobileMenuOpen: (open: boolean) => void;
	tokenUsage: SidebarTokenUsage;
}

export function ChatSidebarFooter({
	sidebarOpen,
	setSidebarOpen,
	setMobileMenuOpen,
	tokenUsage,
}: ChatSidebarFooterProps) {
	const router = useRouter();

	return (
		<div
			onClick={() => !sidebarOpen && setSidebarOpen(true)}
			className="space-y-2 border-t border-border/80 bg-sidebar p-2.5"
		>
			{sidebarOpen && (
				<div className="space-y-1.5 rounded-xl border border-border/80 bg-card p-2.5 dark:bg-zinc-900/60">
					<div className="flex items-center justify-between text-xs">
						<span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
							<Zap className="h-3.5 w-3.5 text-amber-400" /> Token Usage
						</span>
						<span className="text-[11px] font-semibold text-foreground dark:text-zinc-200">
							{((tokenUsage.used / tokenUsage.limit) * 100).toFixed(0)}%
						</span>
					</div>
					<div className="h-1.5 w-full overflow-hidden rounded-full bg-muted dark:bg-zinc-800">
						<div
							className="h-full rounded-full bg-linear-to-r from-indigo-500 to-violet-500 transition-all duration-300"
							style={{
								width: `${(tokenUsage.used / tokenUsage.limit) * 100}%`,
							}}
						/>
					</div>
					<div className="flex items-center justify-between text-[10px] text-muted-foreground">
						<span>{tokenUsage.used.toLocaleString()} used</span>
						<span>{tokenUsage.limit.toLocaleString()} max</span>
					</div>
				</div>
			)}

			<UserProfileDropdown
				sidebarOpen={sidebarOpen}
				containerClassName="w-full"
				onAfterNavigate={() => setMobileMenuOpen(false)}
				extraItems={[
					{
						id: 'account-settings',
						label: 'Account Settings',
						icon: User,
						onSelect: () => router.push('/dashboard?tab=account_setting'),
					},
					{
						id: 'billing',
						label: 'Billing',
						icon: CreditCard,
						onSelect: () => router.push('/dashboard?tab=billing'),
					},
				]}
			/>
		</div>
	);
}
