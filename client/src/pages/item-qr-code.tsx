import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Item } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { QRCodeSVG } from "qrcode.react";
import { formatCurrency, getCurrencySettings } from "@/lib/utils";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function ItemQRCode() {
  const { id } = useParams<{ id: string }>();
  const [currencySymbol, setCurrencySymbol] = useState('$');
  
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
  const { data: wears, isLoading: wearsLoading } = useQuery<any[]>({
    queryKey: ['/api/wears', { itemId: parseInt(id || '0') }],
    enabled: !!id
  });

  const wearCount = wears?.length || 0;

  // Generate QR code URL for quick wear logging
  const quickWearUrl = `${window.location.origin}/quick-wear/${id}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const svg = document.querySelector('svg');
    if (svg) {
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      canvas.width = 200;
      canvas.height = 200;
      
      img.onload = () => {
        ctx?.drawImage(img, 0, 0);
        const url = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `${item?.name || 'item'}-qr-code.png`;
        link.href = url;
        link.click();
      };
      
      img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
    }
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
            <Skeleton className="h-64 w-full" />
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
            <p className="text-muted-foreground">The requested item could not be found.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6 flex items-center justify-center print:p-0">
      <Card className="w-full max-w-md print:shadow-none print:border-0">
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
                Cost per wear: {wearCount > 0 
                  ? formatCurrency(parseFloat(item.cost.toString()) / wearCount, currencySymbol)
                  : 'Never worn'
                }
              </div>
            )}
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* QR Code */}
          <div className="flex justify-center">
            <div className="p-4 bg-white border-2 border-border rounded-lg">
              <QRCodeSVG
                value={quickWearUrl}
                size={200}
                level="M"
                includeMargin={true}
              />
            </div>
          </div>
          
          {/* Instructions */}
          <div className="text-center space-y-2">
            <h3 className="font-semibold text-foreground">Quick Wear Logging</h3>
            <p className="text-sm text-muted-foreground">
              Scan this QR code with your phone to quickly log a wear for this item.
            </p>
            <p className="text-xs text-muted-foreground">
              URL: {quickWearUrl}
            </p>
          </div>
          
          {/* Action Buttons */}
          <div className="space-y-3 print:hidden">
            <Button 
              onClick={handlePrint}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Print QR Code
            </Button>
            
            <Button 
              onClick={handleDownload}
              variant="outline"
              className="w-full"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download QR Code
            </Button>
            
            <Button 
              onClick={() => window.close()}
              variant="outline"
              className="w-full"
            >
              Close
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}