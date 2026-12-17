# Fraud Detection System - Quick Start Guide

**Status:** ✅ System Running  
**Last Updated:** 2026-12-17  
**Version:** 1.0.0 (Phase 9.6 Complete)

---

## 🚀 System is Currently Running!

Your Fraud Detection System is **live and operational**.

### Access Points

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend Dashboard** | http://localhost:3000 | Full-featured React UI |
| **Backend API** | http://localhost:8000 | FastAPI RESTful API |
| **API Docs (Swagger)** | http://localhost:8000/docs | Interactive API documentation |
| **API Docs (ReDoc)** | http://localhost:8000/redoc | Alternative API docs |

---

## 📊 Current Status

```
✅ Backend:  Running (healthy) on port 8000
✅ Frontend: Running on port 3000
✅ Models:   V1 (XGBoost) + V2 (LightGBM) loaded
✅ Database: SQLite at ./data/fraud_predictions.db
```

**System Metrics:**
- Total predictions made: 7
- Average response time: 166ms
- P95 latency: 554ms
- Fraud rate: 0% (all test transactions were genuine)

---

## 🎯 What You Can Do Right Now

### 1. Use the Frontend Dashboard

**Open:** http://localhost:3000

Navigate through these pages:
- **Overview** - System metrics and KPIs
- **Single Prediction** - Test individual transactions
- **Batch Prediction** - Upload CSV files for bulk analysis
- **Model Comparison** - Compare V1 vs V2 predictions side-by-side
- **Transaction History** - View all past predictions
- **Analytics** - Visualize fraud patterns with charts
- **Monitoring** - Track system health and drift

### 2. Test via Command Line

**Quick Health Check:**
```bash
curl http://localhost:8000/health
```

**Make a Prediction:**
```bash
curl -X POST http://localhost:8000/api/v1/predict \
  -H "Content-Type: application/json" \
  -d '{
    "Time": 100,
    "V1": 0, "V2": 0, "V3": 0, "V4": 0, "V5": 0,
    "V6": 0, "V7": 0, "V8": 0, "V9": 0, "V10": 0,
    "V11": 0, "V12": 0, "V13": 0, "V14": 0, "V15": 0,
    "V16": 0, "V17": 0, "V18": 0, "V19": 0, "V20": 0,
    "V21": 0, "V22": 0, "V23": 0, "V24": 0, "V25": 0,
    "V26": 0, "V27": 0, "V28": 0,
    "Amount": 100.0
  }'
```

**View Prediction History:**
```bash
curl http://localhost:8000/api/v1/history?page_size=10
```

**Get System Metrics:**
```bash
curl http://localhost:8000/api/v1/monitoring/summary
```

### 3. Explore Interactive API Docs

**Open:** http://localhost:8000/docs

- Click on any endpoint
- Click "Try it out"
- Fill in parameters
- Click "Execute"
- See real-time response

---

## 🤖 Understanding the Models

### Model V1 (XGBoost)
- **Algorithm:** Gradient Boosting Decision Trees
- **Threshold:** 0.15 (more sensitive)
- **PR-AUC:** 0.819
- **Best for:** Catching more fraud (high recall)
- **Recall@P95:** 0.811

### Model V2 (LightGBM)
- **Algorithm:** Light Gradient Boosting Machine
- **Threshold:** 0.50 (balanced)
- **PR-AUC:** 0.825
- **Best for:** Balanced precision/recall
- **Recall@P95:** 0.779

### Risk Tiers
- **LOW:** Fraud probability < 0.15
- **MEDIUM:** 0.15 ≤ probability < 0.50
- **HIGH:** 0.50 ≤ probability < 0.80
- **CRITICAL:** probability ≥ 0.80

---

## 📝 Example Workflows

### Workflow 1: Test a Single Transaction

1. Open http://localhost:3000
2. Click "Single Prediction" in sidebar
3. Enter transaction details (or use sample data)
4. Click "Get Prediction"
5. View fraud probability and risk assessment

### Workflow 2: Batch Processing

1. Create a CSV file with transaction data:
   ```csv
   Time,V1,V2,V3,...,V28,Amount
   100,0,0,0,...,0,50.00
   200,1,1,1,...,1,150.00
   ```
2. Navigate to "Batch Prediction"
3. Upload CSV file
4. View results for all transactions

### Workflow 3: Compare Models

1. Navigate to "Model Comparison"
2. Enter transaction details
3. Click "Compare Models"
4. See predictions from both V1 and V2
5. Analyze differences in probabilities

### Workflow 4: Monitor System

1. Navigate to "Monitoring"
2. View real-time system metrics
3. Check drift indicators (note: placeholder values)
4. Track prediction volume and fraud rate

---

## 🛠️ Management Commands

### View Logs
```bash
# Backend logs
docker logs -f fraud-detection-backend

# Frontend logs
docker logs -f fraud-detection-frontend

# Both logs together
docker-compose logs -f
```

### Stop the System
```bash
docker-compose down
```

### Restart the System
```bash
docker-compose restart
```

### Stop and Remove Everything
```bash
docker-compose down -v  # -v also removes volumes
```

### Rebuild After Code Changes
```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Check Container Status
```bash
docker ps --filter "name=fraud-detection"
```

### View Database
```bash
sqlite3 ./data/fraud_predictions.db "SELECT * FROM predictions LIMIT 10;"
```

---

## 📡 Available API Endpoints

### Core Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/ready` | Readiness check |
| GET | `/` | API info |

### Model Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/models` | List available models |
| POST | `/api/v1/predict` | Single prediction |
| POST | `/api/v1/predict/batch` | Batch predictions |
| POST | `/api/v1/predict/compare` | Compare V1 vs V2 |

### History & Monitoring

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/history` | Prediction history |
| GET | `/api/v1/monitoring/summary` | System metrics |
| GET | `/api/v1/monitoring/drift` | Drift monitoring |

---

## 🧪 Testing Examples

### Python Client Example

Create `test_client.py`:

```python
import requests

API_BASE = "http://localhost:8000"

# Check health
response = requests.get(f"{API_BASE}/health")
print("Health:", response.json())

# Make prediction
transaction = {
    "Time": 100,
    "Amount": 100.0,
    **{f"V{i}": 0.0 for i in range(1, 29)}
}

response = requests.post(
    f"{API_BASE}/api/v1/predict",
    json=transaction
)
result = response.json()
print(f"Classification: {result['classification']}")
print(f"Probability: {result['fraud_probability']:.6f}")
print(f"Risk: {result['risk_tier']}")
```

Run:
```bash
python3 test_client.py
```

### JavaScript/Node.js Example

```javascript
const axios = require('axios');

const API_BASE = 'http://localhost:8000';

async function predict() {
  const transaction = {
    Time: 100,
    Amount: 100.0,
    V1: 0, V2: 0, V3: 0, V4: 0, V5: 0, V6: 0, V7: 0,
    V8: 0, V9: 0, V10: 0, V11: 0, V12: 0, V13: 0,
    V14: 0, V15: 0, V16: 0, V17: 0, V18: 0, V19: 0,
    V20: 0, V21: 0, V22: 0, V23: 0, V24: 0, V25: 0,
    V26: 0, V27: 0, V28: 0
  };

  const response = await axios.post(
    `${API_BASE}/api/v1/predict`,
    transaction
  );

  console.log('Classification:', response.data.classification);
  console.log('Probability:', response.data.fraud_probability);
  console.log('Risk:', response.data.risk_tier);
}

predict();
```

---

## 🔐 Security Notes

**Current Mode:** Development (No Authentication)

For production deployment:

1. **Enable API Key Authentication:**
   ```bash
   # Create .env file
   echo "API_KEY=your-secure-secret-key" > .env
   docker-compose restart
   ```

2. **Configure CORS:**
   ```bash
   echo "CORS_ORIGINS=https://yourdomain.com" >> .env
   ```

3. **Enable Rate Limiting:**
   Set `RATE_LIMIT_ENABLED=true` in `.env`

See `DOCKER_SETUP_GUIDE.md` for detailed security setup.

---

## 📚 Documentation

### Project Documentation
- **README.md** - Project overview and introduction
- **DOCKER_SETUP_GUIDE.md** - Comprehensive Docker guide
- **FINAL_PROJECT_COMPLETION_REPORT.md** - Complete technical report
- **PHASE_9_6_DOCKER_RUNTIME_VERIFICATION.md** - Testing details
- **QUICK_START.md** - This guide

### API Documentation
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc
- **OpenAPI Schema:** http://localhost:8000/openapi.json

---

## ❓ Troubleshooting

### Containers Not Starting

**Problem:** Containers fail to start

**Solution:**
```bash
# Check logs
docker logs fraud-detection-backend
docker logs fraud-detection-frontend

# Restart
docker-compose restart

# Full rebuild
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Port Already in Use

**Problem:** `port is already allocated`

**Solution:**
```bash
# Find process using the port
lsof -i :8000  # or :3000

# Stop the process or change ports in docker-compose.yml
```

### Frontend Not Loading

**Problem:** Frontend shows blank page

**Solution:**
```bash
# Check frontend logs
docker logs fraud-detection-frontend

# Restart frontend
docker-compose restart frontend

# Check if backend is accessible
curl http://localhost:8000/health
```

### Predictions Failing

**Problem:** API returns errors

**Solution:**
```bash
# Verify all required fields (Time, V1-V28, Amount)
# Check API docs for exact schema: http://localhost:8000/docs

# Test with known-good data
curl -X POST http://localhost:8000/api/v1/predict \
  -H "Content-Type: application/json" \
  -d '{"Time":100,"V1":0,"V2":0,"V3":0,"V4":0,"V5":0,"V6":0,"V7":0,"V8":0,"V9":0,"V10":0,"V11":0,"V12":0,"V13":0,"V14":0,"V15":0,"V16":0,"V17":0,"V18":0,"V19":0,"V20":0,"V21":0,"V22":0,"V23":0,"V24":0,"V25":0,"V26":0,"V27":0,"V28":0,"Amount":100}'
```

---

## 🎯 Next Steps

### Immediate Actions
1. ✅ Open http://localhost:3000 and explore the dashboard
2. ✅ Test predictions with sample data
3. ✅ Review API documentation at http://localhost:8000/docs
4. ✅ Check prediction history to see stored results

### Short-Term Goals
- Create test datasets for comprehensive evaluation
- Experiment with different transaction patterns
- Compare V1 vs V2 model performance
- Review monitoring dashboards

### Long-Term Considerations
- Enable security features for production
- Set up real drift monitoring (requires feature storage)
- Implement comprehensive logging
- Plan cloud deployment (Phase 10)
- Complete pre-production validation gates

---

## ✅ System Status Summary

```
╔════════════════════════════════════════════════════════════════╗
║                 FRAUD DETECTION SYSTEM READY                   ║
╠════════════════════════════════════════════════════════════════╣
║  Frontend:   ✅ http://localhost:3000                          ║
║  Backend:    ✅ http://localhost:8000                          ║
║  API Docs:   ✅ http://localhost:8000/docs                     ║
║  Models:     ✅ V1 (XGBoost) + V2 (LightGBM)                   ║
║  Database:   ✅ SQLite (persistent)                            ║
║  Tests:      ✅ 103/103 passing                                ║
║  Status:     ✅ Fully operational                              ║
╚════════════════════════════════════════════════════════════════╝
```

**🎉 Everything is working perfectly!**

Start using the system at: **http://localhost:3000**

---

**Questions or Issues?**
- Check the documentation in this repository
- Review logs: `docker logs fraud-detection-backend -f`
- See troubleshooting section above
- Review API docs for endpoint details

**Last Verified:** 2026-12-17 04:40 UTC
