import { pgTable, text, serial, integer, timestamp, decimal, boolean, pgEnum, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";
import { z } from "zod";

// Users table for authentication
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  profileImageUrl: text("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// Categories for clothing items
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});

// Material types enum
export const materialEnum = pgEnum('material_type', [
  'cotton',
  'polyester',
  'wool',
  'silk',
  'linen',
  'denim',
  'leather',
  'synthetic',
  'blend',
  'other'
]);

// Acquisition type enum
export const acquisitionEnum = pgEnum('acquisition_type', [
  'new',
  'secondhand', 
  'rented',
  'upcycled',
  'handmade',
  'gifted'
]);

// Clothing items
export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  categoryId: integer("category_id").references(() => categories.id).notNull(),
  userId: integer("user_id").references(() => users.id), // Made optional during migration
  color: text("color"),
  brand: text("brand"),
  cost: decimal("cost", { precision: 10, scale: 2 }),
  purchaseDate: timestamp("purchase_date"),
  notes: text("notes"),
  isFavorite: boolean("is_favorite").default(false),
  materialType: materialEnum("material_type"),
  acquisitionType: acquisitionEnum("acquisition_type").default('new'),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Wear log entries
export const wears = pgTable("wears", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").references(() => items.id).notNull(),
  date: timestamp("date").defaultNow().notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Settings table for user preferences
export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  currency: text("currency").default("USD").notNull(),
  currencySymbol: text("currency_symbol").default("$").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// Define relations
export const usersRelations = relations(users, ({ many }) => ({
  items: many(items)
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  items: many(items)
}));

export const itemsRelations = relations(items, ({ one, many }) => ({
  category: one(categories, { fields: [items.categoryId], references: [categories.id] }),
  wears: many(wears),
  user: one(users, { fields: [items.userId], references: [users.id] })
}));

export const wearsRelations = relations(wears, ({ one }) => ({
  item: one(items, { fields: [wears.itemId], references: [items.id] })
}));

// Define schemas for validation
export const usersInsertSchema = createInsertSchema(users, {
  username: (schema) => schema.min(3, "Username must be at least 3 characters"),
  email: (schema) => schema.email("Must be a valid email address"),
  password: (schema) => schema.min(6, "Password must be at least 6 characters")
});

export const categoriesInsertSchema = createInsertSchema(categories, {
  name: (schema) => schema.min(2, "Name must be at least 2 characters")
});

export const itemsInsertSchema = createInsertSchema(items, {
  name: (schema) => schema.min(2, "Name must be at least 2 characters"),
  cost: (schema) => schema.optional()
});

export const wearsInsertSchema = createInsertSchema(wears);

// Schema with extended validation for item creation from the frontend
export const itemCreateSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  categoryId: z.coerce.number().positive("Please select a category"),
  userId: z.coerce.number().positive("User ID is required").optional(), // Made optional for backward compatibility
  color: z.string().optional().nullable(),
  brand: z.string().optional().nullable(),
  cost: z.coerce.number().nonnegative("Cost must be a positive number").optional().nullable(),
  purchaseDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  isFavorite: z.boolean().default(false),
  materialType: z.enum([
    'cotton',
    'polyester',
    'wool',
    'silk',
    'linen',
    'denim',
    'leather',
    'synthetic',
    'blend',
    'other'
  ]).optional().nullable(),
  acquisitionType: z.enum([
    'new',
    'secondhand',
    'rented',
    'upcycled',
    'handmade',
    'gifted'
  ]).default('new'),
  estimatedWears: z.coerce.number().nonnegative("Estimated wears must be a positive number").default(0)
});

export const wearCreateSchema = z.object({
  itemId: z.coerce.number().positive("Please select an item"),
  date: z.string().optional(),
  notes: z.string().optional().nullable()
});

// Type exports
export type User = typeof users.$inferSelect;
export type UserInsert = z.infer<typeof usersInsertSchema>;

export type Category = typeof categories.$inferSelect;
export type CategoryInsert = z.infer<typeof categoriesInsertSchema>;

export type Item = typeof items.$inferSelect;
export type ItemInsert = z.infer<typeof itemsInsertSchema>;
export type ItemWithCategory = Item & { category: Category };
export type ItemWithWears = Item & { wears: Wear[] };
export type ItemCreate = z.infer<typeof itemCreateSchema>;

export type Wear = typeof wears.$inferSelect;
export type WearInsert = z.infer<typeof wearsInsertSchema>;
export type WearCreate = z.infer<typeof wearCreateSchema>;
export type WearWithItem = Wear & { item: Item };

// Settings schemas
// Wardrobe Layout Schema
export const wardrobeLayouts = pgTable("wardrobe_layouts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  layoutData: text("layout_data").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const wardrobeLayoutsRelations = relations(wardrobeLayouts, ({ one }) => ({
  user: one(users, { fields: [wardrobeLayouts.userId], references: [users.id] })
}));

export const wardrobeLayoutInsertSchema = createInsertSchema(wardrobeLayouts);

// Custom schema for validation with the exact layout format
export const wardrobeLayoutValidationSchema = z.object({
  userId: z.number().positive(),
  name: z.string().min(1, "Layout name is required"),
  description: z.string().optional().nullable(),
  layoutData: z.string().transform((str) => {
    try {
      const parsed = JSON.parse(str);
      return str;
    } catch (e) {
      throw new Error("Invalid JSON data for layout");
    }
  }),
});

export type WardrobeLayout = typeof wardrobeLayouts.$inferSelect;
export type WardrobeLayoutInsert = z.infer<typeof wardrobeLayoutInsertSchema>;

export const settingsInsertSchema = createInsertSchema(settings);
export type SettingsInsert = z.infer<typeof settingsInsertSchema>;
export type Settings = typeof settings.$inferSelect;
