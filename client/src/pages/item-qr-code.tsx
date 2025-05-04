import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { QRCodeSVG } from "qrcode.react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function ItemQRCode() {
  const [_, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const itemId = params?.id ? parseInt(params.id) : null;
  const [qrValue, setQrValue] = useState("");
  
  // Fetch item details
  const { data: item, isLoading: itemLoading, error } = useQuery<any>({
    queryKey: ["/api/items", itemId],
    enabled: !!itemId
  });
  
  // Generate QR code for quick wear endpoint
  useEffect(() => {
    if (itemId) {
      // Generate a full URL to the wear page with the itemId
      const baseUrl = window.location.origin;
      const url = `${baseUrl}/wear?id=${itemId}`;
      setQrValue(url);
    }
  }, [itemId]);
  
  if (error) {
    return (
      <div className="p-6">
        <Card className="mx-auto max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-red-600 mb-2">Error</h2>
              <p className="text-gray-600 mb-4">Failed to load item details.</p>
              <Button onClick={() => setLocation("/items")}>Go back to items</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="p-6">
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle>
            {itemLoading ? <Skeleton className="h-8 w-3/4" /> : item?.name}
          </CardTitle>
          <CardDescription>
            Scan this QR code to quickly log a wear for this item
          </CardDescription>
        </CardHeader>
        
        <CardContent className="flex flex-col items-center justify-center p-6">
          {itemLoading ? (
            <Skeleton className="h-64 w-64 rounded-lg" />
          ) : (
            <div className="bg-white p-4 rounded-lg shadow-inner">
              <QRCodeSVG 
                value={qrValue} 
                size={256} 
                level="H"
                includeMargin
                className="mx-auto"
              />
            </div>
          )}
          
          {!itemLoading && item && (
            <div className="mt-6 w-full space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Category:</span>
                <span className="font-medium">{item.category?.name || '-'}</span>
              </div>
              
              {item.brand && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Brand:</span>
                  <span className="font-medium">{item.brand}</span>
                </div>
              )}
              
              {item.cost !== null && item.cost !== undefined && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Cost:</span>
                  <span className="font-medium">{formatCurrency(item.cost)}</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
        
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={() => setLocation("/items")}>Back to Items</Button>
          <Button variant="default" onClick={() => window.print()}>Print QR Code</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
