'use client';

import { LoaderCircle } from 'lucide-react';
import { useCompleteSocialSignin } from '@/features/auth/hooks/auth';
import { useEffect, useRef } from 'react';

interface SocialSignInSuccessProps {
	provider: 'Google' | 'GitHub' | 'ProtoAuth';
}

export default function SocialSignInSuccess({
	provider,
}: SocialSignInSuccessProps) {
	const { mutate: completeSignin } = useCompleteSocialSignin();
	const started = useRef(false);

	useEffect(() => {
		if (started.current) return;
		started.current = true;
		completeSignin();
	}, [completeSignin]);

	return (
		<main
			className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-muted-foreground"
			aria-live="polite"
		>
			<LoaderCircle
				className="h-10 w-10 animate-spin text-blue-600 dark:text-blue-400"
				aria-hidden="true"
			/>
			<p>Completing {provider} sign-in…</p>
		</main>
	);
}
