# 🎯 AuctionHub - World-Class Online Auction Platform

A modern, feature-rich online auction platform built with React, TypeScript, and Supabase. Experience real-time bidding, advanced filtering, and a professional user interface.

## ✨ Features

### Core Functionality
- 🔥 **Real-time Bidding** - Live bid updates using Supabase Realtime
- 🎨 **Modern UI/UX** - Built with shadcn-ui and Tailwind CSS
- 🔐 **Secure Authentication** - Email/password with role-based access control
- 📱 **Fully Responsive** - Mobile-first design that works on all devices

### User Features
- 🔍 **Advanced Search & Filtering** - Search, filter by status, category, and price range
- 📄 **Pagination** - Efficient loading with 12 items per page
- ⭐ **Watchlist** - Save favorite auctions for quick access
- 👤 **Profile Management** - Edit profile, change password, upload avatar
- 📊 **Personal Dashboard** - Track your bids and watchlisted items
- 💰 **Bid Increment Validation** - Enforced minimum bid increments

### Admin Features
- ✏️ **Full Auction Management** - Create, edit, and delete auctions
- 📸 **Image Upload** - Direct image upload to Supabase Storage
- 🏷️ **Category Management** - Assign up to 3 categories per auction
- 📈 **Auction Analytics** - Track views and bid activity

### Advanced Features
- 🌓 **Dark Mode** - System, light, and dark theme support
- 🛡️ **XSS Protection** - DOMPurify sanitization for all user inputs
- ⚡ **Loading Skeletons** - Smooth loading states for better UX
- 🚨 **Error Boundaries** - Graceful error handling throughout the app
- 🔔 **Auto Notifications** - Database triggers for bid notifications
- 🏆 **Winner Detection** - Automatic winner assignment when auctions end

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Supabase account (free tier works great)

### Installation

1. **Clone the repository**
   ```bash
   git clone <YOUR_GIT_URL>
   cd gleam-bid-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create `.env.local` with your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Set up Supabase**
   - Create a new Supabase project
   - Run all migrations in `supabase/migrations/` in order
   - Enable Realtime for `bids` and `auctions` tables
   - Storage buckets are created via migrations

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Visit** `http://localhost:5173`

### Demo Setup
Visit `/demo-setup` to populate the database with sample data including:
- 3 demo bidder accounts
- 10 sample auctions with various statuses
- Realistic bid history

## 🏗️ Tech Stack

### Frontend
- **React 18.3** - Modern UI library
- **TypeScript** - Type-safe development
- **Vite 5.4** - Lightning-fast build tool
- **TailwindCSS** - Utility-first styling
- **shadcn-ui** - Beautiful, accessible components
- **Lucide React** - Modern icon library
- **React Router v6** - Client-side routing
- **TanStack React Query** - Server state management
- **React Hook Form** - Form handling
- **Zod** - Schema validation
- **DOMPurify** - XSS protection

### Backend & Database
- **Supabase** - Backend as a Service
  - PostgreSQL database
  - Realtime subscriptions
  - Authentication & authorization
  - Storage for images
  - Row Level Security (RLS)

## 📁 Project Structure

```
gleam-bid-app/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── ui/              # shadcn-ui components (40+)
│   │   ├── AuctionCard.tsx
│   │   ├── CategoryBadge.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── ImageUpload.tsx
│   │   └── LoadingSkeleton.tsx
│   ├── contexts/            # React contexts
│   ├── hooks/               # Custom React hooks
│   ├── integrations/        # Supabase client & types
│   ├── lib/                 # Utility functions
│   ├── pages/               # Route pages
│   ├── App.tsx
│   └── main.tsx
├── supabase/
│   └── migrations/          # Database migrations
├── package.json
└── README.md
```

## 🗄️ Database Schema

### Core Tables
- **profiles** - User profiles
- **user_roles** - Role-based access
- **auctions** - Auction listings
- **bids** - Bid history
- **watchlist** - User favorites
- **categories** - Auction categories
- **notifications** - User notifications
- **payments** - Payment tracking

## 🔐 Security

- Supabase Auth with role-based access
- Row Level Security (RLS) on all tables
- DOMPurify XSS protection
- Error boundaries for graceful failures
- Secure image uploads to Supabase Storage

## 🎨 Theming

Complete dark mode with:
- Light mode (default)
- Dark mode
- System mode (follows OS)
- Persisted preference

## 🚢 Deployment

Deploy to Vercel or Netlify:
```bash
npm run build
```

Set environment variables in your deployment platform.

## 📄 License

MIT License

---

Built with ❤️ using React, TypeScript, and Supabase
