import { db } from "@db";
import * as schema from "@shared/schema";
import { eq, and, desc, sql, asc, gte, lte, inArray, isNull, count, sum, avg } from "drizzle-orm";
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
  // Categories
  getAllCategories: () => Promise<schema.Category[]>;
  getCategoryById: (id: number) => Promise<schema.Category | undefined>;
  createCategory: (data: schema.CategoryInsert) => Promise<schema.Category>;
  
  // Items
  getAllItems: () => Promise<schema.ItemWithCategory[]>;
  getItemById: (id: number) => Promise<schema.ItemWithCategory | undefined>;
  getItemsByCategory: (categoryId: number) => Promise<schema.ItemWithCategory[]>;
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
  
  // Analytics
  getRecentlyWornItems: (limit?: number) => Promise<any[]>;
  getLeastWornItems: (limit?: number) => Promise<any[]>;
  getCategoryStats: () => Promise<CategoryStats[]>;
  getMonthlyWearTrends: (months?: number) => Promise<WearSummary[]>;
  getDashboardStats: () => Promise<any>;
}

export const storage: Storage = {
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
    
    return {
      totalItems,
      totalItemsChange: `+${totalItemsThisMonth} this month`,
      totalValue,
      totalValueChange: `+$${totalValueThisMonth} this month`,
      wearsThisMonth,
      wearsThisMonthChange: `${wearsThisMonth - wearsLastMonth} from last month`,
      avgCostPerWear,
      avgCostPerWearChange
    };
  }
};
