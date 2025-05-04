import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import StatCard from "@/components/stat-card";
import ChartCard from "@/components/chart-card";
import ItemListCard from "@/components/item-list-card";
import SwitchableChart from "@/components/switchable-chart";
import { DashboardStats, CategoryStats, WearSummary, RecentlyWornItem, LeastWornItem, MostWornItem, NotWornItem } from "@/lib/types";
import { Settings } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatCurrency, formatDate, formatDateRelative } from "@/lib/utils";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  
  // Fetch currency settings directly with react-query
  const { data: settings } = useQuery<Settings>({
    queryKey: ['/api/settings']
  });
  
  // Get currency symbol from settings
  const currencySymbol = settings?.currencySymbol || '$';
  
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
          value={stats ? (stats.totalValue.startsWith('$') ? currencySymbol + stats.totalValue.substring(1) : currencySymbol + stats.totalValue) : currencySymbol + "0"}
          change={stats && stats.totalValueChange ? stats.totalValueChange.replace('$', currencySymbol) : ""}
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
          value={stats?.avgCostPerWear ? (stats.avgCostPerWear.startsWith('$') ? currencySymbol + stats.avgCostPerWear.substring(1) : currencySymbol + stats.avgCostPerWear) : currencySymbol + "0.00"}
          change={`${parseFloat(stats?.avgCostPerWearChange || "0") < 0 ? "" : "+"}${currencySymbol}${stats?.avgCostPerWearChange || "0.00"} from last month`}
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
      
      {/* Most Worn Item */}
      <div className="mb-8">
        <h3 className="text-xl font-bold mb-4">Most Worn Item</h3>
        {statsLoading || !stats?.mostWornItem ? (
          <Card className="overflow-hidden">
            <div className="p-6">
              <div className="flex items-center">
                <div className="w-16 h-16 rounded-md bg-gray-200 animate-pulse"></div>
                <div className="ml-4 space-y-2 flex-1">
                  <div className="h-5 bg-gray-200 rounded animate-pulse w-1/3"></div>
                  <div className="h-4 bg-gray-200 rounded animate-pulse w-1/4"></div>
                  <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
                </div>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <CardContent className="p-6">
              {stats.mostWornItem ? (
                <div className="flex items-start gap-6">
                  <div className="flex items-center justify-center w-16 h-16 rounded-md bg-green-100 text-green-700 font-bold text-lg">
                    {stats.mostWornItem.wearCount}×
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold mb-1">{stats.mostWornItem.item.name}</h4>
                    <p className="text-gray-500 mb-2">{stats.mostWornItem.category.name}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                      <div className="bg-gray-50 p-2 rounded-md">
                        <div className="text-xs text-gray-500">Wears</div>
                        <div className="font-medium">{stats.mostWornItem.wearCount}</div>
                      </div>
                      <div className="bg-gray-50 p-2 rounded-md">
                        <div className="text-xs text-gray-500">Last Worn</div>
                        <div className="font-medium">{formatDateRelative(stats.mostWornItem.lastWorn)}</div>
                      </div>
                      {stats.mostWornItem.item.cost && (
                        <div className="bg-gray-50 p-2 rounded-md">
                          <div className="text-xs text-gray-500">Cost</div>
                          <div className="font-medium">{formatCurrency(stats.mostWornItem.item.cost, currencySymbol)}</div>
                        </div>
                      )}
                      <div className="bg-gray-50 p-2 rounded-md">
                        <div className="text-xs text-gray-500">Cost Per Wear</div>
                        <div className="font-medium">{formatCurrency(stats.mostWornItem.costPerWear, currencySymbol)}</div>
                      </div>
                    </div>
                    <div className="mt-4">
                      <Button 
                        size="sm" 
                        onClick={() => stats.mostWornItem && setLocation(`/items/${stats.mostWornItem.item.id}`)}
                      >
                        View Details ✨
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center">
                  <p className="text-gray-500">
                    No wear records yet — start logging wears to see your most-worn item! 👜
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Items Not Worn in 60+ Days */}
      <div className="mb-8">
        <h3 className="text-xl font-bold mb-4">Items Not Worn in 60+ Days</h3>
        {statsLoading || !stats?.notWornItems || stats.notWornItems.length === 0 ? (
          <Card className="p-6">
            <div className="text-center py-8">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-12 w-12 mx-auto text-gray-400 mb-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905a3.61 3.61 0 01-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"
                />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No items need attention 👏
              </h3>
              <p className="text-gray-500">
                {statsLoading 
                  ? "Loading your wardrobe data..."
                  : "Amazing job! 🌟 All your items have been worn in the last 60 days."}
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.notWornItems.map((item) => (
              <Card key={item.item.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded bg-red-100 text-red-600 flex items-center justify-center font-medium">
                      {item.daysSinceLastWorn > 999 ? "999+" : item.daysSinceLastWorn}
                    </div>
                    <div>
                      <div className="font-medium line-clamp-1">{item.item.name}</div>
                      <div className="text-xs text-gray-500">{item.category.name}</div>
                    </div>
                  </div>
                  <div className="text-sm">
                    {item.lastWorn 
                      ? <span>Last worn: <span className="font-medium">{formatDateRelative(item.lastWorn)}</span></span>
                      : <span className="text-gray-500 italic">Never worn</span>
                    }
                  </div>
                  <div className="mt-3 flex justify-between">
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="text-xs h-8"
                      onClick={() => setLocation(`/wears?itemId=${item.item.id}`)}
                    >
                      Log Wear 📈
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="text-xs h-8"
                      onClick={() => setLocation(`/items/${item.item.id}`)}
                    >
                      Details 🔍
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Recently Worn & Least Worn Items */}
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
