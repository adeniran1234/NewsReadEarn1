import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuthStore } from '@/lib/auth';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import BottomNavigation from '@/components/bottom-navigation';
import { User, Copy } from 'lucide-react';
import { z } from 'zod';

const profileSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).optional().or(z.literal("")),
  wallet: z.string().optional(),
  network: z.enum(["TRC-20", "BEP-20"]).optional(),
});

export default function Profile() {
  const [, navigate] = useLocation();
  const { user, updateUser, logout, isAuthenticated } = useAuthStore();
  const { toast } = useToast();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      email: user?.email || '',
      password: '',
      wallet: user?.wallet || '',
      network: 'TRC-20' as const,
    },
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: z.infer<typeof profileSchema>) => {
      const updateData: any = { email: data.email };
      if (data.password && data.password.length > 0) {
        updateData.password = data.password;
      }
      if (data.wallet) {
        updateData.wallet = data.wallet;
      }
      
      const response = await apiRequest('PATCH', `/api/users/${user?.id}`, updateData);
      return response.json();
    },
    onSuccess: (updatedUser) => {
      updateUser(updatedUser);
      toast({ title: 'Profile updated!', description: 'Your changes have been saved.' });
      form.reset({ ...form.getValues(), password: '' });
    },
    onError: (error: any) => {
      toast({ title: 'Update failed', description: error.message, variant: 'destructive' });
    },
  });

  if (!user) {
    return null;
  }

  const onSubmit = (data: z.infer<typeof profileSchema>) => {
    updateProfileMutation.mutate(data);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    toast({ title: 'Logged out', description: 'You have been successfully logged out.' });
  };

  const copyReferralCode = () => {
    if (user.referralCode) {
      navigator.clipboard.writeText(user.referralCode);
      toast({ title: 'Copied!', description: 'Referral code copied to clipboard.' });
    }
  };

  const totalEarned = ((user.points / 1000) * 1).toFixed(2); // Assuming 1000 points = $1

  return (
    <div className="max-w-md mx-auto min-h-screen bg-background pb-20">
      <div className="px-4 py-6">
        {/* Profile Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="text-white w-8 h-8" />
          </div>
          <h2 className="text-xl font-semibold" data-testid="text-user-email">{user.email}</h2>
          <p className="text-muted-foreground text-sm">
            Member since {new Date(user.createdAt).toLocaleDateString()}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-card border border-border rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-primary" data-testid="text-total-articles">
              {user.articlesRead}
            </div>
            <div className="text-sm text-muted-foreground">Articles Read</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-secondary" data-testid="text-total-earned">
              ${totalEarned}
            </div>
            <div className="text-sm text-muted-foreground">Total Earned</div>
          </div>
        </div>

        {/* Account Settings */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Account Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          {...field}
                          data-testid="input-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Change Password</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="Enter new password (leave blank to keep current)" 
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
                  disabled={updateProfileMutation.isPending}
                  data-testid="button-save-profile"
                >
                  {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Wallet Settings */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Wallet Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Default USDT Wallet</label>
                <Textarea 
                  placeholder="Enter your default USDT wallet address"
                  value={form.watch('wallet')}
                  onChange={(e) => form.setValue('wallet', e.target.value)}
                  className="resize-none"
                  data-testid="input-wallet-address"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Preferred Network</label>
                <Select 
                  value={form.watch('network')} 
                  onValueChange={(value) => form.setValue('network', value as any)}
                >
                  <SelectTrigger data-testid="select-network">
                    <SelectValue placeholder="Select network" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TRC-20">TRC-20 (Tron)</SelectItem>
                    <SelectItem value="BEP-20">BEP-20 (BSC)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referral Program */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Referral Program</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Your Referral Code</label>
                <div className="flex">
                  <Input 
                    type="text" 
                    value={user.referralCode || 'REF-LOADING'} 
                    className="flex-1 rounded-r-none bg-muted"
                    readOnly
                    data-testid="input-referral-code"
                  />
                  <Button 
                    type="button"
                    variant="outline"
                    className="rounded-l-none border-l-0"
                    onClick={copyReferralCode}
                    data-testid="button-copy-referral"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="bg-accent rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Referrals:</span>
                  <span className="font-semibold" data-testid="text-referral-count">0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Bonus Earned:</span>
                  <span className="font-semibold text-secondary" data-testid="text-referral-earnings">
                    0 points
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="space-y-3">
          <Button 
            variant="destructive" 
            className="w-full"
            onClick={handleLogout}
            data-testid="button-logout"
          >
            Logout
          </Button>
        </div>
      </div>

      <BottomNavigation />
    </div>
  );
}
