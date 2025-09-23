# Overview

This is a "Read2Earn" web application - a platform where users can read news articles and earn points that can be exchanged for USDT cryptocurrency. The app features user authentication, a points-based reward system, article management with reading timers, and a cryptocurrency withdrawal system. Built as a mobile-first progressive web app with a modern tech stack including React, Express, and PostgreSQL.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming and dark mode support
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: Zustand for authentication state with persistence
- **Data Fetching**: TanStack React Query for server state management and caching
- **Forms**: React Hook Form with Zod validation for type-safe form handling
- **Mobile-First Design**: Responsive layout optimized for mobile devices with bottom navigation

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Authentication**: Session-based authentication with bcrypt for password hashing
- **API Design**: RESTful API endpoints organized by feature (auth, articles, withdrawals, admin)
- **Development Setup**: Hot reload with Vite middleware in development mode

## Database Schema
- **Users**: Authentication, points tracking, referral system, country-based content
- **Articles**: News content with category and country filtering
- **Withdrawals**: USDT withdrawal requests with status tracking (pending/completed/rejected)
- **User Articles**: Junction table tracking which articles users have read
- **API Keys**: Management of external news API keys with usage tracking
- **Config**: System-wide configuration for points, rates, and limits

## Key Features
- **Reading Timer System**: Enforced reading time before users can earn points
- **Points Economy**: Configurable points per article and USDT conversion rates
- **Content Management**: Automated news fetching with category and country filtering
- **Admin Dashboard**: Withdrawal management, system configuration, and analytics
- **Referral System**: User referral tracking with bonus rewards

## External Dependencies

- **Database**: PostgreSQL with Neon serverless for cloud hosting
- **News API**: NewsData.io integration for fetching real-time news content
- **Cryptocurrency**: USDT withdrawal support for TRC-20 and BEP-20 networks
- **UI Components**: Radix UI primitives for accessible component foundation
- **Validation**: Zod for runtime type validation and schema definition
- **Development Tools**: ESBuild for production bundling, PostCSS for CSS processing