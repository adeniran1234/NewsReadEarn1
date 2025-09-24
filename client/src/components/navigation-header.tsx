import { useState } from "react";
import { useLocation } from "wouter";
import { useAuthStore } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Coins, ArrowLeft, Settings, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function NavigationHeader() {
  const [location, navigate] = useLocation();
  const { isAuthenticated, logout } = useAuthStore();
  const [clickCount, setClickCount] = useState(0);
  const [showAdminDialog, setShowAdminDialog] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const { toast } = useToast();

  const getPageTitle = () => {
    if (location === '/') return 'Read2Earn';
    if (location === '/dashboard') return 'Dashboard';
    if (location.startsWith('/article/')) return 'Article';
    if (location === '/withdraw') return 'Withdraw';
    if (location === '/profile') return 'Profile';
    if (location === '/admin') return 'Admin';
    return 'Read2Earn';
  };

  const showBackButton = () => {
    return location !== '/' && location !== '/dashboard';
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleLogoClick = () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);
    
    if (newCount === 5) {
      setShowAdminDialog(true);
      setClickCount(0);
    } else {
      // Reset count after 2 seconds if not reached 5
      setTimeout(() => {
        if (clickCount < 5) setClickCount(0);
      }, 2000);
    }
  };

  const handleAdminSubmit = () => {
    if (adminPassword === 'Joshbond') {
      setShowAdminDialog(false);
      setAdminPassword('');
      navigate('/admin');
      toast({ title: 'Admin access granted', description: 'Welcome to admin panel' });
    } else {
      toast({ title: 'Access denied', description: 'Invalid admin password', variant: 'destructive' });
    }
  };

  return (
    <div className="sticky top-0 bg-background/95 backdrop-blur-sm border-b border-border z-50">
      <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {showBackButton() ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.history.back()}
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
          ) : (
            <div className="flex items-center space-x-2">
              <div 
                className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-110" 
                onClick={handleLogoClick}
                data-testid="logo-clickable"
              >
                <Coins className="text-primary-foreground w-4 h-4" />
              </div>
              <span className="font-bold text-lg">{getPageTitle()}</span>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {isAuthenticated && location === '/dashboard' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
      
      <AlertDialog open={showAdminDialog} onOpenChange={setShowAdminDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Admin Access</AlertDialogTitle>
            <AlertDialogDescription>
              Enter the admin password to access the admin panel.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-4">
            <Input
              type="password"
              placeholder="Enter admin password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdminSubmit()}
              data-testid="input-admin-password"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setShowAdminDialog(false); setAdminPassword(''); }}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleAdminSubmit} data-testid="button-admin-login">
              Access Admin
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
