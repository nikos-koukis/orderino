import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const OrderStatus = { Submitted: "submitted", Locked: "locked" } as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const suppliers = pgTable(
  "suppliers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    /** Always stored in lower case. */
    email: varchar("email", { length: 254 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    /** Local (Athens) time as HH:MM. Orders for the next day close at this time. */
    cutoffTime: varchar("cutoff_time", { length: 5 }).notNull().default("23:00"),
    createdAt: createdAt(),
  },
  (table) => [
    check("suppliers_cutoff_time_format", sql`${table.cutoffTime} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
  ],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    name: varchar("name", { length: 100 }).notNull(),
    unitLabel: varchar("unit_label", { length: 20 }).notNull(),
    defaultPrice: numeric("default_price", { precision: 10, scale: 2, mode: "number" }),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("products_supplier_sort_idx").on(table.supplierId, table.sortOrder)],
);

export const clients = pgTable(
  "clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    name: varchar("name", { length: 100 }).notNull(),
    phone: varchar("phone", { length: 30 }),
    /** The only credential a client has. Stored readable because the supplier must be able to resend the link. */
    magicToken: varchar("magic_token", { length: 64 }).notNull().unique(),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (table) => [index("clients_supplier_idx").on(table.supplierId)],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    deliveryDate: date("delivery_date", { mode: "string" }).notNull(),
    status: text("status", { enum: [OrderStatus.Submitted, OrderStatus.Locked] })
      .notNull()
      .default(OrderStatus.Submitted),
    notes: varchar("notes", { length: 500 }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (table) => [
    // Also serves "latest order of this client"
    unique("orders_client_delivery_date_unique").on(table.clientId, table.deliveryDate),
    index("orders_supplier_delivery_date_idx").on(table.supplierId, table.deliveryDate),
    check("orders_status_valid", sql`${table.status} in ('submitted', 'locked')`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id),
    /** Decimal, because some products are sold by weight. */
    quantity: numeric("quantity", { precision: 8, scale: 2, mode: "number" }).notNull(),
  },
  (table) => [
    unique("order_items_order_product_unique").on(table.orderId, table.productId),
    // Serves the "has this product been ordered?" check before a delete
    index("order_items_product_idx").on(table.productId),
    check("order_items_quantity_positive", sql`${table.quantity} > 0`),
  ],
);

export type Product = typeof products.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
