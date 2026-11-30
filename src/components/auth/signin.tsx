'use client';

import axios from 'axios';
import { ArrowRight, Info, Loader2, Lock, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import Lumina from '@/components/icon';
import { useForm } from 'react-hook-form';
import {
	type SubscriptionDetails,
	type UserProfile,
	useAuthStore,
} from '@/store/store';
import api from '@/utils/api';

type AuthUser = UserProfile & SubscriptionDetails;
type OAuthProvider = 'github' | 'google';

interface SignInFormValues {
	email: string;
	password: string;
}

const LAST_PROVIDER_STORAGE_KEY = 'lumina_last_oauth_provider';

export default function SignIn() {
	const router = useRouter();
	const [lastUsedProvider, setLastUsedProvider] =
		useState<OAuthProvider | null>(null);
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<SignInFormValues>({
		defaultValues: { email: '', password: '' },
	});

	const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
	const setSubscriptionDetails = useAuthStore(
		(state) => state.setSubscriptionDetails,
	);

	useEffect(() => {
		try {
			const saved = window.localStorage.getItem(LAST_PROVIDER_STORAGE_KEY);
			if (saved === 'github' || saved === 'google') {
				setLastUsedProvider(saved);
			}
		} catch {
			// Ignore storage access errors (e.g. restricted browser contexts)
		}
	}, []);

	const handleSelectOAuth = (provider: OAuthProvider) => {
		setLastUsedProvider(provider);
		try {
			window.localStorage.setItem(LAST_PROVIDER_STORAGE_KEY, provider);
		} catch {
			// Ignore storage access errors
		}
	};

	const handleSignIn = async ({ email, password }: SignInFormValues) => {
		try {
			const response = await api.post<{
				data: { accessToken: string; user: AuthUser };
			}>('/api/auth/signin', { email, password });
			const { accessToken, user } = response.data.data;

			setAuthenticated(true, accessToken, user);
			setSubscriptionDetails({
				planType: user.planType ?? 'free',
				passStatus: user.passStatus ?? 'inactive',
				monthlyTokenAllowance: user.monthlyTokenAllowance,
				tokensUsedThisMonth: user.tokensUsedThisMonth,
			});
			router.replace('/');
		} catch (error) {
			toast.error(
				axios.isAxiosError<{ message?: string }>(error)
					? (error.response?.data?.message ??
							'Unable to sign in. Please try again.')
					: 'Unable to sign in. Please try again.',
			);
		}
	};

	return (
		<div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-background px-4 text-foreground select-none">
			{/* Background Ambient Glows */}
			<div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-zinc-800/10 blur-3xl" />
			<div className="pointer-events-none absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-muted/50 blur-3xl" />

			<div className="relative w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-2xl backdrop-blur-2xl">
				{/* Header Brand */}
				<div className="mb-8 flex flex-col items-center text-center">
					<Lumina
						size="lg"
						className="mb-3"
					/>
					<h1 className="text-2xl font-bold tracking-tight text-foreground dark:text-white">
						Welcome back to Lumina
					</h1>
					<p className="mt-1 text-xs text-muted-foreground">
						Sign in to your multi-LLM AI workspace
					</p>
				</div>

				{/* High-Contrast White OAuth Buttons */}
				<div className="mb-6 grid grid-cols-2 items-start gap-3">
					<div className="flex flex-col items-center">
						<a
							href="/api/auth/github"
							onClick={() => handleSelectOAuth('github')}
							className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-foreground px-4 py-2.5 text-xs font-semibold text-background shadow-sm transition-all hover:bg-foreground/90 active:scale-[0.98] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
						>
							<svg
								className="h-4 w-4 fill-current"
								viewBox="0 0 24 24"
							>
								<path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
							</svg>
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
							onClick={() => handleSelectOAuth('google')}
							className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-foreground px-4 py-2.5 text-xs font-semibold text-background shadow-sm transition-all hover:bg-foreground/90 active:scale-[0.98] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
						>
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
							<span>Google</span>
						</a>
						{lastUsedProvider === 'google' && (
							<span className="mt-1.5 inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-400">
								Last used
							</span>
						)}
					</div>
				</div>

				<div className="relative mb-6 flex items-center justify-center">
					<div className="absolute inset-0 flex items-center">
						<div className="w-full border-t border-border" />
					</div>
					<span className="relative bg-card px-3 text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
						or continue with email
					</span>
				</div>

				{/* Sign In Form */}
				<form
					onSubmit={handleSubmit(handleSignIn)}
					noValidate
					className="space-y-4"
				>
					<div>
						<label
							htmlFor="signin-email"
							className="mb-1.5 block text-xs font-medium text-foreground/80"
						>
							Email Address
						</label>
						<div className="relative">
							<Mail className="absolute top-3 left-3.5 h-4 w-4 text-muted-foreground" />
							<input
								id="signin-email"
								type="email"
								aria-invalid={Boolean(errors.email)}
								aria-describedby={
									errors.email ? 'signin-email-error' : undefined
								}
								{...register('email', {
									required: 'Email address is required.',
									pattern: {
										value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
										message: 'Please enter a valid email address.',
									},
								})}
								placeholder="example@gmail.com"
								className="w-full rounded-xl border border-border bg-background/70 px-3.5 py-2.5 pl-10 text-xs text-foreground transition-all placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none sm:text-sm dark:text-white"
							/>
						</div>
						{errors.email && (
							<p
								id="signin-email-error"
								role="alert"
								className="mt-1.5 text-xs text-destructive"
							>
								{errors.email.message}
							</p>
						)}
					</div>

					<div>
						<div className="mb-1.5 flex items-center justify-between">
							<div className="flex items-center gap-1.5">
								<label
									htmlFor="signin-password"
									className="block text-xs font-medium text-foreground/80"
								>
									Password
								</label>
								<span className="group relative inline-flex">
									<button
										type="button"
										aria-label="Password requirements"
										aria-describedby="signin-password-requirements"
										className="inline-flex cursor-help text-yellow-400"
									>
										<Info className="h-3.5 w-3.5" />
									</button>
									<span
										id="signin-password-requirements"
										role="tooltip"
										className="invisible absolute top-full left-0 z-20 mt-2 w-64 rounded-lg border border-border bg-popover p-3 text-left text-xs font-normal tracking-normal text-popover-foreground opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
									>
										Password must be at least 8 characters and contain at least
										one uppercase letter and one number.
									</span>
								</span>
							</div>
							<button
								type="button"
								onClick={() => router.push('/forgot-password')}
								className="cursor-pointer text-xs text-muted-foreground transition-colors hover:text-foreground hover:underline dark:text-white"
							>
								Forgot password?
							</button>
						</div>
						<div className="relative">
							<Lock className="absolute top-3 left-3.5 h-4 w-4 text-muted-foreground" />
							<input
								id="signin-password"
								type="password"
								aria-invalid={Boolean(errors.password)}
								aria-describedby={
									errors.password ? 'signin-password-error' : undefined
								}
								{...register('password', {
									required: 'Password is required.',
								})}
								placeholder="••••••••••••"
								className="w-full rounded-xl border border-border bg-background/70 px-3.5 py-2.5 pl-10 text-xs text-foreground transition-all placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary/30 focus:outline-none sm:text-sm dark:text-white"
							/>
						</div>
						{errors.password && (
							<p
								id="signin-password-error"
								role="alert"
								className="mt-1.5 text-xs text-destructive"
							>
								{errors.password.message}
							</p>
						)}
					</div>

					<button
						type="submit"
						disabled={isSubmitting}
						className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 sm:text-sm"
					>
						{isSubmitting ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							<>
								<span>Sign In</span>
								<ArrowRight className="h-4 w-4" />
							</>
						)}
					</button>
				</form>

				{/* Footer Toggle */}
				<div className="mt-6 text-center">
					<p className="text-xs text-muted-foreground">
						{`Don't have an account? `}
						<button
							type="button"
							onClick={() => router.push('/sign-up')}
							className="cursor-pointer font-semibold text-foreground transition-colors hover:underline dark:text-white"
						>
							Sign up
						</button>
					</p>
				</div>
			</div>
		</div>
	);
}
