import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Settings } from "@shared/schema";

const CURRENCY_OPTIONS = [
  { value: "USD", label: "US Dollar ($)", symbol: "$" },
  { value: "EUR", label: "Euro (€)", symbol: "€" },
  { value: "GBP", label: "British Pound (£)", symbol: "£" },
  { value: "JPY", label: "Japanese Yen (¥)", symbol: "¥" },
  { value: "INR", label: "Indian Rupee (₹)", symbol: "₹" },
  { value: "CAD", label: "Canadian Dollar (C$)", symbol: "C$" },
  { value: "AUD", label: "Australian Dollar (A$)", symbol: "A$" },
  { value: "CNY", label: "Chinese Yuan (¥)", symbol: "¥" },
  { value: "BRL", label: "Brazilian Real (R$)", symbol: "R$" },
];

export default function SettingsPage() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Fetch current settings
  const { data: settings, isLoading } = useQuery<Settings>({
    queryKey: ["/api/settings"],
  });
  
  // Values for form
  const [currency, setCurrency] = useState<string>("");
  
  // Initialize form when settings are loaded
  useState(() => {
    if (settings) {
      setCurrency(settings.currency);
    }
  });
  
  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (data: { currency: string; currencySymbol: string }) => {
      return await apiRequest("PATCH", "/api/settings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      // Invalidate all queries that might display currency
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/recently-worn"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/least-worn"] });
      
      toast({
        title: "Settings updated successfully! ✨",
        description: "Your preferences have been saved.",
      });
      setIsSubmitting(false);
    },
    onError: (error) => {
      console.error("Failed to update settings:", error);
      toast({
        title: "Error updating settings",
        description: "Failed to save your preferences. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    },
  });
  
  const handleCurrencyChange = (value: string) => {
    setCurrency(value);
  };
  
  const handleSubmit = () => {
    if (!currency) {
      toast({
        title: "Please select a currency",
        description: "Currency is required",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    // Find the selected currency option to get the symbol
    const selectedCurrency = CURRENCY_OPTIONS.find(option => option.value === currency);
    if (!selectedCurrency) {
      toast({
        title: "Invalid currency selected",
        description: "Please select a valid currency",
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }
    
    // Update settings
    updateSettingsMutation.mutate({
      currency: selectedCurrency.value,
      currencySymbol: selectedCurrency.symbol
    });
  };
  
  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Settings</h2>
        <p className="text-gray-600">Customize your experience</p>
      </div>
      
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Appearance & Display</CardTitle>
          <CardDescription>
            Configure how information is displayed in the application
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Currency Setting */}
          <div className="space-y-2">
            <Label htmlFor="currency">Currency</Label>
            <Select
              value={currency || (settings?.currency || "USD")}
              onValueChange={handleCurrencyChange}
              disabled={isLoading || isSubmitting}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                {CURRENCY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-gray-500">
              Choose your preferred currency for cost display
            </p>
          </div>
          
          {/* Save Button */}
          <div className="pt-4">
            <Button 
              onClick={handleSubmit}
              disabled={isLoading || isSubmitting}
              className="w-full md:w-auto"
            >
              {isSubmitting ? "Saving..." : "Save Preferences 💾"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
