# Intelligent Financial Fraud Detection System

A production-ready machine learning system for credit card fraud detection, featuring dual ML models (XGBoost and LightGBM), RESTful API, interactive web dashboard, and Docker deployment.

[![Python](https://img.shields.io/badge/Python-3.11-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-green.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.2-blue.svg)](https://reactjs.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue.svg)](https://www.docker.com/)
[![Tests](https://img.shields.io/badge/Tests-103%20Passing-brightgreen.svg)](#testing)

---

## 🎯 Overview

This project implements an end-to-end fraud detection system with:

- **Dual ML Models:** XGBoost (V1) for balanced performance, LightGBM (V2) for high precision
- **FastAPI Backend:** 9 RESTful endpoints for predictions, history, and monitoring
- **React Frontend:** Interactive dashboard with analytics, predictions, and model comparison
- **Docker Deployment:** Fully containerized with Docker Compose
- **Production Ready:** Health checks, logging, database persistence, and documentation

**⚠️ Important:** This is a prototype system for demonstration and educational purposes. Not cleared for production banking deployment without additional validation, security hardening, and regulatory approval.

---

## 📊 Dataset

**Source:** [Kaggle Credit Card Fraud Detection Dataset](https://www.kaggle.com/mlg-ulb/creditcardfraud)

**Characteristics:**
- 284,807 transactions (492 fraudulent, 0.17%)
- 30 features: Time, V1-V28 (PCA-transformed), Amount
- Highly imbalanced dataset requiring specialized techniques

**Data Split:**
- Training: 60% (170,884 transactions)
- Validation: 20% (56,961 transactions)
- Test: 20% (56,962 transactions)

---

## 🤖 Models

### Version 1: XGBoost (Primary Model)

**Purpose:** Balanced fraud detection with high recall  
**Algorithm:** Tuned XGBoost Classifier  
**Threshold:** 0.15 (optimized for fraud capture)  

**Performance (Test Set):**
- PR-AUC: 0.8186
- Precision: 82.80%
- Recall: 81.05%
- F1-Score: 0.8191

**Use Case:** Primary fraud-capture model, balanced precision/recall

### Version 2: LightGBM (High-Precision Alternative)

**Purpose:** Minimize false positives for high-stakes decisions  
**Algorithm:** LightGBM in sklearn Pipeline with feature engineering  
**Threshold:** 0.50 (optimized for precision)  

**Performance (Test Set):**
- PR-AUC: 0.8252
- Precision: 93.67%
- Recall: 77.89%
- F1-Score: 0.8506

**Use Case:** High-precision alternative when false positives are costly

**Note:** These are historical test results, not guaranteed production performance.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│   React Frontend (Port 3000)            │
│   ├── Dashboard Overview                │
│   ├── Fraud Analytics (6 charts)        │
│   ├── Single/Batch Predictions          │
│   ├── Model Comparison                  │
│   ├── Transaction History                │
│   └── Monitoring Dashboard              │
└──────────────┬──────────────────────────┘
               │ HTTP/REST API
               ↓
┌─────────────────────────────────────────┐
│   FastAPI Backend (Port 8000)           │
│   ├── Prediction Endpoints              │
│   ├── Model Registry                    │
│   ├── History & Monitoring              │
│   └── Health Checks                     │
└──────────────┬──────────────────────────┘
               ↓
┌──────────────────────┬──────────────────┐
│   V1: XGBoost        │   V2: LightGBM   │
│   Threshold: 0.15    │   Threshold: 0.50│
└──────────────────────┴──────────────────┘
               ↓
        ┌──────────────┐
        │   SQLite     │
        │   Database   │
        └──────────────┘
```

---

## 🚀 Quick Start (Docker)

### Prerequisites

- Docker Desktop installed and running
- 4 GB RAM minimum
- Ports 8000 and 3000 available

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/Fraud-Detection-System-2.git
cd Fraud-Detection-System-2
```

### 2. Start Services

```bash
docker-compose up --build
```

This will:
- Build backend and frontend containers
- Start all services
- Create persistent database volume

### 3. Access Application

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs

### 4. Stop Services

```bash
docker-compose down
```

For detailed Docker instructions, see [DOCKER_SETUP_GUIDE.md](DOCKER_SETUP_GUIDE.md).

---

## 💻 Local Development

### Backend Setup

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt

# Run backend
python -m uvicorn backend.app.main:app --reload --port 8000
```

**Backend URL:** http://localhost:8000  
**API Docs:** http://localhost:8000/docs

### Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

**Frontend URL:** http://localhost:5173

### Environment Variables

Create `.env` file (copy from `.env.example`):

```bash
# Backend
DATABASE_URL=sqlite:///backend/fraud_predictions.db
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
LOG_LEVEL=INFO

# Frontend (build-time)
VITE_API_BASE_URL=http://localhost:8000
```

---

## 📡 API Endpoints

### Health & Readiness
- `GET /health` - API server status
- `GET /ready` - Model and database readiness

### Models
- `GET /api/v1/models` - List registered models

### Predictions
- `POST /api/v1/predict` - Single transaction prediction
- `POST /api/v1/predict/batch` - Batch prediction (up to 1000)
- `POST /api/v1/predict/compare` - V1 vs V2 comparison

### History
- `GET /api/v1/history` - Transaction history with filters

### Monitoring
- `GET /api/v1/monitoring/summary` - System statistics
- `GET /api/v1/monitoring/drift` - Feature drift metrics

**Full API Documentation:** http://localhost:8000/docs

### Example: Single Prediction

```bash
curl -X POST http://localhost:8000/api/v1/predict?model_version=v1 \
  -H "Content-Type: application/json" \
  -d '{
    "Time": 0,
    "Amount": 149.62,
    "V1": -1.3598071336738,
    "V2": -0.0727811733098497,
    "V3": 2.53634673796914,
    "V4": 1.37815522427443,
    "V5": -0.338320769942518,
    "V6": 0.462387777762292,
    "V7": 0.239598554061257,
    "V8": 0.0986979012610507,
    "V9": 0.363786969611213,
    "V10": 0.0907941719789316,
    "V11": -0.551599533260813,
    "V12": -0.617800855762348,
    "V13": -0.991389847235408,
    "V14": -0.311169353699879,
    "V15": 1.46817697209427,
    "V16": -0.470400525259478,
    "V17": 0.207971241929242,
    "V18": 0.0257905801985591,
    "V19": 0.403992960255733,
    "V20": 0.251412098239705,
    "V21": -0.018306777944153,
    "V22": 0.277837575558899,
    "V23": -0.110473910188767,
    "V24": 0.0669280749146731,
    "V25": 0.128539358273528,
    "V26": -0.189114843888824,
    "V27": 0.133558376740387,
    "V28": -0.0210530534538215
  }'
```

**Response:**
```json
{
  "request_id": "abc123...",
  "model_version": "v1",
  "fraud_probability": 0.000068,
  "classification": "genuine",
  "threshold_used": 0.15,
  "risk_tier": "low",
  "latency_ms": 12.5,
  "amount": 149.62
}
```

---

## 🧪 Testing

### Backend Tests

```bash
# Run all tests
PYTHONPATH=. pytest tests/ -v

# Run with coverage
PYTHONPATH=. pytest tests/ --cov=backend --cov-report=html

# Quick test
PYTHONPATH=. pytest tests/ -q
```

**Current Status:** 103/103 tests passing ✅

### Frontend Tests

```bash
cd frontend

# Production build
npm run build

# Integration tests
python ../test_frontend_integration.py
```

**Current Status:** Build successful, 34/38 integration tests passing ✅

---

## 📁 Project Structure

```
Fraud-Detection-System-2/
├── artifacts/
│   ├── models/                    # Model files and registry
│   │   ├── xgboost_tuned.pkl     # V1 model
│   │   ├── final_fraud_model.pkl # V2 model
│   │   ├── model_registry.json   # Model metadata
│   │   └── version_2/            # V2 artifacts
│   └── v2/preprocessing/          # V2 preprocessing config
├── backend/
│   ├── app/
│   │   ├── api/                  # API endpoints
│   │   ├── core/                 # Configuration
│   │   ├── db/                   # Database models
│   │   ├── ml/                   # ML inference
│   │   ├── schemas/              # Pydantic schemas
│   │   ├── services/             # Business logic
│   │   └── main.py               # FastAPI app
│   ├── Dockerfile                # Backend container
│   └── requirements.txt          # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/           # React components
│   │   ├── pages/                # Page components
│   │   ├── services/             # API clients
│   │   └── App.jsx
│   ├── Dockerfile                # Frontend container
│   ├── nginx.conf                # Nginx configuration
│   └── package.json              # NPM dependencies
├── src/
│   ├── preprocessing.py          # V1 preprocessing
│   └── v2_preprocessing.py       # V2 preprocessing
├── tests/                        # Backend tests
├── docker-compose.yml            # Docker orchestration
├── .env.example                  # Environment template
└── README.md                     # This file
```

---

## 🔒 Security

### Current Status

✅ **Implemented:**
- Input validation (Pydantic schemas)
- Numeric range checks
- Batch size limits
- Non-root Docker users
- CORS configuration

⚠️ **Configured but Not Enforced:**
- API key authentication
- Rate limiting

❌ **Not Implemented:**
- HTTPS/TLS (requires reverse proxy)
- Advanced threat detection
- Audit logging

### Security Configuration

See `.env.example` for security settings:

```bash
# Optional API Key
API_KEY=your-secure-key-here

# CORS (comma-separated origins)
CORS_ORIGINS=https://yourdomain.com

# Rate Limiting
RATE_LIMIT_ENABLED=true
RATE_LIMIT_REQUESTS=100
RATE_LIMIT_WINDOW=60
```

**For Production:** Implement API key authentication, enable rate limiting, deploy behind HTTPS reverse proxy.

---

## 📈 Monitoring

### System Metrics

**Available via API:**
- Total predictions count
- Fraud rate
- Average latency
- Risk tier distribution
- Model usage statistics

**Dashboard:** Real-time metrics in frontend Monitoring page

### Drift Detection

**Current Status:** ⚠️ Placeholder PSI values

**Limitation:** PSI values (0.05, 0.08) are fixed placeholders for demonstration. Genuine drift detection requires:
- Baseline feature distributions from training data
- Historical feature logging
- Actual PSI calculation

**Recommendation:** Implement genuine drift detection before production use.

---

## 🚦 Known Limitations

1. **Drift Monitoring:** PSI values are placeholders (documented in frontend)
2. **Database:** SQLite not suitable for high-concurrency production
3. **Authentication:** No API key enforcement by default
4. **Rate Limiting:** Not enforced by default
5. **Bundle Size:** Frontend 735 KB (optimization opportunity)

For detailed limitations and recommendations, see [FINAL_PROJECT_COMPLETION_REPORT.md](FINAL_PROJECT_COMPLETION_REPORT.md).

---

## 📚 Documentation

### Project Reports
- [Final Completion Report](FINAL_PROJECT_COMPLETION_REPORT.md) - Complete project summary
- [Docker Setup Guide](DOCKER_SETUP_GUIDE.md) - Docker deployment instructions
- [Deployment Audit](PHASE_9_6_DEPLOYMENT_AUDIT.md) - Pre-deployment analysis

### Phase Reports
- Phase 9.4: [Backend API Report](PHASE_9_STEP_9_4_FINAL_VERIFICATION.md)
- Phase 9.5: [Frontend Report](PHASE_9_STEP_9_5_FINAL_REPORT.md)
- Phase 8.5: [Model Selection Report](reports/phase_8_5/FINAL_MODEL_SELECTION_REPORT.md)

### Additional Documentation
- `/reports/` - Detailed analysis and evaluation reports
- `/docs/` - API documentation and guides
- `backend/app/main.py` - FastAPI with built-in docs (`/docs`)

---

## 🛠️ Technology Stack

### Backend
- **Language:** Python 3.11
- **Framework:** FastAPI 0.104
- **ML Libraries:** scikit-learn, XGBoost, LightGBM
- **Database:** SQLAlchemy + SQLite
- **Server:** Uvicorn

### Frontend
- **Framework:** React 18.2
- **Build Tool:** Vite 5.0
- **Styling:** Tailwind CSS 3.3
- **Charts:** Recharts 2.10
- **HTTP Client:** Axios 1.6

### DevOps
- **Containerization:** Docker + Docker Compose
- **Testing:** pytest (backend), integration tests (frontend)
- **CI/CD:** Ready for GitHub Actions, GitLab CI, etc.

---

## 🤝 Contributing

This is an educational/demonstration project. For production use:

1. Implement API key authentication
2. Enable rate limiting
3. Deploy behind HTTPS reverse proxy
4. Migrate to PostgreSQL for production scale
5. Implement genuine drift detection
6. Conduct security audit
7. Add compliance review

---

## 📄 License

This project is for educational and demonstration purposes. See LICENSE file for details.

**Dataset License:** [Database Contents License (DbCL) v1.0](https://opendatacommons.org/licenses/dbcl/1-0/)

---

## ⚠️ Disclaimer

**This system is a prototype for demonstration and educational purposes.**

- Not cleared for production banking deployment
- Requires additional validation, security, and compliance work
- Performance metrics are from test data, not production environment
- Not a substitute for comprehensive fraud prevention systems

Before deploying to production:
- Complete security audit
- Implement authentication and authorization
- Conduct regulatory compliance review
- Perform load and stress testing
- Set up monitoring and alerting
- Establish incident response procedures

---

## 📞 Support

For questions or issues:
1. Check documentation in `/docs/` and project reports
2. Review troubleshooting section in [DOCKER_SETUP_GUIDE.md](DOCKER_SETUP_GUIDE.md)
3. Check container logs: `docker-compose logs`
4. Inspect health checks: `docker-compose ps`

---

## 🎓 Learning Resources

**Topics Covered:**
- Machine Learning: Classification, imbalanced datasets, model evaluation
- MLOps: Model registry, versioning, deployment
- Backend Development: FastAPI, RESTful APIs, database integration
- Frontend Development: React, state management, data visualization
- DevOps: Docker, containerization, service orchestration
- Data Science: EDA, feature engineering, SHAP explainability

**Use Cases:**
- Learning ML deployment patterns
- Understanding fraud detection systems
- Practicing full-stack ML engineering
- Demonstrating MLOps capabilities

---

## 🌟 Acknowledgments

- Dataset: [Kaggle Credit Card Fraud Detection](https://www.kaggle.com/mlg-ulb/creditcardfraud)
- ML Libraries: scikit-learn, XGBoost, LightGBM
- Web Frameworks: FastAPI, React
- Community: Open-source contributors

---

## 📊 Project Status

**Current Version:** 9.6.0  
**Status:** ✅ All Phases Complete  
**Last Updated:** December 16, 2024  

**Test Status:**
- Backend: 103/103 passing ✅
- Frontend: Build successful ✅
- Docker: Configuration complete ✅

**Deployment:**
- Local Docker: Ready ✅
- Production: Requires security hardening ⚠️

---

**Built with ❤️ for learning and demonstration purposes**

[View Full Documentation](FINAL_PROJECT_COMPLETION_REPORT.md) | [Docker Guide](DOCKER_SETUP_GUIDE.md) | [API Docs](http://localhost:8000/docs)
