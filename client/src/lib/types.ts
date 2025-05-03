import { Item, Category, Wear } from "@shared/schema";

export interface DashboardStats {
  totalItems: number;
  totalItemsChange: string;
  totalValue: string;
  totalValueChange: string;
  wearsThisMonth: number;
  wearsThisMonthChange: string;
  avgCostPerWear: string;
  avgCostPerWearChange: string;
}

export interface CategoryStats {
  categoryId: number;
  categoryName: string;
  itemCount: number;
  wearCount: number;
}

export interface WearSummary {
  date: string;
  count: number;
}

export interface RecentlyWornItem {
  item: Item;
  category: Category;
  lastWorn: string;
  wearCount: number;
}

export interface LeastWornItem {
  item: Item;
  category: Category;
  wearCount: number;
  lastWorn: string | null;
  costPerWear: number;
}
