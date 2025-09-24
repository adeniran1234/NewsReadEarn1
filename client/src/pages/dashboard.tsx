import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/lib/auth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import BottomNavigation from '@/components/bottom-navigation';
import { ChevronRight, User, Wallet } from 'lucide-react';
import type { NewsArticle } from '@/types';

const categories = [
  { id: 'all', label: 'All' },
  { id: 'sports', label: 'Sports' },
  { id: 'business', label: 'Business' },
  { id: 'technology', label: 'Tech' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'general', label: 'Local' },
];

export default function Dashboard() {
  const [, navigate] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const { user, updateUser, isAuthenticated } = useAuthStore();
  const { toast } = useToast();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  // Fetch articles
  const { data: articles = [], isLoading: articlesLoading } = useQuery<NewsArticle[]>({
    queryKey: ['/api/articles', user?.country, selectedCategory],
    queryFn: async () => {
      const country = user?.country || 'US';
      const category = selectedCategory === 'all' ? '' : selectedCategory;
      const params = new URLSearchParams({ country });
      if (category) params.append('category', category);
      
      const response = await fetch(`/api/articles?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch articles');
      }
      return response.json();
    },
    enabled: !!user,
  });

  // Sync news mutation
  const syncNewsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/articles/sync', { 
        country: user?.country || 'US' 
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/articles'] });
      toast({ title: 'News updated!', description: 'Latest articles have been fetched.' });
    },
  });

  // Fetch today's reading count
  const { data: todayCount = 0 } = useQuery<number>({
    queryKey: ['/api/user-articles/today', user?.id],
    queryFn: async () => {
      const response = await fetch(`/api/user-articles/today/${user?.id}`);
      return response.json();
    },
    enabled: !!user?.id,
  });
  
  // Auto-sync articles when user first loads dashboard
  useEffect(() => {
    if (user && articles.length === 0 && !articlesLoading) {
      syncNewsMutation.mutate();
    }
  }, [user, articles.length, articlesLoading]);

  // Calculate today's stats
  const remainingArticles = Math.max(0, 50 - todayCount);
  const usdtValue = ((user?.points || 0) / 1000).toFixed(2);

  if (!user) {
    return null;
  }

  const handleArticleClick = (articleId: string) => {
    navigate(`/article/${articleId}`);
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-background pb-20">
      {/* User Stats Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="bg-gradient-to-r from-primary to-secondary text-white rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold">Welcome back!</h2>
              <p className="text-white/80 text-sm" data-testid="text-user-email">{user.email}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white/20"
              onClick={() => navigate('/profile')}
              data-testid="button-profile"
            >
              <User className="w-5 h-5" />
            </Button>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-2xl font-bold" data-testid="text-total-points">{user.points.toLocaleString()}</div>
              <div className="text-white/80 text-sm">Total Points</div>
            </div>
            <div>
              <div className="text-2xl font-bold" data-testid="text-usdt-value">${usdtValue}</div>
              <div className="text-white/80 text-sm">USDT Value</div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-card border border-border rounded-lg p-3 text-center">
            <div className="text-lg font-semibold" data-testid="text-today-count">{todayCount}</div>
            <div className="text-xs text-muted-foreground">Today</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-3 text-center">
            <div className="text-lg font-semibold" data-testid="text-remaining-count">{remainingArticles}</div>
            <div className="text-xs text-muted-foreground">Remaining</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-3 text-center">
            <div className="text-lg font-semibold" data-testid="text-referral-count">0</div>
            <div className="text-xs text-muted-foreground">Referrals</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex space-x-3 mb-6">
          <Button 
            className="flex-1 bg-secondary text-white hover:bg-secondary/90"
            onClick={() => navigate('/withdraw')}
            data-testid="button-withdraw"
          >
            <Wallet className="w-4 h-4 mr-2" />
            Withdraw
          </Button>
          <Button 
            variant="outline"
            className="flex-1"
            onClick={() => navigate('/profile')}
            data-testid="button-profile-quick"
          >
            <User className="w-4 h-4 mr-2" />
            Profile
          </Button>
        </div>
      </div>

      {/* Categories */}
      <div className="px-4 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Categories</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => syncNewsMutation.mutate()}
            disabled={syncNewsMutation.isPending}
            data-testid="button-sync-news"
          >
            {syncNewsMutation.isPending ? 'Syncing...' : 'Refresh'}
          </Button>
        </div>
        <div className="flex space-x-3 overflow-x-auto pb-2">
          {categories.map((category) => (
            <Button
              key={category.id}
              variant={selectedCategory === category.id ? "default" : "secondary"}
              size="sm"
              className="whitespace-nowrap"
              onClick={() => setSelectedCategory(category.id)}
              data-testid={`button-category-${category.id}`}
            >
              {category.label}
            </Button>
          ))}
        </div>
      </div>

      {/* News Feed */}
      <div className="px-4">
        <h3 className="font-semibold mb-4">Latest Articles</h3>
        
        {articlesLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-lg p-4 animate-pulse">
                <div className="w-full h-40 bg-muted rounded-lg mb-3"></div>
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-muted rounded w-full mb-3"></div>
                <div className="flex justify-between">
                  <div className="h-3 bg-muted rounded w-16"></div>
                  <div className="h-3 bg-muted rounded w-20"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (articles as NewsArticle[]).length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">No articles available</p>
              <Button 
                className="mt-4"
                onClick={() => syncNewsMutation.mutate()}
                disabled={syncNewsMutation.isPending}
                data-testid="button-fetch-articles"
              >
                Fetch Articles
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {(articles as NewsArticle[]).map((article: NewsArticle) => (
              <Card 
                key={article.id} 
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => handleArticleClick(article.id)}
                data-testid={`card-article-${article.id}`}
              >
                <CardContent className="p-4">
                  {article.imageUrl && (
                    <img 
                      src={article.imageUrl} 
                      alt={article.title}
                      className="w-full h-40 object-cover rounded-lg mb-3"
                    />
                  )}
                  <div className="flex items-center space-x-2 mb-2">
                    <Badge variant="secondary" className="text-xs">
                      {article.category}
                    </Badge>
                    <span className="text-xs text-muted-foreground">5 min read</span>
                  </div>
                  <h4 className="font-medium mb-2" data-testid={`text-article-title-${article.id}`}>
                    {article.title}
                  </h4>
                  <p className="text-muted-foreground text-sm mb-3">
                    {article.description || article.content?.substring(0, 100) + '...'}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {new Date(article.publishedAt).toLocaleDateString()}
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className="text-secondary font-medium text-sm earn-badge">+10 points</span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <BottomNavigation />
    </div>
  );
}
