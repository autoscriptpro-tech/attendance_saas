import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  password_hash: text("password_hash").notNull(),
  role: text("role")
    .$type<"super_admin" | "tenant_admin" | "tenant_staff">()
    .notNull()
    .default("tenant_admin"),
  tenant_id: uuid("tenant_id"),
  is_active: boolean("is_active").default(true).notNull(),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const tenants = pgTable(
  "tenants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    admin_user_id: uuid("admin_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    valid_until: timestamp("valid_until", { withTimezone: true, mode: "string" })
      .default(sql`now() + interval '30 days'`)
      .notNull(),
    enable_checkout: boolean("enable_checkout").default(false).notNull(),
    working_days: integer("working_days")
      .array()
      .default(sql`'{1,2,3,4,5,6}'::integer[]`)
      .notNull(),
    holidays: text("holidays")
      .array()
      .default(sql`'{}'::text[]`)
      .notNull(),
    smtp_email: text("smtp_email"),
    smtp_app_password: text("smtp_app_password"),
    notify_members_before_expiry: boolean("notify_members_before_expiry")
      .default(true)
      .notNull(),
    created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    adminIdx: index("idx_tenants_admin").on(table.admin_user_id),
  })
);

export const members = pgTable(
  "members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenant_id: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    reg_no: text("reg_no").notNull(),
    full_name: text("full_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    is_active: boolean("is_active").default(true).notNull(),
    membership_valid_until: timestamp("membership_valid_until", {
      withTimezone: true,
      mode: "string",
    }),
    pass_token: text("pass_token").unique(),
    photo_url: text("photo_url"),
    created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    tenantRegUnique: uniqueIndex("idx_members_tenant_reg_unique").on(
      table.tenant_id,
      table.reg_no
    ),
  })
);

export const attendance_logs = pgTable(
  "attendance_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenant_id: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    member_id: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    scanned_at: timestamp("scanned_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    scan_status: text("scan_status")
      .$type<"success" | "expired_member" | "inactive">()
      .default("success")
      .notNull(),
    scan_type: text("scan_type")
      .$type<"in" | "out">()
      .default("in")
      .notNull(),
    scanned_by_user_id: uuid("scanned_by_user_id"),
    scanned_by_email: text("scanned_by_email"),
  },
  (table) => ({
    tenantDateIdx: index("idx_attendance_logs_tenant_date").on(
      table.tenant_id,
      table.scanned_at
    ),
  })
);

export const audit_logs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenant_id: uuid("tenant_id").references(() => tenants.id, {
      onDelete: "cascade",
    }),
    actor_user_id: uuid("actor_user_id"),
    actor_email: text("actor_email").notNull(),
    action: text("action").notNull(),
    target: text("target"),
    details: text("details"),
    created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    tenantCreatedIdx: index("idx_audit_logs_tenant_created").on(
      table.tenant_id,
      table.created_at
    ),
  })
);
