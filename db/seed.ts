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
    
    // Check if items already exist
    const existingItems = await db.query.items.findMany();
    
    // Only seed items if none exist
    if (existingItems.length === 0) {
      console.log("Seeding sample items...");
      
      // Get category IDs for reference
      const categories = await db.query.categories.findMany();
      const categoryMap = new Map(categories.map(c => [c.name, c.id]));
      
      if (categories.length === 0) {
        console.log("No categories found. Cannot seed items.");
        return;
      }
      
      const itemsData = [
        {
          name: "Blue Oxford Shirt",
          categoryId: categoryMap.get("Tops") || categories[0].id,
          color: "Blue",
          brand: "J.Crew",
          cost: "45.00",
          purchaseDate: new Date("2023-01-15"),
          notes: "Classic button-down oxford"
        },
        {
          name: "Black Jeans",
          categoryId: categoryMap.get("Bottoms") || categories[0].id,
          color: "Black",
          brand: "Levi's",
          cost: "60.00",
          purchaseDate: new Date("2023-02-10"),
          notes: "Slim fit 511"
        },
        {
          name: "Brown Leather Boots",
          categoryId: categoryMap.get("Shoes") || categories[0].id,
          color: "Brown",
          brand: "Clarks",
          cost: "120.00",
          purchaseDate: new Date("2022-11-05"),
          notes: "Desert boots, genuine leather"
        },
        {
          name: "Gray Blazer",
          categoryId: categoryMap.get("Outerwear") || categories[0].id,
          color: "Gray",
          brand: "H&M",
          cost: "120.00",
          purchaseDate: new Date("2023-05-20"),
          notes: "Formal wear"
        },
        {
          name: "Striped Sweater",
          categoryId: categoryMap.get("Tops") || categories[0].id,
          color: "Navy/White",
          brand: "Gap",
          cost: "45.00",
          purchaseDate: new Date("2023-04-15"),
          notes: "Winter casual wear"
        },
        {
          name: "White Sneakers",
          categoryId: categoryMap.get("Shoes") || categories[0].id,
          color: "White",
          brand: "Adidas",
          cost: "80.00",
          purchaseDate: new Date("2023-03-10"),
          notes: "Casual everyday sneakers"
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
        const blueShirtId = insertedItems[0]?.id;
        const blackJeansId = insertedItems[1]?.id;
        const brownBootsId = insertedItems[2]?.id;
        const grayBlazerId = insertedItems[3]?.id;
        const stripedSweaterId = insertedItems[4]?.id;
        const whiteSneakersId = insertedItems[5]?.id;
        
        const wearsData = [];
        
        // Blue Oxford Shirt - worn 12 times
        for (let i = 0; i < 12; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() - (i * 7)); // Every week
          wearsData.push({
            itemId: blueShirtId,
            date,
            notes: i === 0 ? "Wore to work" : undefined
          });
        }
        
        // Black Jeans - worn 18 times
        for (let i = 0; i < 18; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() - (i * 5)); // Every 5 days
          wearsData.push({
            itemId: blackJeansId,
            date,
            notes: i === 0 ? "Casual Friday" : undefined
          });
        }
        
        // Brown Leather Boots - worn 8 times
        for (let i = 0; i < 8; i++) {
          const date = new Date(today);
          date.setDate(today.getDate() - (i * 10)); // Every 10 days
          wearsData.push({
            itemId: brownBootsId,
            date,
            notes: i === 0 ? "Dinner outing" : undefined
          });
        }
        
        // Gray Blazer - worn 1 time
        wearsData.push({
          itemId: grayBlazerId,
          date: threeMonthsAgo,
          notes: "Job interview"
        });
        
        // Striped Sweater - worn 2 times
        wearsData.push({
          itemId: stripedSweaterId,
          date: oneMonthAgo,
          notes: "Weekend trip"
        });
        wearsData.push({
          itemId: stripedSweaterId,
          date: twoMonthsAgo,
          notes: "Coffee with friends"
        });
        
        // White Sneakers - worn 3 times
        wearsData.push({
          itemId: whiteSneakersId,
          date: twoMonthsAgo,
          notes: "Shopping trip"
        });
        const parkWalkDate = new Date(oneMonthAgo);
        parkWalkDate.setDate(parkWalkDate.getDate() - 5);
        wearsData.push({
          itemId: whiteSneakersId,
          date: parkWalkDate,
          notes: "Park walk"
        });
        const casualDayDate = new Date(oneMonthAgo);
        casualDayDate.setDate(casualDayDate.getDate() - 10);
        wearsData.push({
          itemId: whiteSneakersId,
          date: casualDayDate,
          notes: "Casual day"
        });
        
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
