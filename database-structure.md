# Database Structure - Read2Earn Platform

This file documents the actual database tables and their structure. This mirrors the current PostgreSQL database schema.

## Tables Overview

### 1. Users Table (`users`)
Stores user account information and statistics.

| Column | Type | Null | Default | Description |
|--------|------|------|---------|-------------|
| id | varchar | NO | gen_random_uuid() | Primary key, UUID |
| email | text | NO | - | User's email address (unique) |
| password | text | NO | - | Hashed password |
| wallet | text | YES | - | Crypto wallet address |
| points | integer | NO | 0 | Current point balance |
| articles_read | integer | NO | 0 | Total articles read |
| referral_code | varchar | YES | - | User's referral code (unique) |
| plan | text | NO | 'basic' | User's subscription plan |
| country | varchar(2) | YES | - | User's country code |
| created_at | timestamp | NO | CURRENT_TIMESTAMP | Account creation time |
| last_active | timestamp | NO | CURRENT_TIMESTAMP | Last activity time |

### 2. Articles Table (`articles`)
Stores news articles fetched from NewsData.io API.

| Column | Type | Null | Default | Description |
|--------|------|------|---------|-------------|
| id | varchar | NO | gen_random_uuid() | Primary key, UUID |
| title | text | NO | - | Article title |
| content | text | NO | - | Article content |
| category | text | NO | - | Article category |
| country | varchar(2) | NO | - | Target country |
| published_at | timestamp | NO | - | Original publication date |
| image_url | text | YES | - | Article image URL |
| source_url | text | YES | - | Original article URL |
| description | text | YES | - | Article description |
| created_at | timestamp | NO | CURRENT_TIMESTAMP | Record creation time |

### 3. Withdrawals Table (`withdrawals`)
Tracks USDT withdrawal requests from users.

| Column | Type | Null | Default | Description |
|--------|------|------|---------|-------------|
| id | varchar | NO | gen_random_uuid() | Primary key, UUID |
| user_id | varchar | NO | - | Foreign key to users.id |
| points | integer | NO | - | Points being withdrawn |
| usdt | decimal(10,2) | NO | - | USDT amount |
| wallet | text | NO | - | Destination wallet address |
| network | text | NO | - | Blockchain network (TRC-20/BEP-20) |
| status | text | NO | 'pending' | Status (pending/completed/rejected) |
| rejection_reason | text | YES | - | Reason for rejection |
| created_at | timestamp | NO | CURRENT_TIMESTAMP | Request creation time |
| processed_at | timestamp | YES | - | Processing completion time |

### 4. API Keys Table (`api_keys`)
Manages NewsData.io API keys for automatic rotation.

| Column | Type | Null | Default | Description |
|--------|------|------|---------|-------------|
| id | varchar | NO | gen_random_uuid() | Primary key, UUID |
| key | text | NO | - | NewsData.io API key |
| status | text | NO | 'active' | Key status (active/inactive) |
| last_used | timestamp | YES | - | Last usage timestamp |
| created_at | timestamp | NO | CURRENT_TIMESTAMP | Key addition time |

### 5. User Articles Table (`user_articles`)
Tracks which articles users have read and points earned.

| Column | Type | Null | Default | Description |
|--------|------|------|---------|-------------|
| id | varchar | NO | gen_random_uuid() | Primary key, UUID |
| user_id | varchar | NO | - | Foreign key to users.id |
| article_id | varchar | NO | - | Foreign key to articles.id |
| read_at | timestamp | NO | CURRENT_TIMESTAMP | Reading completion time |
| points_earned | integer | NO | 10 | Points awarded for reading |

### 6. Config Table (`config`)
Stores system configuration settings.

| Column | Type | Null | Default | Description |
|--------|------|------|---------|-------------|
| id | varchar | NO | 'default' | Primary key, single config record |
| settings | jsonb | NO | - | JSON configuration object |
| updated_at | timestamp | NO | CURRENT_TIMESTAMP | Last update time |

## Configuration Settings Schema
The `config.settings` JSONB field contains:

```json
{
  "pointsPerArticle": 10,
  "pointsToUsdtRate": 1000,
  "dailyArticleLimit": 50,
  "minimumWithdrawal": 5,
  "referralBonus": 50,
  "readingTimerMin": 30,
  "readingTimerMax": 60
}
```

## Relationships

- `withdrawals.user_id` → `users.id`
- `user_articles.user_id` → `users.id`
- `user_articles.article_id` → `articles.id`

## Indexes

- `users.email` (unique)
- `users.referral_code` (unique, where not null)
- `articles.country` + `articles.category` (composite, for filtering)
- `user_articles.user_id` + `user_articles.read_at` (composite, for daily limits)

## Current Data

- Initial API key: `pub_5ee5554dffca48f99cd2252d9f1f94fd` (active)
- Default config record with standard settings
- No mock/fake data present

## Migration History

- Initial schema created with `npm run db:push`
- All tables use UUID primary keys for distributed system compatibility
- Uses PostgreSQL-specific features: JSONB, gen_random_uuid()

---

**Last Updated**: $(date)
**Schema Version**: 1.0.0