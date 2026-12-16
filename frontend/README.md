# Fraud Detection System - Frontend

React-based frontend for the Financial Fraud Detection System.

## Technology Stack

- **Framework:** React 18
- **Build Tool:** Vite 5
- **Styling:** Tailwind CSS 3
- **Routing:** React Router v6
- **HTTP Client:** Axios
- **Charts:** Recharts
- **Icons:** Lucide React

## Prerequisites

- Node.js >= 16.x
- npm >= 8.x
- Backend API running on http://localhost:8000

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

The frontend will be available at http://localhost:5173

## Build

```bash
npm run build
```

Build output will be in the `dist/` directory.

## Environment Variables

Create a `.env` file in the frontend directory:

```
VITE_API_BASE_URL=http://localhost:8000
```

## Features (Phase 9.5 Batch 1)

### Completed
- ✅ Dashboard layout with responsive sidebar
- ✅ Overview page with KPI cards
- ✅ Fraud analytics with charts
- ✅ Single transaction prediction
- ✅ Batch CSV prediction
- ✅ Real-time backend connectivity status

### Pending (Batch 2)
- Model comparison
- Transaction history with pagination
- Drift monitoring dashboard

## Project Structure

```
frontend/
├── public/              # Static assets
├── src/
│   ├── assets/          # Images, fonts, etc.
│   ├── components/
│   │   ├── common/      # Reusable components
│   │   ├── dashboard/   # Dashboard-specific components
│   │   └── layout/      # Layout components
│   ├── pages/           # Page components
│   ├── services/        # API services
│   ├── hooks/           # Custom React hooks
│   ├── utils/           # Utility functions
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── index.html           # HTML template
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind configuration
└── package.json         # Dependencies
```

## API Integration

All API calls go through centralized services in `src/services/`:

- `api.js` - Axios client with interceptors
- `fraudApi.js` - Fraud detection API endpoints

## Available Pages

- `/` - Overview dashboard
- `/analytics` - Fraud analytics and charts
- `/predict` - Single transaction prediction
- `/batch` - Batch CSV prediction
- `/compare` - Model comparison (Batch 2)
- `/history` - Transaction history (Batch 2)
- `/monitoring` - System monitoring (Batch 2)

## Notes

- All charts use real data from the backend API
- CSV batch prediction supports up to 1000 transactions
- Risk tiers (low/medium/high) are independent of model thresholds
- V1 uses threshold 0.15, V2 uses threshold 0.50
