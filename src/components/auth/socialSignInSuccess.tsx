'use client';

import { useCompleteSocialSignin } from '@/features/auth/hooks/auth';
import { useEffect, useRef } from 'react';
import Loader from '../loader';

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
			<Loader />
			<p>Completing {provider} sign-in…</p>
		</main>
	);
}
