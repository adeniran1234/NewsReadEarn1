import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Users, Wallet, Key, Settings, Check, X } from 'lucide-react';
import type { WithdrawalRequest, SystemConfig, ApiKey } from '@/types';

export default function Admin() {
  const [activeTab, setActiveTab] = useState('overview');
  const { toast } = useToast();

  // Fetch data
  const { data: withdrawals = [], isLoading: withdrawalsLoading } = useQuery<WithdrawalRequest[]>({
    queryKey: ['/api/withdrawals'],
  });

  const { data: config } = useQuery<SystemConfig>({
    queryKey: ['/api/admin/config'],
  });

  const { data: apiKeys = [] } = useQuery<ApiKey[]>({
    queryKey: ['/api/admin/api-keys'],
  });

  // Config form
  const configForm = useForm({
    defaultValues: {
      pointsPerArticle: config?.settings?.pointsPerArticle || 10,
      pointsToUsdtRate: config?.settings?.pointsToUsdtRate || 1000,
      dailyArticleLimit: config?.settings?.dailyArticleLimit || 50,
      minimumWithdrawal: config?.settings?.minimumWithdrawal || 5,
    },
  });

  // API key form
  const apiKeyForm = useForm({
    defaultValues: {
      key: '',
    },
  });

  // Update config mutation
  const updateConfigMutation = useMutation({
    mutationFn: async (settings: any) => {
      const response = await apiRequest('PATCH', '/api/admin/config', settings);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/config'] });
      toast({ title: 'Settings saved!', description: 'System configuration has been updated.' });
    },
  });

  // Add API key mutation
  const addApiKeyMutation = useMutation({
    mutationFn: async (data: { key: string }) => {
      const response = await apiRequest('POST', '/api/admin/api-keys', { 
        key: data.key, 
        status: 'active' 
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/api-keys'] });
      toast({ title: 'API key added!', description: 'New API key has been added successfully.' });
      apiKeyForm.reset();
    },
  });

  // Update withdrawal mutation
  const updateWithdrawalMutation = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: string; reason?: string }) => {
      const response = await apiRequest('PATCH', `/api/withdrawals/${id}`, { 
        status, 
        rejectionReason: reason 
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/withdrawals'] });
      toast({ title: 'Withdrawal updated!', description: 'Withdrawal status has been updated.' });
    },
  });

  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending');
  const totalPendingAmount = pendingWithdrawals.reduce((sum, w) => sum + parseFloat(w.usdt), 0);

  return (
    <div className="max-w-md mx-auto min-h-screen bg-background px-4 py-6">
      {/* Admin Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold mb-2">Admin Dashboard</h2>
        <p className="text-white/80">Manage your Read2Earn platform</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="text-2xl font-bold" data-testid="text-pending-withdrawals-count">
            {pendingWithdrawals.length}
          </div>
          <div className="text-sm text-muted-foreground">Pending Withdrawals</div>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="text-2xl font-bold" data-testid="text-pending-withdrawals-amount">
            ${totalPendingAmount.toFixed(2)}
          </div>
          <div className="text-sm text-muted-foreground">Total Pending</div>
        </div>
      </div>

      {/* Admin Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="withdrawals" data-testid="tab-withdrawals">
            <Wallet className="w-4 h-4 mr-1" />
            Withdrawals
          </TabsTrigger>
          <TabsTrigger value="api-keys" data-testid="tab-api-keys">
            <Key className="w-4 h-4 mr-1" />
            API Keys
          </TabsTrigger>
          <TabsTrigger value="settings" data-testid="tab-settings">
            <Settings className="w-4 h-4 mr-1" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="withdrawals" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Pending Withdrawal Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {withdrawalsLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="p-4 border rounded-lg animate-pulse">
                      <div className="flex justify-between items-start mb-3">
                        <div className="space-y-2">
                          <div className="h-4 bg-muted rounded w-32"></div>
                          <div className="h-3 bg-muted rounded w-24"></div>
                        </div>
                        <div className="h-6 bg-muted rounded w-16"></div>
                      </div>
                      <div className="flex space-x-2">
                        <div className="h-8 bg-muted rounded flex-1"></div>
                        <div className="h-8 bg-muted rounded flex-1"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : pendingWithdrawals.length === 0 ? (
                <p className="text-center text-muted-foreground py-8" data-testid="text-no-pending-withdrawals">
                  No pending withdrawal requests
                </p>
              ) : (
                <div className="space-y-4">
                  {pendingWithdrawals.map((withdrawal) => (
                    <div 
                      key={withdrawal.id} 
                      className="p-4 border rounded-lg"
                      data-testid={`withdrawal-request-${withdrawal.id}`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="font-medium">User ID: {withdrawal.userId.substring(0, 8)}...</div>
                          <div className="text-sm text-muted-foreground">
                            Requested: ${withdrawal.usdt} USDT
                          </div>
                        </div>
                        <Badge className="bg-yellow-100 text-yellow-800">
                          {withdrawal.status}
                        </Badge>
                      </div>
                      
                      <div className="text-sm text-muted-foreground mb-3 space-y-1">
                        <div>Network: {withdrawal.network}</div>
                        <div className="break-all">Wallet: {withdrawal.wallet.substring(0, 20)}...</div>
                        <div>Requested: {new Date(withdrawal.createdAt).toLocaleString()}</div>
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          className="flex-1 bg-green-600 hover:bg-green-700"
                          onClick={() => updateWithdrawalMutation.mutate({ 
                            id: withdrawal.id, 
                            status: 'completed' 
                          })}
                          disabled={updateWithdrawalMutation.isPending}
                          data-testid={`button-approve-${withdrawal.id}`}
                        >
                          <Check className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button 
                          size="sm" 
                          variant="destructive" 
                          className="flex-1"
                          onClick={() => updateWithdrawalMutation.mutate({ 
                            id: withdrawal.id, 
                            status: 'rejected', 
                            reason: 'Manual rejection' 
                          })}
                          disabled={updateWithdrawalMutation.isPending}
                          data-testid={`button-reject-${withdrawal.id}`}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="api-keys" className="mt-6">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Add API Key</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...apiKeyForm}>
                  <form 
                    onSubmit={apiKeyForm.handleSubmit((data) => addApiKeyMutation.mutate(data))} 
                    className="space-y-4"
                  >
                    <FormField
                      control={apiKeyForm.control}
                      name="key"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>NewsData.io API Key</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter API key" 
                              {...field}
                              data-testid="input-api-key"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="submit" 
                      className="w-full"
                      disabled={addApiKeyMutation.isPending}
                      data-testid="button-add-api-key"
                    >
                      {addApiKeyMutation.isPending ? 'Adding...' : 'Add API Key'}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Active API Keys</CardTitle>
              </CardHeader>
              <CardContent>
                {apiKeys.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8" data-testid="text-no-api-keys">
                    No API keys configured
                  </p>
                ) : (
                  <div className="space-y-3">
                    {apiKeys.map((apiKey) => (
                      <div 
                        key={apiKey.id} 
                        className="flex items-center justify-between p-3 border rounded-lg"
                        data-testid={`api-key-${apiKey.id}`}
                      >
                        <div>
                          <div className="font-mono text-sm">
                            {apiKey.key.substring(0, 12)}...{apiKey.key.substring(apiKey.key.length - 4)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Added: {new Date(apiKey.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <Badge 
                          className={apiKey.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}
                        >
                          {apiKey.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="settings" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>System Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...configForm}>
                <form 
                  onSubmit={configForm.handleSubmit((data) => updateConfigMutation.mutate(data))} 
                  className="space-y-4"
                >
                  <FormField
                    control={configForm.control}
                    name="pointsPerArticle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Points per Article</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                            data-testid="input-points-per-article"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={configForm.control}
                    name="pointsToUsdtRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Points to USDT Rate</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                            data-testid="input-points-to-usdt-rate"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={configForm.control}
                    name="dailyArticleLimit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Daily Article Limit</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                            data-testid="input-daily-article-limit"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={configForm.control}
                    name="minimumWithdrawal"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Withdrawal (USDT)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                            data-testid="input-minimum-withdrawal"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={updateConfigMutation.isPending}
                    data-testid="button-save-config"
                  >
                    {updateConfigMutation.isPending ? 'Saving...' : 'Save Configuration'}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
