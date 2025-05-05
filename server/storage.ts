import { db } from "@db";
import * as schema from "@shared/schema";
import { eq, and, desc, sql, asc, gte, lte, inArray, isNull, count, sum, avg, or } from "drizzle-orm";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";

export interface WearSummary {
  date: string;
  count: number;
}

export interface CategoryStats {
  categoryId: number;
  categoryName: string;
  itemCount: number;
  wearCount: number;
}

export interface Storage {
  // Users
  getUserById: (id: number) => Promise<schema.User | undefined>;
  getUserByUsername: (username: string) => Promise<schema.User | undefined>;
  createUser: (data: schema.UserInsert) => Promise<schema.User>;
  updateUserProfile: (id: number, data: Partial<schema.UserInsert>) => Promise<schema.User | undefined>;
  
  // Categories
  getAllCategories: () => Promise<schema.Category[]>;
  getCategoryById: (id: number) => Promise<schema.Category | undefined>;
  createCategory: (data: schema.CategoryInsert) => Promise<schema.Category>;
  
  // Items
  getAllItems: () => Promise<schema.ItemWithCategory[]>;
  getItemById: (id: number) => Promise<schema.ItemWithCategory | undefined>;
  getItemsByCategory: (categoryId: number) => Promise<schema.ItemWithCategory[]>;
  getItemsByUser: (userId: number) => Promise<schema.ItemWithCategory[]>;
  createItem: (data: schema.ItemInsert) => Promise<schema.Item>;
  updateItem: (id: number, data: Partial<schema.ItemInsert>) => Promise<schema.Item | undefined>;
  deleteItem: (id: number) => Promise<boolean>;
  
  // Wears
  logWear: (data: schema.WearInsert) => Promise<schema.Wear>;
  getWearsByItem: (itemId: number) => Promise<schema.Wear[]>;
  getAllWears: () => Promise<schema.WearWithItem[]>;
  
  // Settings
  getSettings: () => Promise<schema.Settings>;
  updateSettings: (data: Partial<schema.SettingsInsert>) => Promise<schema.Settings>;
  
  // Wardrobe Layouts
  createWardrobeLayout: (data: schema.WardrobeLayoutInsert) => Promise<schema.WardrobeLayout>;
  getWardrobeLayoutsByUser: (userId: number) => Promise<schema.WardrobeLayout[]>;
  getWardrobeLayoutById: (id: number) => Promise<schema.WardrobeLayout | undefined>;
  updateWardrobeLayout: (id: number, data: Partial<schema.WardrobeLayoutInsert>) => Promise<schema.WardrobeLayout | undefined>;
  deleteWardrobeLayout: (id: number) => Promise<boolean>;
  
  // Analytics
  getRecentlyWornItems: (limit?: number) => Promise<any[]>;
  getLeastWornItems: (limit?: number) => Promise<any[]>;
  getMostWornItems: (limit?: number) => Promise<any[]>;
  getItemsNotWornInDays: (days?: number, limit?: number) => Promise<any[]>;
  getTotalWardrobeValue: () => Promise<number>;
  getCategoryStats: () => Promise<CategoryStats[]>;
  getMonthlyWearTrends: (months?: number) => Promise<WearSummary[]>;
  getDashboardStats: () => Promise<any>;
}

export const storage: Storage = {
  // Users
  async getUserById(id: number) {
    return await db.query.users.findFirst({
      where: eq(schema.users.id, id)
    });
  },

  async getUserByUsername(username: string) {
    return await db.query.users.findFirst({
      where: eq(schema.users.username, username)
    });
  },

  async createUser(data: schema.UserInsert) {
    const [user] = await db.insert(schema.users)
      .values(data)
      .returning();
    return user;
  },

  async updateUserProfile(id: number, data: Partial<schema.UserInsert>) {
    try {
      const [updatedUser] = await db.update(schema.users)
        .set({
          ...data,
          updatedAt: new Date()
        })
        .where(eq(schema.users.id, id))
        .returning();
      return updatedUser;
    } catch (error) {
      console.error('Error updating user profile:', error);
      return undefined;
    }
  },

  // Categories
  async getAllCategories() {
    return await db.query.categories.findMany({
      orderBy: asc(schema.categories.name)
    });
  },
  
  async getCategoryById(id: number) {
    return await db.query.categories.findFirst({
      where: eq(schema.categories.id, id)
    });
  },
  
  async createCategory(data: schema.CategoryInsert) {
    const [category] = await db.insert(schema.categories)
      .values(data)
      .returning();
    return category;
  },
  
  // Items
  async getAllItems() {
    return await db.query.items.findMany({
      with: {
        category: true
      },
      orderBy: asc(schema.items.name)
    });
  },
  
  async getItemById(id: number) {
    return await db.query.items.findFirst({
      where: eq(schema.items.id, id),
      with: {
        category: true
      }
    });
  },
  
  async getItemsByCategory(categoryId: number) {
    return await db.query.items.findMany({
      where: eq(schema.items.categoryId, categoryId),
      with: {
        category: true
      },
      orderBy: asc(schema.items.name)
    });
  },

  async getItemsByUser(userId: number) {
    return await db.query.items.findMany({
      where: eq(schema.items.userId, userId),
      with: {
        category: true
      },
      orderBy: asc(schema.items.name)
    });
  },
  
  async createItem(data: schema.ItemInsert) {
    const [item] = await db.insert(schema.items)
      .values(data)
      .returning();
    return item;
  },
  
  async updateItem(id: number, data: Partial<schema.ItemInsert>) {
    const [updatedItem] = await db.update(schema.items)
      .set(data)
      .where(eq(schema.items.id, id))
      .returning();
    return updatedItem;
  },
  
  async deleteItem(id: number) {
    try {
      // First delete any wear logs for this item
      await db.delete(schema.wears)
        .where(eq(schema.wears.itemId, id));
      
      // Then delete the item
      const result = await db.delete(schema.items)
        .where(eq(schema.items.id, id));
      
      return true;
    } catch (error) {
      console.error("Error deleting item:", error);
      return false;
    }
  },
  
  // Wears
  async logWear(data: schema.WearInsert) {
    const [wear] = await db.insert(schema.wears)
      .values(data)
      .returning();
    return wear;
  },
  
  async getWearsByItem(itemId: number) {
    return await db.query.wears.findMany({
      where: eq(schema.wears.itemId, itemId),
      orderBy: desc(schema.wears.date)
    });
  },
  
  async getAllWears() {
    return await db.query.wears.findMany({
      with: {
        item: true
      },
      orderBy: desc(schema.wears.date)
    });
  },
  
  // Settings
  async getSettings() {
    // Get the first settings entry or create default settings if none exist
    const settings = await db.query.settings.findFirst();
    
    if (settings) {
      return settings;
    } else {
      // Create default settings
      const [newSettings] = await db.insert(schema.settings)
        .values({
          currency: "USD",
          currencySymbol: "$"
        })
        .returning();
      
      return newSettings;
    }
  },
  
  async updateSettings(data: Partial<schema.SettingsInsert>) {
    // Get the first settings entry
    const settings = await db.query.settings.findFirst();
    
    if (settings) {
      // Update existing settings
      const [updatedSettings] = await db.update(schema.settings)
        .set({
          ...data,
          updatedAt: new Date()
        })
        .where(eq(schema.settings.id, settings.id))
        .returning();
      
      return updatedSettings;
    } else {
      // Create new settings if none exist
      const [newSettings] = await db.insert(schema.settings)
        .values({
          ...data,
          currency: data.currency || "USD",
          currencySymbol: data.currencySymbol || "$"
        })
        .returning();
      
      return newSettings;
    }
  },

  // Wardrobe Layout functions
  async createWardrobeLayout(data: schema.WardrobeLayoutInsert) {
    const [layout] = await db.insert(schema.wardrobeLayouts)
      .values(data)
      .returning();
    return layout;
  },

  async getWardrobeLayoutsByUser(userId: number) {
    return await db.query.wardrobeLayouts.findMany({
      where: eq(schema.wardrobeLayouts.userId, userId),
      orderBy: desc(schema.wardrobeLayouts.updatedAt)
    });
  },

  async getWardrobeLayoutById(id: number) {
    return await db.query.wardrobeLayouts.findFirst({
      where: eq(schema.wardrobeLayouts.id, id)
    });
  },

  async updateWardrobeLayout(id: number, data: Partial<schema.WardrobeLayoutInsert>) {
    try {
      const [updatedLayout] = await db.update(schema.wardrobeLayouts)
        .set({
          ...data,
          updatedAt: new Date()
        })
        .where(eq(schema.wardrobeLayouts.id, id))
        .returning();
      return updatedLayout;
    } catch (error) {
      console.error('Error updating wardrobe layout:', error);
      return undefined;
    }
  },

  async deleteWardrobeLayout(id: number) {
    try {
      await db.delete(schema.wardrobeLayouts)
        .where(eq(schema.wardrobeLayouts.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting wardrobe layout:', error);
      return false;
    }
  },
  
  // Analytics
  async getRecentlyWornItems(limit = 3) {
    const result = await db.select({
      item: schema.items,
      category: schema.categories,
      lastWorn: sql<string>`max(${schema.wears.date})`.mapWith(String),
      wearCount: sql<number>`count(${schema.wears.id})`.mapWith(Number)
    })
    .from(schema.items)
    .innerJoin(schema.categories, eq(schema.items.categoryId, schema.categories.id))
    .innerJoin(schema.wears, eq(schema.items.id, schema.wears.itemId))
    .groupBy(schema.items.id, schema.categories.id)
    .orderBy(desc(sql`max(${schema.wears.date})`))
    .limit(limit);
    
    return result;
  },
  
  async getLeastWornItems(limit = 3) {
    // First get all items with their wear count
    const itemsWithWearCount = await db.select({
      item: schema.items,
      category: schema.categories,
      wearCount: sql<number>`count(${schema.wears.id})`.mapWith(Number),
      lastWorn: sql<string>`max(${schema.wears.date})`.mapWith(String),
      costPerWear: sql<number>`CASE WHEN count(${schema.wears.id}) > 0 THEN ${schema.items.cost} / count(${schema.wears.id}) ELSE ${schema.items.cost} END`.mapWith(Number)
    })
    .from(schema.items)
    .leftJoin(schema.wears, eq(schema.items.id, schema.wears.itemId))
    .innerJoin(schema.categories, eq(schema.items.categoryId, schema.categories.id))
    .groupBy(schema.items.id, schema.categories.id)
    .orderBy(asc(sql`count(${schema.wears.id})`), desc(schema.items.cost))
    .limit(limit);
    
    return itemsWithWearCount;
  },
  
  async getCategoryStats() {
    const result = await db.select({
      categoryId: schema.categories.id,
      categoryName: schema.categories.name,
      itemCount: sql<number>`count(DISTINCT ${schema.items.id})`.mapWith(Number),
      wearCount: sql<number>`count(${schema.wears.id})`.mapWith(Number)
    })
    .from(schema.categories)
    .leftJoin(schema.items, eq(schema.categories.id, schema.items.categoryId))
    .leftJoin(schema.wears, eq(schema.items.id, schema.wears.itemId))
    .groupBy(schema.categories.id, schema.categories.name)
    .orderBy(desc(sql`count(DISTINCT ${schema.items.id})`));
    
    return result;
  },
  
  async getMonthlyWearTrends(months = 6) {
    const result = [];
    
    // Get data for the last X months
    for (let i = 0; i < months; i++) {
      const date = subMonths(new Date(), i);
      const startDate = startOfMonth(date);
      const endDate = endOfMonth(date);
      
      const monthData = await db.select({
        count: sql<number>`count(*)`.mapWith(Number)
      })
      .from(schema.wears)
      .where(and(
        gte(schema.wears.date, startDate),
        lte(schema.wears.date, endDate)
      ));
      
      result.push({
        date: format(date, 'MMM'),
        count: monthData[0]?.count || 0
      });
    }
    
    // Reverse to get chronological order
    return result.reverse();
  },
  
  async getMostWornItems(limit = 3) {
    // Get items with the most wear count
    const itemsWithWearCount = await db.select({
      item: schema.items,
      category: schema.categories,
      wearCount: sql<number>`count(${schema.wears.id})`.mapWith(Number),
      lastWorn: sql<string>`max(${schema.wears.date})`.mapWith(String),
      costPerWear: sql<number>`CASE WHEN count(${schema.wears.id}) > 0 THEN ${schema.items.cost} / count(${schema.wears.id}) ELSE ${schema.items.cost} END`.mapWith(Number)
    })
    .from(schema.items)
    .leftJoin(schema.wears, eq(schema.items.id, schema.wears.itemId))
    .innerJoin(schema.categories, eq(schema.items.categoryId, schema.categories.id))
    .groupBy(schema.items.id, schema.categories.id)
    .orderBy(desc(sql`count(${schema.wears.id})`), asc(sql`CASE WHEN count(${schema.wears.id}) > 0 THEN ${schema.items.cost} / count(${schema.wears.id}) ELSE ${schema.items.cost} END`))
    .limit(limit);
    
    return itemsWithWearCount;
  },
  
  async getItemsNotWornInDays(days = 60, limit = 5) {
    const cutoffDate = subMonths(new Date(), days / 30); // Convert days to months for date-fns
    
    // Use a subquery to find items with no wear records or where last wear is before cutoff date
    const itemsNotWorn = await db.select({
      item: schema.items,
      category: schema.categories,
      lastWorn: sql<string>`max(${schema.wears.date})`.mapWith(String)
    })
    .from(schema.items)
    .leftJoin(schema.wears, eq(schema.items.id, schema.wears.itemId))
    .innerJoin(schema.categories, eq(schema.items.categoryId, schema.categories.id))
    .groupBy(schema.items.id, schema.categories.id)
    .having(
      or(
        isNull(sql`max(${schema.wears.date})`),
        lte(sql`max(${schema.wears.date})`, cutoffDate)
      )
    )
    .orderBy(asc(sql`max(${schema.wears.date})`), desc(schema.items.cost))
    .limit(limit);
    
    // Calculate days since last worn in JavaScript
    const result = itemsNotWorn.map(item => {
      let daysSinceLastWorn = 999;
      if (item.lastWorn) {
        const lastWornDate = new Date(item.lastWorn);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - lastWornDate.getTime());
        daysSinceLastWorn = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }
      return {
        ...item,
        daysSinceLastWorn
      };
    });
    
    return result;
  },
  
  async getTotalWardrobeValue() {
    // Get total value of all items
    const totalValueResult = await db.select({
      sum: sql<string>`sum(${schema.items.cost})`.mapWith(String)
    })
    .from(schema.items);
    
    return parseFloat(totalValueResult[0]?.sum || "0");
  },
  
  async getDashboardStats() {
    // Get total items
    const totalItemsResult = await db.select({
      count: sql<number>`count(*)`.mapWith(Number)
    })
    .from(schema.items);
    
    const totalItems = totalItemsResult[0]?.count || 0;
    
    // Get total items added this month
    const startOfThisMonth = startOfMonth(new Date());
    const totalItemsThisMonthResult = await db.select({
      count: sql<number>`count(*)`.mapWith(Number)
    })
    .from(schema.items)
    .where(gte(schema.items.createdAt, startOfThisMonth));
    
    const totalItemsThisMonth = totalItemsThisMonthResult[0]?.count || 0;
    
    // Get total value
    const totalValueResult = await db.select({
      sum: sql<string>`sum(${schema.items.cost})`.mapWith(String)
    })
    .from(schema.items);
    
    const totalValue = parseFloat(totalValueResult[0]?.sum || "0").toFixed(2);
    
    // Get total value added this month
    const totalValueThisMonthResult = await db.select({
      sum: sql<string>`sum(${schema.items.cost})`.mapWith(String)
    })
    .from(schema.items)
    .where(gte(schema.items.createdAt, startOfThisMonth));
    
    const totalValueThisMonth = parseFloat(totalValueThisMonthResult[0]?.sum || "0").toFixed(2);
    
    // Get wears this month
    const wearsThisMonthResult = await db.select({
      count: sql<number>`count(*)`.mapWith(Number)
    })
    .from(schema.wears)
    .where(gte(schema.wears.date, startOfThisMonth));
    
    const wearsThisMonth = wearsThisMonthResult[0]?.count || 0;
    
    // Get wears last month
    const startOfLastMonth = startOfMonth(subMonths(new Date(), 1));
    const endOfLastMonth = endOfMonth(subMonths(new Date(), 1));
    
    const wearsLastMonthResult = await db.select({
      count: sql<number>`count(*)`.mapWith(Number)
    })
    .from(schema.wears)
    .where(and(
      gte(schema.wears.date, startOfLastMonth),
      lte(schema.wears.date, endOfLastMonth)
    ));
    
    const wearsLastMonth = wearsLastMonthResult[0]?.count || 0;
    
    // Calculate average cost per wear
    const costPerWearResult = await db.select({
      avgCostPerWear: sql<string>`
        CASE
          WHEN COUNT(${schema.wears.id}) > 0 
          THEN SUM(${schema.items.cost}) / COUNT(${schema.wears.id})
          ELSE 0
        END
      `.mapWith(String)
    })
    .from(schema.items)
    .leftJoin(schema.wears, eq(schema.items.id, schema.wears.itemId));
    
    const avgCostPerWear = parseFloat(costPerWearResult[0]?.avgCostPerWear || "0").toFixed(2);
    
    // Calculate last month's average cost per wear
    const lastMonthCostPerWearResult = await db.select({
      avgCostPerWear: sql<string>`
        CASE
          WHEN COUNT(${schema.wears.id}) > 0 
          THEN SUM(${schema.items.cost}) / COUNT(${schema.wears.id})
          ELSE 0
        END
      `.mapWith(String)
    })
    .from(schema.items)
    .leftJoin(schema.wears, eq(schema.items.id, schema.wears.itemId))
    .where(and(
      gte(schema.wears.date, startOfLastMonth),
      lte(schema.wears.date, endOfLastMonth)
    ));
    
    const lastMonthAvgCostPerWear = parseFloat(lastMonthCostPerWearResult[0]?.avgCostPerWear || "0").toFixed(2);
    
    // Calculate change
    const avgCostPerWearChange = (
      parseFloat(lastMonthAvgCostPerWear) > 0 
        ? (parseFloat(avgCostPerWear) - parseFloat(lastMonthAvgCostPerWear)).toFixed(2)
        : "0.00"
    );
    
    // Get most worn item
    const mostWornItems = await this.getMostWornItems(1);
    const mostWornItem = mostWornItems.length > 0 ? mostWornItems[0] : null;
    
    // Get items not worn in 60 days
    const notWornItems = await this.getItemsNotWornInDays(60, 5);
    
    return {
      totalItems,
      totalItemsChange: `+${totalItemsThisMonth} this month`,
      totalValue,
      totalValueChange: `+$${totalValueThisMonth} this month`,
      wearsThisMonth,
      wearsThisMonthChange: `${wearsThisMonth - wearsLastMonth} from last month`,
      avgCostPerWear,
      avgCostPerWearChange,
      mostWornItem,
      notWornItems
    };
  }
};
