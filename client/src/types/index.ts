export interface AuthUser {
  id: string;
  email: string;
  wallet?: string;
  points: number;
  articlesRead: number;
  referralCode?: string;
  plan: string;
  country?: string;
  createdAt: Date;
  lastActive: Date;
}

export interface NewsArticle {
  id: string;
  title: string;
  content: string;
  description?: string;
  category: string;
  country: string;
  publishedAt: Date;
  imageUrl?: string;
  sourceUrl?: string;
  createdAt: Date;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  points: number;
  usdt: string;
  wallet: string;
  network: string;
  status: 'pending' | 'completed' | 'rejected';
  rejectionReason?: string;
  createdAt: Date;
  processedAt?: Date;
}

export interface SystemConfig {
  id: string;
  settings: {
    pointsPerArticle: number;
    pointsToUsdtRate: number;
    dailyArticleLimit: number;
    minimumWithdrawal: number;
    referralBonus: number;
    readingTimerMin: number;
    readingTimerMax: number;
  };
  updatedAt: Date;
}

export interface ApiKey {
  id: string;
  key: string;
  status: 'active' | 'inactive';
  lastUsed?: Date;
  createdAt: Date;
}
