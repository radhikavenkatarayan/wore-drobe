import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardStats, MostWornItem, LeastWornItem } from '@/lib/types';
import { formatCurrency, formatDateRelative } from '@/lib/utils';
import { Settings } from '@shared/schema';
import { useLocation } from 'wouter';

interface AIRecommendationsProps {
  itemsData?: LeastWornItem[];
  mostWornItems?: MostWornItem[];
  dashboardStats?: DashboardStats;
  isLoading?: boolean;
}

export default function AIRecommendations({ 
  itemsData = [], 
  mostWornItems = [],
  dashboardStats,
  isLoading = false 
}: AIRecommendationsProps) {
  const [, setLocation] = useLocation();
  const [showMoreRecommendations, setShowMoreRecommendations] = useState(false);

  // Get currency settings for proper display
  const { data: settings } = useQuery<Settings>({
    queryKey: ['/api/settings']
  });
  
  const currencySymbol = settings?.currencySymbol || '$';

  // Generate outfit recommendations based on your wardrobe data
  const getOutfitRecommendations = () => {
    const recommendations = [];
    
    // Find items with high cost per wear (means they're expensive but not worn much)
    const highCostPerWearItems = [...itemsData]
      .filter(item => item.wearCount > 0)
      .sort((a, b) => b.costPerWear - a.costPerWear)
      .slice(0, 3);
    
    // Add recommendations for items with high cost per wear
    highCostPerWearItems.forEach(item => {
      recommendations.push({
        type: 'cost-per-wear',
        icon: '💰',
        title: `Wear "${item.item.name}" more often!`,
        description: `Current cost per wear: ${formatCurrency(item.costPerWear, currencySymbol)}. Wearing it 3 more times would reduce this to ${formatCurrency(item.item.cost ? parseFloat(item.item.cost as string) / (item.wearCount + 3) : 0, currencySymbol)}.`,
        itemId: item.item.id,
        category: item.category
      });
    });
    
    // Add recommendations for items not worn recently
    const notWornItems = dashboardStats?.notWornItems || [];
    if (notWornItems.length > 0) {
      const randomItem = notWornItems[Math.floor(Math.random() * notWornItems.length)];
      recommendations.push({
        type: 'not-worn',
        icon: '🕰️',
        title: `Rediscover "${randomItem.item.name}"`,
        description: `You haven't worn this ${randomItem.category.name.toLowerCase()} item in ${randomItem.daysSinceLastWorn} days. Try incorporating it into your outfits this week!`,
        itemId: randomItem.item.id,
        category: randomItem.category
      });
    }
    
    // Add recommendations for mixing and matching
    if (mostWornItems.length > 0 && itemsData.length > 0) {
      const mostWorn = mostWornItems[0];
      const leastWorn = itemsData.find(item => 
        item.category.id !== mostWorn.category.id && item.wearCount < mostWorn.wearCount
      );
      
      if (mostWorn && leastWorn) {
        recommendations.push({
          type: 'mix-match',
          icon: '✨',
          title: 'Mix & Match Suggestion',
          description: `Try pairing your frequently worn "${mostWorn.item.name}" with your less worn "${leastWorn.item.name}" for a fresh look!`,
          itemId: leastWorn.item.id,
          category: leastWorn.category
        });
      }
    }
    
    // Add a general recommendation about sustainable fashion if we don't have enough
    if (recommendations.length < 2) {
      recommendations.push({
        type: 'general',
        icon: '🌱',
        title: 'Build a Sustainable Wardrobe',
        description: 'Aim to wear each item at least 30 times - this simple rule can help make your fashion choices more eco-friendly!',
        itemId: null,
        category: null
      });
    }
    
    return recommendations;
  };

  const recommendations = getOutfitRecommendations();
  const displayedRecommendations = showMoreRecommendations ? recommendations : recommendations.slice(0, 2);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <span className="mr-2">✨</span> Smart Recommendations
          </CardTitle>
          <CardDescription>Loading personalized recommendations...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-24 bg-gray-100 rounded-md animate-pulse"></div>
            <div className="h-24 bg-gray-100 rounded-md animate-pulse"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center text-xl">
          <span className="mr-2">🧠</span> Smart Recommendations
        </CardTitle>
        <CardDescription>AI-powered suggestions for your wardrobe</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {displayedRecommendations.map((recommendation, index) => (
            <Card key={index} className="overflow-hidden border-blue-100">
              <CardContent className="p-4">
                <div className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-lg">
                    {recommendation.icon}
                  </div>
                  <div>
                    <h4 className="font-medium text-md">{recommendation.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{recommendation.description}</p>
                    
                    {recommendation.itemId && (
                      <div className="mt-3 flex gap-2">
                        <Button 
                          size="sm" 
                          variant="secondary"
                          className="h-8"
                          onClick={() => setLocation(`/items/${recommendation.itemId}`)}
                        >
                          View Item
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="h-8"
                          onClick={() => setLocation(`/wears?itemId=${recommendation.itemId}`)}
                        >
                          Log Wear
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {recommendations.length > 2 && (
            <div className="pt-2 text-center">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowMoreRecommendations(!showMoreRecommendations)}
              >
                {showMoreRecommendations ? 'Show Less' : 'Show More Recommendations'}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
