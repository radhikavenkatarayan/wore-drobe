import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Item, Category } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { TabsList, TabsTrigger, Tabs, TabsContent } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Leaf, ExternalLink } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface SustainableAlternative {
  name: string;
  brand: string;
  price: string;
  description: string;
  sustainabilityRating: number; // 1-10
  sustainabilityFeatures: string[];
  materialInfo: string;
  imageUrl?: string;
  purchaseUrl?: string;
}

interface SustainableAlternativesProps {
  item: Item & { category: Category };
  currencySymbol?: string;
  activeTab?: string;
}

export default function SustainableAlternatives({ item, currencySymbol = '$' }: SustainableAlternativesProps) {
  const [priceRange, setPriceRange] = useState<string>('');
  const [preferredMaterials, setPreferredMaterials] = useState<string>('');
  const [style, setStyle] = useState<string>('');

  const { data: alternatives, isLoading, isError, error, refetch } = useQuery<SustainableAlternative[]>({
    queryKey: [`/api/sustainable-alternatives/${item.id}`, { priceRange, preferredMaterials, style }],
    enabled: !!item.id && activeTab === 'alternatives',
  });

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    refetch();
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-green-600" />
          Sustainable Alternatives
        </CardTitle>
        <CardDescription>
          Discover eco-friendly and ethical alternatives to this item
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <form onSubmit={handleFormSubmit} className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="priceRange">Price Range</Label>
              <Input
                id="priceRange"
                placeholder={`e.g. Under ${currencySymbol}100`}
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="preferredMaterials">Preferred Materials</Label>
              <Input
                id="preferredMaterials"
                placeholder="e.g. cotton, linen, hemp"
                value={preferredMaterials}
                onChange={(e) => setPreferredMaterials(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="style">Style Preference</Label>
              <Input
                id="style"
                placeholder="e.g. minimalist, casual"
                value={style}
                onChange={(e) => setStyle(e.target.value)}
              />
            </div>
            <div className="md:col-span-3 flex justify-end">
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                Find Sustainable Alternatives
              </Button>
            </div>
          </form>

          {isLoading && (
            <div className="space-y-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="border rounded-lg p-4 space-y-3">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-1/4" />
                  <Skeleton className="h-20 w-full" />
                  <div className="flex space-x-2">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                {error instanceof Error ? error.message : "Failed to load sustainable alternatives"}
              </AlertDescription>
            </Alert>
          )}

          {alternatives && alternatives.length === 0 && !isLoading && (
            <div className="text-center py-8">
              <Leaf className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No sustainable alternatives found
              </h3>
              <p className="text-gray-500 mb-4">
                Try adjusting your preferences or check back later for more options
              </p>
            </div>
          )}

          {alternatives && alternatives.length > 0 && !isLoading && (
            <div className="space-y-6">
              {alternatives.map((alt, index) => (
                <Card key={index} className="overflow-hidden">
                  <div className="flex flex-col md:flex-row">
                    {alt.imageUrl && (
                      <div className="w-full md:w-1/4 h-48 md:h-auto bg-gray-100 flex-shrink-0">
                        <img 
                          src={alt.imageUrl} 
                          alt={alt.name} 
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Replace broken image with placeholder
                            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x300?text=No+Image';
                          }}
                        />
                      </div>
                    )}
                    <div className="flex-1 p-6">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{alt.name}</h3>
                          <p className="text-sm text-gray-600 mb-2">{alt.brand}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-medium text-green-700">{alt.price}</p>
                          <div className="flex items-center mt-1">
                            <span className="text-sm text-gray-600 mr-2">Sustainability:</span>
                            <div className="flex">
                              {[...Array(10)].map((_, i) => (
                                <span 
                                  key={i} 
                                  className={`h-2 w-2 rounded-full mx-0.5 ${i < alt.sustainabilityRating ? 'bg-green-600' : 'bg-gray-200'}`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                      <p className="mt-3 text-gray-700">{alt.description}</p>
                      <div className="mt-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Materials:</h4>
                        <p className="text-sm text-gray-600">{alt.materialInfo}</p>
                      </div>
                      <div className="mt-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Sustainability Features:</h4>
                        <div className="flex flex-wrap gap-2">
                          {alt.sustainabilityFeatures.map((feature, i) => (
                            <Badge key={i} variant="outline" className="bg-green-50 text-green-700 border-green-200">
                              {feature}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      {alt.purchaseUrl && (
                        <div className="mt-4 flex justify-end">
                          <a href={alt.purchaseUrl} target="_blank" rel="noopener noreferrer">
                            <Button variant="outline" className="flex items-center gap-2 text-green-700 border-green-200 hover:bg-green-50">
                              Shop Now <ExternalLink className="h-4 w-4" />
                            </Button>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
