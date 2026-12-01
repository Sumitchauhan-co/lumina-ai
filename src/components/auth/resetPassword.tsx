'use client';

import axios from 'axios';
import { useState } from 'react';
import {
	Lock,
	ArrowRight,
	ArrowLeft,
	Loader2,
	Eye,
	EyeOff,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Lumina from '@/components/icon';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useResetPassword } from '@/features/auth/hooks/auth';

interface ResetPasswordProps {
	token?: string;
	onSubmit?: (newPassword: string) => Promise<void> | void;
}

interface ResetPasswordFormValues {
	password: string;
	confirmPassword: string;
}

export default function ResetPassword({
	token,
	onSubmit,
}: ResetPasswordProps) {
	const router = useRouter();
	const [showPassword, setShowPassword] = useState(false);
	const [success, setSuccess] = useState(false);
	const resetPassword = useResetPassword();
	const {
		register,
		handleSubmit,
		getValues,
		formState: { errors, isSubmitting },
	} = useForm<ResetPasswordFormValues>({
		defaultValues: { password: '', confirmPassword: '' },
	});

	const handleResetPassword = async ({
		password,
		confirmPassword,
	}: ResetPasswordFormValues) => {
		if (!onSubmit) {
			const resetToken =
				token || new URLSearchParams(window.location.search).get('token');
			if (!resetToken) {
				toast.error('Password reset link is invalid or missing its token.');
				return;
			}

			resetPassword.mutate(
				{ token: resetToken, newPassword: password, confirmPassword },
				{ onSuccess: () => setSuccess(true) },
			);
			return;
		}

		try {
			await onSubmit(password);
			setSuccess(true);
			toast.success('Password updated successfully.');
		} catch (error) {
			toast.error(
				axios.isAxiosError<{ message?: string }>(error)
					? (error.response?.data?.message ?? 'Unable to reset password.')
					: error instanceof Error
						? error.message
						: 'Unable to reset password.',
			);
		}
	};

	return (
		<div className="min-h-screen w-full flex items-center justify-center bg-background text-foreground px-4 relative overflow-hidden select-none">
			{/* Background Ambient Glows */}
			<div className="absolute -top-32 -right-32 w-96 h-96 bg-zinc-800/10 rounded-full blur-3xl pointer-events-none" />
			<div className="absolute -bottom-32 -left-32 w-96 h-96 bg-muted/50 rounded-full blur-3xl pointer-events-none" />

			<div className="relative w-full max-w-md bg-card border border-border rounded-3xl p-8 shadow-2xl backdrop-blur-2xl">
				{/* Header Brand */}
				<div className="flex flex-col items-center text-center mb-8">
					<Lumina
						size="lg"
						className="mb-3"
					/>
					<h1 className="text-2xl font-bold tracking-tight text-foreground dark:text-white">
						Set new password
					</h1>
					<p className="text-xs text-muted-foreground mt-1 max-w-xs">
						Your new password must be different from previously used passwords
					</p>
				</div>

				{success ? (
					<div className="space-y-6">
						<button
							type="button"
							onClick={() => router.push('/sign-in')}
							className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#2563EB] text-white font-semibold text-xs sm:text-sm shadow-lg shadow-blue-600/25 hover:bg-blue-700 active:scale-[0.98] transition-all cursor-pointer"
						>
							<span>Continue to Sign In</span>
							<ArrowRight className="h-4 w-4" />
						</button>
					</div>
				) : (
					<form
						onSubmit={handleSubmit(handleResetPassword)}
						noValidate
						className="space-y-4"
					>
						<div>
							<label
								htmlFor="reset-password"
								className="block text-xs font-medium text-foreground/80 mb-1.5"
							>
								New Password
							</label>
							<div className="relative">
								<Lock className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
								<input
									id="reset-password"
									type={showPassword ? 'text' : 'password'}
									aria-invalid={Boolean(errors.password)}
									aria-describedby={
										errors.password ? 'reset-password-error' : undefined
									}
									{...register('password', {
										required: 'Password is required.',
										minLength: {
											value: 8,
											message: 'Password must be at least 8 characters long.',
										},
									})}
									placeholder="At least 8 characters"
									className="w-full bg-background/70 border border-border rounded-xl px-3.5 py-2.5 pl-10 pr-10 text-xs sm:text-sm text-foreground dark:text-white placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
								/>
								<button
									type="button"
									onClick={() => setShowPassword(!showPassword)}
									className="absolute right-3.5 top-3 text-muted-foreground hover:text-foreground/80 transition-colors cursor-pointer"
									aria-label={showPassword ? 'Hide password' : 'Show password'}
								>
									{showPassword ? (
										<EyeOff className="h-4 w-4" />
									) : (
										<Eye className="h-4 w-4" />
									)}
								</button>
							</div>
							{errors.password && (
								<p
									id="reset-password-error"
									role="alert"
									className="mt-1.5 text-xs text-destructive"
								>
									{errors.password.message}
								</p>
							)}
						</div>

						<div>
							<label
								htmlFor="reset-confirm-password"
								className="block text-xs font-medium text-foreground/80 mb-1.5"
							>
								Confirm New Password
							</label>
							<div className="relative">
								<Lock className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
								<input
									id="reset-confirm-password"
									type={showPassword ? 'text' : 'password'}
									aria-invalid={Boolean(errors.confirmPassword)}
									aria-describedby={
										errors.confirmPassword
											? 'reset-confirm-password-error'
											: undefined
									}
									{...register('confirmPassword', {
										required: 'Please confirm your new password.',
										validate: (value) =>
											value === getValues('password') ||
											'Passwords do not match.',
									})}
									placeholder="Repeat new password"
									className="w-full bg-background/70 border border-border rounded-xl px-3.5 py-2.5 pl-10 text-xs sm:text-sm text-foreground dark:text-white placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
								/>
							</div>
							{errors.confirmPassword && (
								<p
									id="reset-confirm-password-error"
									role="alert"
									className="mt-1.5 text-xs text-destructive"
								>
									{errors.confirmPassword.message}
								</p>
							)}
						</div>

						<button
							type="submit"
							disabled={isSubmitting || resetPassword.isPending}
							className="w-full flex items-center justify-center gap-2 mt-2 py-2.5 px-4 rounded-xl bg-[#2563EB] text-white font-semibold text-xs sm:text-sm shadow-lg shadow-blue-600/25 hover:bg-blue-700 active:scale-[0.98] transition-all duration-150 disabled:opacity-50 cursor-pointer"
						>
							{isSubmitting || resetPassword.isPending ? (
								<Loader2 className="h-4 w-4 animate-spin" />
							) : (
								<>
									<span>Reset Password</span>
									<ArrowRight className="h-4 w-4" />
								</>
							)}
						</button>
					</form>
				)}

				{/* Footer Back to Sign In */}
				{!success && (
					<div className="text-center mt-6">
						<Link
							href="/sign-in"
							className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground dark:text-white font-medium transition-colors"
						>
							<ArrowLeft className="h-3.5 w-3.5" />
							<span>Back to sign in</span>
						</Link>
					</div>
				)}
			</div>
		</div>
	);
}
