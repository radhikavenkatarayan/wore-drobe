import React, { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, getCurrencySettings } from "@/lib/utils";
import { Item, Category, Wear } from "@shared/schema";

interface WardrobeWrappedProps {
  year?: number;
  onClose: () => void;
}

interface WrappedStats {
  totalItems: number;
  totalWears: number;
  favoriteItem: { item: Item & { category: Category }, wearCount: number } | null;
  topCategory: { category: Category, wearCount: number } | null;
  costPerWear: number;
  totalValue: number;
  sustainabilityScore: number;
  monthlyTrend: string;
  bestPurchase: { item: Item & { category: Category }, costPerWear: number } | null;
  leastWornItems: Array<{ item: Item & { category: Category }, lastWorn: string | null }>;
  wearsByMonth: Array<{ month: string, count: number }>;
  topColors: Array<{ color: string, count: number }>;
  topBrands: Array<{ brand: string, count: number }>;
}

export default function WardrobeWrapped({ year = new Date().getFullYear(), onClose }: WardrobeWrappedProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [currencySymbol, setCurrencySymbol] = useState('$');

  useEffect(() => {
    getCurrencySettings().then(settings => {
      setCurrencySymbol(settings.symbol);
    });
  }, []);

  // Fetch all necessary data
  const { data: items } = useQuery<Item[]>({ queryKey: ['/api/items'] });
  const { data: categories } = useQuery<Category[]>({ queryKey: ['/api/categories'] });
  const { data: wears } = useQuery<Wear[]>({ queryKey: ['/api/wears'] });

  // Calculate wrapped stats
  const wrappedStats: WrappedStats | null = useMemo(() => {
    if (!items || !categories || !wears) return null;

    // Filter wears for the specified year
    const yearWears = wears.filter(wear => 
      new Date(wear.date).getFullYear() === year
    );

    // Calculate wear counts per item
    const wearCounts = yearWears.reduce((acc, wear) => {
      acc[wear.itemId] = (acc[wear.itemId] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    // Find favorite item (most worn)
    const favoriteItem = items.reduce((favorite, item) => {
      const wearCount = wearCounts[item.id] || 0;
      const category = categories.find(c => c.id === item.categoryId);
      if (!category) return favorite;

      if (!favorite || wearCount > favorite.wearCount) {
        return { item: { ...item, category }, wearCount };
      }
      return favorite;
    }, null as { item: Item & { category: Category }, wearCount: number } | null);

    // Calculate category wear counts
    const categoryWears = items.reduce((acc, item) => {
      const category = categories.find(c => c.id === item.categoryId);
      if (category) {
        const wearCount = wearCounts[item.id] || 0;
        acc[category.id] = (acc[category.id] || 0) + wearCount;
      }
      return acc;
    }, {} as Record<number, number>);

    // Find top category
    const topCategory = Object.entries(categoryWears).reduce((top, [categoryId, count]) => {
      const category = categories.find(c => c.id === parseInt(categoryId));
      if (!category) return top;
      
      if (!top || count > top.wearCount) {
        return { category, wearCount: count };
      }
      return top;
    }, null as { category: Category, wearCount: number } | null);

    // Calculate best purchase (lowest cost per wear)
    const bestPurchase = items
      .filter(item => item.cost && wearCounts[item.id] > 0)
      .map(item => {
        const category = categories.find(c => c.id === item.categoryId);
        if (!category) return null;
        return {
          item: { ...item, category },
          costPerWear: parseFloat(item.cost!.toString()) / wearCounts[item.id]
        };
      })
      .filter(Boolean)
      .sort((a, b) => a!.costPerWear - b!.costPerWear)[0] || null;

    // Find least worn items
    const leastWornItems = items
      .filter(item => (wearCounts[item.id] || 0) <= 1)
      .map(item => {
        const category = categories.find(c => c.id === item.categoryId);
        if (!category) return null;
        
        const itemWears = yearWears.filter(w => w.itemId === item.id);
        const lastWorn = itemWears.length > 0 
          ? itemWears.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0].date
          : null;
        
        return { item: { ...item, category }, lastWorn };
      })
      .filter(Boolean)
      .slice(0, 3) as Array<{ item: Item & { category: Category }, lastWorn: string | null }>;

    // Calculate monthly trends
    const wearsByMonth = Array.from({ length: 12 }, (_, i) => {
      const month = new Date(year, i).toLocaleDateString('en-US', { month: 'short' });
      const count = yearWears.filter(wear => 
        new Date(wear.date).getMonth() === i
      ).length;
      return { month, count };
    });

    // Top colors and brands
    const colorCounts = items.reduce((acc, item) => {
      if (item.color && wearCounts[item.id] > 0) {
        acc[item.color] = (acc[item.color] || 0) + wearCounts[item.id];
      }
      return acc;
    }, {} as Record<string, number>);

    const brandCounts = items.reduce((acc, item) => {
      if (item.brand && wearCounts[item.id] > 0) {
        acc[item.brand] = (acc[item.brand] || 0) + wearCounts[item.id];
      }
      return acc;
    }, {} as Record<string, number>);

    const topColors = Object.entries(colorCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([color, count]) => ({ color, count }));

    const topBrands = Object.entries(brandCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([brand, count]) => ({ brand, count }));

    // Calculate total values
    const totalItems = items.length;
    const totalWears = yearWears.length;
    const totalValue = items.reduce((sum, item) => 
      sum + (item.cost ? parseFloat(item.cost.toString()) : 0), 0
    );
    const costPerWear = totalWears > 0 ? totalValue / totalWears : 0;
    
    // Simple sustainability score (more wears = better)
    const avgWearsPerItem = totalWears / Math.max(totalItems, 1);
    const sustainabilityScore = Math.min(Math.round(avgWearsPerItem * 10), 100);

    // Monthly trend analysis
    const totalWearsLastHalf = wearsByMonth.slice(6).reduce((sum, m) => sum + m.count, 0);
    const totalWearsFirstHalf = wearsByMonth.slice(0, 6).reduce((sum, m) => sum + m.count, 0);
    const monthlyTrend = totalWearsLastHalf > totalWearsFirstHalf ? 'increasing' : 'stable';

    return {
      totalItems,
      totalWears,
      favoriteItem,
      topCategory,
      costPerWear,
      totalValue,
      sustainabilityScore,
      monthlyTrend,
      bestPurchase,
      leastWornItems,
      wearsByMonth,
      topColors,
      topBrands
    };
  }, [items, categories, wears, year]);

  const slides = [
    // Welcome slide
    {
      title: `Your ${year} Wardrobe Wrapped`,
      content: (
        <div className="text-center space-y-6">
          <div className="text-6xl">👗</div>
          <p className="text-lg text-muted-foreground">
            Ready to dive into your fashion journey this year?
          </p>
          <p className="text-sm text-muted-foreground">
            Let's explore how you wore your wardrobe in {year}
          </p>
        </div>
      )
    },
    // Total stats
    {
      title: "Your Year in Numbers",
      content: (
        <div className="text-center space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-4xl font-bold text-blue-600">{wrappedStats?.totalItems || 0}</div>
              <div className="text-sm text-muted-foreground">Items in Wardrobe</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-blue-600">{wrappedStats?.totalWears || 0}</div>
              <div className="text-sm text-muted-foreground">Total Wears</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-blue-600">{formatCurrency(wrappedStats?.totalValue || 0, currencySymbol)}</div>
              <div className="text-sm text-muted-foreground">Wardrobe Value</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-blue-600">{formatCurrency(wrappedStats?.costPerWear || 0, currencySymbol)}</div>
              <div className="text-sm text-muted-foreground">Cost per Wear</div>
            </div>
          </div>
        </div>
      )
    },
    // Favorite item
    {
      title: "Your Most Loved Item",
      content: wrappedStats?.favoriteItem ? (
        <div className="text-center space-y-4">
          <div className="text-5xl">⭐</div>
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">{wrappedStats.favoriteItem.item.name}</h3>
            <Badge className="bg-blue-100 text-blue-800">{wrappedStats.favoriteItem.item.category.name}</Badge>
            <p className="text-2xl font-bold text-blue-600">
              Worn {wrappedStats.favoriteItem.wearCount} times
            </p>
            <p className="text-sm text-muted-foreground">
              That's your go-to piece this year!
            </p>
          </div>
        </div>
      ) : (
        <div className="text-center space-y-4">
          <div className="text-5xl">🤔</div>
          <p className="text-lg">No clear favorite this year - you spread the love evenly!</p>
        </div>
      )
    },
    // Top category
    {
      title: "Your Style Category",
      content: wrappedStats?.topCategory ? (
        <div className="text-center space-y-4">
          <div className="text-5xl">👔</div>
          <div className="space-y-2">
            <h3 className="text-2xl font-semibold">{wrappedStats.topCategory.category.name}</h3>
            <p className="text-xl text-blue-600">
              {wrappedStats.topCategory.wearCount} wears
            </p>
            <p className="text-sm text-muted-foreground">
              This was your most-worn category in {year}
            </p>
          </div>
        </div>
      ) : (
        <div className="text-center space-y-4">
          <div className="text-5xl">🌈</div>
          <p className="text-lg">You're a well-rounded dresser!</p>
        </div>
      )
    },
    // Best purchase
    {
      title: "Best Value Purchase",
      content: wrappedStats?.bestPurchase ? (
        <div className="text-center space-y-4">
          <div className="text-5xl">💎</div>
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">{wrappedStats.bestPurchase.item.name}</h3>
            <Badge className="bg-green-100 text-green-800">{wrappedStats.bestPurchase.item.category.name}</Badge>
            <p className="text-2xl font-bold text-green-600">
              {formatCurrency(wrappedStats.bestPurchase.costPerWear, currencySymbol)} per wear
            </p>
            <p className="text-sm text-muted-foreground">
              Your most cost-effective purchase this year!
            </p>
          </div>
        </div>
      ) : (
        <div className="text-center space-y-4">
          <div className="text-5xl">📊</div>
          <p className="text-lg">Add purchase costs to see your best value items!</p>
        </div>
      )
    },
    // Sustainability score
    {
      title: "Sustainability Score",
      content: (
        <div className="text-center space-y-6">
          <div className="text-5xl">🌱</div>
          <div className="space-y-2">
            <div className="text-6xl font-bold text-green-600">{wrappedStats?.sustainabilityScore || 0}%</div>
            <p className="text-lg">Sustainability Score</p>
            <p className="text-sm text-muted-foreground">
              {(wrappedStats?.sustainabilityScore || 0) > 70 
                ? "Excellent! You're making great use of your wardrobe."
                : (wrappedStats?.sustainabilityScore || 0) > 40
                ? "Good progress! Try wearing items more frequently."
                : "Room for improvement! Focus on wearing what you own."
              }
            </p>
          </div>
        </div>
      )
    },
    // Color palette
    {
      title: "Your Color Palette",
      content: (
        <div className="text-center space-y-6">
          <div className="text-5xl">🎨</div>
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Most Worn Colors</h3>
            <div className="space-y-2">
              {wrappedStats?.topColors.slice(0, 3).map((color, index) => (
                <div key={color.color} className="flex justify-between items-center">
                  <span className="capitalize">{color.color}</span>
                  <Badge variant="outline">{color.count} wears</Badge>
                </div>
              )) || <p className="text-muted-foreground">Add colors to your items to see your palette!</p>}
            </div>
          </div>
        </div>
      )
    },
    // Final slide
    {
      title: `That's Your ${year} Wardrobe Wrapped!`,
      content: (
        <div className="text-center space-y-6">
          <div className="text-6xl">🎉</div>
          <div className="space-y-4">
            <p className="text-lg">
              Thanks for being mindful about your wardrobe choices
            </p>
            <p className="text-sm text-muted-foreground">
              Keep tracking your wears to make even better decisions in {year + 1}!
            </p>
            <div className="flex justify-center gap-2 pt-4">
              <Button 
                onClick={onClose}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Close Report
              </Button>
            </div>
          </div>
        </div>
      )
    }
  ];

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  if (!wrappedStats) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p>Generating your wardrobe wrapped...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center z-50">
      <Card className="w-full max-w-md mx-4 min-h-[500px]">
        <CardContent className="p-8 flex flex-col justify-between h-full min-h-[500px]">
          {/* Progress bar */}
          <div className="w-full bg-gray-200 rounded-full h-1 mb-6">
            <div 
              className="bg-blue-600 h-1 rounded-full transition-all duration-300"
              style={{ width: `${((currentSlide + 1) / slides.length) * 100}%` }}
            />
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col justify-center">
            <h2 className="text-2xl font-bold text-center mb-6">
              {slides[currentSlide].title}
            </h2>
            {slides[currentSlide].content}
          </div>

          {/* Navigation */}
          <div className="flex justify-between items-center mt-6">
            <Button 
              variant="outline" 
              onClick={prevSlide}
              disabled={currentSlide === 0}
              className="w-20"
            >
              Back
            </Button>
            
            <div className="flex space-x-1">
              {slides.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full ${
                    index === currentSlide ? 'bg-blue-600' : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>

            <Button 
              onClick={nextSlide}
              disabled={currentSlide === slides.length - 1}
              className="w-20 bg-blue-600 hover:bg-blue-700"
            >
              {currentSlide === slides.length - 1 ? 'Done' : 'Next'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}