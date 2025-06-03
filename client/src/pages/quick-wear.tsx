import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Item } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, getCurrencySettings } from "@/lib/utils";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function QuickWear() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [wearLogged, setWearLogged] = useState(false);
  
  // Fetch currency settings
  useEffect(() => {
    getCurrencySettings().then(settings => {
      setCurrencySymbol(settings.symbol);
    });
  }, []);

  // Fetch item details
  const { data: item, isLoading } = useQuery<Item>({
    queryKey: [`/api/items/${id}`],
    enabled: !!id
  });

  // Fetch wears for this item to calculate wear count
  const { data: wears, isLoading: wearsLoading, refetch: refetchWears } = useQuery<any[]>({
    queryKey: ['/api/wears', { itemId: parseInt(id || '0') }],
    enabled: !!id
  });

  const wearCount = wears?.length || 0;

  // Quick wear mutation
  const quickWearMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', `/api/wear/${id}`);
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/wears'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wears', { itemId: parseInt(id || '0') }] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/recently-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/least-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/monthly-trends'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/category-stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/not-worn'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/most-worn'] });
      
      setWearLogged(true);
      refetchWears();
      
      toast({
        title: "Wear logged successfully!",
        description: `You've logged a wear for ${item?.name}.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to log wear. Please try again.",
        variant: "destructive",
      });
      console.error("Error logging wear:", error);
    }
  });

  const handleLogWear = () => {
    if (item && !wearLogged) {
      quickWearMutation.mutate();
    }
  };

  const handleGoToApp = () => {
    setLocation('/');
  };

  const handleViewItem = () => {
    setLocation(`/items/${id}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-semibold text-foreground mb-2">Item Not Found</h2>
            <p className="text-muted-foreground mb-4">The requested item could not be found.</p>
            <Button onClick={handleGoToApp} className="bg-blue-600 hover:bg-blue-700">
              Go to App
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-xl font-bold text-foreground">{item.name}</CardTitle>
          <div className="space-y-2">
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              {wearCount > 0 
                ? `Worn ${wearCount} ${wearCount === 1 ? 'time' : 'times'}`
                : 'Never worn'
              }
            </Badge>
            {item.cost && (
              <div className="text-sm text-muted-foreground">
                Current cost per wear: {wearCount > 0 
                  ? formatCurrency(parseFloat(item.cost.toString()) / wearCount, currencySymbol)
                  : 'Never worn'
                }
              </div>
            )}
            {item.cost && wearCount > 0 && (
              <div className="text-sm text-blue-600 font-medium">
                After logging: {formatCurrency(parseFloat(item.cost.toString()) / (wearCount + 1), currencySymbol)} per wear
              </div>
            )}
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {wearLogged ? (
            <div className="text-center space-y-4">
              <div className="text-green-600 font-semibold text-lg">
                ✓ Wear Successfully Logged!
              </div>
              <p className="text-muted-foreground">
                This wear has been added to your wardrobe tracking.
              </p>
              <div className="space-y-3">
                <Button 
                  onClick={handleViewItem}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  View Item Details
                </Button>
                <Button 
                  onClick={handleGoToApp}
                  variant="outline"
                  className="w-full"
                >
                  Go to Wore-drobe App
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="font-semibold text-foreground mb-2">Quick Wear Logging</h3>
                <p className="text-sm text-muted-foreground">
                  Tap the button below to log that you wore this item today.
                </p>
              </div>
              
              <Button 
                onClick={handleLogWear}
                disabled={quickWearMutation.isPending}
                className="w-full bg-blue-600 hover:bg-blue-700 py-3 text-lg"
              >
                {quickWearMutation.isPending ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Logging Wear...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Log Wear for Today
                  </div>
                )}
              </Button>
              
              <div className="space-y-2">
                <Button 
                  onClick={handleViewItem}
                  variant="outline"
                  className="w-full"
                >
                  View Item Details
                </Button>
                <Button 
                  onClick={handleGoToApp}
                  variant="outline"
                  className="w-full"
                >
                  Go to Wore-drobe App
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}