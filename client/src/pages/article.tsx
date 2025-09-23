import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useAuthStore } from '@/lib/auth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import ReadingTimer from '@/components/reading-timer';
import type { NewsArticle } from '@/types';
import { useEffect } from 'react';

export default function Article() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { user, updateUser, isAuthenticated } = useAuthStore();
  const { toast } = useToast();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  // Fetch article
  const { data: article, isLoading } = useQuery<NewsArticle>({
    queryKey: ['/api/articles', id],
    enabled: !!id,
  });

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', `/api/articles/${id}/read`, { 
        userId: user?.id 
      });
      return response.json();
    },
    onSuccess: (data) => {
      updateUser(data.user);
      queryClient.invalidateQueries({ queryKey: ['/api/articles'] });
      toast({ 
        title: 'Points earned!', 
        description: `You earned ${data.pointsEarned} points for reading this article.` 
      });
      navigate('/dashboard');
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  if (!user) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-background px-4 py-6">
        <div className="animate-pulse space-y-4">
          <div className="w-full h-48 bg-muted rounded-xl"></div>
          <div className="space-y-2">
            <div className="h-4 bg-muted rounded w-1/4"></div>
            <div className="h-6 bg-muted rounded w-3/4"></div>
            <div className="h-4 bg-muted rounded w-full"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-background px-4 py-6">
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground" data-testid="text-article-not-found">Article not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-background px-4 py-6 pb-32">
      {/* Article Header */}
      <div className="mb-6">
        {article.imageUrl && (
          <img 
            src={article.imageUrl} 
            alt={article.title}
            className="w-full h-48 object-cover rounded-xl mb-4"
            data-testid="img-article-hero"
          />
        )}
        
        <div className="flex items-center space-x-2 mb-3">
          <Badge variant="secondary" data-testid={`badge-category-${article.category}`}>
            {article.category}
          </Badge>
          <span className="text-xs text-muted-foreground">5 min read</span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-muted-foreground">
            {new Date(article.publishedAt).toLocaleDateString()}
          </span>
        </div>
        
        <h1 className="text-xl font-bold mb-2" data-testid="text-article-title">
          {article.title}
        </h1>
        {article.description && (
          <p className="text-muted-foreground text-sm" data-testid="text-article-description">
            {article.description}
          </p>
        )}
      </div>

      {/* Reading Timer */}
      <ReadingTimer
        onTimerComplete={() => {
          console.log('Timer completed');
        }}
        onMarkAsRead={() => markAsReadMutation.mutateAsync()}
        initialTime={45} // 45 seconds for demo
      />

      {/* Article Content */}
      <div className="prose prose-sm max-w-none mb-8" data-testid="content-article-body">
        {article.content ? (
          <div dangerouslySetInnerHTML={{ __html: article.content }} />
        ) : (
          <div className="space-y-4">
            <p>This article content is currently unavailable. Please try refreshing the page or contact support if the issue persists.</p>
          </div>
        )}
        
        {/* Ad Space Placeholder */}
        <div className="bg-muted border-2 border-dashed border-border rounded-lg p-8 text-center my-6" data-testid="ad-space">
          <div className="text-sm text-muted-foreground">Advertisement</div>
          <div className="text-xs text-muted-foreground">Google AdSense / PropellerAds</div>
        </div>
      </div>

      {article.sourceUrl && (
        <div className="mt-6 p-4 bg-accent rounded-lg">
          <p className="text-sm text-muted-foreground mb-2">Source:</p>
          <a 
            href={article.sourceUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-primary text-sm hover:underline"
            data-testid="link-article-source"
          >
            {article.sourceUrl}
          </a>
        </div>
      )}
    </div>
  );
}
