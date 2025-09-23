interface NewsDataResponse {
  status: string;
  totalResults: number;
  results: NewsItem[];
}

interface NewsItem {
  article_id: string;
  title: string;
  content?: string;
  description?: string;
  category: string[];
  country: string[];
  pubDate: string;
  image_url?: string;
  link: string;
  source_id: string;
}

export class NewsAPI {
  private static readonly BASE_URL = 'https://newsdata.io/api/1/news';
  
  static async fetchNews(apiKey: string, country: string = 'US', category?: string): Promise<NewsItem[]> {
    const params = new URLSearchParams({
      apikey: apiKey,
      country: country.toLowerCase(),
      language: 'en',
      size: '10',
    });
    
    if (category && category !== 'all') {
      params.append('category', category.toLowerCase());
    }
    
    try {
      const response = await fetch(`${this.BASE_URL}?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`NewsData API error: ${response.status} ${response.statusText}`);
      }
      
      const data: NewsDataResponse = await response.json();
      
      if (data.status !== 'success') {
        throw new Error(`NewsData API returned error status: ${data.status}`);
      }
      
      return data.results || [];
    } catch (error) {
      console.error('Error fetching news:', error);
      throw error;
    }
  }
  
  static async detectCountry(ip?: string): Promise<string> {
    try {
      const url = ip ? `http://ip-api.com/json/${ip}` : 'http://ip-api.com/json/';
      const response = await fetch(url);
      
      if (!response.ok) {
        return 'US'; // fallback
      }
      
      const data = await response.json();
      return data.countryCode || 'US';
    } catch (error) {
      console.error('Error detecting country:', error);
      return 'US';
    }
  }
}

export type { NewsItem, NewsDataResponse };
