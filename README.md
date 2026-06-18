# AgroVision AI

**AI-Based Crop Yield Forecasting Using Deep Learning and Climate Change Analysis**

| | |
|---|---|
| **Live App** | https://agrovision-ai.vercel.app |
| **Backend API** | https://agrovision-backend.onrender.com |
| **University** | Iqra University — Final Year Project |

---

## Description

AgroVision AI is a full-stack agricultural intelligence platform for Pakistan. It combines a CNN-LSTM deep learning model with real climate, soil, NDVI satellite, and crop yield data to forecast productivity under current and future climate scenarios.

### Key Features
- Interactive dashboard with KPI cards and charts
- Province-wise yield map with NDVI heatmap
- AI crop yield predictions (9 crops)
- Climate scenario simulator (Baseline, RCP 4.5, RCP 8.5)
- Bilingual AI chatbot (English / Urdu / Roman Urdu)
- Analytics reports with PDF export
- JWT authentication (login / signup)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, React 18, TypeScript, Mantine UI 7 |
| Backend | Node.js, Express.js, JWT, bcryptjs |
| Database | MongoDB Atlas |
| ML Model | CNN-LSTM (TensorFlow.js / Python) |
| Deployment | Vercel (frontend) + Render (backend) |
| Data | CSV datasets — rainfall, temperature, NDVI, soil, crop yield |

---

## Run Locally

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas connection string)

### 1. Frontend
```bash
npm install
npm run dev
# → http://localhost:3000
```

### 2. Backend
```bash
cd backend
npm install
# Create backend/.env with:
#   MONGO_URI=mongodb://localhost:27017/agrovision
#   PORT=5000
#   JWT_SECRET=agrovision_jwt_secret_2025
#   JWT_EXPIRES_IN=7d
npm run dev
# → http://localhost:5000
```

### 3. Environment Variables

**Frontend** (`.env.local`):
```
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_APP_NAME=AgroVision AI
```

**Backend** (`backend/.env`):
```
MONGO_URI=mongodb://localhost:27017/agrovision
PORT=5000
JWT_SECRET=agrovision_jwt_secret_2025
JWT_EXPIRES_IN=7d
ANTHROPIC_API_KEY=your_key_here
```

---

## Deploy Online

### Frontend — Vercel
1. Push repo to GitHub
2. Import project at [vercel.com](https://vercel.com)
3. Set environment variables:
   - `NEXT_PUBLIC_API_URL` = `https://agrovision-backend.onrender.com`
   - `NEXT_PUBLIC_APP_NAME` = `AgroVision AI`
4. Deploy

### Backend — Render
1. Create a new **Web Service** at [render.com](https://render.com)
2. Connect your GitHub repo, set **Root Directory** to `backend`
3. Set environment variables from `backend/.env.production`
4. Replace `MONGO_URI` with your MongoDB Atlas connection string
5. Deploy

### Database — MongoDB Atlas
1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create database user and allow access from anywhere (`0.0.0.0/0`)
3. Copy connection string → paste into Render `MONGO_URI` env var

---

## Team Members

| Name | Role |
|------|------|
| Rehan | Full-Stack Developer |
| [Member 2] | ML / Data Engineer |
| [Member 3] | Frontend / UI |

> Update team member names before your FYP presentation.

---

## Project Structure

```
FYP/
├── src/                  # Next.js frontend
│   ├── app/              # Pages (login, signup, dashboard)
│   ├── components/       # UI components
│   └── lib/              # API, auth, data utilities
├── backend/              # Express API server
│   ├── routes/           # API endpoints
│   ├── models/           # MongoDB schemas
│   └── controllers/      # Business logic
├── public/               # Static CSV data files
└── vercel.json           # Vercel deployment config
```

---

## Model Performance

| Metric | Value |
|--------|-------|
| Accuracy | 88% |
| RMSE | 0.28 |
| R² Score | 0.87 |
| Crops | 9 |
| Features | 22 |

---

## License

Final Year Project — Iqra University. All rights reserved.
