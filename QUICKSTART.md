# Quick Start Deployment Guide

## Step 1: Deploy Backend (Render)

1. Go to https://render.com and sign up/login
2. Click "New +" → "Web Service"
3. Connect your GitHub repository (or use this code)
4. Settings:
   - **Name**: polymarket-whale-backend
   - **Root Directory**: `backend`
   - **Runtime**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app`
   - **Instance Type**: Free
5. Click "Create Web Service"
6. Wait for deployment (2-3 minutes)
7. **Copy your backend URL** (e.g., `https://polymarket-whale-backend.onrender.com`)

## Step 2: Configure Frontend

1. Open `frontend/app.js` in a text editor
2. Find line 2-3:
   ```javascript
   const CONFIG = {
       API_URL: 'https://your-backend-url.onrender.com',
   ```
3. Replace `'https://your-backend-url.onrender.com'` with your actual Render URL
4. Save the file

## Step 3: Deploy Frontend (Netlify)

### Option A: Drag & Drop (Easiest)
1. Go to https://app.netlify.com
2. Drag the entire `frontend` folder onto the Netlify drop zone
3. Done! Your site is live.

### Option B: GitHub
1. Push your code to GitHub
2. Go to https://app.netlify.com
3. Click "Add new site" → "Import an existing project"
4. Connect to your GitHub repo
5. Settings:
   - **Build command**: (leave blank)
   - **Publish directory**: `frontend`
6. Click "Deploy site"

## Step 4: Test

1. Open your Netlify URL (e.g., `https://your-app.netlify.app`)
2. You should see "CONNECTING..." then "LIVE" in the header
3. Whale trades should load within 5-10 seconds
4. If the first load is slow (60+ seconds), that's normal for Render free tier

## Troubleshooting

### "DISCONNECTED" or no data loading
- Check that you updated the API_URL in `app.js`
- Wait 60 seconds (Render free tier spins up from sleep)
- Open browser console (F12) to check for errors

### CORS errors
- Make sure backend is deployed on Render (not running locally)
- Verify `flask-cors` is in requirements.txt

### Backend logs
- Go to your Render dashboard
- Click on your web service
- Click "Logs" to see what's happening

## What You'll See

- **Whale Transactions**: Trades over $10,000
- **Live Updates**: Auto-refreshes every 60 seconds
- **Market Stats**: Total volume and top markets
- **Classic UI**: Green/red terminal aesthetic

## Customization

### Change whale threshold:
Edit `backend/app.py`, line 15:
```python
WHALE_THRESHOLD = 10000  # Change to any amount
```

### Change refresh rate:
Edit `frontend/app.js`, line 4:
```javascript
REFRESH_INTERVAL: 60000, // Change to milliseconds (30000 = 30 seconds)
```

## Free Tier Limitations

- **Render**: Service sleeps after 15 min of inactivity. First request takes 30-60 seconds to wake up.
- **Netlify**: 100GB bandwidth/month (more than enough for this app)

Both are completely free and require no credit card!
