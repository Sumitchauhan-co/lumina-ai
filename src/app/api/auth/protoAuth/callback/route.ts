import { timingSafeEqual } from 'node:crypto';
import axios from 'axios';
import { type NextRequest, NextResponse } from 'next/server';
import { cookieOptions } from '@/features/auth/services/auth.service';
import {
	getProtoAuthOAuthConfig,
	protoAuthOAuthStateCookie,
} from '@/features/auth/services/protoAuth-oauth';
import { createSocialSession } from '@/features/auth/services/social-auth.service';

const PROTOAUTH_TOKEN_ENDPOINT = 'https://protoauth.onrender.com/o/token';
const PROTOAUTH_USERINFO_ENDPOINT = 'https://protoauth.onrender.com/o/userinfo';

interface ProtoAuthProfile {
	sub: string;
	email: string;
	givenName: string | null;
	familyName: string | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null;

const decodeJwtPayload = (jwt: string): Record<string, unknown> | null => {
	const parts = jwt.split('.');
	if (parts.length !== 3 || !parts[1]) {
		return null;
	}
	try {
		const decoded = Buffer.from(parts[1], 'base64url').toString('utf8');
		const parsed: unknown = JSON.parse(decoded);
		return isRecord(parsed) ? parsed : null;
	} catch {
		return null;
	}
};

const getProfile = async (
	accessToken: string,
	idToken?: string,
): Promise<ProtoAuthProfile> => {
	const response = await axios.get<unknown>(PROTOAUTH_USERINFO_ENDPOINT, {
		headers: {
			Authorization: `Bearer ${accessToken}`,
			'Cache-Control': 'no-store',
		},
	});
	const rawData = response.data;
	const result =
		isRecord(rawData) && isRecord(rawData.data) ? rawData.data : rawData;
	const idClaims = idToken ? decodeJwtPayload(idToken) : null;

	const sub =
		isRecord(result) && typeof result.sub === 'string' && result.sub
			? result.sub
			: idClaims && typeof idClaims.sub === 'string'
				? idClaims.sub
				: null;

	const rawEmail =
		isRecord(result) && typeof result.email === 'string'
			? result.email
			: idClaims && typeof idClaims.email === 'string'
				? idClaims.email
				: null;

	const emailVerified =
		isRecord(result) && typeof result.email_verified === 'boolean'
			? result.email_verified
			: idClaims && typeof idClaims.email_verified === 'boolean'
				? idClaims.email_verified
				: Boolean(rawEmail && rawEmail.trim().includes('@'));

	if (!sub || !rawEmail || !rawEmail.trim().includes('@') || !emailVerified) {
		throw new Error('ProtoAuth did not return a verified email address.');
	}

	const givenName =
		isRecord(result) && typeof result.given_name === 'string'
			? result.given_name
			: idClaims && typeof idClaims.given_name === 'string'
				? idClaims.given_name
				: null;

	const familyName =
		isRecord(result) && typeof result.family_name === 'string'
			? result.family_name
			: idClaims && typeof idClaims.family_name === 'string'
				? idClaims.family_name
				: null;

	return {
		sub,
		email: rawEmail.trim().toLowerCase(),
		givenName,
		familyName,
	};
};

const failedSignIn = (request: NextRequest, errorCode: string) => {
	const errorUrl = new URL('/oauth/protoAuth/error', request.url);
	errorUrl.searchParams.set('error', errorCode);
	const response = NextResponse.redirect(errorUrl);
	response.cookies.set(protoAuthOAuthStateCookie, '', {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'lax',
		path: '/',
		maxAge: 0,
	});
	return response;
};

export const GET = async (request: NextRequest) => {
	const query = request.nextUrl.searchParams;
	const oauthError = query.get('error');
	const state = query.get('state');
	const cookieState = request.cookies.get(protoAuthOAuthStateCookie)?.value;
	const code = query.get('code');

	if (oauthError) {
		return failedSignIn(request, oauthError);
	}

	const stateBytes = Buffer.from(state ?? '');
	const cookieStateBytes = Buffer.from(cookieState ?? '');

	if (
		!state ||
		!cookieState ||
		!/^[a-f0-9]{64}$/.test(state) ||
		!/^[a-f0-9]{64}$/.test(cookieState) ||
		stateBytes.length !== cookieStateBytes.length ||
		!timingSafeEqual(stateBytes, cookieStateBytes)
	) {
		return failedSignIn(request, 'invalid_state');
	}

	if (!code) {
		return failedSignIn(request, 'missing_code');
	}

	try {
		const { clientId, clientSecret, redirectUri } = getProtoAuthOAuthConfig();
		const tokenResponse = await axios.post<unknown>(
			PROTOAUTH_TOKEN_ENDPOINT,
			new URLSearchParams({
				grant_type: 'authorization_code',
				code,
				client_id: clientId,
				client_secret: clientSecret,
				redirect_uri: redirectUri,
			}),
			{
				headers: {
					'Content-Type': 'application/x-www-form-urlencoded',
					'Cache-Control': 'no-store',
				},
			},
		);

		const tokenResult = tokenResponse.data;
		const tokenPayload =
			isRecord(tokenResult) && isRecord(tokenResult.data)
				? tokenResult.data
				: tokenResult;

		if (
			!isRecord(tokenPayload) ||
			typeof tokenPayload.access_token !== 'string'
		) {
			return failedSignIn(request, 'token_exchange_failed');
		}

		const idToken =
			typeof tokenPayload.id_token === 'string'
				? tokenPayload.id_token
				: undefined;

		let profile: ProtoAuthProfile;
		try {
			profile = await getProfile(tokenPayload.access_token, idToken);
		} catch {
			return failedSignIn(request, 'userinfo_failed');
		}

		const socialSession = await createSocialSession({
			authId: profile.sub,
			email: profile.email,
			firstName: profile.givenName || profile.email.split('@')[0] || 'User',
			lastName: profile.familyName,
		});

		const response = NextResponse.redirect(
			new URL('/oauth/protoAuth/success', request.url),
		);

		response.cookies.set(protoAuthOAuthStateCookie, '', {
			httpOnly: true,
			secure: process.env.NODE_ENV === 'production',
			sameSite: 'lax',
			path: '/',
			maxAge: 0,
		});
		response.cookies.set(
			'refreshToken',
			socialSession.refreshToken,
			cookieOptions,
		);

		return response;
	} catch (error) {
		if (axios.isAxiosError(error)) {
			console.error('ProtoAuth token exchange failed:', {
				status: error.response?.status,
				data: error.response?.data,
			});
		} else {
			console.error(
				'ProtoAuth OAuth callback failed:',
				error instanceof Error ? error.message : 'Unknown error',
			);
		}
		return failedSignIn(request, 'token_exchange_failed');
	}
};
