import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const siteOwner = sqliteTable("site_owner", {
  slot: integer("slot").primaryKey(),
  userId: text("user_id").notNull(),
}, (table) => [check("single_owner", sql`${table.slot} = 1`)]);

export const memberships = sqliteTable("memberships", {
  userId: text("user_id").primaryKey(),
  email: text("email").notNull(),
  status: text("status", { enum: ["pending", "approved", "denied", "revoked"] }).notNull(),
  requestedAt: integer("requested_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
  revision: integer("revision").notNull().default(1),
}, (table) => [
  check("valid_status", sql`${table.status} in ('pending', 'approved', 'denied', 'revoked')`),
  index("memberships_status_updated").on(table.status, table.updatedAt),
]);

export const invitations = sqliteTable("invitations", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: integer("expires_at").notNull(),
});

// The directory is the owner's durable grant list. Authenticated account IDs
// remain separate from editable names/emails and may be bound only once.
export const accessDirectoryState = sqliteTable("access_directory_state", {
  slot: integer("slot").primaryKey(),
  initializedAt: integer("initialized_at").notNull(),
  seedMarker: text("seed_marker").notNull(),
}, (table) => [check("access_directory_singleton", sql`${table.slot} = 1`)]);

export const accessPeople = sqliteTable("access_people", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  organization: text("organization").notNull().default(""),
  state: text("state", { enum: ["allowed", "paused", "removed"] }).notNull(),
  userId: text("user_id").unique(),
  revision: integer("revision").notNull().default(1),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
  lastOperationId: text("last_operation_id").notNull(),
}, (table) => [
  check("access_people_state", sql`${table.state} in ('allowed', 'paused', 'removed')`),
  check("access_people_normalized_email", sql`${table.email} = lower(${table.email})`),
  check("access_people_revision", sql`${table.revision} > 0`),
  index("access_people_state_updated").on(table.state, table.updatedAt),
]);

export const accessDirectoryEvents = sqliteTable("access_directory_events", {
  id: text("id").primaryKey(),
  personId: text("person_id").notNull(),
  actorUserId: text("actor_user_id").notNull(),
  action: text("action").notNull(),
  createdAt: integer("created_at").notNull(),
  details: text("details").notNull().default("{}"),
}, (table) => [index("access_directory_events_person_created").on(table.personId, table.createdAt)]);
