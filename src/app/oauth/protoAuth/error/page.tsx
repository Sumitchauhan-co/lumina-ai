import Link from 'next/link';
import { Suspense } from 'react';

interface ProtoAuthSignInErrorPageProps {
	searchParams: Promise<{
		error?: string;
		error_description?: string;
	}>;
}

const ERROR_MESSAGES: Record<string, string> = {
	access_denied: 'You cancelled the sign-in request in ProtoAuth.',
	invalid_state:
		'Your sign-in session expired or failed security validation. Please try again.',
	missing_code: 'ProtoAuth did not return an authorization code.',
	token_exchange_failed:
		'Could not complete sign-in with ProtoAuth. Please try again.',
	userinfo_failed: 'Could not fetch your profile details from ProtoAuth.',
	not_configured: 'ProtoAuth sign-in is not configured on this server.',
};

async function ErrorContent({
	searchParams,
}: {
	searchParams: ProtoAuthSignInErrorPageProps['searchParams'];
}) {
	const resolvedParams = await searchParams;
	const rawCode = resolvedParams.error?.trim() || '';
	const mappedMessage = rawCode ? ERROR_MESSAGES[rawCode] : undefined;
	const description =
		mappedMessage ??
		resolvedParams.error_description?.trim() ??
		'Please try again, or use another sign-in method.';

	return (
		<>
			<h1 className="text-xl font-semibold text-foreground">
				ProtoAuth sign-in failed
			</h1>
			<p className="mt-2 text-sm text-muted-foreground">{description}</p>
			{rawCode && (
				<p className="mt-3 inline-block rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 py-1 font-mono text-xs text-destructive">
					Error code: {rawCode}
				</p>
			)}
		</>
	);
}

export default function ProtoAuthSignInErrorPage({
	searchParams,
}: ProtoAuthSignInErrorPageProps) {
	return (
		<main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
			<section
				aria-live="polite"
				className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-2xl"
			>
				<Suspense
					fallback={
						<>
							<h1 className="text-xl font-semibold text-foreground">
								ProtoAuth sign-in failed
							</h1>
							<p className="mt-2 text-sm text-muted-foreground">
								Loading error details…
							</p>
						</>
					}
				>
					<ErrorContent searchParams={searchParams} />
				</Suspense>
				<div>
					<Link
						href="/sign-in"
						className="mt-6 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
					>
						Return to sign in
					</Link>
				</div>
			</section>
		</main>
	);
}
