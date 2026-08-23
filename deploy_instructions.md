# Deployment Instructions

To fulfill the deliverable "Hosted application URL", we will deploy the separate frontend and backend applications.

## 1. Backend Deployment (Render or Railway)

1. Create a GitHub repository and push this entire project.
2. Go to [Render](https://render.com/) or [Railway](https://railway.app/).
3. Create a new **Web Service**.
4. Connect your GitHub repository.
5. Set the Root Directory to `backend`.
6. Set the Build Command to: `npm install && npx prisma generate && npm run build`
7. Set the Start Command to: `npm start`
8. In the Environment Variables section, add all keys from your `.env.example`:
   - `DATABASE_URL` (You can create a PostgreSQL database on Render/Railway directly and use its connection string)
   - `JWT_SECRET`
   - `OPENROUTER_API_KEY`
   - `SMTP_*` variables
   - `GOOGLE_*` variables
9. Deploy! Copy the generated URL (e.g., `https://my-backend.onrender.com`).

## 2. Frontend Deployment (Vercel)

1. Go to [Vercel](https://vercel.com/).
2. Click **Add New > Project** and select the same GitHub repository.
3. In the "Framework Preset" dropdown, Vercel should auto-detect "Vite".
4. Set the Root Directory to `frontend`.
5. Set the Build Command to `npm run build` and Output Directory to `dist`.
6. In the Environment Variables section, add:
   - `VITE_API_URL` = `<YOUR_BACKEND_URL>` (e.g., `https://my-backend.onrender.com`)
7. Deploy!

Once deployed, you can access your frontend Vercel URL to use the application.
