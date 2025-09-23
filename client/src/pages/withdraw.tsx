import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuthStore } from '@/lib/auth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import BottomNavigation from '@/components/bottom-navigation';
import { insertWithdrawalSchema } from '@shared/schema';
import { z } from 'zod';
import type { WithdrawalRequest } from '@/types';

const withdrawalFormSchema = z.object({
  usdt: z.string().min(1, "Amount is required").refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num >= 5;
  }, "Minimum withdrawal is 5 USDT"),
  network: z.enum(["TRC-20", "BEP-20"]),
  wallet: z.string().min(10, "Please enter a valid wallet address"),
});

export default function Withdraw() {
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuthStore();
  const { toast } = useToast();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const form = useForm({
    resolver: zodResolver(withdrawalFormSchema),
    defaultValues: {
      usdt: '',
      network: 'TRC-20' as const,
      wallet: user?.wallet || '',
    },
  });

  // Fetch withdrawal history
  const { data: withdrawals = [], isLoading: withdrawalsLoading } = useQuery<WithdrawalRequest[]>({
    queryKey: ['/api/withdrawals', user?.id],
    enabled: !!user,
  });

  // Fetch system config for rates
  const { data: config } = useQuery({
    queryKey: ['/api/admin/config'],
  });

  // Create withdrawal mutation
  const createWithdrawalMutation = useMutation({
    mutationFn: async (data: z.infer<typeof withdrawalFormSchema>) => {
      const response = await apiRequest('POST', '/api/withdrawals', {
        userId: user?.id,
        ...data,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/withdrawals'] });
      toast({ 
        title: 'Withdrawal requested!', 
        description: 'Your withdrawal request has been submitted for review.' 
      });
      form.reset();
    },
    onError: (error: any) => {
      toast({ 
        title: 'Withdrawal failed', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  if (!user) {
    return null;
  }

  const pointsToUsdtRate = config?.settings?.pointsToUsdtRate || 1000;
  const minimumWithdrawal = config?.settings?.minimumWithdrawal || 5;
  const availableUsdt = (user.points / pointsToUsdtRate).toFixed(2);
  const canWithdraw = parseFloat(availableUsdt) >= minimumWithdrawal;

  const onSubmit = (data: z.infer<typeof withdrawalFormSchema>) => {
    createWithdrawalMutation.mutate(data);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-background pb-20">
      <div className="px-4 py-6">
        {/* Balance Header */}
        <div className="bg-gradient-to-r from-secondary to-green-600 text-white rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-2">Available Balance</h2>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold" data-testid="text-available-points">
                {user.points.toLocaleString()} Points
              </div>
              <div className="text-white/80" data-testid="text-available-usdt">
                ≈ ${availableUsdt} USDT
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-white/80">Minimum withdrawal</div>
              <div className="font-semibold" data-testid="text-minimum-withdrawal">
                ${minimumWithdrawal}.00 USDT
              </div>
            </div>
          </div>
        </div>

        {/* Withdrawal Form */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Request Withdrawal</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="usdt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>USDT Amount</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            type="number" 
                            step="0.01"
                            placeholder="5.00" 
                            {...field}
                            data-testid="input-withdrawal-amount"
                          />
                          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-muted-foreground">
                            USDT
                          </span>
                        </div>
                      </FormControl>
                      {!canWithdraw && (
                        <p className="text-xs text-destructive" data-testid="text-insufficient-balance">
                          You need {((minimumWithdrawal * pointsToUsdtRate) - user.points).toLocaleString()} more points to reach minimum withdrawal
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="network"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Network</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-network">
                            <SelectValue placeholder="Select network" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="TRC-20">TRC-20 (Tron)</SelectItem>
                          <SelectItem value="BEP-20">BEP-20 (BSC)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="wallet"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Wallet Address</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter your USDT wallet address" 
                          className="resize-none"
                          {...field}
                          data-testid="input-wallet-address"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={!canWithdraw || createWithdrawalMutation.isPending}
                  data-testid="button-submit-withdrawal"
                >
                  {createWithdrawalMutation.isPending ? 'Requesting...' : 'Request Withdrawal'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Withdrawal History */}
        <Card>
          <CardHeader>
            <CardTitle>Withdrawal History</CardTitle>
          </CardHeader>
          <CardContent>
            {withdrawalsLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg animate-pulse">
                    <div className="space-y-2">
                      <div className="h-4 bg-muted rounded w-24"></div>
                      <div className="h-3 bg-muted rounded w-16"></div>
                    </div>
                    <div className="space-y-2 text-right">
                      <div className="h-4 bg-muted rounded w-16"></div>
                      <div className="h-3 bg-muted rounded w-12"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : withdrawals.length === 0 ? (
              <p className="text-center text-muted-foreground py-8" data-testid="text-no-withdrawals">
                No withdrawal history
              </p>
            ) : (
              <div className="space-y-4">
                {withdrawals.map((withdrawal) => (
                  <div 
                    key={withdrawal.id} 
                    className="flex items-center justify-between p-3 border rounded-lg"
                    data-testid={`withdrawal-${withdrawal.id}`}
                  >
                    <div>
                      <div className="font-medium" data-testid={`text-withdrawal-amount-${withdrawal.id}`}>
                        ${withdrawal.usdt} USDT
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(withdrawal.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge 
                        className={getStatusColor(withdrawal.status)}
                        data-testid={`badge-status-${withdrawal.id}`}
                      >
                        {withdrawal.status}
                      </Badge>
                      <div className="text-xs text-muted-foreground mt-1">
                        {withdrawal.network}
                      </div>
                      {withdrawal.rejectionReason && (
                        <div className="text-xs text-destructive mt-1">
                          {withdrawal.rejectionReason}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <BottomNavigation />
    </div>
  );
}
