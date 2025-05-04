import { useEffect, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function WearSuccess() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { toast } = useToast();
  const [success, setSuccess] = useState<boolean | null>(null);
  
  // Extract item ID from query parameters
  const urlParams = new URLSearchParams(search);
  const itemId = urlParams.get("id");
  
  interface WearResponse {
    wear: {
      id: number;
      itemId: number;
      date: string;
      notes?: string;
    };
    item: {
      id: number;
      name: string;
      categoryId: number;
      cost?: string | null;
      category?: {
        id: number;
        name: string;
      };
    };
  }
  
  // Fetch and log the wear in one step
  const { data, isLoading, error } = useQuery<WearResponse>({
    queryKey: ["/api/wear", itemId],
    enabled: !!itemId
  });
  
  // Handle success and error cases manually with useEffect
  useEffect(() => {
    if (data) {
      // Invalidate relevant queries to update the UI
      queryClient.invalidateQueries({ queryKey: ["/api/wears"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/recently-worn"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/least-worn"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/monthly-trends"] });
      
      setSuccess(true);
      toast({
        title: "Wear logged successfully! 🎉",
        description: `${data.item.name} is now part of your wear history! 👕`,
      });
    }
  }, [data, toast]);
  
  useEffect(() => {
    if (error) {
      setSuccess(false);
      toast({
        title: "Error",
        description: "Failed to log wear. Please try again.",
        variant: "destructive",
      });
    }
  }, [error, toast]);
  
  // Handle the case when there's no item ID
  useEffect(() => {
    if (!itemId) {
      setSuccess(false);
      toast({
        title: "Error",
        description: "No item ID provided. Cannot log wear.",
        variant: "destructive",
      });
    }
  }, [itemId, toast]);

  return (
    <div className="p-6 flex flex-col items-center justify-center min-h-[80vh]">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="text-center">
            {isLoading ? (
              <Skeleton className="h-8 w-1/2 mx-auto" />
            ) : success ? (
              "Wear Logged Successfully! 🧵✨"
            ) : (
              "Error Logging Wear 😔"
            )}
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
            </div>
          ) : success && data ? (
            <div className="space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-md text-green-700 text-center">
                <p className="text-lg font-semibold mb-1">{data.item.name}</p>
                <p className="text-sm">Wear logged on {formatDate(new Date())}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="p-3 bg-gray-50 rounded-md">
                  <p className="text-xs text-gray-500">Category</p>
                  <p className="font-medium">{data.item.category?.name || "-"}</p>
                </div>
                
                {data.item.cost && (
                  <div className="p-3 bg-gray-50 rounded-md">
                    <p className="text-xs text-gray-500">Cost</p>
                    <p className="font-medium">{formatCurrency(data.item.cost)}</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-700 text-center">
              <p className="mb-2">{error ? (error as Error).message : "Failed to log wear for this item."}</p>
              <p className="text-sm">Please try again or contact support if the issue persists.</p>
            </div>
          )}
        </CardContent>
        
        <CardFooter className="flex justify-center gap-4">
          <Button 
            variant="outline" 
            onClick={() => setLocation("/")}
          >
            Go to Dashboard
          </Button>
          
          <Button 
            onClick={() => setLocation("/items")}
          >
            View All Items
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
