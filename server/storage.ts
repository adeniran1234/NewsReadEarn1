import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import {
  type User,
  type InsertUser,
  type Article,
  type InsertArticle,
  type Withdrawal,
  type InsertWithdrawal,
  type ApiKey,
  type InsertApiKey,
  type UserArticle,
  type InsertUserArticle,
  type Config,
  users,
  articles,
  withdrawals,
  apiKeys,
  userArticles,
  config,
} from "@shared/schema";

const DATABASE_URL = process.env.DATABASE_URL || 
  'postgresql://postgres.yrlosdxiptyzzlhvkero:service_rolesecret@aws-0-us-east-1.pooler.supabase.com:6543/postgres';

const client = postgres(DATABASE_URL, { prepare: false });
const db = drizzle(client, { 
  schema: { users, articles, withdrawals, apiKeys, userArticles, config } 
});

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  
  // Articles
  getArticles(country?: string, category?: string, limit?: number): Promise<Article[]>;
  getArticle(id: string): Promise<Article | undefined>;
  createArticle(article: InsertArticle): Promise<Article>;
  
  // Withdrawals
  getWithdrawals(userId?: string): Promise<Withdrawal[]>;
  createWithdrawal(withdrawal: InsertWithdrawal): Promise<Withdrawal>;
  updateWithdrawal(id: string, updates: Partial<Withdrawal>): Promise<Withdrawal | undefined>;
  
  // API Keys
  getActiveApiKeys(): Promise<ApiKey[]>;
  createApiKey(apiKey: InsertApiKey): Promise<ApiKey>;
  updateApiKey(id: string, updates: Partial<ApiKey>): Promise<ApiKey | undefined>;
  
  // User Articles
  getUserArticle(userId: string, articleId: string): Promise<UserArticle | undefined>;
  createUserArticle(userArticle: InsertUserArticle): Promise<UserArticle>;
  getUserArticlesCount(userId: string, date?: Date): Promise<number>;
  
  // Config
  getConfig(): Promise<Config | undefined>;
  updateConfig(settings: any): Promise<Config>;
  
  // Initialize
  initialize(): Promise<void>;
}

export class SupabaseStorage implements IStorage {
  async initialize(): Promise<void> {
    try {
      // Check if default config exists
      const existingConfig = await db.select().from(config).where(eq(config.id, 'default')).limit(1);
      
      if (existingConfig.length === 0) {
        // Create default config
        await db.insert(config).values({
          id: 'default',
          settings: {
            pointsPerArticle: 10,
            pointsToUsdtRate: 1000,
            dailyArticleLimit: 50,
            minimumWithdrawal: 5,
            referralBonus: 50,
            readingTimerMin: 30,
            readingTimerMax: 60
          }
        });
      }
    } catch (error) {
      console.error('Error initializing storage:', error);
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    try {
      const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
      return result[0];
    } catch (error) {
      console.error('Error getting user:', error);
      return undefined;
    }
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    try {
      const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
      return result[0];
    } catch (error) {
      console.error('Error getting user by email:', error);
      return undefined;
    }
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    try {
      const referralCode = `REF-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
      
      const result = await db.insert(users).values({
        ...insertUser,
        referralCode,
        points: 0,
        articlesRead: 0,
      }).returning();
      
      return result[0];
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    try {
      const result = await db.update(users)
        .set({ ...updates, lastActive: new Date() })
        .where(eq(users.id, id))
        .returning();
      
      return result[0];
    } catch (error) {
      console.error('Error updating user:', error);
      return undefined;
    }
  }

  async getArticles(country?: string, category?: string, limit = 20): Promise<Article[]> {
    try {
      let query = db.select().from(articles);
      
      const conditions = [];
      if (country) {
        conditions.push(eq(articles.country, country));
      }
      if (category && category !== "all") {
        conditions.push(eq(articles.category, category));
      }
      
      if (conditions.length > 0) {
        query = query.where(and(...conditions));
      }
      
      const result = await query
        .orderBy(desc(articles.publishedAt))
        .limit(limit);
      
      return result;
    } catch (error) {
      console.error('Error getting articles:', error);
      return [];
    }
  }

  async getArticle(id: string): Promise<Article | undefined> {
    try {
      const result = await db.select().from(articles).where(eq(articles.id, id)).limit(1);
      return result[0];
    } catch (error) {
      console.error('Error getting article:', error);
      return undefined;
    }
  }

  async createArticle(insertArticle: InsertArticle): Promise<Article> {
    try {
      const result = await db.insert(articles).values(insertArticle).returning();
      return result[0];
    } catch (error) {
      console.error('Error creating article:', error);
      throw error;
    }
  }

  async getWithdrawals(userId?: string): Promise<Withdrawal[]> {
    try {
      let query = db.select().from(withdrawals);
      
      if (userId) {
        query = query.where(eq(withdrawals.userId, userId));
      }
      
      const result = await query.orderBy(desc(withdrawals.createdAt));
      return result;
    } catch (error) {
      console.error('Error getting withdrawals:', error);
      return [];
    }
  }

  async createWithdrawal(insertWithdrawal: InsertWithdrawal): Promise<Withdrawal> {
    try {
      const result = await db.insert(withdrawals).values(insertWithdrawal).returning();
      return result[0];
    } catch (error) {
      console.error('Error creating withdrawal:', error);
      throw error;
    }
  }

  async updateWithdrawal(id: string, updates: Partial<Withdrawal>): Promise<Withdrawal | undefined> {
    try {
      const updateData = { ...updates };
      if (updates.status && updates.status !== "pending") {
        updateData.processedAt = new Date();
      }
      
      const result = await db.update(withdrawals)
        .set(updateData)
        .where(eq(withdrawals.id, id))
        .returning();
      
      return result[0];
    } catch (error) {
      console.error('Error updating withdrawal:', error);
      return undefined;
    }
  }

  async getActiveApiKeys(): Promise<ApiKey[]> {
    try {
      const result = await db.select().from(apiKeys).where(eq(apiKeys.status, 'active'));
      return result;
    } catch (error) {
      console.error('Error getting active API keys:', error);
      return [];
    }
  }

  async createApiKey(insertApiKey: InsertApiKey): Promise<ApiKey> {
    try {
      const result = await db.insert(apiKeys).values(insertApiKey).returning();
      return result[0];
    } catch (error) {
      console.error('Error creating API key:', error);
      throw error;
    }
  }

  async updateApiKey(id: string, updates: Partial<ApiKey>): Promise<ApiKey | undefined> {
    try {
      const result = await db.update(apiKeys)
        .set(updates)
        .where(eq(apiKeys.id, id))
        .returning();
      
      return result[0];
    } catch (error) {
      console.error('Error updating API key:', error);
      return undefined;
    }
  }

  async getUserArticle(userId: string, articleId: string): Promise<UserArticle | undefined> {
    try {
      const result = await db.select()
        .from(userArticles)
        .where(and(
          eq(userArticles.userId, userId),
          eq(userArticles.articleId, articleId)
        ))
        .limit(1);
      
      return result[0];
    } catch (error) {
      console.error('Error getting user article:', error);
      return undefined;
    }
  }

  async createUserArticle(insertUserArticle: InsertUserArticle): Promise<UserArticle> {
    try {
      const result = await db.insert(userArticles).values(insertUserArticle).returning();
      return result[0];
    } catch (error) {
      console.error('Error creating user article:', error);
      throw error;
    }
  }

  async getUserArticlesCount(userId: string, date?: Date): Promise<number> {
    try {
      let query = db.select().from(userArticles).where(eq(userArticles.userId, userId));
      
      if (date) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);
        
        query = query.where(and(
          eq(userArticles.userId, userId),
          gte(userArticles.readAt, startOfDay),
          lte(userArticles.readAt, endOfDay)
        ));
      }
      
      const result = await query;
      return result.length;
    } catch (error) {
      console.error('Error getting user articles count:', error);
      return 0;
    }
  }

  async getConfig(): Promise<Config | undefined> {
    try {
      const result = await db.select().from(config).where(eq(config.id, 'default')).limit(1);
      return result[0];
    } catch (error) {
      console.error('Error getting config:', error);
      return undefined;
    }
  }

  async updateConfig(settings: any): Promise<Config> {
    try {
      const existingConfig = await this.getConfig();
      
      if (existingConfig) {
        const result = await db.update(config)
          .set({
            settings: { ...existingConfig.settings, ...settings },
            updatedAt: new Date(),
          })
          .where(eq(config.id, 'default'))
          .returning();
        
        return result[0];
      } else {
        const result = await db.insert(config).values({
          id: 'default',
          settings,
          updatedAt: new Date(),
        }).returning();
        
        return result[0];
      }
    } catch (error) {
      console.error('Error updating config:', error);
      throw error;
    }
  }
}

export const storage = new SupabaseStorage();
