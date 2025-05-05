import { db } from "./index";
import * as schema from "@shared/schema";
import { eq } from "drizzle-orm";

async function seed() {
  try {
    console.log("Starting database seed...");
    
    // Check if settings already exist
    const existingSettings = await db.query.settings.findMany();
    
    // Only seed settings if none exist
    if (existingSettings.length === 0) {
      console.log("Seeding default settings...");
      
      await db.insert(schema.settings).values({
        currency: "USD",
        currencySymbol: "$"
      });
      
      console.log("Default settings seeded successfully!");
    } else {
      console.log("Settings already exist, skipping settings seed.");
    }
    
    // Define the categories we want to ensure exist
    console.log("Checking and adding missing categories...");
    
    const categoryData = [
      { name: "Tops" },
      { name: "Bottoms" },
      { name: "Outerwear" },
      { name: "Shoes" },
      { name: "Accessories" },
      { name: "Sarees" },
      { name: "Nightwear" },
      { name: "Salwar Kurta" },
      { name: "Activewear" },
      { name: "Loungewear" },
      { name: "Dress" },
      { name: "Skirt" }
    ];
    
    // Get existing categories
    const existingCategories = await db.query.categories.findMany();
    const existingCategoryNames = new Set(existingCategories.map(c => c.name));
    
    // Filter out categories that already exist
    const newCategories = categoryData.filter(category => !existingCategoryNames.has(category.name));
    
    if (newCategories.length > 0) {
      console.log(`Adding ${newCategories.length} new categories...`);
      await db.insert(schema.categories).values(newCategories);
      console.log("New categories added successfully!");
      console.log("Added categories: " + newCategories.map(c => c.name).join(", "));
    } else {
      console.log("All categories already exist, no new categories to add.");
    }
    
    // Delete existing items and their wear logs for reseeding
    console.log("Deleting existing wear logs and items for reseeding...");
    await db.delete(schema.wears);
    await db.delete(schema.items);
    
    // Now we can seed fresh items
    console.log("Preparing to seed new items...");
    console.log("Seeding sample items...");
      
      // Get category IDs for reference
      const categories = await db.query.categories.findMany();
      const categoryMap = new Map(categories.map(c => [c.name, c.id]));
      
      if (categories.length === 0) {
        console.log("No categories found. Cannot seed items.");
        return;
      }
      
      // Import material and acquisition enums for type-safety
      const { materialEnum, acquisitionEnum } = schema;
      
      const itemsData = [
        {
          name: "Bandini Kurta",
          categoryId: categoryMap.get("Salwar Kurta") || categories[0].id,
          color: "Maroon",
          brand: "Biba",
          cost: "1200.00",
          purchaseDate: new Date("2023-02-15"),
          materialType: materialEnum.enumValues[0], // cotton
          acquisitionType: acquisitionEnum.enumValues[0], // new
          notes: "Embroidered festive wear"
        },
        {
          name: "Bengal Cotton Saree",
          categoryId: categoryMap.get("Sarees") || categories[0].id,
          color: "White with Red Border",
          brand: "Tant",
          cost: "2500.00",
          purchaseDate: new Date("2023-01-10"),
          materialType: materialEnum.enumValues[0], // cotton
          acquisitionType: acquisitionEnum.enumValues[4], // handmade
          notes: "Traditional handloom saree"
        },
        {
          name: "Pleated Midi Skirt",
          categoryId: categoryMap.get("Skirt") || categories[0].id,
          color: "Navy Blue",
          brand: "Marks & Spencer",
          cost: "1800.00",
          purchaseDate: new Date("2023-03-20"),
          materialType: materialEnum.enumValues[1], // polyester
          acquisitionType: acquisitionEnum.enumValues[0], // new
          notes: "Office wear"
        },
        {
          name: "Red backless dress",
          categoryId: categoryMap.get("Dress") || categories[0].id,
          color: "Red",
          brand: "Zara",
          cost: "2200.00",
          purchaseDate: new Date("2023-04-15"),
          materialType: materialEnum.enumValues[3], // silk
          acquisitionType: acquisitionEnum.enumValues[0], // new
          notes: "Party wear"
        },
        {
          name: "Black Jogger Pants",
          categoryId: categoryMap.get("Activewear") || categories[0].id,
          color: "Black",
          brand: "Nike",
          cost: "1500.00",
          purchaseDate: new Date("2023-03-05"),
          materialType: materialEnum.enumValues[7], // synthetic
          acquisitionType: acquisitionEnum.enumValues[0], // new
          notes: "Workout and casual wear"
        }
      ];
      
      // Insert items
      const insertedItems = await db.insert(schema.items).values(itemsData).returning({ id: schema.items.id });
      console.log("Items seeded successfully!");
      
      // Seed wear logs
      console.log("Seeding wear logs...");
      
      const today = new Date();
      const threeDaysAgo = new Date(today);
      threeDaysAgo.setDate(today.getDate() - 3);
      
      const fourDaysAgo = new Date(today);
      fourDaysAgo.setDate(today.getDate() - 4);
      
      const fiveDaysAgo = new Date(today);
      fiveDaysAgo.setDate(today.getDate() - 5);
      
      const oneMonthAgo = new Date(today);
      oneMonthAgo.setMonth(today.getMonth() - 1);
      
      const twoMonthsAgo = new Date(today);
      twoMonthsAgo.setMonth(today.getMonth() - 2);
      
      const threeMonthsAgo = new Date(today);
      threeMonthsAgo.setMonth(today.getMonth() - 3);
      
      // Get the IDs of the inserted items
      if (insertedItems && insertedItems.length > 0) {
        const kurta = insertedItems[0]?.id;
        const saree = insertedItems[1]?.id;
        const skirt = insertedItems[2]?.id;
        const dress = insertedItems[3]?.id;
        const joggers = insertedItems[4]?.id;
        
        const wearsData = [];
        
        // Bandini Kurta - worn 8 times
        for (let i = 0; i < 8; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() - (i * 7)); // Every week
          wearsData.push({
            itemId: kurta,
            date,
            notes: i === 0 ? "Family gathering" : i === 1 ? "Dinner with friends" : undefined
          });
        }
        
        // Bengal Cotton Saree - worn 1 time (not worn recently)
        const sareeDate = new Date(threeMonthsAgo);
        sareeDate.setDate(sareeDate.getDate() - 10);
        wearsData.push({
          itemId: saree,
          date: sareeDate,
          notes: "Traditional ceremony"
        });
        
        // Pleated Midi Skirt - worn 6 times
        for (let i = 0; i < 6; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() - (i * 10)); // Every 10 days
          wearsData.push({
            itemId: skirt,
            date,
            notes: i === 0 ? "Office meeting" : i === 1 ? "Business lunch" : undefined
          });
        }
        
        // Red backless dress - worn 2 times
        wearsData.push({
          itemId: dress,
          date: oneMonthAgo,
          notes: "Birthday party"
        });
        wearsData.push({
          itemId: dress,
          date: threeDaysAgo,
          notes: "Dinner date"
        });
        
        // Black Jogger Pants - worn 14 times (frequently worn)
        for (let i = 0; i < 14; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() - (i * 4)); // Every 4 days
          wearsData.push({
            itemId: joggers,
            date,
            notes: i === 0 ? "Morning run" : i === 1 ? "Gym workout" : i === 2 ? "Casual errands" : undefined
          });
        }
        
        await db.insert(schema.wears).values(wearsData);
        console.log("Wear logs seeded successfully!");
      } else {
        console.log("Failed to insert items, skipping wear logs seed.");
      }
    } else {
      console.log("Items already exist, skipping item and wear log seed.");
    }
    
    console.log("Database seed completed successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}

seed();
