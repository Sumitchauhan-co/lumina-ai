export const protoAuthOAuthStateCookie = 'protoAuthOAuthState';

export const getProtoAuthOAuthConfig = () => {
	const clientId = process.env.PROTOAUTH_CLIENT_ID;
	const clientSecret = process.env.PROTOAUTH_CLIENT_SECRET;

	if (!clientId || !clientSecret) {
		throw new Error('ProtoAuth OAuth credentials are not configured.');
	}

	return {
		clientId,
		clientSecret,
		redirectUri:
			process.env.PROTOAUTH_REDIRECT_URI ||
			'http://localhost:3000/api/auth/protoAuth/callback',
	};
};
