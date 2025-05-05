import { Link, useLocation } from "wouter";
import { useMemo } from "react";
import { NotWornItem } from "@/lib/types";
import { formatDateRelative } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface NotWornItemsCardProps {
  title: string;
  items?: NotWornItem[];
  days: number;
  limit?: number;
  isLoading?: boolean;
}

export default function NotWornItemsCard({ title, items = [], days, limit = 3, isLoading = false }: NotWornItemsCardProps) {
  const [, setLocation] = useLocation();
  
  // Calculate empty state message based on days parameter
  const emptyStateMessage = useMemo(() => {
    return `Amazing job! 🌟 All your items have been worn in the last ${days} days.`;
  }, [days]);

  if (isLoading) {
    return (
      <div>
        <h3 className="text-xl font-bold mb-4 flex items-center">
          <span className="mr-2">🔔</span>
          <span>{title}</span>
        </h3>
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Skeleton className="w-10 h-10 rounded" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="w-10 h-10 rounded" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="w-10 h-10 rounded" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div>
        <h3 className="text-xl font-bold mb-4 flex items-center">
          <span className="mr-2">🔔</span>
          <span>{title}</span>
        </h3>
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
              {emptyStateMessage}
            </p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-xl font-bold mb-4 flex items-center">
        <span className="mr-2">🔔</span>
        <span>{title}</span>
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.slice(0, limit).map((item) => (
          <Card key={item.item.id} className="overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded bg-amber-100 text-amber-600 flex items-center justify-center font-medium">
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
      {items.length > limit && (
        <div className="mt-4 text-center">
          <Button 
            variant="link" 
            className="text-blue-600"
            onClick={() => setLocation(`/items?filter=not-worn-${days}`)}
          >
            View All {items.length} Items
          </Button>
        </div>
      )}
    </div>
  );
}
