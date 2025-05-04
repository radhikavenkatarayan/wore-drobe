import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import StatCard from "@/components/stat-card";
import ChartCard from "@/components/chart-card";
import ItemListCard from "@/components/item-list-card";
import { DashboardStats, CategoryStats, WearSummary, RecentlyWornItem, LeastWornItem, MostWornItem, NotWornItem } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatCurrency, formatDate, formatDateRelative } from "@/lib/utils";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  
  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/analytics/dashboard-stats']
  });
  
  // Fetch category stats for chart
  const { data: categoryStats, isLoading: categoryStatsLoading } = useQuery<CategoryStats[]>({
    queryKey: ['/api/analytics/category-stats']
  });
  
  // Fetch monthly wear trends for chart
  const { data: monthlyTrends, isLoading: trendsLoading } = useQuery<WearSummary[]>({
    queryKey: ['/api/analytics/monthly-trends']
  });
  
  // Fetch recently worn items
  const { data: recentlyWorn, isLoading: recentlyWornLoading } = useQuery<RecentlyWornItem[]>({
    queryKey: ['/api/analytics/recently-worn']
  });
  
  // Fetch least worn items
  const { data: leastWorn, isLoading: leastWornLoading } = useQuery<LeastWornItem[]>({
    queryKey: ['/api/analytics/least-worn']
  });
  
  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
        <p className="text-gray-600">Overview of your wardrobe and analytics</p>
      </div>
      
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Items"
          value={stats?.totalItems.toString() || "0"}
          change={stats?.totalItemsChange || ""}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
          iconBgColor="bg-blue-100"
          isLoading={statsLoading}
        />
        
        <StatCard
          title="Total Value"
          value={stats?.totalValue || "$0"}
          change={stats?.totalValueChange || ""}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          iconBgColor="bg-green-100"
          isLoading={statsLoading}
        />
        
        <StatCard
          title="Wears This Month"
          value={stats?.wearsThisMonth.toString() || "0"}
          change={stats?.wearsThisMonthChange || ""}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
          iconBgColor="bg-violet-100"
          isLoading={statsLoading}
        />
        
        <StatCard
          title="Avg. Cost Per Wear"
          value={stats?.avgCostPerWear || "$0.00"}
          change={`${parseFloat(stats?.avgCostPerWearChange || "0") < 0 ? "" : "+"}$${stats?.avgCostPerWearChange || "0.00"} from last month`}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          iconBgColor="bg-amber-100"
          isLoading={statsLoading}
        />
      </div>
      
      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <ChartCard 
          title="Wears by Category" 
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
          isLoading={categoryStatsLoading}
        />
        
        <ChartCard 
          title="Monthly Wear Trends" 
          type="line"
          data={{
            labels: monthlyTrends?.map(trend => trend.date) || [],
            datasets: [
              {
                label: 'Wears per Month',
                data: monthlyTrends?.map(trend => trend.count) || [],
                fill: false,
                borderColor: 'rgba(59, 130, 246, 1)',
                tension: 0.1,
                backgroundColor: 'rgba(59, 130, 246, 0.5)'
              }
            ]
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
          isLoading={trendsLoading}
        />
      </div>
      
      {/* Recently Worn & Unworn Items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ItemListCard 
          title="Recently Worn" 
          items={recentlyWorn || []}
          viewAllLink="/items"
          type="recent"
          isLoading={recentlyWornLoading}
        />
        
        <ItemListCard 
          title="Least Worn" 
          items={leastWorn || []}
          viewAllLink="/items?sort=least-worn"
          type="least"
          isLoading={leastWornLoading}
        />
      </div>
    </div>
  );
}
