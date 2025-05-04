import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { ItemCreate, Item } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ItemForm } from "@/components/item-form";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function EditItem() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  
  // Fetch item details to pre-populate form
  const { data: item, isLoading, isError } = useQuery({
    queryKey: [`/api/items/${params.id}`],
    enabled: !!params.id,
  });
  
  // Set error if query failed
  useEffect(() => {
    if (isError) {
      setError("Failed to load item details");
    }
  }, [isError]);
  
  // Update item mutation
  const updateMutation = useMutation({
    mutationFn: async (data: ItemCreate) => {
      return await apiRequest('PUT', `/api/items/${params.id}`, data);
    },
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['/api/items'] });
      queryClient.invalidateQueries({ queryKey: [`/api/items/${params.id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/recently-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/least-worn'] });
      
      toast({
        title: "Success",
        description: "Item updated successfully",
      });
      
      // Redirect back to items list
      setLocation(`/items/${params.id}`);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update item. Please try again.",
        variant: "destructive",
      });
      console.error("Error updating item:", error);
    }
  });
  
  const handleSubmit = (data: ItemCreate) => {
    updateMutation.mutate(data);
  };
  
  // Prepare form default values
  const getDefaultValues = () => {
    if (!item) return undefined;
    
    // Cast item to specific type to access properties safely
    const itemData = item as any;
    
    return {
      name: itemData.name,
      categoryId: itemData.categoryId,
      color: itemData.color || "",
      brand: itemData.brand || "",
      cost: itemData.cost !== null ? parseFloat(itemData.cost as string) : undefined,
      purchaseDate: itemData.purchaseDate ? new Date(itemData.purchaseDate).toISOString().split('T')[0] : undefined,
      notes: itemData.notes || "",
      isFavorite: itemData.isFavorite || false,
      materialType: itemData.materialType || undefined,
      acquisitionType: itemData.acquisitionType || "new",
      estimatedWears: 0 // Not editable for existing items
    };
  };
  
  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Edit Item</h2>
        <p className="text-gray-600">Update your item details</p>
      </div>
      
      {isLoading ? (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-6">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
        </Card>
      ) : isError || error ? (
        <Alert variant="destructive">
          <AlertDescription>
            {error || "Failed to load item details. Please try again."}
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <ItemForm
            onSubmit={handleSubmit}
            isSubmitting={updateMutation.isPending}
            onCancel={() => setLocation(`/items/${params.id}`)}
            defaultValues={getDefaultValues()}
          />
        </>
      )}
      
      <div className="mt-6">
        <Button 
          variant="outline" 
          onClick={() => setLocation(`/items/${params.id}`)}
        >
          ⬅ Back to Item Details
        </Button>
      </div>
    </div>
  );
}
