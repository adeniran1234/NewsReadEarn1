import { useState } from 'react';
import { useLocation } from 'wouter';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { insertUserSchema, loginSchema } from '@shared/schema';
import { useAuthStore } from '@/lib/auth';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Coins, Newspaper } from 'lucide-react';
import { z } from 'zod';

const registerSchema = insertUserSchema.extend({
  confirmPassword: z.string(),
  referralCode: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export default function Home() {
  const [, navigate] = useLocation();
  const [isLogin, setIsLogin] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const { login } = useAuthStore();
  const { toast } = useToast();

  const loginForm = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const registerForm = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', confirmPassword: '', referralCode: '' },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: z.infer<typeof loginSchema>) => {
      const response = await apiRequest('POST', '/api/auth/login', data);
      return response.json();
    },
    onSuccess: (user) => {
      login(user);
      navigate('/dashboard');
      toast({ title: 'Welcome back!', description: 'You have successfully logged in.' });
    },
    onError: (error: any) => {
      toast({ title: 'Login failed', description: error.message, variant: 'destructive' });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: z.infer<typeof registerSchema>) => {
      const { confirmPassword, ...registerData } = data;
      const response = await apiRequest('POST', '/api/auth/register', registerData);
      return response.json();
    },
    onSuccess: (user) => {
      login(user);
      navigate('/dashboard');
      toast({ title: 'Account created!', description: 'Welcome to Read2Earn.' });
    },
    onError: (error: any) => {
      toast({ title: 'Registration failed', description: error.message, variant: 'destructive' });
    },
  });

  const onLoginSubmit = (data: z.infer<typeof loginSchema>) => {
    loginMutation.mutate(data);
  };

  const onRegisterSubmit = (data: z.infer<typeof registerSchema>) => {
    registerMutation.mutate(data);
  };

  if (!showForm) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-background px-4 pt-8">
        {/* Hero Section */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 gradient-bg rounded-full flex items-center justify-center mx-auto mb-4">
            <Newspaper className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold mb-2" data-testid="text-hero-title">Earn USDT Reading News</h1>
          <p className="text-muted-foreground text-sm" data-testid="text-hero-description">
            Get paid to stay informed. Read articles, earn points, convert to USDT.
          </p>
        </div>

        {/* Stats Preview */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="bg-card border border-border rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-primary" data-testid="text-points-per-article">10</div>
            <div className="text-xs text-muted-foreground">Points/Article</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-secondary" data-testid="text-conversion-rate">1000</div>
            <div className="text-xs text-muted-foreground">Points = 1 USDT</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-accent-foreground" data-testid="text-daily-limit">50</div>
            <div className="text-xs text-muted-foreground">Daily Limit</div>
          </div>
        </div>

        {/* Auth Buttons */}
        <div className="space-y-4">
          <Button 
            className="w-full" 
            onClick={() => { setIsLogin(true); setShowForm(true); }}
            data-testid="button-login"
          >
            Login to Dashboard
          </Button>
          <Button 
            variant="outline" 
            className="w-full"
            onClick={() => { setIsLogin(false); setShowForm(true); }}
            data-testid="button-register"
          >
            Create Account
          </Button>
        </div>

        {/* Sample News Preview */}
        <div className="mt-8 pb-8">
          <h3 className="font-semibold mb-4">Latest News</h3>
          <Card>
            <CardContent className="p-4">
              <img 
                src="https://images.unsplash.com/photo-1518186285589-2f7649de83e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200" 
                alt="Technology news" 
                className="w-full h-32 object-cover rounded-lg mb-3"
              />
              <h4 className="font-medium text-sm mb-1">Tech Industry Sees Major Growth</h4>
              <p className="text-muted-foreground text-xs mb-2">
                Technology sector reports unprecedented expansion...
              </p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>2 hours ago</span>
                <span className="text-secondary font-medium">+10 points</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-background px-4 pt-8">
      <div className="mb-6">
        <Button 
          variant="ghost" 
          onClick={() => setShowForm(false)}
          className="mb-4"
          data-testid="button-back-to-home"
        >
          ← Back
        </Button>
      </div>

      {isLogin ? (
        <div>
          <h2 className="text-xl font-semibold text-center mb-6" data-testid="text-login-title">Welcome Back</h2>
          <Form {...loginForm}>
            <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
              <FormField
                control={loginForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="Enter your email" 
                        {...field}
                        data-testid="input-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={loginForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Enter your password" 
                        {...field}
                        data-testid="input-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button 
                type="submit" 
                className="w-full" 
                disabled={loginMutation.isPending}
                data-testid="button-submit-login"
              >
                {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </Form>
          <div className="text-center mt-4 space-y-2">
            <Button 
              variant="link" 
              onClick={() => setIsLogin(false)}
              data-testid="button-switch-register"
            >
              Don't have an account? Sign up
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <h2 className="text-xl font-semibold text-center mb-6" data-testid="text-register-title">Create Account</h2>
          <Form {...registerForm}>
            <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
              <FormField
                control={registerForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="Enter your email" 
                        {...field}
                        data-testid="input-register-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={registerForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Create password" 
                        {...field}
                        data-testid="input-register-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={registerForm.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Confirm password" 
                        {...field}
                        data-testid="input-confirm-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={registerForm.control}
                name="referralCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Referral Code (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter referral code" 
                        {...field}
                        data-testid="input-referral-code"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button 
                type="submit" 
                className="w-full" 
                disabled={registerMutation.isPending}
                data-testid="button-submit-register"
              >
                {registerMutation.isPending ? 'Creating account...' : 'Create Account'}
              </Button>
            </form>
          </Form>
          <div className="text-center mt-4">
            <Button 
              variant="link" 
              onClick={() => setIsLogin(true)}
              data-testid="button-switch-login"
            >
              Already have an account? Sign in
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
