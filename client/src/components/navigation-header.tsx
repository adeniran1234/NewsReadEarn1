import { useLocation } from "wouter";
import { useAuthStore } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Coins, ArrowLeft, Settings, LogOut } from "lucide-react";

export default function NavigationHeader() {
  const [location, navigate] = useLocation();
  const { isAuthenticated, logout } = useAuthStore();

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
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Coins className="text-primary-foreground w-4 h-4" />
              </div>
              <span className="font-bold text-lg">{getPageTitle()}</span>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {isAuthenticated && location === '/dashboard' && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/admin')}
                data-testid="button-admin"
              >
                <Settings className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
