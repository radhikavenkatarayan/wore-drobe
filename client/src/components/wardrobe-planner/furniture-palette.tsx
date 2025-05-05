import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';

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

interface FurniturePaletteProps {
  onAddFurniture: (furniture: DraggableFurniture) => void;
}

const furnitureTypes = [
  { id: 'closet', name: 'Wardrobe Closet', defaultWidth: 120, defaultHeight: 60 },
  { id: 'dresser', name: 'Drawer Unit', defaultWidth: 100, defaultHeight: 40 },
  { id: 'rack', name: 'Clothing Rack', defaultWidth: 120, defaultHeight: 30 },
  { id: 'shelf', name: 'Wall Shelf', defaultWidth: 120, defaultHeight: 30 },
  { id: 'wall', name: 'Wall/Divider', defaultWidth: 200, defaultHeight: 10 },
  { id: 'custom', name: 'Storage Box', defaultWidth: 60, defaultHeight: 60 },
];

const colorOptions = [
  { id: 'brown', name: 'Brown', value: '#8a6343' },
  { id: 'darkBrown', name: 'Dark Brown', value: '#5d4037' },
  { id: 'black', name: 'Black', value: '#424242' },
  { id: 'white', name: 'White', value: '#f5f5f5' },
  { id: 'grey', name: 'Grey', value: '#9e9e9e' },
  { id: 'beige', name: 'Beige', value: '#d7ccc8' },
];

export function FurniturePalette({ onAddFurniture }: FurniturePaletteProps) {
  const [selectedType, setSelectedType] = useState(furnitureTypes[0].id);
  const [width, setWidth] = useState(furnitureTypes[0].defaultWidth.toString());
  const [height, setHeight] = useState(furnitureTypes[0].defaultHeight.toString());
  const [color, setColor] = useState(colorOptions[0].value);
  
  // Get the furniture type object
  const getFurnitureType = () => {
    return furnitureTypes.find(type => type.id === selectedType) || furnitureTypes[0];
  };
  
  // Handle type selection
  const handleTypeChange = (value: string) => {
    setSelectedType(value);
    const furnitureType = furnitureTypes.find(type => type.id === value);
    if (furnitureType) {
      setWidth(furnitureType.defaultWidth.toString());
      setHeight(furnitureType.defaultHeight.toString());
    }
  };
  
  // Handle adding furniture
  const handleAddFurniture = () => {
    const newFurniture: DraggableFurniture = {
      id: `furniture-${Date.now()}`,
      type: selectedType,
      x: 100, // Default position
      y: 100, // Default position
      width: parseInt(width) || 60,
      height: parseInt(height) || 60,
      rotation: 0,
      color
    };
    
    onAddFurniture(newFurniture);
  };
  
  // Render preview of furniture item
  const renderPreview = () => {
    const type = getFurnitureType();
    
    return (
      <div 
        className="border border-gray-200 rounded-md bg-gray-50 flex items-center justify-center p-4"
        style={{ height: '150px' }}
      >
        <div 
          style={{
            width: `${Math.min(parseInt(width) || 60, 100)}px`,
            height: `${Math.min(parseInt(height) || 60, 100)}px`,
            backgroundColor: type.id !== 'rack' && type.id !== 'shelf' ? color : 'transparent',
            position: 'relative',
            border: type.id === 'rack' || type.id === 'shelf' ? 'none' : '1px solid #e2e8f0',
          }}
        >
          {type.id === 'closet' && (
            <>
              <div style={{ 
                position: 'absolute', 
                left: '50%', 
                top: 0, 
                bottom: 0, 
                width: '1px', 
                backgroundColor: '#000' 
              }} />
              <div style={{ 
                position: 'absolute', 
                left: '48%', 
                top: '50%', 
                width: '4px', 
                height: '4px', 
                backgroundColor: '#000', 
                borderRadius: '50%' 
              }} />
              <div style={{ 
                position: 'absolute', 
                left: '52%', 
                top: '50%', 
                width: '4px', 
                height: '4px', 
                backgroundColor: '#000', 
                borderRadius: '50%' 
              }} />
            </>
          )}
          
          {type.id === 'dresser' && (
            <>
              <div style={{ 
                position: 'absolute', 
                left: 0, 
                right: 0, 
                top: '33%', 
                height: '1px', 
                backgroundColor: '#000' 
              }} />
              <div style={{ 
                position: 'absolute', 
                left: 0, 
                right: 0, 
                top: '66%', 
                height: '1px', 
                backgroundColor: '#000' 
              }} />
              <div style={{ 
                position: 'absolute', 
                left: '50%', 
                top: '16.5%', 
                width: '4px', 
                height: '4px', 
                backgroundColor: '#000', 
                borderRadius: '50%' 
              }} />
              <div style={{ 
                position: 'absolute', 
                left: '50%', 
                top: '49.5%', 
                width: '4px', 
                height: '4px', 
                backgroundColor: '#000', 
                borderRadius: '50%' 
              }} />
              <div style={{ 
                position: 'absolute', 
                left: '50%', 
                top: '82.5%', 
                width: '4px', 
                height: '4px', 
                backgroundColor: '#000', 
                borderRadius: '50%' 
              }} />
            </>
          )}
          
          {type.id === 'rack' && (
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
              <rect x="10" y="0" width="5" height="100" fill={color} />
              <rect x="85" y="0" width="5" height="100" fill={color} />
              <rect x="0" y="10" width="100" height="5" fill={color} />
              <rect x="10" y="15" width="80" height="2" fill={color} />
            </svg>
          )}
          
          {type.id === 'shelf' && (
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
              <rect width="100" height="15" fill={color} />
              <rect x="5" y="15" width="5" height="85" fill={color} />
              <rect x="90" y="15" width="5" height="85" fill={color} />
            </svg>
          )}
          
          {type.id === 'wall' && (
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
              <rect width="100" height="100" fill="#a0a0a0" fillOpacity="0.8" />
              <line x1="0" y1="0" x2="100" y2="0" stroke="#888" strokeWidth="3" />
              <line x1="0" y1="100" x2="100" y2="100" stroke="#888" strokeWidth="3" />
            </svg>
          )}
        </div>
      </div>
    );
  };
  
  return (
    <div>
      <p className="text-sm mb-4 text-muted-foreground">Create storage items for your virtual wardrobe layout:</p>
      <div className="mb-4">
        <Label htmlFor="furniture-type">Storage Item Type</Label>
        <Select value={selectedType} onValueChange={handleTypeChange}>
          <SelectTrigger id="furniture-type">
            <SelectValue placeholder="Select Storage Item Type" />
          </SelectTrigger>
          <SelectContent>
            {furnitureTypes.map((type) => (
              <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <Label htmlFor="furniture-width">Width (px)</Label>
          <Input
            id="furniture-width"
            type="number"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            min="10"
            max="400"
          />
        </div>
        <div>
          <Label htmlFor="furniture-height">Height (px)</Label>
          <Input
            id="furniture-height"
            type="number"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            min="10"
            max="400"
          />
        </div>
      </div>
      
      <div className="mb-4">
        <Label htmlFor="furniture-color">Color</Label>
        <Select value={color} onValueChange={setColor}>
          <SelectTrigger id="furniture-color">
            <div className="flex items-center">
              <div
                className="w-4 h-4 rounded-full mr-2"
                style={{ backgroundColor: color }}
              />
              <SelectValue placeholder="Select Color" />
            </div>
          </SelectTrigger>
          <SelectContent>
            {colorOptions.map((colorOption) => (
              <SelectItem key={colorOption.id} value={colorOption.value}>
                <div className="flex items-center">
                  <div
                    className="w-4 h-4 rounded-full mr-2"
                    style={{ backgroundColor: colorOption.value }}
                  />
                  {colorOption.name}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      <div className="mb-6">
        <Label>Preview</Label>
        {renderPreview()}
      </div>
      
      <Button 
        onClick={handleAddFurniture} 
        className="w-full"
      >
        Add Storage Item
      </Button>
    </div>
  );
}
