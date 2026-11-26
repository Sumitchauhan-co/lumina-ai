import {
	index,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uuid,
	varchar,
} from 'drizzle-orm/pg-core';
import { usersTable } from './auth.schema';

export const userPresenceTable = pgTable(
	'user_presence',
	{
		userId: uuid('user_id')
			.notNull()
			.references(() => usersTable.id, { onDelete: 'cascade' }),
		tabId: varchar('tab_id', { length: 64 }).notNull(),
		page: varchar('page', { length: 512 }).notNull(),
		conversationId: uuid('conversation_id'),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		updatedAt: timestamp('updated_at', { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.userId, table.tabId] }),
		index('user_presence_scope_expiry_idx').on(
			table.userId,
			table.page,
			table.conversationId,
			table.expiresAt,
		),
	],
);

export const pushSubscriptionsTable = pgTable(
	'push_subscriptions',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		userId: uuid('user_id')
			.notNull()
			.references(() => usersTable.id, { onDelete: 'cascade' }),
		token: text('token').notNull().unique(),
		createdAt: timestamp('created_at', { withTimezone: true })
			.defaultNow()
			.notNull(),
		updatedAt: timestamp('updated_at', { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [index('push_subscriptions_user_idx').on(table.userId)],
);
