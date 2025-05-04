import OpenAI from 'openai';
import { Item, Category } from '@shared/schema';

// Create OpenAI instance with API key from environment variables
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// The newest OpenAI model is "gpt-4o" which was released May 13, 2024. Do not change this unless explicitly requested by the user
const MODEL = "gpt-4o";

export interface SustainableAlternative {
  name: string;
  brand: string;
  price: string;
  description: string;
  sustainabilityRating: number; // 1-10
  sustainabilityFeatures: string[];
  materialInfo: string;
  imageUrl?: string;
  purchaseUrl?: string;
}

/**
 * Analyzes an item and suggests sustainable alternatives
 */
export async function getSustainableAlternatives(
  item: Item,
  category: Category,
  userPreferences?: {
    priceRange?: string;
    preferredMaterials?: string[];
    preferredBrands?: string[];
    style?: string;
  }
): Promise<SustainableAlternative[]> {
  try {
    // Build a prompt based on the item and user preferences
    const prompt = buildSustainableAlternativesPrompt(item, category, userPreferences);

    // Make the API call
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are a sustainable fashion expert. Your task is to suggest environmentally friendly and ethical alternatives for clothing items. Provide detailed, accurate, and helpful information.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    });

    // Parse the response
    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    const parsedContent = JSON.parse(content);
    return parsedContent.alternatives || [];
  } catch (error: any) {
    console.error('Error getting sustainable alternatives:', error);
    throw new Error(`Failed to get sustainable alternatives: ${error.message}`);
  }
}

/**
 * Build a detailed prompt for the OpenAI API based on the item and user preferences
 */
function buildSustainableAlternativesPrompt(
  item: Item,
  category: Category,
  userPreferences?: {
    priceRange?: string;
    preferredMaterials?: string[];
    preferredBrands?: string[];
    style?: string;
  }
): string {
  // Extract item details
  const itemDetails = [];
  itemDetails.push(`Item Name: ${item.name}`);
  itemDetails.push(`Category: ${category.name}`);
  if (item.materialType) itemDetails.push(`Material: ${item.materialType}`);
  if (item.brand) itemDetails.push(`Brand: ${item.brand}`);
  if (item.color) itemDetails.push(`Color: ${item.color}`);
  if (item.cost) itemDetails.push(`Cost: ${item.cost}`);
  if (item.notes) itemDetails.push(`Notes: ${item.notes}`);
  if (item.acquisitionType) itemDetails.push(`Acquisition Type: ${item.acquisitionType}`);

  // Build user preferences section
  const preferencesDetails = [];
  if (userPreferences) {
    if (userPreferences.priceRange) {
      preferencesDetails.push(`Price Range: ${userPreferences.priceRange}`);
    }
    if (userPreferences.preferredMaterials && userPreferences.preferredMaterials.length > 0) {
      preferencesDetails.push(`Preferred Materials: ${userPreferences.preferredMaterials.join(', ')}`);
    }
    if (userPreferences.preferredBrands && userPreferences.preferredBrands.length > 0) {
      preferencesDetails.push(`Preferred Brands: ${userPreferences.preferredBrands.join(', ')}`);
    }
    if (userPreferences.style) {
      preferencesDetails.push(`Style Preference: ${userPreferences.style}`);
    }
  }

  // Construct the full prompt
  let prompt = `Please suggest 3 sustainable alternatives for the following clothing item:\n\n`;
  prompt += itemDetails.join('\n');
  
  if (preferencesDetails.length > 0) {
    prompt += `\n\nUser Preferences:\n${preferencesDetails.join('\n')}`;
  }
  
  prompt += `\n\nPlease respond with a JSON object containing an array of 'alternatives' with the following properties for each alternative:\n`;
  prompt += `- name: Name of the item\n`;
  prompt += `- brand: Brand name\n`;
  prompt += `- price: Approximate price range\n`;
  prompt += `- description: Brief description\n`;
  prompt += `- sustainabilityRating: A rating from 1-10\n`;
  prompt += `- sustainabilityFeatures: Array of key sustainability features\n`;
  prompt += `- materialInfo: Information about the sustainable materials used\n`;
  prompt += `- imageUrl: (Optional) URL to an image\n`;
  prompt += `- purchaseUrl: (Optional) URL where it can be purchased\n\n`;
  prompt += `Focus on genuine sustainability, not greenwashing. Prioritize items that are truly eco-friendly, ethically made, and durable.`;

  return prompt;
}

/**
 * Get an AI analysis of the wardrobe's sustainability and suggestions for improvement
 */
export async function getSustainabilityAnalysis(
  items: Array<Item & { category: Category }>,
  wears: { [itemId: number]: number }
): Promise<{
  overallScore: number;
  strengths: string[];
  improvementAreas: string[];
  recommendations: string[];
}> {
  try {
    // Build a prompt based on the wardrobe items and wear data
    const prompt = buildSustainabilityAnalysisPrompt(items, wears);

    // Make the API call
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are a sustainable fashion expert. Your task is to provide an analysis of a wardrobe\'s sustainability and offer constructive recommendations for improvement.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    });

    // Parse the response
    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    const parsedContent = JSON.parse(content);
    return {
      overallScore: parsedContent.overallScore || 5,
      strengths: parsedContent.strengths || [],
      improvementAreas: parsedContent.improvementAreas || [],
      recommendations: parsedContent.recommendations || []
    };
  } catch (error: any) {
    console.error('Error getting sustainability analysis:', error);
    throw new Error(`Failed to get sustainability analysis: ${error.message}`);
  }
}

/**
 * Build a prompt for wardrobe sustainability analysis
 */
function buildSustainabilityAnalysisPrompt(
  items: Array<Item & { category: Category }>,
  wears: { [itemId: number]: number }
): string {
  // Create a summary of the wardrobe
  const materialCounts: { [key: string]: number } = {};
  const acquisitionCounts: { [key: string]: number } = {};
  const categoryCounts: { [key: string]: number } = {};
  
  // Count occurrences of materials, acquisition types, and categories
  items.forEach(item => {
    if (item.materialType) {
      materialCounts[item.materialType] = (materialCounts[item.materialType] || 0) + 1;
    }
    if (item.acquisitionType) {
      acquisitionCounts[item.acquisitionType] = (acquisitionCounts[item.acquisitionType] || 0) + 1;
    }
    if (item.category && item.category.name) {
      categoryCounts[item.category.name] = (categoryCounts[item.category.name] || 0) + 1;
    }
  });
  
  // Calculate average wears
  const totalWears = Object.values(wears).reduce((sum, count) => sum + count, 0);
  const averageWears = items.length > 0 ? totalWears / items.length : 0;
  
  // Build the prompt
  let prompt = `Please analyze the sustainability of the following wardrobe and provide recommendations:\n\n`;
  
  // Add wardrobe summary
  prompt += `Wardrobe Summary:\n`;
  prompt += `- Total Items: ${items.length}\n`;
  prompt += `- Average Wears Per Item: ${averageWears.toFixed(1)}\n\n`;
  
  // Add material breakdown
  prompt += `Material Breakdown:\n`;
  Object.entries(materialCounts).forEach(([material, count]) => {
    const percentage = (count / items.length) * 100;
    prompt += `- ${material}: ${count} items (${percentage.toFixed(1)}%)\n`;
  });
  prompt += `\n`;
  
  // Add acquisition types breakdown
  prompt += `Acquisition Types:\n`;
  Object.entries(acquisitionCounts).forEach(([type, count]) => {
    const percentage = (count / items.length) * 100;
    prompt += `- ${type}: ${count} items (${percentage.toFixed(1)}%)\n`;
  });
  prompt += `\n`;
  
  // Add detailed instructions for the response
  prompt += `Please provide a JSON response with the following structure:\n`;
  prompt += `- overallScore: A sustainability score from 1-10 for the entire wardrobe\n`;
  prompt += `- strengths: An array of sustainability strengths in this wardrobe\n`;
  prompt += `- improvementAreas: An array of areas that could be improved\n`;
  prompt += `- recommendations: An array of specific, actionable recommendations to make the wardrobe more sustainable\n\n`;
  prompt += `Please focus on material sustainability, acquisition practices, usage patterns, and care practices in your analysis.`;
  
  return prompt;
}
