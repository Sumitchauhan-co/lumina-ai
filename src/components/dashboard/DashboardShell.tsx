'use client';

import { Menu } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/store';
import { ModeToggle } from '../mode-toggle';
import { AccountSettingsPanel } from './AccountSettingsPanel';
import { BillingPage } from './BillingPage';
import { type DashboardTab, DashboardSidebar } from './DashboardSidebar';

const TAB_TITLES: Record<DashboardTab, string> = {
	overview: 'Dashboard Overview',
	chat: 'AI Chat',
	billing: 'Billing',
	account_setting: 'Account Settings',
};

const VALID_TABS: DashboardTab[] = [
	'overview',
	'chat',
	'billing',
	'account_setting',
];

function parseTabParam(
	value: string | null,
	fallback: DashboardTab,
): DashboardTab {
	if (!value) return fallback;
	if (value === 'settings') return 'account_setting';
	return (VALID_TABS as string[]).includes(value)
		? (value as DashboardTab)
		: fallback;
}

interface DashboardShellProps {
	title?: string;
	initialTab?: DashboardTab;
	chatComponent?: React.ReactNode;
	children?: React.ReactNode;
}

export function DashboardShell({
	title,
	initialTab = 'overview',
	chatComponent,
	children,
}: DashboardShellProps) {
	const router = useRouter();
	const searchParams = useSearchParams();
	const urlTab = parseTabParam(searchParams.get('tab'), initialTab);

	const [activeTab, setActiveTab] = useState<DashboardTab>(urlTab);
	const [mobileOpen, setMobileOpen] = useState(false);

	const user = useAuthStore((s) => s.user);
	const isHydrated = useAuthStore((s) => s.isHydrated);
	const fetchUser = useAuthStore((s) => s.fetchUser);

	useEffect(() => {
		setActiveTab(urlTab);
	}, [urlTab]);

	useEffect(() => {
		if (isHydrated && !user) {
			void fetchUser();
		}
	}, [isHydrated, user, fetchUser]);

	const handleSelectTab = useCallback(
		(tab: DashboardTab) => {
			if (tab === 'chat' && !chatComponent) {
				router.push('/');
				return;
			}
			setActiveTab(tab);

			const params = new URLSearchParams(searchParams.toString());
			if (tab === 'overview') {
				params.delete('tab');
			} else {
				params.set('tab', tab);
			}
			const query = params.toString();
			router.replace(query ? `/dashboard?${query}` : '/dashboard', {
				scroll: false,
			});
		},
		[chatComponent, router, searchParams],
	);

	const renderRightPanel = () => {
		switch (activeTab) {
			case 'billing':
				return <BillingPage />;
			case 'account_setting':
				return <AccountSettingsPanel />;
			case 'chat':
				return chatComponent ?? children;
			case 'overview':
			default:
				return children;
		}
	};

	return (
		<div className="flex min-h-screen bg-background text-foreground">
			<DashboardSidebar
				activeTab={activeTab}
				onSelectTab={handleSelectTab}
				mobileOpen={mobileOpen}
				onCloseMobile={() => setMobileOpen(false)}
			/>

			<div className="flex min-w-0 flex-1 flex-col">
				{/* Top Bar */}
				<header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur-xs lg:px-6">
					<div className="flex items-center gap-3">
						<Button
							variant="ghost"
							size="icon"
							className="lg:hidden"
							onClick={() => setMobileOpen(true)}
							aria-label="Open sidebar"
						>
							<Menu className="h-5 w-5" />
						</Button>
						<h1 className="text-base font-semibold tracking-tight sm:text-lg">
							{activeTab === 'overview' && title
								? title
								: TAB_TITLES[activeTab]}
						</h1>
					</div>

					<div className="flex items-center gap-2">
						<ModeToggle />
					</div>
				</header>

				{/* Right Side Content Area */}
				<main className="flex-1 px-4 py-6 lg:px-8">{renderRightPanel()}</main>
			</div>
		</div>
	);
}
