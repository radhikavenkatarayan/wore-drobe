import { useState } from "react";
import { ItemForm } from "@/components/item-form";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ItemCreate } from "@shared/schema";

export default function AddItem() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const addItemMutation = useMutation({
    mutationFn: async (data: ItemCreate) => {
      const response = await apiRequest('POST', '/api/items', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Item added",
        description: "Your item has been added successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/items'] });
      setLocation("/items");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to add item. Please try again.",
        variant: "destructive",
      });
      console.error("Error adding item:", error);
    }
  });
  
  const handleSubmit = (data: ItemCreate) => {
    addItemMutation.mutate(data);
  };
  
  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Add New Item</h2>
        <p className="text-gray-600">Add a new piece to your wardrobe</p>
      </div>
      
      <ItemForm 
        onSubmit={handleSubmit} 
        isSubmitting={addItemMutation.isPending} 
        onCancel={() => setLocation("/items")}
      />
    </div>
  );
}
