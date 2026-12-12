# LORE — Universal Media Library & Identity Portfolio

**LORE** is a Pinterest-inspired Universal Media Library where you collect anime, movies, TV shows, albums, video games, books, manga, and sports in one visual pinboard, curate collections & rankings, and customize a shareable public portfolio (`lore.app/username`).

## Features
- **131+ Pre-Scraped Real Titles + Live Web Search**: Real cover art & metadata from AniList, iTunes, TVMaze, Wikipedia, and Open Library.
- **Pinterest Masonry Pinboard**: Responsive waterfall masonry layout with instant **Save**, rating pills, and high-readability cards.
- **Real Authentication (Google OAuth + Email/Password)**: Powered by Supabase Auth (`@supabase/supabase-js`) with graceful local guest fallback when `.env` is unset.
- **Profile Customization Studio**: Edit display name, username, avatar photo URL, banner image URL, anthem, quotes, social links, 12 preset themes, typography, card styles, and modular widgets.
- **Collections & Ranking Studio**: Drag-and-drop podium rankings, S–F tier lists, and exportable cards.

## Production Deployment (A–Z)

### 1. Set up Supabase (Auth + PostgreSQL)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. In **Authentication → Providers → Google**, enable Google OAuth and add your Google Cloud Client ID & Secret.
4. In **Authentication → URL Configuration**, add your production domain (e.g. `https://your-app.vercel.app/discover`) and `http://localhost:5173/discover` to **Redirect URLs**.

### 2. Configure Environment Variables
The ZIP includes public Supabase settings in `.env`. To use another project, override both values in `.env.local`. Keep the Google OAuth secret in Supabase.
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Deploy to Vercel or Netlify
- **Vercel**: Import this folder, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Project Environment Variables, and deploy (`vercel.json` handles SPA routing).
- **Netlify**: Connect repo or run `npm run build` and deploy `dist/` (`netlify.toml` handles SPA routing).

## Local Development
```bash
npm ci
npm run dev
```

To refresh the scraped catalog from live APIs:
```bash
node scripts/scrapeCatalog.mjs
```
