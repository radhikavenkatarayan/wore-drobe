import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { DashboardStats } from "@/lib/types";
import StatCard from "@/components/stat-card";
import { formatCurrency } from "@/lib/utils";
import { Settings } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";


export default function Home() {
  // Get user data
  const { user } = useAuth();

  // Fetch currency settings
  const { data: settings } = useQuery<Settings>({
    queryKey: ["/api/settings"]
  });
  
  // Get currency symbol from settings
  const currencySymbol = settings?.currencySymbol || "$";
  
  // Fetch dashboard stats to check if there are any items
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/analytics/dashboard-stats"]
  });
  
  // Check if there are any items in the wardrobe
  const hasItems = !statsLoading && stats?.totalItems && stats.totalItems > 0;

  // If there are no items, show an empty state message
  if (!hasItems && !statsLoading) {
    return (
      <div className="p-6">
        {/* User profile welcome section */}
        <Card className="p-6 mb-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-0 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="relative rounded-full overflow-hidden h-16 w-16 md:h-20 md:w-20 shadow-md border-2 border-white">
              <Avatar className="h-full w-full">
                <AvatarImage 
                  src={(user as any)?.profileImageUrl ? `/uploads/${(user as any).profileImageUrl}` : undefined} 
                  alt={user?.username || ''}
                />
                <AvatarFallback className="text-xl bg-primary text-white">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </AvatarFallback>
              </Avatar>
            </div>
            <div>
              <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 mb-1">
                Welcome to Wore-drobe
              </h2>
              <p className="text-gray-600">
                Where your clothes finally get the screen time they deserve.
              </p>
            </div>
          </div>
        </Card>
        
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 bg-white rounded-lg shadow-sm border border-gray-100">
          <div className="text-8xl mb-6">🧵</div>
          <h3 className="text-3xl font-semibold text-gray-800 mb-4">Your wardrobe is waiting 🧵</h3>
          <p className="text-gray-600 mb-8 text-center max-w-lg text-lg">
            Start by adding your first clothing item to begin tracking your wardrobe sustainability journey.
          </p>
          <Link href="/add">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700 px-8 py-6 text-lg">
              Add Your First Item
            </Button>
          </Link>
          
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl">
            <div className="p-6 bg-gray-50 rounded-lg text-center">
              <div className="text-4xl mb-2">📊</div>
              <h4 className="font-semibold text-lg mb-2">Track Wears</h4>
              <p className="text-gray-600">Log every time you wear an item to measure its true cost per wear</p>
            </div>
            <div className="p-6 bg-gray-50 rounded-lg text-center">
              <div className="text-4xl mb-2">💰</div>
              <h4 className="font-semibold text-lg mb-2">Cost Insights</h4>
              <p className="text-gray-600">See which items give you the best value for your money</p>
            </div>
            <div className="p-6 bg-gray-50 rounded-lg text-center">
              <div className="text-4xl mb-2">🌱</div>
              <h4 className="font-semibold text-lg mb-2">Sustainable Choices</h4>
              <p className="text-gray-600">Reduce waste and make environmentally conscious decisions</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If there are items, show a quick dashboard overview
  return (
    <div className="p-6">
      {/* User profile welcome section */}
      <Card className="p-6 mb-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-0 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative rounded-full overflow-hidden h-16 w-16 md:h-20 md:w-20 shadow-md border-2 border-white">
            <Avatar className="h-full w-full">
              <AvatarImage 
                src={(user as any)?.profileImageUrl ? `/uploads/${(user as any).profileImageUrl}` : undefined} 
                alt={user?.username || ''}
              />
              <AvatarFallback className="text-xl bg-primary text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </AvatarFallback>
            </Avatar>
          </div>
          <div>
            <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 mb-1">
              Welcome to Wore-drobe
            </h2>
            <p className="text-gray-600">
              Where your clothes finally get the screen time they deserve.
            </p>
          </div>
        </div>
      </Card>
      
      {/* Quick Stats Overview */}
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
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          iconBgColor="bg-blue-50"
          isLoading={statsLoading}
        />
        
        <StatCard
          title="Wears This Month"
          value={stats?.wearsThisMonth.toString() || "0"}
          change={stats?.wearsThisMonthChange || ""}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
          iconBgColor="bg-blue-50"
          isLoading={statsLoading}
        />
        
        <StatCard
          title="Avg. Cost Per Wear"
          value={stats?.avgCostPerWear ? (stats.avgCostPerWear.startsWith('$') ? currencySymbol + stats.avgCostPerWear.substring(1) : currencySymbol + stats.avgCostPerWear) : currencySymbol + "0.00"}
          change={`${parseFloat(stats?.avgCostPerWearChange || "0") < 0 ? "" : "+"}${currencySymbol}${stats?.avgCostPerWearChange || "0.00"} from last month`}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          iconBgColor="bg-blue-50"
          isLoading={statsLoading}
        />
      </div>
      
      {/* Call to action buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Link href="/dashboard">
          <Button className="w-full h-full py-8 bg-blue-600 hover:bg-blue-700 flex flex-col items-center justify-center gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span className="text-lg">View Full Dashboard</span>
          </Button>
        </Link>
        <Link href="/items">
          <Button className="w-full h-full py-8 bg-blue-500 hover:bg-blue-600 flex flex-col items-center justify-center gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <span className="text-lg">Browse Wardrobe</span>
          </Button>
        </Link>
        <Link href="/wears">
          <Button className="w-full h-full py-8 bg-blue-400 hover:bg-blue-500 flex flex-col items-center justify-center gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-lg">Log a Wear</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
