import { useState, useEffect } from 'react';
import { useQuery } from "@tanstack/react-query";
import { Settings } from "@shared/schema";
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
import { formatCurrency } from "@/lib/utils";

type ChartViewOption = "monthly-trends" | "category-breakdown" | "cost-per-wear" | "most-worn" | "category-wear-ratio";

interface SwitchableChartProps {
  monthlyTrends?: WearSummary[];
  categoryStats?: CategoryStats[];
  leastWorn?: LeastWornItem[];
  mostWorn?: MostWornItem[];
  isLoading: boolean;
}

export default function SwitchableChart({
  monthlyTrends = [],
  categoryStats = [],
  leastWorn = [],
  mostWorn = [],
  isLoading
}: SwitchableChartProps) {
  const [selectedView, setSelectedView] = useState<ChartViewOption>("cost-per-wear");
  
  // Fetch currency settings directly with react-query
  const { data: settings } = useQuery<Settings>({
    queryKey: ['/api/settings']
  });
  
  // Get currency symbol from settings
  const currencySymbol = settings?.currencySymbol || '$';
  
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
    
    return {
      labels: [
        ...bestItems.map(item => item.item.name + " (Best)"),
        ...worstItems.map(item => item.item.name + " (Worst)")
      ],
      datasets: [{
        label: 'Cost per Wear',
        data: [
          ...bestItems.map(item => item.costPerWear),
          ...worstItems.map(item => item.costPerWear)
        ],
        backgroundColor: [
          // Green shades for best items
          ...bestItems.map(() => 'rgba(34, 197, 94, 0.7)'),
          // Red shades for worst items
          ...worstItems.map(() => 'rgba(239, 68, 68, 0.7)')
        ],
        borderColor: [
          // Green borders for best items
          ...bestItems.map(() => 'rgba(34, 197, 94, 1)'),
          // Red borders for worst items
          ...worstItems.map(() => 'rgba(239, 68, 68, 1)')
        ],
        borderWidth: 1
      }]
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
    
    const ratioData = categoryStats.map(cat => {
      // Calculate wear-to-item ratio
      const ratio = cat.itemCount > 0 ? cat.wearCount / cat.itemCount : 0;
      return {
        category: cat.categoryName,
        ratio: parseFloat(ratio.toFixed(2)) // Round to 2 decimal places
      };
    });
    
    // Sort by ratio (highest first)
    ratioData.sort((a, b) => b.ratio - a.ratio);
    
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
        return (
          <ChartCard 
            title="Items & Wears by Category" 
            type="bar"
            data={{
              labels: categoryStats?.map(cat => cat.categoryName) || [],
              datasets: [
                {
                  label: 'Number of Items',
                  data: categoryStats?.map(cat => cat.itemCount) || [],
                  backgroundColor: 'rgba(59, 130, 246, 0.7)',
                  borderColor: 'rgba(59, 130, 246, 1)',
                  borderWidth: 1
                },
                {
                  label: 'Number of Wears',
                  data: categoryStats?.map(cat => cat.wearCount) || [],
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
            title="Category Utilization Ratio" 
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
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Charts & Analytics</h3>
        
        <Select value={selectedView} onValueChange={(value) => setSelectedView(value as ChartViewOption)}>
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="Select chart view" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Select Chart View</SelectLabel>
              <SelectItem value="cost-per-wear">Best & Worst Cost Per Wear</SelectItem>
              <SelectItem value="monthly-trends">Monthly Wear Trends</SelectItem>
              <SelectItem value="category-breakdown">Category Breakdown</SelectItem>
              <SelectItem value="category-wear-ratio">Category Utilization Ratio</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      
      {renderSelectedChart()}
    </div>
  );
}
