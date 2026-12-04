'use client';

import { ArrowRight, Info, Loader2, Lock, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { OAuthProviderButtons } from '@/components/auth/OAuthProviderButtons';
import Lumina from '@/components/icon';
import { useSignin } from '@/features/auth/hooks/auth';

interface SignInFormValues {
	email: string;
	password: string;
}

export default function SignIn() {
	const router = useRouter();
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<SignInFormValues>({
		defaultValues: { email: '', password: '' },
	});

	const signin = useSignin();

	const handleSignIn = ({ email, password }: SignInFormValues) => {
		signin.mutate(
			{ email, password },
			{ onSuccess: () => router.replace('/home') },
		);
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

				{/* OAuth Providers */}
				<OAuthProviderButtons />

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
						disabled={isSubmitting || signin.isPending}
						className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 sm:text-sm"
					>
						{isSubmitting || signin.isPending ? (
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
