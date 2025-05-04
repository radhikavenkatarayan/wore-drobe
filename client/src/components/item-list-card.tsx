import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { formatCurrency, formatDateRelative } from "@/lib/utils";
import { RecentlyWornItem, LeastWornItem } from "@/lib/types";
import { Settings } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";

interface ItemListCardProps {
  title: string;
  items: RecentlyWornItem[] | LeastWornItem[];
  viewAllLink: string;
  type: "recent" | "least";
  isLoading?: boolean;
}

export default function ItemListCard({ title, items, viewAllLink, type, isLoading = false }: ItemListCardProps) {
  // Fetch currency settings directly with react-query
  const { data: settings } = useQuery<Settings>({
    queryKey: ['/api/settings']
  });
  
  // Get currency symbol from settings
  const currencySymbol = settings?.currencySymbol || '$';
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-800">{title}</h3>
          <Link href={viewAllLink}>
            <a className="text-sm font-medium text-blue-600 hover:text-blue-700">View All</a>
          </Link>
        </div>
        
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center p-3 bg-gray-50 rounded-md">
                <Skeleton className="h-12 w-12 rounded-md" />
                <div className="ml-3 flex-1">
                  <div className="flex justify-between">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-4 w-1/4" />
                  </div>
                  <Skeleton className="h-3 w-1/2 mt-1" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-gray-500">
              {type === "recent" 
                ? "No recently worn items yet — time to break in that closet! 🥺" 
                : "Great job! No rarely-worn items to show. 🎉"}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              if (type === "recent") {
                const recentItem = item as RecentlyWornItem;
                return (
                  <div key={recentItem.item.id} className="flex items-center p-3 bg-gray-50 rounded-md">
                    <div className="h-12 w-12 rounded-md bg-gray-200 flex-shrink-0 flex items-center justify-center text-lg font-medium text-gray-600 overflow-hidden">
                      {recentItem.category?.name?.[0] || "?"}
                    </div>
                    <div className="ml-3 flex-1">
                      <div className="flex justify-between">
                        <p className="text-sm font-medium text-gray-800">{recentItem.item.name}</p>
                        <p className="text-xs text-gray-500">{formatDateRelative(recentItem.lastWorn)}</p>
                      </div>
                      <p className="text-xs text-gray-500">Worn {recentItem.wearCount} times</p>
                    </div>
                  </div>
                );
              } else {
                const leastItem = item as LeastWornItem;
                
                // Determine background color and text based on wear status
                let bgColor = "bg-gray-50";
                let statusText = "";
                
                if (!leastItem.lastWorn) {
                  bgColor = "bg-red-50";
                  statusText = "Never worn";
                } else {
                  const lastWornDate = new Date(leastItem.lastWorn);
                  const now = new Date();
                  const threeMonthsAgo = new Date();
                  threeMonthsAgo.setMonth(now.getMonth() - 3);
                  const oneMonthAgo = new Date();
                  oneMonthAgo.setMonth(now.getMonth() - 1);
                  
                  if (lastWornDate < threeMonthsAgo) {
                    bgColor = "bg-red-50";
                    statusText = "Last worn 3+ months ago";
                  } else if (lastWornDate < oneMonthAgo) {
                    bgColor = "bg-amber-50";
                    statusText = "Last worn 1+ month ago";
                  } else {
                    statusText = formatDateRelative(leastItem.lastWorn);
                  }
                }
                
                return (
                  <div key={leastItem.item.id} className={`flex items-center p-3 ${bgColor} rounded-md`}>
                    <div className="h-12 w-12 rounded-md bg-gray-200 flex-shrink-0 flex items-center justify-center text-lg font-medium text-gray-600 overflow-hidden">
                      {leastItem.category?.name?.[0] || "?"}
                    </div>
                    <div className="ml-3 flex-1">
                      <div className="flex justify-between">
                        <p className="text-sm font-medium text-gray-800">{leastItem.item.name}</p>
                        <p className="text-xs text-red-600">{statusText}</p>
                      </div>
                      <div className="flex justify-between mt-1">
                        <p className="text-xs text-gray-500">Worn {leastItem.wearCount} {leastItem.wearCount === 1 ? 'time' : 'times'}</p>
                        <p className="text-xs text-amber-600">{formatCurrency(leastItem.costPerWear, currencySymbol)} per wear</p>
                      </div>
                    </div>
                  </div>
                );
              }
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
