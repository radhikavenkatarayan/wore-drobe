import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { queryClient, getQueryFn } from '@/lib/queryClient';
import { WardrobeLayout } from '@shared/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Plus, Search, Edit, Trash2, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function WardrobeLayouts() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [layoutToDelete, setLayoutToDelete] = useState<WardrobeLayout | null>(null);
  
  // Fetch user's layouts
  const { data: layouts, isLoading } = useQuery<WardrobeLayout[]>({
    queryKey: ['/api/wardrobe-layouts'],
    queryFn: getQueryFn({ on401: 'throw' }),
  });
  
  // Delete layout mutation
  const deleteLayoutMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/wardrobe-layouts/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        if (response.status !== 204) { // 204 No Content is success for DELETE
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to delete layout');
        }
      }
      
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wardrobe-layouts'] });
      setDeleteDialogOpen(false);
      setLayoutToDelete(null);
    },
  });
  
  // Handle opening delete dialog
  const handleOpenDeleteDialog = (layout: WardrobeLayout) => {
    setLayoutToDelete(layout);
    setDeleteDialogOpen(true);
  };
  
  // Handle deletion confirmation
  const handleConfirmDelete = () => {
    if (layoutToDelete) {
      deleteLayoutMutation.mutate(layoutToDelete.id);
    }
  };
  
  // Filter layouts based on search term
  const filteredLayouts = layouts?.filter(layout => 
    layout.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (layout.description && layout.description.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];
  
  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading wardrobe layouts...</span>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Wardrobe Layouts</h1>
          <p className="text-gray-500 mt-1">
            Create and manage your interactive wardrobe layouts
          </p>
        </div>
        <Button onClick={() => navigate('/wardrobe-planner')}>
          <Plus className="h-4 w-4 mr-2" /> New Layout
        </Button>
      </div>
      
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        <Input
          className="pl-10"
          placeholder="Search layouts..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      {filteredLayouts.length === 0 ? (
        <Card>
          <CardContent className="p-8 flex flex-col items-center">
            <div className="text-center mb-4">
              <h3 className="text-xl font-medium mb-2">No Layouts Found</h3>
              <p className="text-gray-500">
                {layouts?.length === 0
                  ? "You haven't created any wardrobe layouts yet."
                  : "No layouts match your search criteria."}
              </p>
            </div>
            {layouts?.length === 0 && (
              <Button onClick={() => navigate('/wardrobe-planner')}>
                <Plus className="h-4 w-4 mr-2" /> Create Your First Layout
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLayouts.map(layout => (
            <Card key={layout.id} className="overflow-hidden">
              <CardHeader className="pb-3">
                <CardTitle>{layout.name}</CardTitle>
                {layout.description && (
                  <CardDescription className="line-clamp-2">
                    {layout.description}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="text-sm text-gray-500 mb-4">
                  Last updated: {format(new Date(layout.updatedAt), 'PPP')}
                </div>
                <div className="flex justify-end space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleOpenDeleteDialog(layout)}
                  >
                    <Trash2 className="h-4 w-4 mr-1" /> Delete
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm"
                    onClick={() => navigate(`/wardrobe-planner/${layout.id}`)}
                  >
                    <Edit className="h-4 w-4 mr-1" /> Edit
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Layout</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{layoutToDelete?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleteLayoutMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleConfirmDelete}
              disabled={deleteLayoutMutation.isPending}
            >
              {deleteLayoutMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>Delete</>  
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
