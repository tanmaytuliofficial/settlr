# SETTLR — Spend together. Settle smarter.

Modern group expense management Progressive Web App (PWA) built for HackLab, college clubs, hackathon teams, and friends.

## Tech Stack
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + Lucide Icons
- **Backend:** Supabase (PostgreSQL, Auth, Row Level Security, Storage)
- **PWA:** `vite-plugin-pwa` with Workbox service worker & installable manifest
- **Deployment:** Vercel

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Supabase:**
   - Create a new Supabase project.
   - Run the SQL migration in `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor.
   - Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

3. **Run locally:**
   ```bash
   npm run dev
   ```

4. **Run financial engine tests:**
   ```bash
   npx vitest run
   ```

5. **Build for production:**
   ```bash
   npm run build
   ```
