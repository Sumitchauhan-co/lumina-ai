'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { deleteUserAccountAction, updateUserProfileAction } from '../actions';
import { useAuthStore } from '@/store/store';

export interface UpdateProfileInput {
	firstName: string;
	lastName?: string | null;
}

export function useUpdateProfile() {
	const user = useAuthStore((s) => s.user);
	const setUser = useAuthStore((s) => s.setUser);

	const [isSaving, setIsSaving] = useState(false);

	const updateProfile = useCallback(
		async ({ firstName, lastName }: UpdateProfileInput) => {
			setIsSaving(true);

			try {
				const normalizedFirstName = firstName.trim();
				const normalizedLastName = lastName?.trim() || null;

				const result = await updateUserProfileAction({
					firstName: normalizedFirstName,
					lastName: normalizedLastName,
				});

				if (!result.ok) {
					const errMsg = result.error ?? 'Failed to update profile settings.';
					return { ok: false as const, error: errMsg };
				}

				const updated = result.data?.user;
				if (user) {
					setUser({
						...user,
						firstName: updated?.firstName ?? normalizedFirstName,
						lastName: updated?.lastName ?? normalizedLastName,
					});
				}

				const successMsg = 'Profile settings updated.';
				return { ok: true as const, message: successMsg };
			} catch {
				const errMsg = 'Failed to update profile settings.';
				return { ok: false as const, error: errMsg };
			} finally {
				setIsSaving(false);
			}
		},
		[setUser, user],
	);

	return {
		updateProfile,
		isSaving,
	};
}

export function useDeleteAccount(redirectTo = '/sign-in') {
	const router = useRouter();
	const clearAuth = useAuthStore((s) => s.clearAuth);

	const {
		mutateAsync: runDeleteMutation,
		isPending: isDeleting,
	} = useMutation({
		mutationFn: async () => {
			const result = await deleteUserAccountAction();
			if (!result.ok) {
				throw new Error(
					result.error ?? 'Failed to delete account. Please try again.',
				);
			}
		},
		onSuccess: () => {
			clearAuth();
			router.push(redirectTo);
			router.refresh();
		},
	});

	const deleteAccount = useCallback(async () => {
		try {
			await runDeleteMutation();
			return { ok: true as const };
		} catch (error) {
			return {
				ok: false as const,
				error:
					error instanceof Error
						? error.message
						: 'Failed to delete account. Please try again.',
			};
		}
	}, [runDeleteMutation]);

	return {
		deleteAccount,
		isDeleting,
	};
}
