import { useState } from "react";
import { useLocation, useSearch } from "wouter";
import { WearForm } from "@/components/wear-form";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { WearCreate, Item } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateRelative, formatDate } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export default function LogWear() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("log-wear");
  
  // Extract item ID from URL if present
  const urlParams = new URLSearchParams(search);
  const urlItemId = urlParams.get("itemId") || urlParams.get("id"); // Support both itemId and id parameters
  const initialItemId = urlItemId ? parseInt(urlItemId) : undefined;
  
  // Define the structure for wear with item
  interface WearWithItem {
    id: number;
    itemId: number;
    date: string;
    notes?: string;
    item?: {
      id: number;
      name: string;
      category?: {
        id: number;
        name: string;
      };
    };
  }
  
  // Fetch all wears with items info
  const { data: wears, isLoading: wearsLoading } = useQuery<WearWithItem[]>({
    queryKey: ['/api/wears'],
    enabled: activeTab === "history"
  });
  
  // Log wear mutation
  const logWearMutation = useMutation({
    mutationFn: async (data: WearCreate) => {
      const response = await apiRequest('POST', '/api/wears', data);
      return { response, formData: data };
    },
    onSuccess: (result, variables) => {
      // variables contains the original data passed to the mutation
      toast({
        title: "Wear logged",
        description: "Your wear has been logged successfully.",
      });
      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/wears'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/recently-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/least-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/monthly-trends'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/category-stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/not-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/wardrobe-value'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/most-worn'] });
      
      // Also invalidate the specific item that we logged a wear for
      if (variables && variables.itemId) {
        queryClient.invalidateQueries({ queryKey: [`/api/items/${variables.itemId}`] });
        queryClient.invalidateQueries({ queryKey: ['/api/wears', { itemId: variables.itemId }] });
      }
      setLocation("/");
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
  
  const handleSubmit = (data: WearCreate) => {
    logWearMutation.mutate(data);
  };
  
  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Log Wears</h2>
        <p className="text-gray-600">Track when you wear your items</p>
      </div>
      
      <Tabs 
        defaultValue="log-wear" 
        value={activeTab} 
        onValueChange={setActiveTab}
        className="w-full"
      >
        <TabsList className="mb-6">
          <TabsTrigger value="log-wear">Log a Wear</TabsTrigger>
          <TabsTrigger value="history">Wear History</TabsTrigger>
        </TabsList>
        
        <TabsContent value="log-wear">
          <WearForm 
            onSubmit={handleSubmit} 
            isSubmitting={logWearMutation.isPending} 
            onCancel={() => setLocation("/")}
            initialItemId={initialItemId}
          />
        </TabsContent>
        
        <TabsContent value="history">
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-medium mb-4">Recent Wears</h3>
              
              {wearsLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center p-3 bg-gray-50 rounded-md">
                      <Skeleton className="h-12 w-12 rounded-md" />
                      <div className="ml-3 flex-1">
                        <div className="flex justify-between">
                          <Skeleton className="h-4 w-1/3" />
                          <Skeleton className="h-4 w-1/4" />
                        </div>
                        <Skeleton className="h-3 w-1/4 mt-1" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : wears && wears.length > 0 ? (
                <div className="space-y-3">
                  {wears.map((wear: WearWithItem) => (
                    <div key={wear.id} className="flex items-center p-3 bg-gray-50 rounded-md">
                      <div className="h-12 w-12 rounded-md bg-gray-200 flex-shrink-0 flex items-center justify-center text-lg font-medium text-gray-600 overflow-hidden">
                        {wear.item?.category?.name?.[0] || "?"}
                      </div>
                      <div className="ml-3 flex-1">
                        <div className="flex justify-between">
                          <p className="text-sm font-medium text-gray-800">{wear.item?.name}</p>
                          <p className="text-xs text-gray-500">{formatDateRelative(wear.date)}</p>
                        </div>
                        <div className="flex justify-between mt-1">
                          <p className="text-xs text-gray-500">{formatDate(wear.date)}</p>
                          {wear.notes && <p className="text-xs text-gray-500">Note: {wear.notes}</p>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center">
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
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No wear logs found
                  </h3>
                  <p className="text-gray-500 mb-6">
                    Start tracking when you wear your clothes by logging a wear
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
