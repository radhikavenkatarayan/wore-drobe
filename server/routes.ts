import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { itemCreateSchema, wearCreateSchema, usersInsertSchema } from "@shared/schema";
import { ZodError } from "zod";
import { getSustainableAlternatives, getSustainabilityAnalysis } from "./services/openai-service";
import { setupAuth } from "./auth";
import express from "express";
import path from "path";

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication
  const { isAuthenticated } = setupAuth(app);
  
  // Configure static file serving for uploads
  const uploadsDir = path.join(process.cwd(), 'public/uploads');
  app.use('/uploads', express.static(uploadsDir));
  
  // API prefix
  const apiPrefix = "/api";
  
  // Categories Routes
  app.get(`${apiPrefix}/categories`, async (req, res) => {
    try {
      const categories = await storage.getAllCategories();
      return res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      return res.status(500).json({ message: "Failed to fetch categories" });
    }
  });
  
  app.get(`${apiPrefix}/categories/:id`, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid category ID" });
      }
      
      const category = await storage.getCategoryById(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      return res.json(category);
    } catch (error) {
      console.error("Error fetching category:", error);
      return res.status(500).json({ message: "Failed to fetch category" });
    }
  });
  
  app.post(`${apiPrefix}/categories`, async (req, res) => {
    try {
      const categoryData = req.body;
      const newCategory = await storage.createCategory(categoryData);
      return res.status(201).json(newCategory);
    } catch (error) {
      console.error("Error creating category:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid category data", errors: error.errors });
      }
      return res.status(500).json({ message: "Failed to create category" });
    }
  });
  
  // Items Routes
  app.get(`${apiPrefix}/items`, async (req, res) => {
    try {
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
      
      let items;
      if (categoryId && !isNaN(categoryId)) {
        items = await storage.getItemsByCategory(categoryId);
      } else {
        items = await storage.getAllItems();
      }
      
      return res.json(items);
    } catch (error) {
      console.error("Error fetching items:", error);
      return res.status(500).json({ message: "Failed to fetch items" });
    }
  });
  
  app.get(`${apiPrefix}/items/:id`, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }
      
      const item = await storage.getItemById(id);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }
      
      // Get wears for this item
      const wears = await storage.getWearsByItem(id);
      
      // Calculate additional metrics
      let costPerWear = null;
      if (item.cost && wears.length > 0) {
        costPerWear = parseFloat(item.cost as string) / wears.length;
      }
      
      const lastWorn = wears.length > 0 ? wears[0].date : null;
      
      // Return detailed item data
      return res.json({
        ...item,
        wears,
        wearCount: wears.length,
        costPerWear,
        lastWorn
      });
    } catch (error) {
      console.error("Error fetching item:", error);
      return res.status(500).json({ message: "Failed to fetch item" });
    }
  });
  
  app.post(`${apiPrefix}/items`, async (req, res) => {
    try {
      // Validate request body
      const validatedData = itemCreateSchema.parse(req.body);
      
      // Convert purchase date string to Date object if present
      const purchaseDate = validatedData.purchaseDate 
        ? new Date(validatedData.purchaseDate) 
        : undefined;
      
      // Convert cost to string if it's a number - database expects string
      const cost = validatedData.cost !== null && validatedData.cost !== undefined
        ? validatedData.cost.toString()
        : validatedData.cost;
        
      // Extract estimated wears before removing it from item data
      const estimatedWears = validatedData.estimatedWears || 0;
      
      // Remove estimatedWears from itemData as it's not in the database schema
      const { estimatedWears: _, ...itemDataWithoutEstimatedWears } = validatedData;
      
      const itemData = {
        ...itemDataWithoutEstimatedWears,
        cost,
        purchaseDate
      };
      
      // Create the new item
      const newItem = await storage.createItem(itemData);
      
      // If there are estimated wears, create that many wear records
      if (estimatedWears > 0) {
        // Create wear entries spread over the past
        const today = new Date();
        const pastWears = [];
        
        // Generate wear dates spread over the past 6 months
        for (let i = 0; i < estimatedWears; i++) {
          // Distribute wears across past 6 months (180 days)
          // More recent wears are more likely
          const daysAgo = Math.floor(Math.random() * 180);
          const wearDate = new Date(today);
          wearDate.setDate(today.getDate() - daysAgo);
          
          // Don't create wears in the future or before purchase date
          if (purchaseDate && wearDate < purchaseDate) {
            wearDate.setDate(purchaseDate.getDate() + 1);
          }
          
          pastWears.push({
            itemId: newItem.id,
            date: wearDate,
            notes: "Estimated previous wear"
          });
        }
        
        // Sort wears by date, oldest first
        pastWears.sort((a, b) => a.date.getTime() - b.date.getTime());
        
        // Log all the wears
        for (const wear of pastWears) {
          await storage.logWear(wear);
        }
      }
      
      return res.status(201).json(newItem);
    } catch (error) {
      console.error("Error creating item:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid item data", errors: error.errors });
      }
      return res.status(500).json({ message: "Failed to create item" });
    }
  });
  
  app.put(`${apiPrefix}/items/:id`, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }
      
      // Validate request body
      const validatedData = itemCreateSchema.parse(req.body);
      
      // Convert purchase date string to Date object if present
      const purchaseDate = validatedData.purchaseDate 
        ? new Date(validatedData.purchaseDate) 
        : undefined;
      
      // Convert cost to string if it's a number - database expects string
      const cost = validatedData.cost !== null && validatedData.cost !== undefined
        ? validatedData.cost.toString()
        : validatedData.cost;
      
      // Remove estimatedWears from itemData as it's not in the database schema
      const { estimatedWears: _, ...itemDataWithoutEstimatedWears } = validatedData;
      
      const itemData = {
        ...itemDataWithoutEstimatedWears,
        cost,
        purchaseDate
      };
      
      const updatedItem = await storage.updateItem(id, itemData);
      if (!updatedItem) {
        return res.status(404).json({ message: "Item not found" });
      }
      
      return res.json(updatedItem);
    } catch (error) {
      console.error("Error updating item:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid item data", errors: error.errors });
      }
      return res.status(500).json({ message: "Failed to update item" });
    }
  });
  
  app.delete(`${apiPrefix}/items/:id`, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }
      
      const success = await storage.deleteItem(id);
      if (!success) {
        return res.status(404).json({ message: "Item not found or could not be deleted" });
      }
      
      return res.status(204).end();
    } catch (error) {
      console.error("Error deleting item:", error);
      return res.status(500).json({ message: "Failed to delete item" });
    }
  });
  
  // Wears Routes
  app.get(`${apiPrefix}/wears`, async (req, res) => {
    try {
      const itemId = req.query.itemId ? parseInt(req.query.itemId as string) : undefined;
      
      let wears;
      if (itemId && !isNaN(itemId)) {
        wears = await storage.getWearsByItem(itemId);
      } else {
        wears = await storage.getAllWears();
      }
      
      return res.json(wears);
    } catch (error) {
      console.error("Error fetching wears:", error);
      return res.status(500).json({ message: "Failed to fetch wears" });
    }
  });
  
  app.post(`${apiPrefix}/wears`, async (req, res) => {
    try {
      // Validate request body
      const validatedData = wearCreateSchema.parse(req.body);
      
      // Convert date string to Date object if present
      const date = validatedData.date 
        ? new Date(validatedData.date) 
        : new Date();
      
      const wearData = {
        itemId: validatedData.itemId,
        date,
        notes: validatedData.notes || undefined
      };
      
      const newWear = await storage.logWear(wearData);
      return res.status(201).json(newWear);
    } catch (error) {
      console.error("Error logging wear:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid wear data", errors: error.errors });
      }
      return res.status(500).json({ message: "Failed to log wear" });
    }
  });

  // Quick Wear Route - Logs a wear for an item with the current date
  app.post(`${apiPrefix}/wear/:itemId`, async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      
      if (isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }
      
      // Check if the item exists
      const item = await storage.getItemById(itemId);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }
      
      // Create wear data with current date
      const wearData = {
        itemId,
        date: new Date(),
        notes: "Quick logged"
      };
      
      const newWear = await storage.logWear(wearData);
      return res.status(201).json(newWear);
    } catch (error) {
      console.error("Error quick logging wear:", error);
      return res.status(500).json({ message: "Failed to log wear" });
    }
  });
  
  // Handle GET request for QR code scanning route (used for the frontend success page)
  app.get(`${apiPrefix}/wear`, async (req, res) => {
    try {
      const itemId = req.query.id ? parseInt(req.query.id as string) : null;
      
      if (!itemId || isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }
      
      // Check if the item exists
      const item = await storage.getItemById(itemId);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }
      
      // Create wear data with current date
      const wearData = {
        itemId,
        date: new Date(),
        notes: "Scanned from QR code"
      };
      
      const newWear = await storage.logWear(wearData);
      
      // Return the item data along with the new wear for the frontend
      return res.status(201).json({
        wear: newWear,
        item: item
      });
    } catch (error) {
      console.error("Error logging wear from QR code:", error);
      return res.status(500).json({ message: "Failed to log wear" });
    }
  });
  
  // Analytics Routes
  app.get(`${apiPrefix}/analytics/recently-worn`, async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 3;
      const recentlyWorn = await storage.getRecentlyWornItems(limit);
      return res.json(recentlyWorn);
    } catch (error) {
      console.error("Error fetching recently worn items:", error);
      return res.status(500).json({ message: "Failed to fetch recently worn items" });
    }
  });
  
  app.get(`${apiPrefix}/analytics/least-worn`, async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 3;
      const leastWorn = await storage.getLeastWornItems(limit);
      return res.json(leastWorn);
    } catch (error) {
      console.error("Error fetching least worn items:", error);
      return res.status(500).json({ message: "Failed to fetch least worn items" });
    }
  });
  

  
  app.get(`${apiPrefix}/analytics/category-stats`, async (req, res) => {
    try {
      const categoryStats = await storage.getCategoryStats();
      return res.json(categoryStats);
    } catch (error) {
      console.error("Error fetching category stats:", error);
      return res.status(500).json({ message: "Failed to fetch category stats" });
    }
  });
  
  app.get(`${apiPrefix}/analytics/monthly-trends`, async (req, res) => {
    try {
      const months = req.query.months ? parseInt(req.query.months as string) : 6;
      const monthlyTrends = await storage.getMonthlyWearTrends(months);
      return res.json(monthlyTrends);
    } catch (error) {
      console.error("Error fetching monthly trends:", error);
      return res.status(500).json({ message: "Failed to fetch monthly trends" });
    }
  });
  
  app.get(`${apiPrefix}/analytics/dashboard-stats`, async (req, res) => {
    try {
      const dashboardStats = await storage.getDashboardStats();
      return res.json(dashboardStats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      return res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });
  
  app.get(`${apiPrefix}/analytics/most-worn`, async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 3;
      const mostWorn = await storage.getMostWornItems(limit);
      return res.json(mostWorn);
    } catch (error) {
      console.error("Error fetching most worn items:", error);
      return res.status(500).json({ message: "Failed to fetch most worn items" });
    }
  });
  
  app.get(`${apiPrefix}/analytics/not-worn`, async (req, res) => {
    try {
      const days = req.query.days ? parseInt(req.query.days as string) : 30; // Default to 30 days
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 5;
      const notWorn = await storage.getItemsNotWornInDays(days, limit);
      return res.json(notWorn);
    } catch (error) {
      console.error("Error fetching items not worn:", error);
      return res.status(500).json({ message: "Failed to fetch items not worn" });
    }
  });
  
  app.get(`${apiPrefix}/analytics/wardrobe-value`, async (req, res) => {
    try {
      const totalValue = await storage.getTotalWardrobeValue();
      return res.json({ totalValue });
    } catch (error) {
      console.error("Error fetching wardrobe value:", error);
      return res.status(500).json({ message: "Failed to fetch wardrobe value" });
    }
  });
  
  // Settings Routes
  app.get(`${apiPrefix}/settings`, async (req, res) => {
    try {
      const settings = await storage.getSettings();
      return res.json(settings);
    } catch (error) {
      console.error("Error fetching settings:", error);
      return res.status(500).json({ message: "Failed to fetch settings" });
    }
  });
  
  app.patch(`${apiPrefix}/settings`, async (req, res) => {
    try {
      const { currency, currencySymbol } = req.body;
      
      // Validate inputs
      if (!currency || !currencySymbol) {
        return res.status(400).json({ message: "Currency and currencySymbol are required" });
      }
      
      const updatedSettings = await storage.updateSettings({ currency, currencySymbol });
      return res.json(updatedSettings);
    } catch (error) {
      console.error("Error updating settings:", error);
      return res.status(500).json({ message: "Failed to update settings" });
    }
  });

  // Wardrobe Layout Routes
  app.get(`${apiPrefix}/wardrobe-layouts`, isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const layouts = await storage.getWardrobeLayoutsByUser(userId);
      return res.json(layouts);
    } catch (error) {
      console.error("Error fetching wardrobe layouts:", error);
      return res.status(500).json({ message: "Failed to fetch wardrobe layouts" });
    }
  });

  app.get(`${apiPrefix}/wardrobe-layouts/:id`, isAuthenticated, async (req, res) => {
    try {
      const layoutId = parseInt(req.params.id);
      if (isNaN(layoutId)) {
        return res.status(400).json({ message: "Invalid layout ID" });
      }
      
      const layout = await storage.getWardrobeLayoutById(layoutId);
      
      if (!layout) {
        return res.status(404).json({ message: "Wardrobe layout not found" });
      }
      
      // Ensure the layout belongs to the authenticated user
      if (layout.userId !== req.user!.id) {
        return res.status(403).json({ message: "You do not have permission to access this layout" });
      }
      
      return res.json(layout);
    } catch (error) {
      console.error("Error fetching wardrobe layout:", error);
      return res.status(500).json({ message: "Failed to fetch wardrobe layout" });
    }
  });

  app.post(`${apiPrefix}/wardrobe-layouts`, isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Create layout with authenticated user's ID
      const layoutData = {
        ...req.body,
        userId
      };
      
      const layout = await storage.createWardrobeLayout(layoutData);
      return res.status(201).json(layout);
    } catch (error) {
      console.error("Error creating wardrobe layout:", error);
      return res.status(500).json({ message: "Failed to create wardrobe layout" });
    }
  });

  app.patch(`${apiPrefix}/wardrobe-layouts/:id`, isAuthenticated, async (req, res) => {
    try {
      const layoutId = parseInt(req.params.id);
      if (isNaN(layoutId)) {
        return res.status(400).json({ message: "Invalid layout ID" });
      }
      
      const layout = await storage.getWardrobeLayoutById(layoutId);
      
      if (!layout) {
        return res.status(404).json({ message: "Wardrobe layout not found" });
      }
      
      // Ensure the layout belongs to the authenticated user
      if (layout.userId !== req.user!.id) {
        return res.status(403).json({ message: "You do not have permission to update this layout" });
      }
      
      const updatedLayout = await storage.updateWardrobeLayout(layoutId, req.body);
      return res.json(updatedLayout);
    } catch (error) {
      console.error("Error updating wardrobe layout:", error);
      return res.status(500).json({ message: "Failed to update wardrobe layout" });
    }
  });

  app.delete(`${apiPrefix}/wardrobe-layouts/:id`, isAuthenticated, async (req, res) => {
    try {
      const layoutId = parseInt(req.params.id);
      if (isNaN(layoutId)) {
        return res.status(400).json({ message: "Invalid layout ID" });
      }
      
      const layout = await storage.getWardrobeLayoutById(layoutId);
      
      if (!layout) {
        return res.status(404).json({ message: "Wardrobe layout not found" });
      }
      
      // Ensure the layout belongs to the authenticated user
      if (layout.userId !== req.user!.id) {
        return res.status(403).json({ message: "You do not have permission to delete this layout" });
      }
      
      const success = await storage.deleteWardrobeLayout(layoutId);
      
      if (success) {
        return res.status(204).end();
      } else {
        return res.status(500).json({ message: "Failed to delete wardrobe layout" });
      }
    } catch (error) {
      console.error("Error deleting wardrobe layout:", error);
      return res.status(500).json({ message: "Failed to delete wardrobe layout" });
    }
  });

  // Sustainable Alternatives Routes
  app.get(`${apiPrefix}/sustainable-alternatives/:itemId`, async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      if (isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }
      
      // Get the item and its category
      const item = await storage.getItemById(itemId);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }
      
      // Extract user preferences from query params if available
      const userPreferences = {
        priceRange: req.query.priceRange as string,
        preferredMaterials: req.query.preferredMaterials ? (req.query.preferredMaterials as string).split(',') : undefined,
        preferredBrands: req.query.preferredBrands ? (req.query.preferredBrands as string).split(',') : undefined,
        style: req.query.style as string
      };
      
      // Get sustainable alternatives
      const alternatives = await getSustainableAlternatives(item, item.category, userPreferences);
      
      return res.json(alternatives);
    } catch (error: any) {
      console.error("Error getting sustainable alternatives:", error);
      return res.status(500).json({ message: "Failed to get sustainable alternatives", error: error.message });
    }
  });

  // Sustainability Analysis Route
  app.get(`${apiPrefix}/sustainability-analysis`, async (req, res) => {
    try {
      // Get all items with categories
      const items = await storage.getAllItems();
      
      // Get wear counts for each item
      const wearCounts: { [itemId: number]: number } = {};
      
      for (const item of items) {
        const wears = await storage.getWearsByItem(item.id);
        wearCounts[item.id] = wears.length;
      }
      
      // Get sustainability analysis
      const analysis = await getSustainabilityAnalysis(items, wearCounts);
      
      return res.json(analysis);
    } catch (error: any) {
      console.error("Error getting sustainability analysis:", error);
      return res.status(500).json({ message: "Failed to get sustainability analysis", error: error.message });
    }
  });
  
  const httpServer = createServer(app);
  return httpServer;
}
