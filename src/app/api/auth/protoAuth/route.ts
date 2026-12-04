import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
	getProtoAuthOAuthConfig,
	protoAuthOAuthStateCookie,
} from '@/features/auth/services/protoAuth-oauth';

const PROTOAUTH_AUTHORIZATION_ENDPOINT =
	'https://protoauth.onrender.com/o/authenticate';

export const GET = () => {
	try {
		const { clientId, redirectUri } = getProtoAuthOAuthConfig();
		const state = randomBytes(32).toString('hex');

		const authorizationUrl = new URL(PROTOAUTH_AUTHORIZATION_ENDPOINT);
		authorizationUrl.search = new URLSearchParams({
			client_id: clientId,
			redirect_uri: redirectUri,
			response_type: 'code',
			scope: 'openid email profile',
			state,
		}).toString();

		const response = NextResponse.redirect(authorizationUrl);
		response.cookies.set(protoAuthOAuthStateCookie, state, {
			httpOnly: true,
			secure: process.env.NODE_ENV === 'production',
			sameSite: 'lax',
			path: '/',
			maxAge: 10 * 60,
		});

		return response;
	} catch (error) {
		console.error('Unable to start ProtoAuth OAuth:', error);
		return NextResponse.json(
			{ message: 'ProtoAuth sign-in is not configured.' },
			{ status: 500 },
		);
	}
};
