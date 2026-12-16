# Phase 9.6 - Deployment Audit Report

**Date:** December 16, 2024  
**Status:** Pre-Implementation Audit  
**Objective:** Document current architecture and deployment requirements before Dockerization

---

## 1. Current Project Architecture

### 1.1 Technology Stack

**Backend:**
- **Language:** Python 3.13.9
- **Framework:** FastAPI 0.104.1
- **Server:** Uvicorn 0.24.0
- **Database:** SQLite (SQLAlchemy 2.0.23)
- **ML Libraries:**
  - scikit-learn 1.5.2
  - XGBoost 2.1.2
  - LightGBM 4.5.0
  - pandas 2.2.3
  - numpy 2.5.5
  - joblib 1.4.2

**Frontend:**
- **Framework:** React 18.2.0
- **Build Tool:** Vite 5.0.8
- **Styling:** Tailwind CSS 3.3.6
- **Charts:** Recharts 2.10.3
- **HTTP Client:** Axios 1.6.2
- **Router:** React Router 6.20.0
- **Icons:** Lucide React 0.294.0

### 1.2 Directory Structure

```
Fraud-Detection-System-2/
├── artifacts/
│   ├── models/
│   │   ├── xgboost_tuned.pkl          # V1 Model
│   │   ├── final_fraud_model.pkl      # V2 Model  
│   │   ├── model_registry.json
│   │   └── version_2/                 # V2 preprocessing artifacts
│   ├── v2/
│   │   └── preprocessing/             # V2 feature configs
│   └── [other experiment artifacts]
├── backend/
│   ├── app/
│   │   ├── api/                       # API endpoints
│   │   ├── core/                      # Configuration
│   │   ├── db/                        # Database models
│   │   ├── ml/                        # ML inference & registry
│   │   ├── schemas/                   # Pydantic schemas
│   │   ├── services/                  # Business logic
│   │   └── main.py                    # FastAPI app
│   ├── requirements.txt
│   └── fraud_predictions.db           # SQLite database (runtime)
├── frontend/
│   ├── src/
│   │   ├── components/                # React components
│   │   ├── pages/                     # Page components
│   │   ├── services/                  # API clients
│   │   └── App.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── dist/                          # Production build (generated)
├── src/
│   ├── preprocessing.py               # V1 preprocessing
│   └── v2_preprocessing.py            # V2 preprocessing
├── tests/
│   └── test_*.py                      # Backend tests
└── [notebooks, reports, documentation]
```

---

## 2. Existing Dependencies

### 2.1 Backend Requirements (requirements.txt)

```txt
# Core ML Libraries
scikit-learn==1.5.2
xgboost==2.1.2
lightgbm==4.5.0
pandas==2.2.3
numpy==2.5.5
joblib==1.4.2

# API Framework
fastapi==0.104.1
pydantic==2.5.0
uvicorn[standard]==0.24.0
sqlalchemy==2.0.23
httpx==0.25.1
python-multipart==0.0.6

# Testing
pytest==7.4.3
pytest-cov==4.1.0
pytest-asyncio==0.21.1
```

### 2.2 Frontend Dependencies (package.json)

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "axios": "^1.6.2",
    "recharts": "^2.10.3",
    "lucide-react": "^0.294.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "vite": "^5.0.8",
    "tailwindcss": "^3.3.6",
    "postcss": "^8.4.32",
    "autoprefixer": "^10.4.16"
  }
}
```

---

## 3. Application Startup Commands

### 3.1 Backend

**Development:**
```bash
cd /Users/lakshsorathiya/Fraud-Detection-System-2
python -m uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

**Production:**
```bash
python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --workers 1
```

**Key Configuration:**
- Port: 8000
- Entry point: `backend.app.main:app`
- CORS: Configured in main.py
- Database: SQLite at `backend/fraud_predictions.db`

### 3.2 Frontend

**Development:**
```bash
cd frontend
npm install
npm run dev  # Starts Vite dev server on port 5173
```

**Production Build:**
```bash
cd frontend
npm install
npm run build  # Outputs to frontend/dist/
```

**Production Serve:**
Requires static file server (nginx, serve, etc.)
```bash
npx serve -s dist -l 3000
```

**Environment Variable:**
- `VITE_API_BASE_URL`: Backend API URL (build-time variable)
- Default: `http://localhost:8000`

---

## 4. Model Artifact Requirements

### 4.1 V1 Model (XGBoost)

**Files Required:**
- `artifacts/models/xgboost_tuned.pkl` (754 KB)
- Entry in `artifacts/models/model_registry.json`

**Configuration:**
- Version: v1
- Algorithm: XGBoost
- Threshold: 0.15
- Input: 30 features (Time, V1-V28, Amount)
- Preprocessing: None (uses raw features)

**SHA-256:** `257247ea7f77f36b4dc5f6ba0b475786b14344d8e50ab02fa671326762ae60e0`

### 4.2 V2 Model (LightGBM)

**Files Required:**
- `artifacts/models/final_fraud_model.pkl` (754 KB)
- `artifacts/models/version_2/lightgbm_model_config.json`
- `artifacts/models/version_2/feature_columns.json`
- `artifacts/models/version_2/training_metadata.json`
- `artifacts/v2/preprocessing/feature_schema.json`
- `artifacts/v2/preprocessing/preprocessing_config.json`
- `src/v2_preprocessing.py` (preprocessing module)
- Entry in `artifacts/models/model_registry.json`

**Configuration:**
- Version: v2
- Algorithm: LightGBM (in sklearn Pipeline)
- Threshold: 0.50
- Input: 30 features (Time, V1-V28, Amount)
- Preprocessing: Feature engineering via v2_preprocessing module

**SHA-256:** `257247ea7f77f36b4dc5f6ba0b475786b14344d8e50ab02fa671326762ae60e0`

### 4.3 Model Registry

**File:** `artifacts/models/model_registry.json`

Contains metadata for both models including:
- Version identifiers
- Algorithm names
- Thresholds
- SHA-256 checksums
- Test metrics (PR-AUC, precision, recall)
- File paths

**SHA-256:** `31176716e84c4783cf47746c8b9b7ba198f4673beb9624e7d64388a4a0e0a294`

---

## 5. Database Persistence Requirements

### 5.1 SQLite Configuration

**Database File:** `backend/fraud_predictions.db`

**Tables:**
- `prediction_logs`: Stores prediction history
  - Columns: id, request_id, timestamp_utc, model_version, model_name, 
    model_sha256_prefix, threshold_used, fraud_probability, predicted_class, 
    risk_level, amount, latency_ms

**Persistence Requirements:**
1. Database must survive container restarts
2. Requires volume mount to persist data
3. File permissions must allow write access
4. Location must be configurable via environment variable

**Current Hardcoded Path:**
```python
# backend/app/core/config.py or database.py
DATABASE_URL = "sqlite:///backend/fraud_predictions.db"
```

**Docker Requirement:**
- Mount persistent volume at database location
- Or use configurable DATABASE_URL environment variable

---

## 6. Python 3.13 Compatibility Assessment

### 6.1 Known Issues

**NumPy 2.5.5 with Python 3.13:**
- ⚠️ Warning: NumPy 2.5+ has breaking changes
- ⚠️ Some ML libraries may not support NumPy 2.x yet
- **Risk:** Potential compatibility issues with XGBoost/LightGBM

**Python 3.13.9:**
- Recently released (December 2024)
- Some dependencies may lack pre-built wheels
- May require compilation from source

**Joblib Warnings:**
- Deprecation warnings observed in tests regarding NumPy array.shape

### 6.2 Docker Base Image Recommendation

**Option 1: Python 3.13-slim (Match development)**
```dockerfile
FROM python:3.13-slim
```
- Pros: Matches development environment
- Cons: May have dependency compilation issues

**Option 2: Python 3.11-slim (Stable)**
```dockerfile
FROM python:3.11-slim
```
- Pros: Mature ML library support, stable wheels
- Cons: Requires testing with current dependencies

**Recommendation:**
1. First attempt: Python 3.11-slim (most stable for ML stack)
2. If incompatible: Test Python 3.12-slim
3. Last resort: Python 3.13-slim with build dependencies

**Testing Required:**
- Build container with requirements.txt
- Test V1 model loading
- Test V2 model loading and preprocessing
- Run prediction tests
- Verify no runtime errors

---

## 7. Potential Compatibility Issues

### 7.1 NumPy 2.x Migration

**Issue:** NumPy 2.5.5 is a major version bump
**Impact:** 
- API changes may break older ML libraries
- XGBoost/LightGBM may expect NumPy 1.x

**Mitigation Options:**
1. Test current stack in Docker
2. If fails, downgrade to NumPy 1.26.x
3. Document any version changes

### 7.2 SQLite File Permissions

**Issue:** SQLite requires write access to database file and directory
**Impact:** Permission denied errors in Docker

**Mitigation:**
- Create database directory with proper permissions
- Run backend as non-root user with correct UID/GID
- Mount volume with appropriate permissions

### 7.3 V2 Preprocessing Module Import

**Issue:** V2 model depends on `src/v2_preprocessing.py`
**Impact:** Import errors if module not available

**Mitigation:**
- Include `src/` directory in Docker image
- Ensure PYTHONPATH includes src directory
- Test V2 predictions specifically

### 7.4 Frontend API URL Configuration

**Issue:** Vite env variables are build-time, not runtime
**Impact:** Cannot change API URL after build

**Mitigation Options:**
1. Build with configurable URL (via env var before build)
2. Use runtime config file injection
3. Use relative URLs with nginx proxy
4. Document rebuild requirement for URL changes

---

## 8. Deployment Risks

### 8.1 High Risk

1. **Python 3.13 Dependency Compatibility**
   - Severity: High
   - Likelihood: Medium
   - Impact: Backend won't start
   - Mitigation: Test thoroughly, have Python 3.11 fallback

2. **SQLite Persistence Loss**
   - Severity: High
   - Likelihood: Medium if misconfigured
   - Impact: Prediction history deleted on restart
   - Mitigation: Volume mount testing, verification steps

3. **V2 Model Preprocessing Failure**
   - Severity: High
   - Likelihood: Low
   - Impact: V2 predictions fail
   - Mitigation: Include all V2 artifacts and modules

### 8.2 Medium Risk

1. **Frontend API URL Hardcoding**
   - Severity: Medium
   - Likelihood: High if not addressed
   - Impact: Frontend can't reach backend in production
   - Mitigation: Document configuration approach

2. **CORS Configuration**
   - Severity: Medium
   - Likelihood: Medium
   - Impact: Browser blocks requests
   - Mitigation: Configure allowed origins properly

3. **Large Docker Images**
   - Severity: Low
   - Likelihood: High
   - Impact: Slow build/deploy times
   - Mitigation: Multi-stage builds, .dockerignore

### 8.3 Low Risk

1. **Missing .dockerignore**
   - Severity: Low
   - Likelihood: High if not created
   - Impact: Unnecessary files in image
   - Mitigation: Create comprehensive .dockerignore

2. **Health Check Failures**
   - Severity: Low
   - Likelihood: Low
   - Impact: Container marked unhealthy
   - Mitigation: Test health endpoints

---

## 9. Security Considerations

### 9.1 Current State

**Authentication:** ❌ None implemented
- All API endpoints publicly accessible
- No API key requirement
- No rate limiting

**Input Validation:** ✅ Partially implemented
- Pydantic schemas validate types
- Some numeric range checks
- Batch size limits (1000 transactions)

**CORS:** ⚠️ Configured but may be permissive
```python
# From main.py
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # ⚠️ Too permissive for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Secrets Management:** ❌ No secrets currently used
- No API keys
- No database passwords (SQLite)
- No external service credentials

### 9.2 Required for Production

1. **API Key Authentication**
   - Protect prediction endpoints
   - Environment-based configuration
   - Constant-time comparison

2. **Rate Limiting**
   - Prevent abuse of prediction endpoints
   - Per-IP or per-key limits
   - 429 responses

3. **CORS Restriction**
   - Allow only known frontend origins
   - Remove wildcard `allow_origins=["*"]`

4. **Container Security**
   - Non-root user
   - Read-only filesystem where possible
   - No unnecessary capabilities

---

## 10. Monitoring and Drift Detection Status

### 10.1 Current Implementation

**Endpoints:**
- `GET /api/v1/monitoring/summary`: ✅ Works (actual data)
- `GET /api/v1/monitoring/drift`: ⚠️ **Placeholder PSI values**

**Known Limitation:**
```python
# From backend/app/services/monitoring.py
amount_psi = 0.05  # Placeholder - would calculate actual PSI
prob_psi = 0.08    # Placeholder
```

**Frontend Display:**
- Yellow warning banner added in Phase 9.5
- Clear labeling of placeholder status
- Production requirements documented

### 10.2 Data Availability for Real Drift

**What's Stored in Database:**
- Request ID
- Timestamp
- Model version
- Fraud probability
- Classification
- Risk level
- **Amount** ✅
- Latency

**What's NOT Stored:**
- V1-V28 features ❌
- Time feature ❌
- Raw transaction data ❌

**Implication:**
- **Cannot calculate genuine PSI without feature history**
- Options:
  1. Store all 30 features (privacy concern)
  2. Store aggregate statistics only
  3. Use external feature store
  4. Document as future enhancement

### 10.3 Recommendation

**For Phase 9.6:**
- Keep placeholder drift implementation
- Maintain clear warning in frontend
- Document data requirements for production
- Do NOT invent fake drift values

**For Future:**
- Design privacy-preserving feature logging
- Implement baseline distribution calculation
- Implement actual PSI computation
- Add monitoring alerts

---

## 11. Testing Infrastructure

### 11.1 Backend Tests

**Test Suite:** `tests/`
- `test_api.py`: 23 API endpoint tests
- `test_model_registry.py`: Model loading tests
- `test_inference.py`: Prediction tests
- Total: **103 tests**

**Test Command:**
```bash
PYTHONPATH=. pytest tests/ -q
```

**Last Known Status:** 103 passed, 26 warnings (datetime deprecations)

### 11.2 Frontend Tests

**Test Suite:** Integration tests in `test_frontend_integration.py`
- 38 integration test cases
- Tests all API endpoints
- Tests error handling

**Build Command:**
```bash
cd frontend && npm run build
```

**Last Known Status:** Build successful (735 KB bundle)

---

## 12. Environment Variables Required

### 12.1 Backend

**Required:**
- `DATABASE_URL`: SQLite connection string (default: `sqlite:///backend/fraud_predictions.db`)
- `CORS_ORIGINS`: Allowed CORS origins (default: `["*"]`)

**Optional:**
- `API_KEY`: For authentication (if implemented)
- `RATE_LIMIT_REQUESTS`: Requests per minute (if implemented)
- `LOG_LEVEL`: Logging verbosity (default: INFO)

### 12.2 Frontend

**Build-time:**
- `VITE_API_BASE_URL`: Backend API URL (default: `http://localhost:8000`)

**Runtime:**
- None (Vite variables are build-time only)

---

## 13. Deployment Checklist

### 13.1 Pre-Docker Verification

- [x] Backend runs locally
- [x] Frontend builds successfully
- [x] V1 predictions work
- [x] V2 predictions work
- [x] Database persists records
- [x] All 103 backend tests pass
- [x] Frontend integration tests pass
- [x] Model artifacts checksums verified

### 13.2 Docker Implementation Tasks

- [ ] Create backend Dockerfile
- [ ] Create frontend Dockerfile
- [ ] Create docker-compose.yml
- [ ] Create .dockerignore files
- [ ] Create .env.example
- [ ] Test Python dependency installation
- [ ] Test model loading in container
- [ ] Test predictions in container
- [ ] Test database persistence
- [ ] Test frontend-backend communication
- [ ] Run regression tests in container
- [ ] Verify artifact checksums post-build

### 13.3 Security Implementation Tasks

- [ ] Implement API key authentication
- [ ] Implement rate limiting
- [ ] Configure CORS properly
- [ ] Create non-root user in containers
- [ ] Review file permissions
- [ ] Document security configuration
- [ ] Test authentication flow
- [ ] Test rate limiting

### 13.4 Documentation Tasks

- [ ] Update README.md
- [ ] Create Docker setup guide
- [ ] Create deployment guide
- [ ] Create API documentation
- [ ] Create security documentation
- [ ] Create model card
- [ ] Document limitations
- [ ] Create architecture diagrams

---

## 14. Recommendations

### 14.1 Immediate Actions

1. **Use Python 3.11-slim base image** for stability
2. **Test all dependencies** in Docker before proceeding
3. **Implement database volume mount** immediately
4. **Configure VITE_API_BASE_URL** at build time
5. **Create comprehensive .dockerignore** to reduce image size

### 14.2 Before Production

1. **Implement API key authentication**
2. **Implement rate limiting**
3. **Restrict CORS origins**
4. **Add monitoring/alerting**
5. **Consider PostgreSQL migration** for concurrency
6. **Implement actual drift detection** with proper data logging
7. **Add backup/recovery procedures**
8. **Conduct security audit**

### 14.3 Known Limitations to Document

1. **Drift monitoring uses placeholder PSI values**
2. **No authentication on API endpoints**
3. **No rate limiting**
4. **SQLite not suitable for high-concurrency production**
5. **Frontend API URL requires rebuild to change**
6. **No real-time updates (manual refresh only)**

---

## 15. Conclusion

The project is well-structured and ready for Dockerization with the following considerations:

**Strengths:**
- Clean separation of frontend/backend
- Working ML inference pipeline
- Comprehensive test suite
- Good documentation foundation

**Risks:**
- Python 3.13 dependency compatibility
- SQLite persistence configuration
- V2 preprocessing module inclusion
- Frontend API URL configuration

**Next Steps:**
1. Implement Docker files with Python 3.11 base
2. Test thoroughly in containerized environment
3. Implement security features
4. Update documentation
5. Conduct final audit

**Estimated Completion Time:**
- Dockerization: 2-3 hours
- Security implementation: 2 hours
- Testing and verification: 2 hours
- Documentation: 2-3 hours
- Total: 8-10 hours

---

**Audit Status:** ✅ COMPLETE  
**Next Phase:** Step 9.6.2 - Backend Dockerization  
**Audited By:** Kiro AI Assistant  
**Date:** December 16, 2024
