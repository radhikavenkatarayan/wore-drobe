import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Leaf, Recycle, Droplet, Truck } from "lucide-react";
import { Item, Wear } from "@shared/schema";
import { formatCurrency } from "@/lib/utils";

interface SustainabilityCardProps {
  item?: Item;
  wears?: Wear[];
  wearCount?: number;
  totalCost?: number | string | null;
  currencySymbol?: string;
  className?: string;
  isLoading?: boolean;
}

// Carbon footprint by material type (in kg CO2e)
const carbonFootprint: Record<string, number> = {
  cotton: 2.1,
  polyester: 5.5,
  wool: 5.8,
  silk: 3.5,
  linen: 1.9,
  denim: 20,
  leather: 25,
  synthetic: 5.8,
  blend: 4.2,
  other: 3.0
};

// Reduction factor based on acquisition type
const acquisitionFactor: Record<string, number> = {
  new: 1.0, // No reduction, full footprint
  secondhand: 0.2, // 80% reduction
  rented: 0.1, // 90% reduction
  upcycled: 0.3, // 70% reduction
  handmade: 0.6, // 40% reduction
  gifted: 0.1 // 90% reduction (like rented)
};

export default function SustainabilityCard({
  item,
  wears = [],
  wearCount = 0,
  totalCost,
  currencySymbol = '$',
  className,
  isLoading = false
}: SustainabilityCardProps) {
  // If no item, show placeholder
  if (!item) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Sustainability Impact</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Select an item to view sustainability metrics</p>
        </CardContent>
      </Card>
    );
  }

  // Calculate footprint based on material and acquisition type
  const materialType = item.materialType || 'other';
  const acquisitionType = item.acquisitionType || 'new';
  
  const baseCarbonFootprint = carbonFootprint[materialType] || 3.0;
  const factor = acquisitionFactor[acquisitionType] || 1.0;
  const itemCarbonFootprint = baseCarbonFootprint * factor;
  
  // Calculate value per wear
  const costPerWear = totalCost && wearCount > 0 
    ? parseFloat(totalCost.toString()) / wearCount 
    : 0;

  // Calculate carbon per wear
  const carbonPerWear = wearCount > 0 
    ? itemCarbonFootprint / wearCount 
    : itemCarbonFootprint;

  // Calculate carbon saved by rewearing
  const savedCarbon = wearCount > 1 
    ? itemCarbonFootprint * (wearCount - 1) 
    : 0;

  // Calculate tree equivalent (roughly 20kg CO2 per year per tree)
  const treeEquivalent = savedCarbon / 20;

  // Format numbers
  const formattedCostPerWear = formatCurrency(costPerWear, currencySymbol);
  const formattedCarbonFootprint = itemCarbonFootprint.toFixed(1);
  const formattedCarbonPerWear = carbonPerWear.toFixed(2);
  const formattedSavedCarbon = savedCarbon.toFixed(1);
  const formattedTreeEquivalent = treeEquivalent.toFixed(2);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Sustainability Impact</span>
          <Badge variant={acquisitionType === 'new' ? 'outline' : 'default'} className="text-xs">
            {acquisitionType === 'new' ? 'New' : 
             acquisitionType === 'secondhand' ? 'Secondhand' :
             acquisitionType === 'rented' ? 'Rented' :
             acquisitionType === 'upcycled' ? 'Upcycled' :
             acquisitionType === 'handmade' ? 'Handmade' :
             acquisitionType === 'gifted' ? 'Gifted' : 'New'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center text-sm text-muted-foreground">
              <Droplet className="h-4 w-4 mr-2" />
              <span>Value Per Wear</span>
            </div>
            <p className="text-2xl font-semibold">{formattedCostPerWear}</p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center text-sm text-muted-foreground">
              <Leaf className="h-4 w-4 mr-2" />
              <span>Carbon Footprint</span>
            </div>
            <p className="text-2xl font-semibold">{formattedCarbonFootprint} kg CO₂e</p>
            <p className="text-xs text-muted-foreground">
              {materialType} {acquisitionType !== 'new' && `(${acquisitionType})`}
            </p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center text-sm text-muted-foreground">
              <Recycle className="h-4 w-4 mr-2" />
              <span>Carbon Per Wear</span>
            </div>
            <p className="text-2xl font-semibold">{formattedCarbonPerWear} kg</p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center text-sm text-muted-foreground">
              <Truck className="h-4 w-4 mr-2" />
              <span>Carbon Saved</span>
            </div>
            <p className="text-2xl font-semibold">{formattedSavedCarbon} kg</p>
            {treeEquivalent > 0.01 && (
              <p className="text-xs text-muted-foreground">
                ≈ {formattedTreeEquivalent} trees for a year
              </p>
            )}
          </div>
        </div>
        
        <div className="pt-4 border-t">
          <p className="text-sm">
            {wearCount === 0 ? (
              <span className="text-yellow-600">Wear this item to start tracking its sustainability impact.</span>
            ) : wearCount === 1 ? (
              <span className="text-blue-600">You've worn this item once. Each additional wear reduces its environmental cost per use.</span>
            ) : costPerWear < 100 ? (
              <span className="text-green-600">Great job! You've reduced this item's cost per wear to {formattedCostPerWear} through repeated use.</span>
            ) : (
              <span className="text-blue-600">You've worn this item {wearCount} times, saving an estimated {formattedSavedCarbon} kg of CO₂e.</span>
            )}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
