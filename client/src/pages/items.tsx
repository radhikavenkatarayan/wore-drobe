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
  
  // Fetch categories
  const { data: categories, isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ['/api/categories']
  });
  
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
      
      // Sort items
      return [...filtered].sort((a, b) => {
        switch (sortOption) {
          case "name-asc":
            return a.name.localeCompare(b.name);
          case "name-desc":
            return b.name.localeCompare(a.name);
          case "price-asc":
            return (a.cost || 0) - (b.cost || 0);
          case "price-desc":
            return (b.cost || 0) - (a.cost || 0);
          case "newest":
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          case "oldest":
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          default:
            return 0;
        }
      });
    }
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
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">My Items</h2>
        <p className="text-gray-600">Manage your wardrobe items</p>
      </div>
      
      {/* Filters and Controls */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              Add New Item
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
            <ItemCard 
              key={item.id} 
              item={item} 
              onDelete={() => handleDeleteItem(item.id)} 
              onEdit={() => setLocation(`/items/${item.id}/edit`)}
              onLogWear={() => setLocation(`/wears?itemId=${item.id}`)}
            />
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
              No items found
            </h3>
            <p className="text-gray-500 mb-6">
              {searchQuery || categoryFilter !== "all" 
                ? "Try adjusting your filters or search query" 
                : "Start building your wardrobe by adding items"}
            </p>
            <Button onClick={() => setLocation("/add")}>
              Add New Item
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
