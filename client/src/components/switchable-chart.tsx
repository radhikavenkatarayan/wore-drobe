import { useState, useEffect } from 'react';
import ChartCard from "@/components/chart-card";
import { WearSummary, CategoryStats, LeastWornItem, MostWornItem } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

type ChartViewOption = "monthly-trends" | "category-breakdown" | "cost-per-wear" | "most-worn" | "category-wear-ratio";

interface SwitchableChartProps {
  monthlyTrends?: WearSummary[];
  categoryStats?: CategoryStats[];
  leastWorn?: LeastWornItem[];
  mostWorn?: MostWornItem[];
  currencySymbol?: string;
  isLoading: boolean;
}

export default function SwitchableChart({
  monthlyTrends = [],
  categoryStats = [],
  leastWorn = [],
  mostWorn = [],
  currencySymbol = '$',
  isLoading
}: SwitchableChartProps) {
  const [selectedView, setSelectedView] = useState<ChartViewOption>("cost-per-wear");
  const [showAllCategories, setShowAllCategories] = useState(false);
  
  // Process categoryStats data - either show top 5 or all categories
  const processedCategoryStats = () => {
    if (!categoryStats || categoryStats.length === 0) return [];
    
    // Sort by item count (highest first)
    const sorted = [...categoryStats].sort((a, b) => b.itemCount - a.itemCount);
    
    // Return top 5 or all depending on selection
    return showAllCategories ? sorted : sorted.slice(0, 5);
  };
  
  // Generate cost per wear chart data
  const getCostPerWearChartData = () => {
    if (!leastWorn || leastWorn.length === 0) {
      return {
        labels: [],
        datasets: [{
          label: 'Cost per Wear',
          data: [],
          backgroundColor: 'rgba(234, 88, 12, 0.7)',
          borderColor: 'rgba(234, 88, 12, 1)',
          borderWidth: 1
        }]
      };
    }
    
    // Sort items by cost per wear (lowest to highest for 'best' and highest to lowest for 'worst')
    const sortedItems = [...leastWorn];
    
    // Split into best and worst
    const bestItems = sortedItems
      .filter(item => item.wearCount > 0) // Only include items with wears
      .sort((a, b) => a.costPerWear - b.costPerWear)
      .slice(0, 5); // Best 5 items
      
    const worstItems = sortedItems
      .filter(item => item.wearCount > 0) // Only include items with wears
      .sort((a, b) => b.costPerWear - a.costPerWear)
      .slice(0, 5); // Worst 5 items
      
    // Create a combined dataset with all items
    const allItems = [...bestItems, ...worstItems];
    const labels = allItems.map(item => item.item.name);
    
    // Separate datasets for best and worst items
    return {
      labels: labels,
      datasets: [
        {
          label: 'Best Cost Per Wear',
          data: labels.map(label => {
            const bestItem = bestItems.find(item => item.item.name === label);
            return bestItem ? bestItem.costPerWear : 0;
          }),
          backgroundColor: 'rgba(34, 197, 94, 0.7)', // Green for best
          borderColor: 'rgba(34, 197, 94, 1)',
          borderWidth: 1
        },
        {
          label: 'Worst Cost Per Wear',
          data: labels.map(label => {
            const worstItem = worstItems.find(item => item.item.name === label);
            return worstItem ? worstItem.costPerWear : 0;
          }),
          backgroundColor: 'rgba(239, 68, 68, 0.7)', // Red for worst
          borderColor: 'rgba(239, 68, 68, 1)',
          borderWidth: 1
        }
      ]
    };
  };
  
  // Generate category wear ratio data
  const getCategoryWearRatioData = () => {
    if (!categoryStats || categoryStats.length === 0) {
      return {
        labels: [],
        datasets: [{
          label: 'Wear Ratio',
          data: [],
          backgroundColor: 'rgba(147, 51, 234, 0.7)',
          borderColor: 'rgba(147, 51, 234, 1)',
          borderWidth: 1
        }]
      };
    }
    
    // Get the categories based on filter setting
    const filteredCategories = showAllCategories ? categoryStats : [...categoryStats]
      .sort((a, b) => {
        // Calculate ratios
        const ratioA = a.itemCount > 0 ? a.wearCount / a.itemCount : 0;
        const ratioB = b.itemCount > 0 ? b.wearCount / b.itemCount : 0;
        return ratioB - ratioA; // Sort by ratio (highest first)
      })
      .slice(0, 5); // Take top 5
    
    const ratioData = filteredCategories.map(cat => {
      // Calculate wear-to-item ratio
      const ratio = cat.itemCount > 0 ? cat.wearCount / cat.itemCount : 0;
      return {
        category: cat.categoryName,
        ratio: parseFloat(ratio.toFixed(2)) // Round to 2 decimal places
      };
    });
    
    return {
      labels: ratioData.map(item => item.category),
      datasets: [{
        label: 'Wears per Item',
        data: ratioData.map(item => item.ratio),
        backgroundColor: 'rgba(147, 51, 234, 0.7)',
        borderColor: 'rgba(147, 51, 234, 1)',
        borderWidth: 1
      }]
    };
  };
  
  // Render chart based on selected view
  const renderSelectedChart = () => {
    switch (selectedView) {
      case "monthly-trends":
        return (
          <ChartCard 
            title="Monthly Wear Trends" 
            type="line"
            data={{
              labels: monthlyTrends?.map(trend => trend.date) || [],
              datasets: [{
                label: 'Wears per Month',
                data: monthlyTrends?.map(trend => trend.count) || [],
                fill: false,
                borderColor: 'rgba(59, 130, 246, 1)',
                tension: 0.1,
                backgroundColor: 'rgba(59, 130, 246, 0.5)'
              }]
            }}
            options={{
              scales: {
                y: {
                  beginAtZero: true,
                  title: {
                    display: true,
                    text: 'Number of Wears'
                  }
                }
              }
            }}
            isLoading={isLoading}
          />
        );
        
      case "category-breakdown":
        const processedCats = processedCategoryStats();
        return (
          <ChartCard 
            title={`Items & Wears by Category ${!showAllCategories ? '(Top 5)' : ''}`} 
            type="bar"
            data={{
              labels: processedCats.map(cat => cat.categoryName) || [],
              datasets: [
                {
                  label: 'Number of Items',
                  data: processedCats.map(cat => cat.itemCount) || [],
                  backgroundColor: 'rgba(59, 130, 246, 0.7)',
                  borderColor: 'rgba(59, 130, 246, 1)',
                  borderWidth: 1
                },
                {
                  label: 'Number of Wears',
                  data: processedCats.map(cat => cat.wearCount) || [],
                  backgroundColor: 'rgba(16, 185, 129, 0.7)',
                  borderColor: 'rgba(16, 185, 129, 1)',
                  borderWidth: 1
                }
              ]
            }}
            options={{
              scales: {
                y: {
                  beginAtZero: true,
                  title: {
                    display: true,
                    text: 'Count'
                  }
                }
              }
            }}
            isLoading={isLoading}
          />
        );
        
      case "cost-per-wear":
        return (
          <ChartCard 
            title="Best & Worst Cost Per Wear" 
            type="bar"
            data={getCostPerWearChartData()}
            options={{
              scales: {
                y: {
                  beginAtZero: true,
                  title: {
                    display: true,
                    text: `Cost Per Wear (${currencySymbol})`
                  }
                }
              }
            }}
            isLoading={isLoading}
          />
        );
        
      case "category-wear-ratio":
        return (
          <ChartCard 
            title={`Category Utilization Ratio ${!showAllCategories ? '(Top 5)' : ''}`} 
            type="bar"
            data={getCategoryWearRatioData()}
            options={{
              scales: {
                y: {
                  beginAtZero: true,
                  title: {
                    display: true,
                    text: 'Wears per Item (higher is better)'
                  }
                }
              }
            }}
            isLoading={isLoading}
          />
        );
      
      default:
        return (
          <ChartCard 
            title="Monthly Wear Trends" 
            type="line"
            data={{
              labels: monthlyTrends?.map(trend => trend.date) || [],
              datasets: [{
                label: 'Wears per Month',
                data: monthlyTrends?.map(trend => trend.count) || [],
                fill: false,
                borderColor: 'rgba(59, 130, 246, 1)',
                tension: 0.1,
                backgroundColor: 'rgba(59, 130, 246, 0.5)'
              }]
            }}
            options={{
              scales: {
                y: {
                  beginAtZero: true,
                  title: {
                    display: true,
                    text: 'Number of Wears'
                  }
                }
              }
            }}
            isLoading={isLoading}
          />
        );
    }
  };
  
  return (
    <div className="space-y-4">
      <div className="flex flex-col space-y-3 md:space-y-0 md:flex-row md:items-center md:justify-between mb-3">
        <h3 className="text-xl font-bold flex items-center">
          <span className="mr-2">📊</span>
          <span>Analytics Dashboard</span>
        </h3>
        
        <div className="flex items-center space-x-3">
          {/* Display categories filter only for category-related charts */}
          {(selectedView === "category-breakdown" || selectedView === "category-wear-ratio") && (
            <div className="flex items-center justify-end space-x-2">
              <span className="text-sm text-gray-600">{showAllCategories ? "Showing All" : "Top 5"}</span>
              <Switch
                checked={showAllCategories}
                onCheckedChange={setShowAllCategories}
                className="data-[state=checked]:bg-blue-500"
              />
            </div>
          )}
          
          <Select value={selectedView} onValueChange={(value) => setSelectedView(value as ChartViewOption)}>
            <SelectTrigger className="w-[220px] border-blue-200 hover:border-blue-300 focus:ring-blue-200">
              <SelectValue placeholder="Select chart view" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Chart Visualization</SelectLabel>
                <SelectItem value="cost-per-wear">Best & Worst Cost Per Wear</SelectItem>
                <SelectItem value="monthly-trends">Monthly Wear Trends</SelectItem>
                <SelectItem value="category-breakdown">Category Breakdown</SelectItem>
                <SelectItem value="category-wear-ratio">Category Utilization Ratio</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {renderSelectedChart()}
    </div>
  );
}
