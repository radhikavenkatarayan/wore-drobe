import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface GenerateQRDialogProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: number;
  itemName: string;
}

export function GenerateQRDialog({ isOpen, onClose, itemId, itemName }: GenerateQRDialogProps) {
  const [qrValue] = useState(() => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/wear?id=${itemId}`;
  });

  const downloadQRCode = () => {
    const svg = document.getElementById("item-qr-code");
    if (!svg) return;
    
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL("image/png");
      
      // Download PNG
      const downloadLink = document.createElement("a");
      downloadLink.download = `${itemName.replace(/\s+/g, "-")}-qr-code.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    
    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{itemName} - QR Code</DialogTitle>
          <DialogDescription>
            Scan this QR code to quickly log a wear for this item
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex justify-center p-4">
          <Card className="bg-white p-4 rounded-lg shadow-md">
            <QRCodeSVG
              id="item-qr-code"
              value={qrValue}
              size={256}
              level="H"
              includeMargin
              className="mx-auto"
            />
          </Card>
        </div>
        
        <DialogFooter className="flex justify-between sm:justify-between">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button variant="default" onClick={downloadQRCode}>Download</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
