import { useQuery } from "@tanstack/react-query";
import ChartCard from "@/components/chart-card";
import SwitchableChart from "@/components/switchable-chart";
import AIRecommendations from "@/components/ai-recommendations";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate, formatDateRelative, getWearStatus } from "@/lib/utils";
import { LeastWornItem, CategoryStats, WearSummary, DashboardStats, MostWornItem } from "@/lib/types";
import { Settings } from "@shared/schema";

export default function Analytics() {
  // Fetch currency settings directly with react-query
  const { data: settings } = useQuery<Settings>({
    queryKey: ['/api/settings']
  });
  
  // Get currency symbol from settings
  const currencySymbol = settings?.currencySymbol || '$';
  // Fetch category stats for chart
  const { data: categoryStats, isLoading: categoryStatsLoading } = useQuery<CategoryStats[]>({
    queryKey: ['/api/analytics/category-stats']
  });
  
  // Fetch monthly wear trends for chart
  const { data: monthlyTrends, isLoading: trendsLoading } = useQuery<WearSummary[]>({
    queryKey: ['/api/analytics/monthly-trends']
  });
  
  // Fetch least worn items
  const { data: leastWorn, isLoading: leastWornLoading } = useQuery<LeastWornItem[]>({
    queryKey: ['/api/analytics/least-worn', { limit: 10 }]
  });
  
  // Fetch dashboard stats
  const { data: dashboardStats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/analytics/dashboard-stats']
  });
  
  // Most worn items
  const mostWornItems = dashboardStats?.mostWornItem ? [dashboardStats.mostWornItem] : [];
  
  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Analytics</h2>
        <p className="text-gray-600">Insights about your wardrobe usage</p>
      </div>
      
      {/* Switchable Charts */}
      <div className="mb-8">
        <SwitchableChart
          monthlyTrends={monthlyTrends}
          categoryStats={categoryStats}
          leastWorn={leastWorn}
          currencySymbol={currencySymbol}
          isLoading={categoryStatsLoading || trendsLoading || leastWornLoading}
        />
      </div>
      
      {/* AI Recommendations */}
      <div className="mb-8">
        <AIRecommendations 
          itemsData={leastWorn}
          mostWornItems={mostWornItems}
          dashboardStats={dashboardStats}
          isLoading={leastWornLoading || statsLoading}
        />
      </div>
      
      {/* Cost Per Wear Analysis */}
      <Card className="mb-8">
        <CardContent className="p-6">
          <h3 className="text-lg font-medium text-gray-800 mb-4">Cost Per Wear Analysis</h3>
          
          {leastWornLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Purchase Cost</TableHead>
                    <TableHead>Wears</TableHead>
                    <TableHead>Last Worn</TableHead>
                    <TableHead>Cost Per Wear</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leastWorn?.map((item) => (
                    <TableRow key={item.item.id}>
                      <TableCell className="font-medium">{item.item.name}</TableCell>
                      <TableCell>{item.category.name}</TableCell>
                      <TableCell>{formatCurrency(item.item.cost, currencySymbol)}</TableCell>
                      <TableCell>{item.wearCount}</TableCell>
                      <TableCell>
                        {item.lastWorn ? formatDateRelative(item.lastWorn) : 'Never worn'}
                      </TableCell>
                      <TableCell className={item.costPerWear > 20 ? 'text-red-600' : (item.costPerWear > 10 ? 'text-amber-600' : 'text-green-600')}>
                        {formatCurrency(item.costPerWear, currencySymbol)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Usage Insights */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-medium text-gray-800 mb-4">Usage Insights</h3>
          
          {leastWornLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : leastWorn && leastWorn.length > 0 ? (
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 rounded-md border border-blue-100">
                <h4 className="font-medium text-blue-800 mb-2">Utilization Insights</h4>
                <p className="text-sm text-blue-700">
                  {leastWorn.filter(item => item.wearCount === 0).length} of your items have never been worn. 
                  Consider using them more or donating them if they don't suit your style anymore.
                </p>
              </div>
              
              <div className="p-4 bg-amber-50 rounded-md border border-amber-100">
                <h4 className="font-medium text-amber-800 mb-2">Cost Efficiency</h4>
                <p className="text-sm text-amber-700">
                  Your average cost per wear is {formatCurrency(leastWorn.reduce((sum, item) => sum + item.costPerWear, 0) / leastWorn.length, currencySymbol)}. 
                  Items with high cost per wear may not be providing good value.
                </p>
              </div>
              
              <div className="p-4 bg-green-50 rounded-md border border-green-100">
                <h4 className="font-medium text-green-800 mb-2">Sustainability Impact</h4>
                <p className="text-sm text-green-700">
                  By wearing your existing clothes more frequently, you're reducing the need to buy new items, 
                  which has a positive environmental impact. 
                  Keep tracking your wears to see your progress!
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">
                Start tracking your clothes usage to see insights here.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
