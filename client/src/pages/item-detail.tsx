import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate, formatDateRelative } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Item, Category, Wear, Settings } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Trash2, Edit, Tag } from "lucide-react";
import SustainabilityCard from "@/components/sustainability-card";
import SustainableAlternatives from "@/components/sustainable-alternatives";

type ItemWithDetails = Item & {
  category: Category;
  wears?: Wear[];
  wearCount?: number;
  costPerWear?: number;
  lastWorn?: string | null;
};

export default function ItemDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const itemId = params?.id ? parseInt(params.id) : null;
  const [activeTab, setActiveTab] = useState("details");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  // Fetch currency settings directly with react-query
  const { data: settings } = useQuery<Settings>({
    queryKey: ['/api/settings']
  });
  
  // Get currency symbol from settings
  const currencySymbol = settings?.currencySymbol || '$';
  
  // Fetch item details
  const { data: item, isLoading: itemLoading, error } = useQuery<ItemWithDetails>({
    queryKey: ["/api/items", itemId],
    enabled: !!itemId
  });
  
  // Fetch item wears
  const { data: wears, isLoading: wearsLoading } = useQuery<Wear[]>({
    queryKey: ["/api/wears", { itemId }],
    enabled: !!itemId && (activeTab === "history" || activeTab === "calendar" || activeTab === "sustainability")
  });
  
  // Delete item mutation
  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!itemId) return null;
      return await apiRequest('DELETE', `/api/items/${itemId}`);
    },
    onSuccess: () => {
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/dashboard-stats"] });
      
      toast({
        title: "Success",
        description: "Item deleted successfully",
      });
      
      // Redirect back to items list
      setLocation("/items");
    },
    onError: (error) => {
      console.error("Error deleting item:", error);
      toast({
        title: "Error",
        description: "Failed to delete item. Please try again.",
        variant: "destructive",
      });
    }
  });
  
  // Handle delete action
  const handleDelete = () => {
    deleteMutation.mutate();
  };
  
  // Calculate cost per wear
  const [costPerWear, setCostPerWear] = useState<string | null>(null);
  const [wearDates, setWearDates] = useState<Date[]>([]);
  
  useEffect(() => {
    if (item && wears) {
      // Update wear dates for calendar
      const dates = wears.map(wear => new Date(wear.date));
      setWearDates(dates);
      
      // Calculate cost per wear
      if (item.cost && wears.length > 0) {
        const cost = parseFloat(item.cost?.toString() || "0");
        const cpw = cost / wears.length;
        setCostPerWear(formatCurrency(cpw, currencySymbol));
      } else {
        setCostPerWear(null);
      }
    }
  }, [item, wears]);
  
  if (error) {
    return (
      <div className="p-6">
        <Card className="mx-auto max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-red-600 mb-2">Error</h2>
              <p className="text-gray-600 mb-4">Failed to load item details.</p>
              <Button onClick={() => setLocation("/items")}>Go back to items</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="p-6">
      <Card className="mx-auto max-w-3xl">
        <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle>
              {itemLoading ? <Skeleton className="h-8 w-64" /> : item?.name}
            </CardTitle>
            <p className="text-gray-500 mt-1">
              {itemLoading ? 
                <Skeleton className="h-4 w-40" /> : 
                item?.category?.name ? `Category: ${item.category.name}` : null
              }
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setLocation("/items")}
            >
              Back to Items
            </Button>
            
            <Button 
              variant="default" 
              size="sm"
              className="bg-green-600 hover:bg-green-700"
              onClick={() => setLocation(`/wears?itemId=${itemId}`)}
            >
              <span className="mr-1">📈</span> Log Wear
            </Button>
            
            <Button 
              variant="outline" 
              size="sm"
              className="text-blue-600 border-blue-600 hover:bg-blue-50"
              onClick={() => setLocation(`/items/${itemId}/edit`)}
            >
              <Edit className="h-4 w-4 mr-1" /> Edit
            </Button>
            
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="text-red-600 border-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-1" /> Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete the item "{item?.name}" and all its wear history.
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={handleDelete}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    {deleteMutation.isPending ? "Deleting..." : "Delete Item"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardHeader>
        
        <CardContent>
          <Tabs 
            defaultValue="details" 
            value={activeTab} 
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="mb-6">
              <TabsTrigger value="details">Item Details</TabsTrigger>
              <TabsTrigger value="history">Wear History</TabsTrigger>
              <TabsTrigger value="calendar">Calendar View</TabsTrigger>
              <TabsTrigger value="sustainability">Sustainability</TabsTrigger>
              <TabsTrigger value="alternatives">Alternatives</TabsTrigger>
            </TabsList>
            
            <TabsContent value="details">
              {itemLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column - Basic Details */}
                    <div className="space-y-4">
                      {item?.brand && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Brand</h3>
                          <p className="font-medium">{item.brand}</p>
                        </div>
                      )}
                      
                      {item?.color && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Color</h3>
                          <p className="font-medium">{item.color}</p>
                        </div>
                      )}
                      
                      {item?.purchaseDate && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Purchase Date</h3>
                          <p className="font-medium">{formatDate(item.purchaseDate)}</p>
                        </div>
                      )}
                      
                      {item?.notes && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Notes</h3>
                          <p className="font-medium">{item.notes}</p>
                        </div>
                      )}
                    </div>
                    
                    {/* Right Column - Cost & Wear Stats */}
                    <div className="space-y-4">
                      <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                        <h3 className="font-medium text-gray-700">Wear Statistics</h3>
                        
                        <div className="grid grid-cols-2 gap-3">
                          {/* Cost */}
                          {item?.cost && (
                            <div className="bg-white p-3 rounded-md">
                              <h4 className="text-xs text-gray-500">Cost</h4>
                              <p className="font-medium">{formatCurrency(item.cost, currencySymbol)}</p>
                            </div>
                          )}
                          
                          {/* Cost Per Wear */}
                          {costPerWear && (
                            <div className="bg-white p-3 rounded-md">
                              <h4 className="text-xs text-gray-500">Cost Per Wear</h4>
                              <p className="font-medium">{costPerWear}</p>
                            </div>
                          )}
                          
                          {/* Wear Count */}
                          <div className="bg-white p-3 rounded-md">
                            <h4 className="text-xs text-gray-500">Total Wears</h4>
                            <p className="font-medium">{wears?.length || 0}</p>
                          </div>
                          
                          {/* Last Worn */}
                          {wears && wears.length > 0 && (
                            <div className="bg-white p-3 rounded-md">
                              <h4 className="text-xs text-gray-500">Last Worn</h4>
                              <p className="font-medium">{formatDateRelative(wears[0].date)}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="history">
              {wearsLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center p-3 bg-gray-50 rounded-md">
                      <Skeleton className="h-10 w-10 rounded-md" />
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
                  {wears.map((wear) => (
                    <div key={wear.id} className="flex items-center p-3 bg-gray-50 rounded-md">
                      <div className="h-10 w-10 rounded-md bg-primary/10 flex-shrink-0 flex items-center justify-center text-lg font-medium text-primary overflow-hidden">
                        {item?.name?.[0] || "?"}
                      </div>
                      <div className="ml-3 flex-1">
                        <div className="flex justify-between">
                          <p className="text-sm font-medium text-gray-800">{formatDate(wear.date)}</p>
                          <p className="text-xs text-gray-500">{formatDateRelative(wear.date)}</p>
                        </div>
                        {wear.notes && (
                          <p className="text-xs text-gray-500 mt-1">Note: {wear.notes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center bg-gray-50 rounded-lg">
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
                    No wear logs found 👔
                  </h3>
                  <p className="text-gray-500 mb-6">
                    No wears yet — closet's feeling lonely! 🧥
                  </p>
                  <Button onClick={() => setLocation(`/wears?itemId=${itemId}`)}>
                    Log Your First Wear ✨
                  </Button>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="calendar">
              <div className="p-4 bg-gray-50 rounded-lg">
                <h3 className="text-lg font-medium mb-4">Wear Calendar</h3>
                
                <div className="bg-white rounded-lg p-3">
                  <Calendar
                    mode="multiple"
                    selected={wearDates}
                    disabled
                    className="rounded-md border mx-auto"
                  />
                </div>
                
                <div className="mt-4 text-center text-sm text-gray-500">
                  Highlighted dates indicate when you've worn this item
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="sustainability">
              <SustainabilityCard
                item={item}
                wears={wears || []}
                wearCount={wears?.length || 0}
                totalCost={item?.cost}
                currencySymbol={currencySymbol}
                isLoading={itemLoading || wearsLoading}
              />
            </TabsContent>
            
            <TabsContent value="alternatives">
              {item ? (
                <SustainableAlternatives 
                  item={item} 
                  currencySymbol={currencySymbol}
                  activeTab={activeTab}
                />
              ) : (
                <div className="p-8 text-center">
                  <Skeleton className="h-12 w-12 mx-auto rounded-full mb-4" />
                  <Skeleton className="h-6 w-1/3 mx-auto mb-2" />
                  <Skeleton className="h-4 w-1/2 mx-auto mb-6" />
                  <div className="space-y-6">
                    {[...Array(2)].map((_, i) => (
                      <div key={i} className="border rounded-lg p-4 space-y-3">
                        <Skeleton className="h-5 w-1/3" />
                        <Skeleton className="h-4 w-1/4" />
                        <Skeleton className="h-20 w-full" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
