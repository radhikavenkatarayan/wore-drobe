import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import { Sidebar } from "@/components/ui/sidebar";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import Items from "@/pages/items";
import AddItem from "@/pages/add-item";
import EditItem from "@/pages/edit-item";
import LogWear from "@/pages/log-wear";
import Analytics from "@/pages/analytics";
import ItemQRCode from "@/pages/item-qr-code";
import WearSuccess from "@/pages/wear-success";
import QuickWear from "@/pages/quick-wear";
import ItemDetail from "@/pages/item-detail";
import SettingsPage from "@/pages/settings";
import AuthPage from "@/pages/auth-page";
import ProfilePage from "@/pages/profile-page";
import WardrobePlanner from "@/pages/wardrobe-planner";
import WardrobeLayouts from "@/pages/wardrobe-layouts";
import { useState } from "react";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";

function Router() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <Switch>
        <Route path="/auth" component={AuthPage} />
        <Route>
          {/* Authenticated UI with sidebar */}
          <Sidebar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
          
          <div className="flex-1 overflow-auto">
            {/* Mobile Header */}
            <div className="md:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between">
              <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Wore-drobe</h1>
              <button 
                type="button" 
                className="text-gray-500 hover:text-gray-600"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
            
            <Switch>
              <ProtectedRoute path="/" component={Home} />
              <ProtectedRoute path="/dashboard" component={Dashboard} />
              <ProtectedRoute path="/items" component={Items} />
              <ProtectedRoute path="/add" component={AddItem} />
              <ProtectedRoute path="/items/:id/edit" component={EditItem} />
              <ProtectedRoute path="/wears" component={LogWear} />
              <ProtectedRoute path="/analytics" component={Analytics} />
              <ProtectedRoute path="/settings" component={SettingsPage} />
              <ProtectedRoute path="/profile" component={ProfilePage} />
              <ProtectedRoute path="/items/:id/qr" component={ItemQRCode} />
              <ProtectedRoute path="/items/:id" component={ItemDetail} />
              <ProtectedRoute path="/wear" component={QuickWear} />
              <ProtectedRoute path="/wear-success" component={WearSuccess} />
              <ProtectedRoute path="/wardrobe-layouts" component={WardrobeLayouts} />
              <ProtectedRoute path="/wardrobe-planner/:id" component={WardrobePlanner} />
              <ProtectedRoute path="/wardrobe-planner" component={WardrobePlanner} />
              <Route component={NotFound} />
            </Switch>
          </div>
        </Route>
      </Switch>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
