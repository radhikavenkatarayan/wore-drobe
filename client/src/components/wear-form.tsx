import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { WearCreate, wearCreateSchema, Item } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

interface WearFormProps {
  onSubmit: (data: WearCreate) => void;
  isSubmitting: boolean;
  onCancel: () => void;
  initialItemId?: number;
}

export function WearForm({ 
  onSubmit, 
  isSubmitting, 
  onCancel,
  initialItemId 
}: WearFormProps) {
  const { data: items, isLoading: itemsLoading } = useQuery<Item[]>({
    queryKey: ['/api/items']
  });
  
  const defaultValues = {
    itemId: initialItemId || 0,
    date: new Date().toISOString().split('T')[0],
    notes: ""
  };
  
  const form = useForm<WearCreate>({
    resolver: zodResolver(wearCreateSchema),
    defaultValues
  });
  
  // Set the initial item ID when it's available from props
  useEffect(() => {
    if (initialItemId) {
      form.setValue("itemId", initialItemId);
    }
  }, [initialItemId, form]);
  
  return (
    <Card>
      <CardContent className="p-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="itemId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Item</FormLabel>
                  <Select 
                    onValueChange={(value) => field.onChange(parseInt(value))}
                    value={field.value ? field.value.toString() : undefined}
                    disabled={itemsLoading || !!initialItemId}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an item" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {items?.map((item) => (
                        <SelectItem key={item.id} value={item.id.toString()}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date Worn</FormLabel>
                  <FormControl>
                    <Input 
                      type="date" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Any comments about this wear..." 
                      {...field} 
                      value={field.value || ""} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Logging...' : 'Log Wear'}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
