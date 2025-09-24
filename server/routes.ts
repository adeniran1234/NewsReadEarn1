import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, loginSchema, insertWithdrawalSchema, insertApiKeySchema } from "@shared/schema";
import { NewsAPI } from "../client/src/lib/news-api";
import bcrypt from "bcrypt";

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize storage
  await storage.initialize();

  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(data.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(data.password, 12);
      
      // Detect country via IP
      const country = await NewsAPI.detectCountry(req.ip);
      
      const user = await storage.createUser({
        ...data,
        password: hashedPassword,
        country,
      });
      
      // Remove password from response
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error: any) {
      console.error('Registration error:', error);
      res.status(400).json({ message: error.message || "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(data.email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      const isValidPassword = await bcrypt.compare(data.password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Update last active
      await storage.updateUser(user.id, { lastActive: new Date() });
      
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error: any) {
      console.error('Login error:', error);
      res.status(400).json({ message: error.message || "Login failed" });
    }
  });

  // User routes
  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error: any) {
      console.error('Get user error:', error);
      res.status(500).json({ message: error.message || "Failed to get user" });
    }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const updates = req.body;
      
      // If password is being updated, hash it
      if (updates.password) {
        updates.password = await bcrypt.hash(updates.password, 12);
      }
      
      const user = await storage.updateUser(req.params.id, updates);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error: any) {
      console.error('Update user error:', error);
      res.status(500).json({ message: error.message || "Failed to update user" });
    }
  });

  // Articles routes
  app.get("/api/articles", async (req, res) => {
    try {
      const { country, category, limit } = req.query;
      const articles = await storage.getArticles(
        country as string,
        category as string,
        limit ? parseInt(limit as string) : undefined
      );
      res.json(articles);
    } catch (error: any) {
      console.error('Get articles error:', error);
      res.status(500).json({ message: error.message || "Failed to get articles" });
    }
  });

  app.get("/api/articles/:id", async (req, res) => {
    try {
      const article = await storage.getArticle(req.params.id);
      if (!article) {
        return res.status(404).json({ message: "Article not found" });
      }
      res.json(article);
    } catch (error: any) {
      console.error('Get article error:', error);
      res.status(500).json({ message: error.message || "Failed to get article" });
    }
  });

  // Fetch and sync news from API
  app.post("/api/articles/sync", async (req, res) => {
    try {
      const { country, category } = req.body;
      const userCountry = country || 'US';
      
      // Get active API keys
      const apiKeys = await storage.getActiveApiKeys();
      if (apiKeys.length === 0) {
        return res.status(400).json({ message: "No active API keys available. Please configure NewsData.io API keys in admin panel." });
      }
      
      // Rotate API keys
      const apiKey = apiKeys[Math.floor(Math.random() * apiKeys.length)];
      
      try {
        const newsItems = await NewsAPI.fetchNews(apiKey.key, userCountry, category);
        
        // Update API key last used
        await storage.updateApiKey(apiKey.id, { lastUsed: new Date() });
        
        // Store articles in database
        const savedArticles = [];
        for (const newsItem of newsItems) {
          try {
            // Check if article already exists by title to avoid duplicates
            const existingArticles = await storage.getArticles(userCountry, newsItem.category?.[0], 1000);
            const exists = existingArticles.some(a => a.title === newsItem.title);
            
            if (!exists) {
              const articleData = {
                title: newsItem.title,
                content: newsItem.content || newsItem.description || 'Content not available',
                description: newsItem.description,
                category: newsItem.category?.[0] || 'general',
                country: userCountry,
                publishedAt: new Date(newsItem.pubDate),
                imageUrl: newsItem.image_url,
                sourceUrl: newsItem.link,
              };
              
              const article = await storage.createArticle(articleData);
              savedArticles.push(article);
            }
          } catch (articleError) {
            console.error('Error saving individual article:', articleError);
            // Continue with other articles
          }
        }
        
        res.json({ 
          success: true, 
          count: savedArticles.length, 
          total: newsItems.length,
          message: `Successfully synced ${savedArticles.length} new articles` 
        });
        
      } catch (apiError) {
        console.error('NewsData API error:', apiError);
        res.status(400).json({ 
          message: `Failed to fetch news: ${apiError instanceof Error ? apiError.message : 'Unknown error'}` 
        });
      }
    } catch (error: any) {
      console.error('Sync articles error:', error);
      res.status(500).json({ message: error.message || "Failed to sync articles" });
    }
  });

  // Mark article as read and award points
  app.post("/api/articles/:id/read", async (req, res) => {
    try {
      const { userId } = req.body;
      const articleId = req.params.id;
      
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }
      
      // Check if article exists
      const article = await storage.getArticle(articleId);
      if (!article) {
        return res.status(404).json({ message: "Article not found" });
      }
      
      // Check if user has already read this article
      const existingRead = await storage.getUserArticle(userId, articleId);
      if (existingRead) {
        return res.status(400).json({ message: "Article already read" });
      }
      
      // Check daily limit
      const config = await storage.getConfig();
      const dailyLimit = (config?.settings as any)?.dailyArticleLimit || 50;
      const todayCount = await storage.getUserArticlesCount(userId, new Date());
      
      if (todayCount >= dailyLimit) {
        return res.status(400).json({ message: "Daily article limit reached" });
      }
      
      // Get user for points calculation
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const pointsEarned = (config?.settings as any)?.pointsPerArticle || 10;
      
      // Create user article record
      await storage.createUserArticle({
        userId,
        articleId,
        pointsEarned,
      });
      
      // Update user points and articles read
      const updatedUser = await storage.updateUser(userId, {
        points: user.points + pointsEarned,
        articlesRead: user.articlesRead + 1,
      });
      
      if (!updatedUser) {
        throw new Error("Failed to update user points");
      }
      
      const { password, ...userWithoutPassword } = updatedUser;
      res.json({ user: userWithoutPassword, pointsEarned });
    } catch (error: any) {
      console.error('Mark article as read error:', error);
      res.status(500).json({ message: error.message || "Failed to mark article as read" });
    }
  });

  // Withdrawals routes
  app.get("/api/withdrawals", async (req, res) => {
    try {
      const { userId } = req.query;
      const withdrawals = await storage.getWithdrawals(userId as string);
      res.json(withdrawals);
    } catch (error: any) {
      console.error('Get withdrawals error:', error);
      res.status(500).json({ message: error.message || "Failed to get withdrawals" });
    }
  });

  app.post("/api/withdrawals", async (req, res) => {
    try {
      const data = insertWithdrawalSchema.parse(req.body);
      
      const user = await storage.getUser(data.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const config = await storage.getConfig();
      const pointsToUsdtRate = (config?.settings as any)?.pointsToUsdtRate || 1000;
      const minimumWithdrawal = (config?.settings as any)?.minimumWithdrawal || 5;
      
      // Check if user has enough points
      const requiredPoints = parseFloat(data.usdt) * pointsToUsdtRate;
      if (user.points < requiredPoints) {
        return res.status(400).json({ message: "Insufficient points" });
      }
      
      // Check minimum withdrawal amount
      if (parseFloat(data.usdt) < minimumWithdrawal) {
        return res.status(400).json({ 
          message: `Minimum withdrawal amount is ${minimumWithdrawal} USDT` 
        });
      }
      
      const withdrawal = await storage.createWithdrawal({
        ...data,
        points: Math.floor(requiredPoints),
      });
      
      res.json(withdrawal);
    } catch (error: any) {
      console.error('Create withdrawal error:', error);
      res.status(400).json({ message: error.message || "Failed to create withdrawal" });
    }
  });

  app.patch("/api/withdrawals/:id", async (req, res) => {
    try {
      const { status, rejectionReason } = req.body;
      
      const withdrawal = await storage.updateWithdrawal(req.params.id, {
        status,
        rejectionReason,
      });
      
      if (!withdrawal) {
        return res.status(404).json({ message: "Withdrawal not found" });
      }
      
      res.json(withdrawal);
    } catch (error: any) {
      console.error('Update withdrawal error:', error);
      res.status(500).json({ message: error.message || "Failed to update withdrawal" });
    }
  });

  // API Keys management
  app.get("/api/admin/api-keys", async (req, res) => {
    try {
      const apiKeys = await storage.getActiveApiKeys();
      res.json(apiKeys);
    } catch (error: any) {
      console.error('Get API keys error:', error);
      res.status(500).json({ message: error.message || "Failed to get API keys" });
    }
  });

  app.post("/api/admin/api-keys", async (req, res) => {
    try {
      const data = insertApiKeySchema.parse(req.body);
      const apiKey = await storage.createApiKey(data);
      res.json(apiKey);
    } catch (error: any) {
      console.error('Create API key error:', error);
      res.status(400).json({ message: error.message || "Failed to create API key" });
    }
  });

  // User articles count for today
  app.get("/api/user-articles/today/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const today = new Date();
      const count = await storage.getUserArticlesCount(userId, today);
      res.json(count);
    } catch (error: any) {
      console.error('Get today count error:', error);
      res.status(500).json({ message: error.message || "Failed to get today count" });
    }
  });

  // Config management
  app.get("/api/admin/config", async (req, res) => {
    try {
      const config = await storage.getConfig();
      res.json(config);
    } catch (error: any) {
      console.error('Get config error:', error);
      res.status(500).json({ message: error.message || "Failed to get config" });
    }
  });

  app.patch("/api/admin/config", async (req, res) => {
    try {
      const settings = req.body;
      const config = await storage.updateConfig(settings);
      res.json(config);
    } catch (error: any) {
      console.error('Update config error:', error);
      res.status(500).json({ message: error.message || "Failed to update config" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
