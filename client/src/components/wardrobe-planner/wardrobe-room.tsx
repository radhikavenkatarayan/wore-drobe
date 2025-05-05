import { useDrop } from 'react-dnd';
import { FurnitureItem } from '@/components/wardrobe-planner/furniture-item';
import { ClothingItem } from '@/components/wardrobe-planner/clothing-item';
import { ItemWithCategory } from '@shared/schema';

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

interface WardrobeRoomProps {
  furniture: DraggableFurniture[];
  clothingItems: DraggableItem[];
  userItems: ItemWithCategory[];
  onMoveFurniture: (id: string, x: number, y: number) => void;
  onMoveClothingItem: (id: number, x: number, y: number) => void;
  onRemoveFurniture: (id: string) => void;
  onRemoveClothingItem: (id: number) => void;
  onRotateFurniture: (id: string) => void;
  onRotateClothingItem: (id: number) => void;
}

export function WardrobeRoom({
  furniture,
  clothingItems,
  userItems,
  onMoveFurniture,
  onMoveClothingItem,
  onRemoveFurniture,
  onRemoveClothingItem,
  onRotateFurniture,
  onRotateClothingItem
}: WardrobeRoomProps) {
  // Set up the drop target for room
  const [, drop] = useDrop(() => ({
    accept: ['furniture', 'clothing'],
    drop: (item: any, monitor) => {
      const delta = monitor.getDifferenceFromInitialOffset();
      if (!delta) return;
      
      // Calculate new position
      const x = Math.round(item.x + delta.x);
      const y = Math.round(item.y + delta.y);
      
      // Handle different item types
      if (item.type === 'furniture') {
        onMoveFurniture(item.id, x, y);
      } else if (item.type === 'clothing') {
        onMoveClothingItem(item.id, x, y);
      }
      
      return undefined;
    },
  }));
  
  // Find clothing item data by ID
  const getClothingItemData = (itemId: number) => {
    return userItems.find(item => item.id === itemId);
  };
  
  return (
    <div 
      ref={drop}
      className="relative w-full h-[600px] bg-gray-100 dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden"
      style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'40\' height=\'40\' viewBox=\'0 0 40 40\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%23f0f0f0\' fill-opacity=\'0.4\' fill-rule=\'evenodd\'%3E%3Cpath d=\'M0 0h40v40H0V0zm2 2h36v36H2V2z\'/%3E%3C/g%3E%3C/svg%3E")' }}
    >
      {/* Render furniture items */}
      {furniture.map((item) => (
        <FurnitureItem
          key={item.id}
          id={item.id}
          type={item.type}
          x={item.x}
          y={item.y}
          width={item.width}
          height={item.height}
          rotation={item.rotation || 0}
          color={item.color}
          onRemove={onRemoveFurniture}
          onRotate={onRotateFurniture}
        />
      ))}
      
      {/* Render clothing items */}
      {clothingItems.map((item) => {
        const itemData = getClothingItemData(item.itemId);
        if (!itemData) return null;
        
        return (
          <ClothingItem
            key={item.id}
            id={item.id}
            itemId={item.itemId}
            x={item.x}
            y={item.y}
            rotation={item.rotation || 0}
            itemData={itemData}
            onRemove={onRemoveClothingItem}
            onRotate={onRotateClothingItem}
          />
        );
      })}
    </div>
  );
}
