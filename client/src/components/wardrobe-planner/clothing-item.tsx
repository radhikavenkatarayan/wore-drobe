import { useDrag } from 'react-dnd';
import { RotateCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ItemWithCategory } from '@shared/schema';

interface ClothingItemProps {
  id: number;
  itemId: number;
  x: number;
  y: number;
  rotation: number;
  itemData: ItemWithCategory;
  onRemove: (id: number) => void;
  onRotate: (id: number) => void;
}

export function ClothingItem({
  id,
  itemId,
  x,
  y,
  rotation,
  itemData,
  onRemove,
  onRotate
}: ClothingItemProps) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'clothing',
    item: { id, type: 'clothing', x, y },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }));
  
  // Get a color based on item category
  const getCategoryColor = () => {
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
    
    return colors[itemData.category.name] || '#a0a0a0';
  };
  
  // Determine the icon/shape based on item category
  const renderItemShape = () => {
    const color = getCategoryColor();
    const categoryName = itemData.category.name;
    
    switch (categoryName) {
      case 'Tops':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <path d="M40,20 L60,20 L65,35 L80,25 L85,35 L70,50 L70,80 L30,80 L30,50 L15,35 L20,25 L35,35 Z" fill={color} />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">T</text>
          </svg>
        );
      case 'Bottoms':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <path d="M30,20 L70,20 L75,30 L75,80 L60,80 L60,50 L50,70 L40,50 L40,80 L25,80 L25,30 Z" fill={color} />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">B</text>
          </svg>
        );
      case 'Dress':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <path d="M40,15 L60,15 L65,25 L80,20 L75,40 L70,85 L50,90 L30,85 L25,40 L20,20 L35,25 Z" fill={color} />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">D</text>
          </svg>
        );
      case 'Skirt':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <path d="M30,20 L70,20 L75,40 L65,80 L35,80 L25,40 Z" fill={color} />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">S</text>
          </svg>
        );
      case 'Sarees':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <path d="M30,15 L70,15 L75,25 L80,85 L20,85 L25,25 Z" fill={color} />
            <path d="M40,35 Q50,15 60,35 Q70,55 60,75 Q50,95 40,75 Q30,55 40,35 Z" fill="white" fillOpacity="0.3" />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">Sa</text>
          </svg>
        );
      case 'Outerwear':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <path d="M25,20 L45,15 L55,15 L75,20 L85,30 L80,80 L65,85 L65,75 L50,75 L35,75 L35,85 L20,80 L15,30 Z" fill={color} />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">O</text>
          </svg>
        );
      case 'Shoes':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <ellipse cx="50" cy="50" rx="40" ry="20" fill={color} />
            <path d="M80,50 C85,55 85,60 75,65 C55,70 45,70 25,65 C15,60 15,55 20,50 Z" fill={color} />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">Sh</text>
          </svg>
        );
      case 'Accessories':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <circle cx="50" cy="50" r="35" fill={color} />
            <circle cx="50" cy="50" r="25" fill="white" fillOpacity="0.3" />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">A</text>
          </svg>
        );
      case 'Activewear':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <rect x="25" y="20" width="50" height="60" rx="10" ry="10" fill={color} />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">Ac</text>
          </svg>
        );
      case 'Loungewear':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <rect x="25" y="20" width="50" height="60" rx="25" ry="25" fill={color} />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">L</text>
          </svg>
        );
      case 'Salwar Kurta':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <path d="M35,15 L65,15 L70,25 L75,85 L50,90 L25,85 L30,25 Z" fill={color} />
            <path d="M45,45 L55,45 L60,85 L40,85 Z" fill="white" fillOpacity="0.3" />
            <text x="50" y="35" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">SK</text>
          </svg>
        );
      case 'Nightwear':
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <path d="M30,20 L70,20 L65,80 L35,80 Z" fill={color} />
            <path d="M40,30 C50,25 60,30 60,40 C60,50 40,50 40,60 C40,70 50,75 60,70" stroke="white" strokeWidth="3" fill="none" />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">N</text>
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <rect x="25" y="25" width="50" height="50" rx="5" ry="5" fill={color} />
            <text x="50" y="55" textAnchor="middle" fill="white" fontWeight="bold" fontSize="12">{itemData.name.substring(0, 2)}</text>
          </svg>
        );
    }
  };
  
  return (
    <div
      ref={drag}
      className={`absolute cursor-move ${isDragging ? 'opacity-50' : 'opacity-100'}`}
      style={{
        left: x,
        top: y,
        width: '60px',
        height: '60px',
        transform: `rotate(${rotation}deg)`,
        transformOrigin: 'center center',
        zIndex: 10,
      }}
      title={`${itemData.name} (${itemData.category.name})`}
    >
      {renderItemShape()}
      
      {/* Controls (visible on hover) */}
      <div className="absolute top-0 right-0 opacity-0 hover:opacity-100 transition-opacity">
        <Button 
          size="icon" 
          variant="destructive" 
          className="h-5 w-5 rounded-full" 
          onClick={(e) => {
            e.stopPropagation();
            onRemove(id);
          }}
        >
          <X className="h-2.5 w-2.5" />
        </Button>
        <Button 
          size="icon" 
          variant="secondary" 
          className="h-5 w-5 rounded-full ml-1" 
          onClick={(e) => {
            e.stopPropagation();
            onRotate(id);
          }}
        >
          <RotateCw className="h-2.5 w-2.5" />
        </Button>
      </div>
    </div>
  );
}
