import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import { ItemWithCategory } from '@shared/schema';

interface ClothingItemsListProps {
  items: ItemWithCategory[];
  onAddItem: (itemId: number) => void;
}

export function ClothingItemsList({ items, onAddItem }: ClothingItemsListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  // Get all unique categories
  const categories = items.reduce<{ id: number, name: string }[]>((acc, item) => {
    if (!acc.some(cat => cat.id === item.category.id)) {
      acc.push(item.category);
    }
    return acc;
  }, []);
  
  // Filter items based on search term and category
  const filteredItems = items.filter(item => {
    const matchesSearch = searchTerm === '' || 
      item.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategory === 'all' || 
      item.category.id === parseInt(selectedCategory);
    
    return matchesSearch && matchesCategory;
  });
  
  // Get a color based on item category
  const getCategoryColor = (categoryName: string) => {
    const colors: {[key: string]: string} = {
      'Tops': '#f44336', // Bright Red
      'Bottoms': '#2196f3', // Bright Blue
      'Outerwear': '#4caf50', // Bright Green
      'Shoes': '#ffc107', // Bright Yellow
      'Accessories': '#9c27b0', // Bright Purple
      'Dress': '#e91e63', // Bright Pink
      'Skirt': '#3f51b5', // Bright Indigo
      'Activewear': '#03a9f4', // Bright Light Blue
      'Loungewear': '#009688', // Bright Teal
      'Sarees': '#ff5722', // Bright Orange
      'Salwar Kurta': '#673ab7', // Bright Deep Purple
      'Nightwear': '#607d8b', // Bright Blue Grey
    };
    
    return colors[categoryName] || '#a0a0a0';
  };
  
  return (
    <div>
      <div className="space-y-4 mb-4">
        <div>
          <Label htmlFor="search-items">Search</Label>
          <Input
            id="search-items"
            placeholder="Search items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div>
          <Label htmlFor="category-filter">Category</Label>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger id="category-filter">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id.toString()}>{category.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <ScrollArea className="h-[300px] border rounded-md p-2">
        {filteredItems.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            No items found. Try adjusting your filters.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredItems.map((item) => (
              <div 
                key={item.id} 
                className="p-3 border rounded-md flex items-center justify-between hover:bg-gray-50 transition-colors mb-2"
              >
                <div className="flex items-center flex-1">
                  <div 
                    className="w-10 h-10 rounded-md mr-3 flex items-center justify-center text-white"
                    style={{ backgroundColor: getCategoryColor(item.category.name) }}
                  >
                    {item.name.substring(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-medium">{item.name}</div>
                    <div className="text-xs text-gray-500">{item.category.name}</div>
                  </div>
                </div>
                <Button 
                  size="sm" 
                  variant="outline"
                  className="ml-2 min-w-[80px]"
                  onClick={() => onAddItem(item.id)}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add
                </Button>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
