import { getDb } from '@/db';
import {
	lifetimeTokenGrantsTable,
	userPublicColumns,
	usersTable,
} from '@/db/auth.schema';
import ApiError from '@/utils/apiError';
import { and, eq, gt, or, sql } from 'drizzle-orm';
import nodemailer from 'nodemailer';
import {
	compareUserPassword,
	generateAccessToken,
	generateHashedToken,
	generateHashPassword,
	generateRefreshToken,
	generateToken,
	hashLifetimeTokenGrantIdentity,
	hashRefreshToken,
	verifyRefreshToken,
} from '@/utils/token';
import { UserRole } from '../models/auth.model';
import { getTransporter } from '@/utils/mail';

const configuredRefreshCookieAge = Number(
	process.env.REFRESH_TOKEN_MAX_AGE_SECONDS,
);

export const cookieOptions = {
	httpOnly: true,
	secure: process.env.NODE_ENV === 'production',
	sameSite: 'lax' as const,
	path: '/',
	maxAge:
		Number.isSafeInteger(configuredRefreshCookieAge) &&
		configuredRefreshCookieAge > 0
			? configuredRefreshCookieAge
			: 7 * 24 * 60 * 60,
};

type UserRecord = typeof usersTable.$inferSelect;

/**
 * Reset the monthly token counter after its rolling 30-day window.
 */
async function checkAndResetUserQuotas(
	db: ReturnType<typeof getDb>,
	userId: string,
	user: UserRecord,
): Promise<UserRecord> {
	const now = new Date();

	const lastMonthly = new Date(user.lastMonthlyReset);

	const diffTimeMonthly = now.getTime() - lastMonthly.getTime();
	const diffDaysMonthly = diffTimeMonthly / (1000 * 3600 * 24);

	// Use a typed partial record object instead of `any` and `let`
	const updateFields: Partial<typeof usersTable.$inferInsert> = {};

	// Free token grants are lifetime; only Pro usage resets each billing month.
	if (user.planType === 'pro' && diffDaysMonthly >= 30) {
		updateFields.tokensUsedThisMonth = 0;
		updateFields.lastMonthlyReset = now;
	}

	if (Object.keys(updateFields).length > 0) {
		const [updated] = await db
			.update(usersTable)
			.set(updateFields)
			.where(eq(usersTable.id, userId))
			.returning();
		return updated || user;
	}

	return user;
}

export const signupService = async ({
	firstName,
	lastName,
	role = 'user',
	email,
	password,
}: {
	firstName: string;
	lastName?: string | null | undefined;
	role?: UserRole;
	email: string;
	password: string;
}) => {
	const db = getDb();
	const normalizedEmail = email.trim().toLowerCase();

	const existingUser = await db
		.select()
		.from(usersTable)
		.where(sql`LOWER(${usersTable.email}) = ${normalizedEmail}`);

	if (existingUser.length > 0) {
		throw ApiError.conflict(
			'Signup failed. Please check your details or try signing in',
		);
	}

	const hashedPassword = await generateHashPassword(password);

	return await db.transaction(async (tx) => {
		const emailHash = hashLifetimeTokenGrantIdentity(normalizedEmail);
		await tx
			.insert(lifetimeTokenGrantsTable)
			.values({ emailHash })
			.onConflictDoNothing();
		const [grant] = await tx
			.select({ tokensUsed: lifetimeTokenGrantsTable.tokensUsed })
			.from(lifetimeTokenGrantsTable)
			.where(eq(lifetimeTokenGrantsTable.emailHash, emailHash))
			.limit(1);
		if (!grant) {
			throw ApiError.internal('Unable to initialize the free token grant');
		}

		const [user] = await tx
			.insert(usersTable)
			.values({
				firstName,
				lastName,
				role,
				email: normalizedEmail,
				password: hashedPassword,
				planType: 'free',
				passStatus: 'inactive',
				monthlyTokenAllowance: 1_000,
				freeTokensUsed: grant.tokensUsed,
			})
			.returning(userPublicColumns);

		if (!user) {
			throw ApiError.badRequest('Failed to create a user');
		}

		const refreshToken = await generateRefreshToken({
			id: user.id,
			role: user.role,
		});
		const hashedRefreshToken = hashRefreshToken(refreshToken);
		const accessToken = await generateAccessToken({
			id: user.id,
			role: user.role,
		});

		const { hashedToken, token } = await generateToken();

		const baseUrl = process.env.NEXT_PUBLIC_URL || 'http://localhost:3000';
		const verificationURL = `${baseUrl}/api/auth/verifyEmail/${encodeURIComponent(token)}`;

		const transporter = getTransporter();

		try {
			const info = await transporter.sendMail({
				to: user.email,
				subject: 'Verify your email',
				html: `<a href="${verificationURL}">Verify Email</a>`,
			});

			console.log('Message sent: %s', info.messageId);
			console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
		} catch (err) {
			console.error('Error while sending mail:', err);
		}

		await tx
			.update(usersTable)
			.set({
				refreshToken: hashedRefreshToken,
				verificationToken: hashedToken,
			})
			.where(eq(usersTable.id, user.id));

		return { user, accessToken, refreshToken };
	});
};

export const signinService = async ({
	email,
	password,
}: {
	email: string;
	password: string;
}) => {
	const db = getDb();

	let [user] = await db
		.select()
		.from(usersTable)
		.where(eq(usersTable.email, email));

	if (!user) {
		throw ApiError.notFound('User not found, invalid email or username');
	}

	if (!user.password) {
		throw ApiError.badRequest(
			'This account uses Google Social Sign-In. Please log in with Google.',
		);
	}

	const validPassword = await compareUserPassword(password, user.password);

	if (!validPassword) {
		throw ApiError.badRequest('Invalid password');
	}

	// Check and perform quota resets if reset period elapsed
	user = await checkAndResetUserQuotas(db, user.id, user);

	const refreshToken = await generateRefreshToken({
		id: user.id,
		role: user.role,
	});
	const hashedRefreshToken = hashRefreshToken(refreshToken);
	const accessToken = await generateAccessToken({
		id: user.id,
		role: user.role,
	});

	const [updatedUser] = await db
		.update(usersTable)
		.set({ refreshToken: hashedRefreshToken })
		.where(eq(usersTable.id, user.id))
		.returning(userPublicColumns);

	if (!updatedUser) {
		throw ApiError.badRequest('Failed to update user session');
	}

	return { user: updatedUser, accessToken, refreshToken };
};

export const signoutService = async (refreshToken?: string) => {
	if (!refreshToken) return;

	const db = getDb();
	const hashedRefreshToken = hashRefreshToken(refreshToken);
	await db
		.update(usersTable)
		.set({ refreshToken: null })
		.where(
			or(
				eq(usersTable.refreshToken, hashedRefreshToken),
				eq(usersTable.refreshToken, refreshToken),
			),
		);
};

export const refreshService = async (refreshToken: string) => {
	let decoded: Awaited<ReturnType<typeof verifyRefreshToken>>;
	try {
		decoded = await verifyRefreshToken(refreshToken);
	} catch (error) {
		if (
			error instanceof Error &&
			['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(
				error.name,
			)
		) {
			throw ApiError.unauthorized('Invalid or expired refresh token');
		}
		throw error;
	}

	const db = getDb();
	let [user] = await db
		.select()
		.from(usersTable)
		.where(eq(usersTable.id, decoded.id));

	const hashedRefreshToken = hashRefreshToken(refreshToken);
	if (
		!user ||
		!user.refreshToken ||
		(user.refreshToken !== hashedRefreshToken &&
			user.refreshToken !== refreshToken)
	) {
		throw ApiError.unauthorized('Token is invalid or has been revoked');
	}
	const storedRefreshToken = user.refreshToken;

	// Check and perform quota resets if period elapsed
	user = await checkAndResetUserQuotas(db, user.id, user);

	const accessToken = await generateAccessToken({
		id: user.id,
		role: user.role,
	});

	const newRefreshToken = await generateRefreshToken({
		id: user.id,
		role: user.role,
	});
	const hashedNewRefreshToken = hashRefreshToken(newRefreshToken);

	const [updatedUser] = await db
		.update(usersTable)
		.set({ refreshToken: hashedNewRefreshToken })
		.where(
			and(
				eq(usersTable.id, user.id),
				eq(usersTable.refreshToken, storedRefreshToken),
			),
		)
		.returning(userPublicColumns);

	if (!updatedUser) {
		throw ApiError.unauthorized('Refresh token has already been rotated');
	}

	return { user: updatedUser, accessToken, refreshToken: newRefreshToken };
};

export const profileService = async (userId: string) => {
	const db = getDb();

	let [user] = await db
		.select()
		.from(usersTable)
		.where(eq(usersTable.id, userId));

	if (!user) {
		throw ApiError.notFound('User not found');
	}

	// Check and perform quota resets
	user = await checkAndResetUserQuotas(db, user.id, user);

	const [safeUser] = await db
		.select(userPublicColumns)
		.from(usersTable)
		.where(eq(usersTable.id, userId))
		.limit(1);
	if (!safeUser) throw ApiError.notFound('User not found');
	return safeUser;
};

export const forgotPasswordService = async (email: string) => {
	const db = getDb();
	const { token, hashedToken } = await generateToken();

	await db.transaction(async (tx) => {
		const [user] = await tx
			.select({ id: usersTable.id })
			.from(usersTable)
			.where(eq(usersTable.email, email));

		if (!user) {
			throw ApiError.badRequest('Invalid email');
		}

		await tx
			.update(usersTable)
			.set({
				resetPasswordToken: hashedToken,
				resetPasswordExpiry: sql`NOW() + INTERVAL '5 minutes'`,
			})
			.where(eq(usersTable.email, email));
	});

	const baseUrl = process.env.NEXT_PUBLIC_URL || 'http://localhost:3000';
	const resetURL = `${baseUrl}/reset-password?token=${token}`;

	const transporter = getTransporter();

	try {
		const info = await transporter.sendMail({
			from: process.env.SENDER_EMAIL,
			to: email,
			subject: 'Reset your password',
			html: `<p>You can reset your password from the link : <a href="${resetURL}">Reset Pasword</a></p><br><p><b>NOTE : </b>Link is valid for 5 mins.</p>`,
		});

		console.log('Message sent: %s', info.messageId);
		console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
	} catch (err) {
		console.error('Error while sending mail:', err);
	}

	return;
};

export const resetPasswordService = async ({
	token,
	newPassword,
}: {
	token: string;
	newPassword: string;
}) => {
	const db = getDb();
	const hashedToken = await generateHashedToken(token);

	const [user] = await db
		.select(userPublicColumns)
		.from(usersTable)
		.where(
			and(
				eq(usersTable.resetPasswordToken, hashedToken),
				gt(usersTable.resetPasswordExpiry, new Date()),
			),
		)
		.limit(1);

	if (!user) {
		throw ApiError.badRequest('Invalid or expired token');
	}

	const newHashPassword = await generateHashPassword(newPassword);

	const [updatedUser] = await db
		.update(usersTable)
		.set({
			password: newHashPassword,
			resetPasswordToken: null,
			resetPasswordExpiry: null,
		})
		.where(eq(usersTable.id, user.id))
		.returning(userPublicColumns);

	return updatedUser;
};

export const verifyEmailService = async (token: string) => {
	const db = getDb();
	const hashToken = await generateHashedToken(token);

	const [updatedUser] = await db
		.update(usersTable)
		.set({
			emailVerified: true,
			verificationToken: null,
		})
		.where(eq(usersTable.verificationToken, hashToken))
		.returning(userPublicColumns);

	if (!updatedUser) {
		throw ApiError.notFound('Invalid or expired verification token');
	}
	return { user: updatedUser };
};

export const getUserService = async (userId: string) => {
	const db = getDb();

	let [result] = await db
		.select()
		.from(usersTable)
		.where(eq(usersTable.id, userId))
		.limit(1);

	if (!result) {
		throw ApiError.notFound('User not found');
	}

	// Check and perform quota resets
	result = await checkAndResetUserQuotas(db, result.id, result);

	const [safeUser] = await db
		.select(userPublicColumns)
		.from(usersTable)
		.where(eq(usersTable.id, userId))
		.limit(1);
	if (!safeUser) throw ApiError.notFound('User not found');
	return safeUser;
};
