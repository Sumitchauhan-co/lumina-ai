'use client';

import { LoaderCircle, ShieldUser } from 'lucide-react';
import { type MouseEvent, useEffect, useState } from 'react';

export type OAuthProvider = 'github' | 'google' | 'protoauth';

const LAST_PROVIDER_STORAGE_KEY = 'lumina_last_oauth_provider';

interface OAuthProviderButtonsProps {
	className?: string;
}

export function OAuthProviderButtons({
	className = 'mb-6',
}: OAuthProviderButtonsProps) {
	const [lastUsedProvider, setLastUsedProvider] =
		useState<OAuthProvider | null>(null);
	const [loadingProvider, setLoadingProvider] = useState<OAuthProvider | null>(
		null,
	);

	useEffect(() => {
		try {
			const saved = window.localStorage.getItem(LAST_PROVIDER_STORAGE_KEY);
			if (saved === 'github' || saved === 'google' || saved === 'protoauth') {
				setLastUsedProvider(saved);
			}
		} catch {
			// Ignore storage access errors
		}
	}, []);

	useEffect(() => {
		const resetLoading = () => setLoadingProvider(null);
		window.addEventListener('pageshow', resetLoading);
		return () => window.removeEventListener('pageshow', resetLoading);
	}, []);

	const handleSelectOAuth = (
		event: MouseEvent<HTMLAnchorElement>,
		provider: OAuthProvider,
	) => {
		if (loadingProvider !== null) {
			event.preventDefault();
			return;
		}
		if (
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey ||
			event.button !== 0
		) {
			return;
		}

		setLoadingProvider(provider);
		setLastUsedProvider(provider);
		try {
			window.localStorage.setItem(LAST_PROVIDER_STORAGE_KEY, provider);
		} catch {
			// Ignore storage access errors
		}
	};

	const isAnyLoading = loadingProvider !== null;

	return (
		<div className={`grid grid-cols-2 items-start gap-3 ${className}`}>
			<div className="flex flex-col items-center">
				<a
					href="/api/auth/github"
					aria-busy={loadingProvider === 'github'}
					aria-disabled={isAnyLoading}
					onClick={(event) => handleSelectOAuth(event, 'github')}
					className={`flex w-full items-center justify-center gap-2.5 rounded-xl bg-foreground px-4 py-2.5 text-xs font-semibold text-background shadow-sm transition-all dark:bg-white dark:text-zinc-950 ${
						isAnyLoading
							? 'pointer-events-none opacity-80'
							: 'hover:bg-foreground/90 active:scale-[0.98] dark:hover:bg-zinc-200'
					}`}
				>
					{loadingProvider === 'github' ? (
						<LoaderCircle
							className="h-4 w-4 animate-spin text-[var(--brand)]"
							aria-hidden="true"
						/>
					) : (
						<svg
							className="h-4 w-4 fill-current"
							viewBox="0 0 24 24"
						>
							<path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
						</svg>
					)}
					<span>GitHub</span>
				</a>
				{lastUsedProvider === 'github' && (
					<span className="mt-1.5 inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-400">
						Last used
					</span>
				)}
			</div>

			<div className="flex flex-col items-center">
				<a
					href="/api/auth/google"
					aria-busy={loadingProvider === 'google'}
					aria-disabled={isAnyLoading}
					onClick={(event) => handleSelectOAuth(event, 'google')}
					className={`flex w-full items-center justify-center gap-2.5 rounded-xl bg-foreground px-4 py-2.5 text-xs font-semibold text-background shadow-sm transition-all dark:bg-white dark:text-zinc-950 ${
						isAnyLoading
							? 'pointer-events-none opacity-80'
							: 'hover:bg-foreground/90 active:scale-[0.98] dark:hover:bg-zinc-200'
					}`}
				>
					{loadingProvider === 'google' ? (
						<LoaderCircle
							className="h-4 w-4 animate-spin text-[var(--brand)]"
							aria-hidden="true"
						/>
					) : (
						<svg
							className="h-4 w-4"
							viewBox="0 0 24 24"
						>
							<path
								fill="#4285F4"
								d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
							/>
							<path
								fill="#34A853"
								d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
							/>
							<path
								fill="#FBBC05"
								d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
							/>
							<path
								fill="#EA4335"
								d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
							/>
						</svg>
					)}
					<span>Google</span>
				</a>
				{lastUsedProvider === 'google' && (
					<span className="mt-1.5 inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-400">
						Last used
					</span>
				)}
			</div>

			<div className="col-span-2 flex w-full flex-col items-center">
				<a
					href="/api/auth/protoAuth"
					aria-busy={loadingProvider === 'protoauth'}
					aria-disabled={isAnyLoading}
					onClick={(event) => handleSelectOAuth(event, 'protoauth')}
					className={`flex w-full items-center justify-center gap-2.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all dark:bg-white dark:text-zinc-950 ${
						isAnyLoading
							? 'pointer-events-none opacity-80'
							: 'hover:bg-zinc-900 active:scale-[0.98] dark:hover:bg-zinc-200'
					}`}
				>
					{loadingProvider === 'protoauth' ? (
						<LoaderCircle
							className="h-4 w-4 animate-spin text-[var(--brand)]"
							aria-hidden="true"
						/>
					) : (
						<ShieldUser
							className="h-4 w-4 text-white dark:text-zinc-950"
							aria-hidden="true"
						/>
					)}
					<span>Continue with ProtoAuth</span>
				</a>
				{lastUsedProvider === 'protoauth' && (
					<span className="mt-1.5 inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-400">
						Last used
					</span>
				)}
			</div>
		</div>
	);
}
