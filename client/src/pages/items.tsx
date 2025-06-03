import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { Item, Category } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate, formatDateRelative } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import ItemCard from "@/components/item-card";
import { GenerateQRDialog } from "@/components/generate-qr-dialog";

export default function Items() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { toast } = useToast();
  
  // Extract query parameters
  const urlParams = new URLSearchParams(search);
  const urlCategoryId = urlParams.get("category");
  
  // State for filtering and sorting
  const [categoryFilter, setCategoryFilter] = useState<string>(urlCategoryId || "all");
  const [sortOption, setSortOption] = useState<string>("name-asc");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [wearStatusFilter, setWearStatusFilter] = useState<string>("all");
  const [lastWornFilter, setLastWornFilter] = useState<string>("all");
  
  // QR code dialog state
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<{ id: number, name: string } | null>(null);
  
  // Fetch categories
  const { data: categories, isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ['/api/categories']
  });
  
  // Fetch all wears to calculate cost per wear
  const { data: wears } = useQuery<any[]>({
    queryKey: ['/api/wears'],
  });

  // Calculate wear counts for all items
  const getWearCount = (itemId: number) => {
    if (!wears) return 0;
    return wears.filter(wear => wear.itemId === itemId).length;
  };

  // Calculate cost per wear for an item
  const getCostPerWear = (item: Item) => {
    if (!item.cost) return 0;
    const wearCount = getWearCount(item.id);
    if (wearCount === 0) return parseFloat(item.cost.toString()); // If never worn, return full cost
    return parseFloat(item.cost.toString()) / wearCount;
  };

  // Get last worn date for an item
  const getLastWornDate = (itemId: number) => {
    if (!wears) return null;
    const itemWears = wears.filter(wear => wear.itemId === itemId);
    if (itemWears.length === 0) return null;
    return itemWears.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0].date;
  };
  
  // Fetch items
  const { data: items, isLoading: itemsLoading } = useQuery<Item[]>({
    queryKey: ['/api/items'],
    select: (data) => {
      // Filter by category if selected
      let filtered = data;
      if (categoryFilter !== "all") {
        filtered = filtered.filter(item => item.categoryId === parseInt(categoryFilter));
      }
      
      // Filter by search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(
          item => 
            item.name.toLowerCase().includes(query) || 
            item.brand?.toLowerCase().includes(query) ||
            item.color?.toLowerCase().includes(query) ||
            item.notes?.toLowerCase().includes(query)
        );
      }

      // Filter by wear status
      if (wearStatusFilter !== "all") {
        filtered = filtered.filter(item => {
          const wearCount = getWearCount(item.id);
          switch (wearStatusFilter) {
            case "never-worn":
              return wearCount === 0;
            case "worn-once":
              return wearCount === 1;
            case "worn-multiple":
              return wearCount > 1;
            default:
              return true;
          }
        });
      }

      // Filter by last worn timeframe
      if (lastWornFilter !== "all") {
        filtered = filtered.filter(item => {
          const lastWorn = getLastWornDate(item.id);
          if (!lastWorn && lastWornFilter === "never") return true;
          if (!lastWorn) return false;
          
          const lastWornDate = new Date(lastWorn);
          const now = new Date();
          const daysDiff = Math.floor((now.getTime() - lastWornDate.getTime()) / (1000 * 60 * 60 * 24));
          
          switch (lastWornFilter) {
            case "last-week":
              return daysDiff <= 7;
            case "last-month":
              return daysDiff <= 30;
            case "last-3-months":
              return daysDiff <= 90;
            case "over-3-months":
              return daysDiff > 90;
            case "never":
              return false; // Already handled above
            default:
              return true;
          }
        });
      }
      
      // Sort items
      return [...filtered].sort((a, b) => {
        switch (sortOption) {
          case "name-asc":
            return a.name.localeCompare(b.name);
          case "name-desc":
            return b.name.localeCompare(a.name);
          case "price-asc":
            return parseFloat(a.cost?.toString() || "0") - parseFloat(b.cost?.toString() || "0");
          case "price-desc":
            return parseFloat(b.cost?.toString() || "0") - parseFloat(a.cost?.toString() || "0");
          case "cpw-asc":
            return getCostPerWear(a) - getCostPerWear(b);
          case "cpw-desc":
            return getCostPerWear(b) - getCostPerWear(a);
          case "newest":
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          case "oldest":
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          default:
            return 0;
        }
      });
    },
    enabled: !!wears // Only run this query after wears are loaded
  });
  
  // Delete item mutation
  const deleteItemMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/items'] });
      toast({
        title: "Item deleted",
        description: "The item has been successfully deleted.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete the item. Please try again.",
        variant: "destructive",
      });
      console.error("Error deleting item:", error);
    }
  });
  
  const handleDeleteItem = (id: number) => {
    if (window.confirm("Are you sure you want to delete this item? This action cannot be undone.")) {
      deleteItemMutation.mutate(id);
    }
  };
  
  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value);
    
    // Update URL if category changes
    if (value === "all") {
      setLocation("/items");
    } else {
      setLocation(`/items?category=${value}`);
    }
  };
  
  return (
    <div className="p-4 md:p-6">
      <div className="mb-4 md:mb-6">
        <h2 className="text-2xl font-bold text-gray-800">My Items</h2>
        <p className="text-gray-600">Manage your wardrobe items</p>
      </div>
      
      {/* Filters and Controls */}
      <Card className="mb-4 md:mb-6">
        <CardContent className="p-3 md:p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
            <div>
              <Input
                placeholder="Search items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
              />
            </div>
            
            <div>
              <Select
                value={categoryFilter}
                onValueChange={handleCategoryChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories?.map((category) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select
                value={wearStatusFilter}
                onValueChange={setWearStatusFilter}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Wear Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Items</SelectItem>
                  <SelectItem value="never-worn">Never Worn</SelectItem>
                  <SelectItem value="worn-once">Worn Once</SelectItem>
                  <SelectItem value="worn-multiple">Worn Multiple Times</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select
                value={lastWornFilter}
                onValueChange={setLastWornFilter}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Last Worn" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any Time</SelectItem>
                  <SelectItem value="last-week">Last Week</SelectItem>
                  <SelectItem value="last-month">Last Month</SelectItem>
                  <SelectItem value="last-3-months">Last 3 Months</SelectItem>
                  <SelectItem value="over-3-months">Over 3 Months Ago</SelectItem>
                  <SelectItem value="never">Never Worn</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Select
                value={sortOption}
                onValueChange={setSortOption}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                  <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                  <SelectItem value="price-asc">Price (Low to High)</SelectItem>
                  <SelectItem value="price-desc">Price (High to Low)</SelectItem>
                  <SelectItem value="cpw-asc">Cost per Wear (Low to High)</SelectItem>
                  <SelectItem value="cpw-desc">Cost per Wear (High to Low)</SelectItem>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="mt-4 flex justify-between items-center">
            <div className="text-sm text-gray-500">
              {!itemsLoading && items ? `${items.length} items found` : "Loading..."}
            </div>
            <Button onClick={() => setLocation("/add")}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add New Item 👕
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Items Grid */}
      {itemsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <div className="p-6">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2 mb-4" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : items && items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div key={item.id} className="relative">
              <ItemCard 
                item={item} 
                onDelete={() => handleDeleteItem(item.id)} 
                onEdit={() => setLocation(`/items/${item.id}/edit`)}
                onLogWear={() => setLocation(`/wears?itemId=${item.id}`)}
              />
              <div className="absolute top-4 right-4">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="h-8 w-8 p-0 rounded-full bg-white bg-opacity-70 hover:bg-opacity-100 shadow-sm"
                  onClick={() => {
                    setSelectedItem({ id: item.id, name: item.name });
                    setQrDialogOpen(true);
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 4a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm2 2V5h1v1H5zM3 13a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3zm2 2v-1h1v1H5zM13 3a1 1 0 00-1 1v3a1 1 0 001 1h3a1 1 0 001-1V4a1 1 0 00-1-1h-3zm1 2v1h1V5h-1z" clipRule="evenodd" />
                    <path d="M11 4a1 1 0 10-2 0v1a1 1 0 002 0V4zM10 7a1 1 0 011 1v1h2a1 1 0 110 2h-3a1 1 0 01-1-1V8a1 1 0 011-1zM16 9a1 1 0 100 2 1 1 0 000-2zM9 13a1 1 0 011-1h1a1 1 0 110 2v2a1 1 0 11-2 0v-3zM7 11a1 1 0 100-2H4a1 1 0 100 2h3zM17 13a1 1 0 01-1 1h-2a1 1 0 110-2h2a1 1 0 011 1zM16 17a1 1 0 100-2h-3a1 1 0 100 2h3z" />
                  </svg>
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card className="p-6 text-center">
          <div className="py-12">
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
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No items found 👕
            </h3>
            <p className="text-gray-500 mb-6">
              {searchQuery || categoryFilter !== "all" 
                ? "Nothing here — try adjusting your filters! 🔍" 
                : "Your closet's empty — let's fill it with style! 👗✨"}
            </p>
            <Button onClick={() => setLocation("/add")}>
              Add New Item ✨
            </Button>
          </div>
        </Card>
      )}
      
      {/* QR Code Dialog */}
      {selectedItem && (
        <GenerateQRDialog
          isOpen={qrDialogOpen}
          onClose={() => setQrDialogOpen(false)}
          itemId={selectedItem.id}
          itemName={selectedItem.name}
        />
      )}
    </div>
  );
}
