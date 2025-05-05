import { useState, useEffect } from "react";
import { Item } from "@shared/schema";
import { formatCurrency, formatDate, formatDateRelative, getCurrencySettings, getQuickWearUrl } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";

interface ItemCardProps {
  item: Item;
  onDelete: () => void;
  onEdit: () => void;
  onLogWear: () => void;
}

export default function ItemCard({ item, onDelete, onEdit, onLogWear }: ItemCardProps) {
  const { toast } = useToast();
  const [currencySymbol, setCurrencySymbol] = useState('$');
  
  // Fetch currency settings
  useEffect(() => {
    getCurrencySettings().then(settings => {
      setCurrencySymbol(settings.symbol);
    });
  }, []);
  
  // Fetch category to display category name
  const { data: category } = useQuery<any>({
    queryKey: ['/api/categories', item.categoryId],
    select: (data) => data,
    enabled: !!item.categoryId
  });
  
  // Fetch wears for this item
  const { data: wears, isLoading: wearsLoading } = useQuery<any[]>({
    queryKey: ['/api/wears', { itemId: item.id }],
    enabled: !!item.id
  });
  
  // Quick wear mutation
  const quickWearMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', `/api/wear/${item.id}`);
    },
    onSuccess: () => {
      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/wears'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wears', { itemId: item.id }] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/recently-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/least-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/monthly-trends'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/category-stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/not-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/wardrobe-value'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/most-worn'] });
      queryClient.invalidateQueries({ queryKey: [`/api/items/${item.id}`] });
      
      toast({
        title: "Wear logged",
        description: `You've logged a wear for ${item.name}.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to log wear. Please try again.",
        variant: "destructive",
      });
      console.error("Error logging wear:", error);
    }
  });
  
  // Calculate wear count and last worn date
  const wearCount = wears && Array.isArray(wears) ? wears.length : 0;
  const lastWorn = wears && Array.isArray(wears) && wears.length > 0 ? wears[0].date : null;
  
  // Format cost per wear with currency symbol from settings
  const costPerWear = item.cost && wearCount > 0 
    ? formatCurrency(parseFloat(item.cost as any) / wearCount, currencySymbol) 
    : formatCurrency(item.cost, currencySymbol);
  
  // Determine background color based on wear status
  let statusClass = "bg-gray-50";
  let statusText = "";
  
  if (wearCount === 0) {
    statusClass = "bg-red-50";
    statusText = "Never worn";
  } else if (lastWorn) {
    const lastWornDate = new Date(lastWorn);
    const now = new Date();
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(now.getMonth() - 3);
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(now.getMonth() - 1);
    
    if (lastWornDate < threeMonthsAgo) {
      statusClass = "bg-red-50";
      statusText = "Last worn 3+ months ago";
    } else if (lastWornDate < oneMonthAgo) {
      statusClass = "bg-amber-50";
      statusText = "Last worn 1+ month ago";
    } else {
      statusText = formatDateRelative(lastWorn);
    }
  }
  
  return (
    <Card className={`overflow-hidden ${statusClass}`}>
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-2">
          <div className="flex flex-col">
            <Link href={`/items/${item.id}`} className="text-lg font-medium text-gray-800 cursor-pointer hover:text-primary hover:underline">
              {item.name}
            </Link>
          </div>
          <div className="flex items-start gap-2">
            {item.cost && !wearsLoading && (
              <Badge variant="outline" className={`${wearCount > 0 ? 'bg-green-50 text-green-700 border-green-200' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>
                {wearCount > 0 
                  ? `${currencySymbol}${(parseFloat(item.cost as any) / wearCount).toFixed(0)}/wear`
                  : 'Never worn'
                }
              </Badge>
            )}
            {item.isFavorite && (
              <span className="text-amber-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </span>
            )}
          </div>
        </div>
        
        <div className="space-y-2 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Category:</span>
            <span className="font-medium">{category?.name || '-'}</span>
          </div>
          
          {item.brand && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Brand:</span>
              <span className="font-medium">{item.brand}</span>
            </div>
          )}
          
          {item.color && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Color:</span>
              <span className="font-medium">{item.color}</span>
            </div>
          )}
          
          {item.cost !== null && item.cost !== undefined && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Cost:</span>
              <span className="font-medium">{formatCurrency(item.cost, currencySymbol)}</span>
            </div>
          )}
          
          {item.cost !== null && item.cost !== undefined && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Cost per Wear:</span>
              <span className="font-medium">
                {wearCount > 0 
                  ? `${currencySymbol}${(parseFloat(item.cost as any) / wearCount).toFixed(0)}/wear`
                  : 'Never worn'
                }
              </span>
            </div>
          )}
          
          {item.purchaseDate && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Purchased:</span>
              <span className="font-medium">{formatDate(item.purchaseDate)}</span>
            </div>
          )}
        </div>
        
        <div className="border-t border-gray-200 pt-4 mt-4">
          <div className="flex justify-between mb-2">
            <div className="text-sm text-gray-600">
              {wearsLoading ? (
                <Skeleton className="h-4 w-24" />
              ) : (
                <span>Worn {wearCount} {wearCount === 1 ? 'time' : 'times'}</span>
              )}
            </div>
          </div>
          
          {statusText && (
            <Badge variant="outline" className={`mt-1 ${statusClass === "bg-red-50" ? "text-red-600 border-red-200" : statusClass === "bg-amber-50" ? "text-amber-600 border-amber-200" : "text-gray-600"}`}>
              {statusText}
            </Badge>
          )}
          
          {item.notes && (
            <div className="mt-3 text-sm text-gray-600 italic">
              {item.notes}
            </div>
          )}
        </div>
        
        <div className="mt-4 flex justify-between items-center">
          <Link href={getQuickWearUrl(item.id)}>
            <Button
              variant="default"
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-1"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Quick Log Wear
            </Button>
          </Link>
          
          <div className="flex space-x-2">
            <Link href={`/items/${item.id}`}>
              <Button 
                variant="outline" 
                size="sm" 
                className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Details
              </Button>
            </Link>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => window.open(`/items/${item.id}/qr`, '_blank')}
              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm2 2V5h1v1H5zM3 13a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3zm2 2v-1h1v1H5zM13 3a1 1 0 00-1 1v3a1 1 0 001 1h3a1 1 0 001-1V4a1 1 0 00-1-1h-3zm1 2v1h1V5h-1z" clipRule="evenodd" />
                <path d="M11 4a1 1 0 10-2 0v1a1 1 0 002 0V4zM10 7a1 1 0 011 1v1h2a1 1 0 110 2h-3a1 1 0 01-1-1V8a1 1 0 011-1zM16 9a1 1 0 100 2 1 1 0 000-2zM9 13a1 1 0 011-1h1a1 1 0 110 2v2a1 1 0 11-2 0v-3zM7 11a1 1 0 100-2H4a1 1 0 100 2h3zM17 13a1 1 0 01-1 1h-2a1 1 0 110-2h2a1 1 0 011 1zM16 17a1 1 0 100-2h-3a1 1 0 100 2h3z" />
              </svg>
              QR Code
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onDelete}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              Delete
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onEdit}
            >
              Edit
            </Button>
          </div>
          
          <div className="flex justify-end mt-3">
            <Button 
              size="sm" 
              onClick={onLogWear}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              Log Detailed Wear
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
