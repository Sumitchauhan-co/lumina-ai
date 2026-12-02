import { getDb } from '@/db';
import {
	lifetimeTokenGrantsTable,
	userPublicColumns,
	usersTable,
} from '@/db/auth.schema';
import {
	generateRefreshToken,
	hashLifetimeTokenGrantIdentity,
	hashRefreshToken,
} from '@/utils/token';
import { and, eq, isNull, or, sql } from 'drizzle-orm';

interface SocialProfile {
	authId: string;
	email: string;
	firstName: string;
	lastName: string | null;
}

export const createSocialSession = async (profile: SocialProfile) => {
	const db = getDb();
	const normalizedEmail = profile.email.trim().toLowerCase();

	return db.transaction(async (tx) => {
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
			throw new Error('Unable to initialize the free token grant.');
		}

		let [user] = await tx
			.select()
			.from(usersTable)
			.where(eq(usersTable.authId, profile.authId))
			.limit(1);

		if (!user) {
			[user] = await tx
				.select()
				.from(usersTable)
				.where(sql`LOWER(${usersTable.email}) = ${normalizedEmail}`)
				.limit(1);
		}

		if (!user) {
			const [createdUser] = await tx
				.insert(usersTable)
				.values({
					authId: profile.authId,
					firstName: profile.firstName,
					lastName: profile.lastName,
					email: normalizedEmail,
					emailVerified: true,
					freeTokensUsed: grant.tokensUsed,
				})
				.onConflictDoNothing()
				.returning();

			user = createdUser;
		}

		if (!user) {
			[user] = await tx
				.select()
				.from(usersTable)
				.where(eq(usersTable.authId, profile.authId))
				.limit(1);

			if (!user) {
				[user] = await tx
					.select()
					.from(usersTable)
					.where(sql`LOWER(${usersTable.email}) = ${normalizedEmail}`)
					.limit(1);
			}
		}

		if (!user) {
			throw new Error('Unable to create or locate the social account.');
		}

		await tx
			.update(lifetimeTokenGrantsTable)
			.set({
				tokensUsed: sql`greatest(${lifetimeTokenGrantsTable.tokensUsed}, ${user.freeTokensUsed})`,
				updatedAt: new Date(),
			})
			.where(eq(lifetimeTokenGrantsTable.emailHash, emailHash));

		if (!user.authId || user.authId === profile.authId) {
			if (!user.authId || !user.emailVerified) {
				const [linkedUser] = await tx
					.update(usersTable)
					.set({ authId: profile.authId, emailVerified: true })
					.where(
						and(
							eq(usersTable.id, user.id),
							or(
								isNull(usersTable.authId),
								eq(usersTable.authId, profile.authId),
							),
						),
					)
					.returning();

				if (!linkedUser) {
					throw new Error('Unable to link this social sign-in to the account.');
				}
				user = linkedUser;
			}
		} else if (!user.emailVerified) {
			// Preserve the existing provider ID; this column stores only one provider.
			const [verifiedUser] = await tx
				.update(usersTable)
				.set({ emailVerified: true })
				.where(
					and(
						eq(usersTable.id, user.id),
						eq(usersTable.authId, user.authId),
					),
				)
				.returning();

			if (!verifiedUser) {
				throw new Error('Unable to verify the social account email.');
			}
			user = verifiedUser;
		}

		const refreshToken = await generateRefreshToken({
			id: user.id,
			role: user.role,
		});
		const hashedRefreshToken = hashRefreshToken(refreshToken);

		const [sessionUser] = await tx
			.update(usersTable)
			.set({ refreshToken: hashedRefreshToken })
			.where(eq(usersTable.id, user.id))
			.returning(userPublicColumns);

		if (!sessionUser) {
			throw new Error('Unable to create the social sign-in session.');
		}

		return { user: sessionUser, refreshToken };
	});
};
