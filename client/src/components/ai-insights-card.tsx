import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMemo } from "react";
import { LeastWornItem, NotWornItem, MostWornItem, CategoryStats } from "@/lib/types";
import { formatDate, formatDateRelative } from "@/lib/utils";

interface AIInsightsCardProps {
  notWornItems?: NotWornItem[];
  mostWornItem?: MostWornItem | null;
  categoryStats?: CategoryStats[];
  isLoading?: boolean;
}

export default function AIInsightsCard({ 
  notWornItems = [], 
  mostWornItem = null, 
  categoryStats = [],
  isLoading = false 
}: AIInsightsCardProps) {
  
  // Generate insights based on data
  const insights = useMemo(() => {
    const results = [];
    
    // Most worn item insight
    if (mostWornItem) {
      results.push({
        emoji: "⭐",
        text: `Your most worn item this month: ${mostWornItem.item.name} (${mostWornItem.wearCount} wears)`
      });
    }
    
    // Unworn categories insight
    if (categoryStats.length > 0) {
      const unwornCategories = categoryStats
        .filter(cat => cat.wearCount === 0 && cat.itemCount > 0)
        .map(cat => cat.categoryName);
      
      if (unwornCategories.length > 0) {
        const categoriesText = unwornCategories.length === 1 
          ? unwornCategories[0]
          : `${unwornCategories.slice(0, -1).join(', ')} and ${unwornCategories[unwornCategories.length - 1]}`;
          
        results.push({
          emoji: "👀",
          text: `You haven't worn anything from ${categoriesText} ${unwornCategories.length === 1 ? 'category' : 'categories'} recently.`
        });
      }
    }
    
    // Not worn items insight
    if (notWornItems.length > 0) {
      const oldestItem = notWornItems.reduce((oldest, current) => {
        if (!oldest.daysSinceLastWorn || (current.daysSinceLastWorn && current.daysSinceLastWorn > oldest.daysSinceLastWorn)) {
          return current;
        }
        return oldest;
      }, notWornItems[0]);
      
      if (oldestItem) {
        results.push({
          emoji: "🕰️",
          text: `${oldestItem.item.name} hasn't been worn in ${oldestItem.daysSinceLastWorn} days. Time for a comeback?`
        });
      }
    }
    
    // Calculate wardrobe usage percentage
    if (categoryStats.length > 0) {
      const totalItems = categoryStats.reduce((sum, cat) => sum + cat.itemCount, 0);
      const totalWornItems = categoryStats.reduce((sum, cat) => {
        // Assuming items with wears > 0 are worn
        // This is an approximation since we don't have exact data on which items were worn
        return sum + Math.min(cat.wearCount, cat.itemCount);
      }, 0);
      
      const usagePercentage = Math.round((totalWornItems / totalItems) * 100);
      
      if (!isNaN(usagePercentage)) {
        results.push({
          emoji: "📊",
          text: `You've worn approximately ${usagePercentage}% of your wardrobe recently.`
        });
      }
    }
    
    // If we don't have enough insights, add a default one
    if (results.length < 2) {
      results.push({
        emoji: "💡",
        text: "Logging your wears regularly will help generate more personalized insights!"
      });
    }
    
    return results;
  }, [notWornItems, mostWornItem, categoryStats]);
  
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-xl flex items-center">
          <span className="mr-2">🧠</span> 
          <span>Smart Insights</span>
        </CardTitle>
        <CardDescription>
          Personalized observations based on your wardrobe data
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            <div className="h-5 w-3/4 bg-gray-200 animate-pulse rounded"></div>
            <div className="h-5 w-full bg-gray-200 animate-pulse rounded"></div>
            <div className="h-5 w-2/3 bg-gray-200 animate-pulse rounded"></div>
          </div>
        ) : (
          <ul className="space-y-3">
            {insights.map((insight, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-xl">{insight.emoji}</span>
                <span>{insight.text}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
