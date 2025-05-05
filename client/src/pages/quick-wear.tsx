import { useEffect, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

export default function QuickWear() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { toast } = useToast();
  const [success, setSuccess] = useState<boolean | null>(null);
  
  // Extract item ID from query parameters
  const urlParams = new URLSearchParams(search);
  const itemId = urlParams.get("id");
  
  // Define the response structure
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
      category?: {
        id: number;
        name: string;
      };
    };
  }
  
  // Fetch and log the wear in one step
  const { data, isLoading, error } = useQuery<WearResponse>({
    queryKey: ["/api/wear", itemId],
    queryFn: async () => {
      if (!itemId) throw new Error("No item ID provided");
      const res = await fetch(`/api/wear/${itemId}`, {
        method: 'POST',
      });
      
      if (!res.ok) {
        throw new Error(`Failed to log wear: ${res.status}`);
      }
      
      return res.json();
    },
    enabled: !!itemId,
    retry: 1
  });
  
  // Handle success and error cases
  useEffect(() => {
    if (data) {
      // Invalidate relevant queries to update the UI
      queryClient.invalidateQueries({ queryKey: ["/api/wears"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wears", { itemId: parseInt(itemId!) }] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/recently-worn"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/least-worn"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/monthly-trends"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/category-stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/not-worn"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/wardrobe-value"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/most-worn"] });
      queryClient.invalidateQueries({ queryKey: [`/api/items/${itemId}`] });
      
      setSuccess(true);
      toast({
        title: "Wear logged!",
        description: `${data.item.name} has been logged.`,
      });
    }
  }, [data, toast, itemId]);
  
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
              "Wear Logged Successfully!"
            ) : (
              "Error Logging Wear"
            )}
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-3/4" />
            </div>
          ) : success && data ? (
            <div className="text-center py-6">
              <div className="text-5xl mb-4">✅</div>
              <p className="text-xl font-medium mb-2">{data.item.name}</p>
              <p className="text-gray-600">Wear has been successfully logged!</p>
            </div>
          ) : (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-700 text-center">
              <p className="mb-2">{error ? (error as Error).message : "Failed to log wear for this item."}</p>
              <p className="text-sm">Please try again or contact support if the issue persists.</p>
            </div>
          )}
        </CardContent>
        
        <CardFooter className="flex justify-center gap-4">
          <Link href="/">
            <Button variant="outline">
              Go to Dashboard
            </Button>
          </Link>
          
          <Link href="/items">
            <Button>
              View All Items
            </Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
