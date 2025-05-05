import { useEffect, useState } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, useLocation } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { queryClient, getQueryFn } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Info, Save, Plus, Trash2, Edit, ArrowLeft } from 'lucide-react';
import { WardrobeRoom } from '../components/wardrobe-planner/wardrobe-room';
import { FurniturePalette } from '../components/wardrobe-planner/furniture-palette';
import { ClothingItemsList } from '../components/wardrobe-planner/clothing-items-list';
import { WardrobeLayout, ItemWithCategory } from '@shared/schema';

interface DraggableFurniture {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  color?: string;
}

interface DraggableItem {
  id: number; // Unique ID for the draggable instance
  itemId: number; // ID of the actual clothing item
  x: number;
  y: number;
  rotation?: number;
}

interface LayoutData {
  furniture: DraggableFurniture[];
  items: DraggableItem[];
}

export default function WardrobePlanner() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  
  // If viewing a specific layout
  const layoutId = id ? parseInt(id) : undefined;
  
  // States for the planner
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [furniture, setFurniture] = useState<DraggableFurniture[]>([]);
  const [clothingItems, setClothingItems] = useState<DraggableItem[]>([]);
  const [activeTab, setActiveTab] = useState<string>('furniture');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch existing layout if editing
  const { data: layout, isLoading: isLoadingLayout } = useQuery<WardrobeLayout>({
    queryKey: ['/api/wardrobe-layouts', layoutId],
    queryFn: getQueryFn({ on401: 'throw' }),
    enabled: !!layoutId, // Only run query if layoutId exists
  });
  
  // Fetch user's clothing items
  const { data: userItems, isLoading: isLoadingItems } = useQuery<ItemWithCategory[]>({
    queryKey: ['/api/items'],
    queryFn: getQueryFn({ on401: 'throw' }),
  });
  
  // Mutation to save layout
  const createLayoutMutation = useMutation({
    mutationFn: async (layoutData: any) => {
      const response = await fetch('/api/wardrobe-layouts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(layoutData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create layout');
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/wardrobe-layouts'] });
      navigate(`/wardrobe-planner/${data.id}`);
    },
    onError: (error: Error) => {
      setError(error.message);
      setIsSaving(false);
    },
  });
  
  // Mutation to update layout
  const updateLayoutMutation = useMutation({
    mutationFn: async ({ id, layoutData }: { id: number; layoutData: any }) => {
      const response = await fetch(`/api/wardrobe-layouts/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(layoutData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update layout');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wardrobe-layouts', layoutId] });
      setIsSaving(false);
    },
    onError: (error: Error) => {
      setError(error.message);
      setIsSaving(false);
    },
  });
  
  // Initialize from existing layout if editing
  useEffect(() => {
    if (layout && layout.layoutData) {
      try {
        const parsedData = JSON.parse(layout.layoutData as string) as LayoutData;
        setName(layout.name);
        setDescription(layout.description || '');
        setFurniture(parsedData.furniture || []);
        setClothingItems(parsedData.items || []);
      } catch (e) {
        console.error('Error parsing layout data:', e);
        setError('Could not load layout data. Format may be corrupted.');
      }
    }
  }, [layout]);
  
  // Handle saving the layout
  const handleSave = () => {
    if (!name.trim()) {
      setError('Please provide a name for this layout');
      return;
    }
    
    setIsSaving(true);
    setError(null);
    
    const layoutData = {
      name,
      description,
      layoutData: JSON.stringify({
        furniture,
        items: clothingItems,
      }),
    };
    
    if (layoutId) {
      updateLayoutMutation.mutate({ id: layoutId, layoutData });
    } else {
      createLayoutMutation.mutate(layoutData);
    }
  };
  
  // Handle adding a new furniture item
  const handleAddFurniture = (furnitureItem: DraggableFurniture) => {
    setFurniture([...furniture, furnitureItem]);
  };
  
  // Handle adding a clothing item to the room
  const handleAddClothingItem = (itemId: number) => {
    // Generate a new unique ID for this instance
    const newId = Date.now();
    
    // Place item at a default position
    setClothingItems([...clothingItems, {
      id: newId,
      itemId,
      x: 100, // Default position
      y: 100, // Default position
    }]);
  };
  
  // Handle moving furniture
  const handleMoveFurniture = (id: string, x: number, y: number) => {
    setFurniture(furniture.map(item => {
      if (item.id === id) {
        return { ...item, x, y };
      }
      return item;
    }));
  };
  
  // Handle moving clothing items
  const handleMoveClothingItem = (id: number, x: number, y: number) => {
    setClothingItems(clothingItems.map(item => {
      if (item.id === id) {
        return { ...item, x, y };
      }
      return item;
    }));
  };
  
  // Handle removing furniture
  const handleRemoveFurniture = (id: string) => {
    setFurniture(furniture.filter(item => item.id !== id));
  };
  
  // Handle removing clothing item
  const handleRemoveClothingItem = (id: number) => {
    setClothingItems(clothingItems.filter(item => item.id !== id));
  };
  
  // Handle rotating furniture
  const handleRotateFurniture = (id: string) => {
    setFurniture(furniture.map(item => {
      if (item.id === id) {
        return { ...item, rotation: (item.rotation || 0) + 90 };
      }
      return item;
    }));
  };
  
  // Handle rotating clothing item
  const handleRotateClothingItem = (id: number) => {
    setClothingItems(clothingItems.map(item => {
      if (item.id === id) {
        return { ...item, rotation: (item.rotation || 0) + 90 };
      }
      return item;
    }));
  };
  
  // Loading state
  if (layoutId && isLoadingLayout) {
    return (
      <div className="p-8 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading wardrobe layout...</span>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate('/wardrobe-layouts')}
            className="mr-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <h1 className="text-2xl font-bold">
            {layoutId ? 'Edit Wardrobe Layout' : 'Create New Wardrobe Layout'}
          </h1>
        </div>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Layout
            </>
          )}
        </Button>
      </div>
      
      {error && (
        <Alert variant="destructive" className="mb-6">
          <Info className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Layout Information</CardTitle>
              <CardDescription>
                Give your wardrobe layout a name and description
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="layout-name">Layout Name</Label>
                  <Input
                    id="layout-name"
                    placeholder="My Bedroom Closet"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="layout-description">Description (optional)</Label>
                  <Textarea
                    id="layout-description"
                    placeholder="A description of this wardrobe layout..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Virtual Wardrobe Layout</CardTitle>
              <CardDescription>
                Drag and drop storage furniture and clothing items to visualize your wardrobe organization
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DndProvider backend={HTML5Backend}>
                <WardrobeRoom
                  furniture={furniture}
                  clothingItems={clothingItems}
                  userItems={userItems || []}
                  onMoveFurniture={handleMoveFurniture}
                  onMoveClothingItem={handleMoveClothingItem}
                  onRemoveFurniture={handleRemoveFurniture}
                  onRemoveClothingItem={handleRemoveClothingItem}
                  onRotateFurniture={handleRotateFurniture}
                  onRotateClothingItem={handleRotateClothingItem}
                />
              </DndProvider>
            </CardContent>
          </Card>
        </div>
        
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Add to Layout</CardTitle>
              <CardDescription>
                Add storage furniture and clothing items to your wardrobe layout
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="furniture" onValueChange={setActiveTab} value={activeTab}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="furniture">Storage Items</TabsTrigger>
                  <TabsTrigger value="clothing">Clothing Items</TabsTrigger>
                </TabsList>
                <TabsContent value="furniture" className="pt-4">
                  <FurniturePalette onAddFurniture={handleAddFurniture} />
                </TabsContent>
                <TabsContent value="clothing" className="pt-4">
                  {isLoadingItems ? (
                    <div className="flex items-center justify-center p-4">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="ml-2">Loading items...</span>
                    </div>
                  ) : (
                    <ClothingItemsList 
                      items={userItems || []} 
                      onAddItem={handleAddClothingItem} 
                    />
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
