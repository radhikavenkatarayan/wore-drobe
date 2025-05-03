import { useQuery } from "@tanstack/react-query";
import ChartCard from "@/components/chart-card";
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
import { LeastWornItem, CategoryStats, WearSummary } from "@/lib/types";

export default function Analytics() {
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
  
  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Analytics</h2>
        <p className="text-gray-600">Insights about your wardrobe usage</p>
      </div>
      
      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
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
                      <TableCell>{formatCurrency(item.item.cost)}</TableCell>
                      <TableCell>{item.wearCount}</TableCell>
                      <TableCell>
                        {item.lastWorn ? formatDateRelative(item.lastWorn) : 'Never worn'}
                      </TableCell>
                      <TableCell className={item.costPerWear > 20 ? 'text-red-600' : (item.costPerWear > 10 ? 'text-amber-600' : 'text-green-600')}>
                        {formatCurrency(item.costPerWear)}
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
                  Your average cost per wear is {formatCurrency(leastWorn.reduce((sum, item) => sum + item.costPerWear, 0) / leastWorn.length)}. 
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
