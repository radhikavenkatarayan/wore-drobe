import { useDrag } from 'react-dnd';
import { RotateCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FurnitureItemProps {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  color?: string;
  onRemove: (id: string) => void;
  onRotate: (id: string) => void;
}

export function FurnitureItem({
  id,
  type,
  x,
  y,
  width,
  height,
  rotation,
  color = '#8a6343',
  onRemove,
  onRotate
}: FurnitureItemProps) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'furniture',
    item: { id, type, x, y },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }));
  
  // Render different furniture types
  const renderFurnitureShape = () => {
    switch (type) {
      case 'closet':
        return (
          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <rect width="100" height="100" fill={color} />
            <line x1="50" y1="0" x2="50" y2="100" stroke="#000" strokeWidth="2" />
            <circle cx="45" cy="50" r="3" fill="#000" />
            <circle cx="55" cy="50" r="3" fill="#000" />
          </svg>
        );
      case 'dresser':
        return (
          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <rect width="100" height="100" fill={color} />
            <line x1="0" y1="33" x2="100" y2="33" stroke="#000" strokeWidth="1" />
            <line x1="0" y1="66" x2="100" y2="66" stroke="#000" strokeWidth="1" />
            <circle cx="50" cy="16.5" r="3" fill="#000" />
            <circle cx="50" cy="49.5" r="3" fill="#000" />
            <circle cx="50" cy="82.5" r="3" fill="#000" />
          </svg>
        );
      case 'rack':
        return (
          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <rect x="10" y="0" width="5" height="100" fill={color} />
            <rect x="85" y="0" width="5" height="100" fill={color} />
            <rect x="0" y="10" width="100" height="5" fill={color} />
            <rect x="10" y="15" width="80" height="2" fill={color} />
          </svg>
        );
      case 'shelf':
        return (
          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <rect width="100" height="15" fill={color} />
            <rect x="5" y="15" width="5" height="85" fill={color} />
            <rect x="90" y="15" width="5" height="85" fill={color} />
          </svg>
        );
      case 'wall':
        return (
          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <rect width="100" height="100" fill="#a0a0a0" fillOpacity="0.8" />
            <line x1="0" y1="0" x2="100" y2="0" stroke="#888" strokeWidth="3" />
            <line x1="0" y1="100" x2="100" y2="100" stroke="#888" strokeWidth="3" />
          </svg>
        );
      default:
        return (
          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <rect width="100" height="100" fill={color} />
          </svg>
        );
    }
  };
  
  return (
    <div
      ref={drag}
      className={`absolute cursor-move overflow-visible ${isDragging ? 'opacity-50' : ''}`}
      style={{
        left: x,
        top: y,
        width: `${width}px`,
        height: `${height}px`,
        transform: `rotate(${rotation}deg)`,
        transformOrigin: 'center center',
      }}
    >
      {renderFurnitureShape()}
      
      {/* Controls (visible on hover) */}
      <div className="absolute top-0 right-0 opacity-0 hover:opacity-100 transition-opacity">
        <Button 
          size="icon" 
          variant="destructive" 
          className="h-6 w-6 rounded-full" 
          onClick={(e) => {
            e.stopPropagation();
            onRemove(id);
          }}
        >
          <X className="h-3 w-3" />
        </Button>
        <Button 
          size="icon" 
          variant="secondary" 
          className="h-6 w-6 rounded-full ml-1" 
          onClick={(e) => {
            e.stopPropagation();
            onRotate(id);
          }}
        >
          <RotateCw className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
