# Hosting PaisaTrack on Cloudflare

Because PaisaTrack uses **Express + MongoDB (Mongoose)** for its backend API, the cleanest free/production setup is:
1. **MongoDB Atlas** → Cloud database
2. **Backend Host** (Render / Railway / Fly.io) using the included `Procfile`
3. **Cloudflare Pages** → Frontend (`client/dist`) with global CDN & HTTPS

---

## Step 1: Set up MongoDB Atlas (Free)
1. Create a free cluster at https://www.mongodb.com/atlas
2. Create a database user and allow network access (`0.0.0.0/0` for cloud hosts).
3. Copy your connection string (`mongodb+srv://<user>:<password>@<cluster>/paisatrack`).

---

## Step 2: Deploy Backend API (using `Procfile`)
1. Push this repo to GitHub.
2. On **Render** (or **Railway** / **Fly.io**), create a new Web Service from the repo.
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start` (auto-detected from `Procfile`)
3. Add Environment Variables:
   - `MONGO_URI` = your Atlas URI
   - `JWT_SECRET` = 32+ random characters
   - `NODE_ENV` = `production`
   - `CLIENT_ORIGIN` = your Cloudflare Pages URL (after Step 3, e.g. `https://paisatrack.pages.dev`)
4. Copy the live backend URL (e.g. `https://paisatrack-api.onrender.com`).

> Tip: This single backend service also serves `client/dist` directly if you want everything on one domain.

---

## Step 3: Deploy Frontend on Cloudflare Pages
1. Open **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Select your repository and configure:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `client/dist`
3. Add Environment Variables:
   - `NODE_VERSION` = `20`
   - `VITE_API_URL` = your backend URL from Step 2 (no trailing slash)
4. Click **Save and Deploy**.

Cloudflare Pages will automatically apply:
- `wrangler.toml`
- `client/public/_redirects` (SPA fallback)
- `client/public/_headers` (security + asset caching headers)

---

## Local Verification Commands
```bash
npm install
npm run build      # builds client/dist for Cloudflare Pages
npm start          # runs Express server using Procfile command
```
