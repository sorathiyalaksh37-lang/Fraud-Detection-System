# Frontend UX Audit - Fraud Detection System
## Comprehensive Analysis Before Redesign

**Date:** 2026-12-17  
**Auditor:** System Analysis  
**Purpose:** Identify usability problems, schema mismatches, and UX issues before major redesign

---

## Executive Summary

**Critical Findings:**
1. ✅ **Single Prediction:** Correctly uses 30-feature schema (Time, V1-V28, Amount)
2. ❌ **Model Comparison:** Uses WRONG schema - shows fields not in model (oldbalanceOrg, newbalanceDest, type, step, isFlaggedFraud)
3. ✅ **Batch Prediction:** Correctly validates 30 required columns
4. ⚠️ **User Understanding:** Technical PCA features (V1-V28) confusing for ordinary users
5. ⚠️ **Sample Data:** Hardcoded sample transaction, not from verified test dataset
6. ❌ **Model Comparison Input:** Completely incorrect - would fail backend validation

---

## 1. Backend Schema Analysis

### 1.1 Actual Model Input Requirements

**File:** `backend/app/schemas/prediction.py`

**TransactionInput Schema (30 features):**
```python
class TransactionInput(BaseModel):
    Time: float  # >= 0, seconds elapsed
    V1: float    # PCA component 1
    V2: float    # PCA component 2
    ...
    V28: float   # PCA component 28
    Amount: float  # >= 0, transaction amount EUR
```

**Validation Rules:**
- All 30 fields required
- `Time` >= 0
- `Amount` >= 0
- V1-V28 must be finite (no NaN, no Infinity)
- Extra fields forbidden (`extra='forbid'`)
- Whitespace stripped

**Supported Endpoints:**
- `POST /api/v1/predict` - single prediction (TransactionInput + model_version)
- `POST /api/v1/predict/batch` - batch predictions (List[TransactionInput] + model_version)
- `POST /api/v1/predict/compare` - model comparison (TransactionInput only, calls both models)

---

## 2. Frontend Page Analysis

### 2.1 Single Prediction (`SinglePrediction.jsx`)

**Status:** ✅ **CORRECT SCHEMA**

**What it does:**
- Displays all 30 input fields (Time, V1-V28, Amount)
- Validates numeric values
- Validates Time >= 0
- Validates Amount >= 0
- Rejects NaN and Infinity
- Provides hardcoded sample transaction
- Calls `predictSingle(transaction, modelVersion)`

**Hardcoded Sample Transaction:**
```javascript
const SAMPLE_TRANSACTION = {
  Time: 0.0,
  V1: -1.3598071336738,
  V2: -0.0727811733098497,
  ...
  V28: -0.0210530534538215,
  Amount: 149.62
};
```

**Problems:**
1. ⚠️ **User Confusion:** V1-V28 labels meaningless to ordinary users
2. ⚠️ **No Explanation:** Doesn't explain what PCA features are
3. ⚠️ **Hardcoded Sample:** Not from verified test dataset
4. ⚠️ **No Sample Source:** Doesn't explain where sample came from
5. ⚠️ **Grid Layout:** 30 fields overwhelming in 3-column grid

**What Works:**
- ✅ Correct 30-feature schema
- ✅ Proper validation
- ✅ Clear error messages
- ✅ Model selection (v1/v2)
- ✅ Result display with probability, classification, risk tier

---

### 2.2 Model Comparison (`ModelComparison.jsx`)

**Status:** ❌ **COMPLETELY WRONG SCHEMA**

**What it displays:**
```javascript
const [transaction, setTransaction] = useState({
  amount: 500.00,
  oldbalanceOrg: 2000.0,
  newbalanceOrig: 1500.0,
  oldbalanceDest: 1000.0,
  newbalanceDest: 1500.0,
  step: 1,
  type: 'TRANSFER',
  isFlaggedFraud: 0
});
```

**Critical Problems:**
1. ❌ **Wrong Dataset:** These fields belong to "Paysim" mobile money dataset, NOT credit card fraud dataset
2. ❌ **Missing Required Fields:** No Time, V1-V28, Amount
3. ❌ **Invalid Fields:** oldbalanceOrg, newbalanceOrig, oldbalanceDest, newbalanceDest, step, type, isFlaggedFraud are NOT in schema
4. ❌ **Backend Rejection:** Would fail Pydantic validation with "extra fields not permitted"
5. ❌ **Non-Functional:** Cannot actually compare models with this data

**What it tries to do:**
```javascript
const [v1Response, v2Response] = await Promise.all([
  fraudApi.predictSingle(transaction, 'v1'),
  fraudApi.predictSingle(transaction, 'v2')
]);
```

**Why it fails:**
- `predictSingle()` expects TransactionInput with 30 features
- Backend would return 422 Unprocessable Entity
- Missing: Time, V1-V28
- Has invalid: oldbalanceOrg, newbalanceOrig, type, step, isFlaggedFraud

**Correct Implementation Should:**
- Use same 30-feature input as Single Prediction
- Call `/api/v1/predict/compare` endpoint (if available)
- OR call `/api/v1/predict` twice with model_version='v1' and 'v2'
- Display side-by-side results

---

### 2.3 Batch Prediction (`BatchPrediction.jsx`)

**Status:** ✅ **CORRECT SCHEMA**

**What it does:**
- Validates CSV has 30 required columns
- Parses numeric values
- Validates Time >= 0
- Validates Amount >= 0
- Rejects NaN and Infinity
- Enforces 1000 transaction limit
- Calls `predictBatch(transactions, modelVersion)`

**Required Columns:**
```javascript
const REQUIRED_COLUMNS = [
  'Time', 'V1', 'V2', ..., 'V28', 'Amount'
];
```

**Validation:**
- ✅ Checks all 30 columns present
- ✅ Validates numeric values
- ✅ Rejects non-finite values
- ✅ Validates Time and Amount >= 0
- ✅ Clear error messages

**Problems:**
1. ⚠️ **No Template:** Doesn't provide downloadable CSV template
2. ⚠️ **No Example:** Doesn't show example CSV format
3. ⚠️ **Unclear Instructions:** Doesn't explain V1-V28 to ordinary users
4. ⚠️ **No Sample Dataset:** Doesn't offer sample CSV download

**What Works:**
- ✅ Correct schema validation
- ✅ Clear error messages
- ✅ Results table with fraud/genuine counts
- ✅ Risk distribution
- ✅ CSV export of results

---

## 3. API Service Analysis

### 3.1 Frontend API Service (`fraudApi.js`)

**Single Prediction:**
```javascript
export const predictSingle = async (transaction, modelVersion = 'v1') => {
  const response = await api.post('/api/v1/predict', {
    ...transaction,
    model_version: modelVersion
  });
  return response.data;
};
```

**Status:** ✅ Correct - sends transaction + model_version

**Batch Prediction:**
```javascript
export const predictBatch = async (transactions, modelVersion = 'v1') => {
  const response = await api.post('/api/v1/predict/batch', {
    transactions,
    model_version: modelVersion
  });
  return response.data;
};
```

**Status:** ✅ Correct - sends transactions array + model_version

**Model Comparison:**
- ❌ No dedicated `compareModels()` function
- Uses `predictSingle()` twice sequentially
- Should use `/api/v1/predict/compare` if available

---

## 4. Data Flow Analysis

### 4.1 Single Prediction Flow

```
User Input (30 fields)
  ↓
Frontend Validation (numeric, finite, >= 0)
  ↓
predictSingle(transaction, modelVersion)
  ↓
POST /api/v1/predict
  {
    "Time": 100,
    "V1": 0.0,
    ...
    "V28": 0.0,
    "Amount": 100.0,
    "model_version": "v1"
  }
  ↓
Backend Pydantic Validation (TransactionInput)
  ↓
Model Inference
  ↓
Response (PredictionResponse)
  {
    "classification": "genuine",
    "fraud_probability": 0.00010295,
    "risk_tier": "low",
    ...
  }
```

**Status:** ✅ **WORKS CORRECTLY**

---

### 4.2 Model Comparison Flow (CURRENT - BROKEN)

```
User Input (WRONG FIELDS)
  {
    "amount": 500,
    "oldbalanceOrg": 2000,
    "type": "TRANSFER",
    "step": 1,
    ...
  }
  ↓
predictSingle(transaction, 'v1')
  ↓
POST /api/v1/predict
  {
    "amount": 500,
    "oldbalanceOrg": 2000,  ← INVALID FIELD
    "type": "TRANSFER",     ← INVALID FIELD
    "model_version": "v1"
  }
  ↓
Backend Pydantic Validation
  ↓
❌ 422 Unprocessable Entity
  {
    "detail": [
      {"loc": ["body", "Time"], "msg": "Field required"},
      {"loc": ["body", "V1"], "msg": "Field required"},
      ...
      {"loc": ["body", "oldbalanceOrg"], "msg": "Extra inputs are not permitted"}
    ]
  }
```

**Status:** ❌ **COMPLETELY BROKEN**

---

### 4.3 Batch Prediction Flow

```
CSV Upload (30 columns)
  Time,V1,V2,...,V28,Amount
  100,0,0,...,0,50.00
  200,1,1,...,1,150.00
  ↓
CSV Parser (validates 30 columns)
  ↓
predictBatch(transactions[], modelVersion)
  ↓
POST /api/v1/predict/batch
  {
    "transactions": [
      {"Time": 100, "V1": 0, ..., "Amount": 50.00},
      {"Time": 200, "V1": 1, ..., "Amount": 150.00}
    ],
    "model_version": "v1"
  }
  ↓
Backend Validation (BatchPredictionRequest)
  ↓
Model Inference (batch)
  ↓
Response (BatchPredictionResponse)
```

**Status:** ✅ **WORKS CORRECTLY**

---

## 5. User Experience Problems

### 5.1 Technical Complexity

**Problem:** Ordinary users don't understand PCA features

**Current State:**
- Form shows "V1", "V2", ..., "V28" with no explanation
- No context about what these values represent
- No guidance on valid ranges
- No sample transactions from real dataset

**Impact:**
- Users confused about what to enter
- Cannot create realistic test transactions
- Must rely on hardcoded sample
- Cannot understand prediction results in context

---

### 5.2 Sample Transaction Limitations

**Problem:** Only one hardcoded sample, no source verification

**Current State:**
```javascript
const SAMPLE_TRANSACTION = {
  Time: 0.0,
  V1: -1.3598071336738,
  ...
  Amount: 149.62
};
```

**Issues:**
- ⚠️ No indication where sample came from
- ⚠️ Not labeled as "genuine" or "fraud"
- ⚠️ No alternate samples available
- ⚠️ Users can't explore different transaction types

**What's Needed:**
- Multiple verified samples from test dataset
- Labels indicating genuine/fraud ground truth
- Sample source documentation
- Variety of transaction amounts and patterns

---

### 5.3 Model Comparison Usability

**Problem:** Page is completely non-functional due to wrong schema

**Current State:**
- Shows 8 input fields from wrong dataset
- Cannot actually compare models
- Likely shows error on submit
- Misleading user expectations

**What Should Happen:**
- Use same 30-feature input
- Provide verified samples
- Show side-by-side V1 vs V2 results
- Highlight differences in probability/classification
- Explain threshold differences (0.15 vs 0.50)

---

### 5.4 Batch Processing Guidance

**Problem:** No CSV template, unclear instructions

**Current State:**
- Text says "upload CSV with 30 columns"
- No template download
- No example CSV
- No sample dataset

**What's Needed:**
- Download CSV template button
- Example CSV with 2-3 sample rows
- Clear column explanations
- Sample dataset from test data

---

## 6. Backend Endpoint Verification

### 6.1 Available Endpoints (from OpenAPI)

**Confirmed Working:**
```
GET  /health
GET  /api/v1/models
POST /api/v1/predict
POST /api/v1/predict/batch
POST /api/v1/predict/compare
GET  /api/v1/history
GET  /api/v1/monitoring/summary
GET  /api/v1/monitoring/drift
```

**Single Prediction:**
- Endpoint: `/api/v1/predict`
- Method: POST
- Request: TransactionInput + model_version query param
- Response: PredictionResponse

**Model Comparison:**
- Endpoint: `/api/v1/predict/compare`
- Method: POST
- Request: TransactionInput only (no model_version)
- Response: Likely contains v1 and v2 results
- ⚠️ **Frontend NOT using this endpoint!**

**Batch Prediction:**
- Endpoint: `/api/v1/predict/batch`
- Method: POST
- Request: BatchPredictionRequest
- Response: BatchPredictionResponse

---

## 7. Dataset Structure Verification

### 7.1 Actual Dataset Used

**Dataset:** Credit Card Fraud Detection  
**Source:** European cardholders, September 2013  
**Features:** 30 total (Time, V1-V28, Amount)

**V1-V28:**
- PCA-transformed features
- Original features confidential due to privacy
- Cannot be reverse-engineered
- Cannot be derived from merchant, card type, etc.
- Already anonymized in source dataset

**Time:**
- Seconds elapsed between first and current transaction
- Not clock time
- Not human-readable timestamp

**Amount:**
- Transaction amount in euros (EUR)
- Original currency from dataset

---

### 7.2 What This Means for Frontend

**Reality Check:**
1. ❌ **Cannot fabricate V1-V28 from merchant names**
2. ❌ **Cannot derive V1-V28 from "transaction type"**
3. ❌ **Cannot generate PCA features from amount alone**
4. ✅ **Must use actual 30-feature samples from dataset**
5. ✅ **Can provide verified test samples**
6. ✅ **Can explain PCA anonymization**

**Implications:**
- Simple "merchant + amount" form NOT POSSIBLE
- Must accept all 30 features OR use verified samples
- Sample transactions must come from test dataset
- Users must understand PCA limitation

---

## 8. Analytics & Monitoring Pages

### 8.1 Analytics Page

**Status:** ⚠️ **Needs Verification**

**Expected Data Sources:**
- `/api/v1/history` - actual prediction history
- `/api/v1/monitoring/summary` - aggregate statistics

**Potential Issues:**
- May show hardcoded charts
- May not handle empty datasets
- May not refresh automatically

---

### 8.2 Monitoring Page

**Status:** ⚠️ **Known Placeholder Data**

**Previously Documented:**
- PSI drift values are placeholders
- Database doesn't store V1-V28 for drift calculation
- Shows warning: "PSI values are placeholder values"

**What's Needed:**
- Clear "Baseline Not Configured" state
- Remove fake PSI values
- Show "Insufficient Data" when < 100 predictions
- Only show real metrics when available

---

## 9. Mobile/Responsive Design

### 9.1 Current Implementation

**Tailwind CSS Classes Used:**
- `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`
- `lg:col-span-2`
- Responsive sidebar

**Potential Issues:**
- 30-field form may be difficult on mobile
- Tables may overflow
- Charts may not scale well
- Sidebar navigation unclear on small screens

---

## 10. Summary of Critical Issues

### 10.1 Blocking Issues (Must Fix)

| Issue | Page | Severity | Description |
|-------|------|----------|-------------|
| Wrong Schema | Model Comparison | 🔴 CRITICAL | Uses Paysim fields instead of credit card fields |
| No /compare endpoint | Model Comparison | 🔴 HIGH | Not using correct backend endpoint |
| Confusing PCA labels | Single Prediction | 🟡 MEDIUM | V1-V28 meaningless to users |
| No CSV template | Batch Prediction | 🟡 MEDIUM | Users don't know format |
| Hardcoded sample | Single Prediction | 🟡 MEDIUM | No verified test samples |

---

### 10.2 Schema Validation Results

**Single Prediction:**
- ✅ Uses correct 30-feature schema
- ✅ Validates all fields properly
- ✅ Would pass backend validation
- ✅ Results display correctly

**Model Comparison:**
- ❌ Uses WRONG schema (8 fields from Paysim dataset)
- ❌ Missing required fields (Time, V1-V28)
- ❌ Has invalid fields (oldbalanceOrg, type, step)
- ❌ Would fail backend validation (422 error)
- ❌ Not using /api/v1/predict/compare endpoint

**Batch Prediction:**
- ✅ Validates correct 30 columns
- ✅ Proper numeric validation
- ✅ Would pass backend validation
- ✅ Results display correctly

---

### 10.3 Data Source Verification

**Metrics:**
- ✅ KPI cards likely use `/api/v1/monitoring/summary`
- ✅ Transaction history uses `/api/v1/history`
- ⚠️ Analytics charts need verification
- ❌ Drift monitoring uses placeholder PSI values

**Sample Data:**
- ❌ Single Prediction: Hardcoded sample
- ❌ No verified test dataset samples
- ❌ No sample source documentation
- ❌ No CSV template for batch upload

---

## 11. Recommendations for Redesign

### 11.1 Immediate Fixes Required

1. **Model Comparison Page:**
   - Replace entire form with 30-feature input
   - Use verified sample transactions
   - Call `/api/v1/predict/compare` endpoint
   - Display side-by-side V1 vs V2 results

2. **Sample Transactions:**
   - Extract 10-20 samples from test dataset
   - Include genuine and fraud examples
   - Document source (test_data.csv row numbers)
   - Provide sample selector dropdown

3. **CSV Template:**
   - Create downloadable template
   - Include 2-3 example rows
   - Add column descriptions
   - Link from Batch Prediction page

4. **PCA Feature Explanation:**
   - Add Help section explaining PCA
   - Add tooltips on V1-V28 fields
   - Explain anonymization purpose
   - Clarify cannot derive from merchant names

---

### 11.2 UX Improvements

1. **Two-Mode Prediction:**
   - Mode A: Select verified sample transaction
   - Mode B: Advanced 30-feature manual entry

2. **Better Guidance:**
   - Explain what fraud detection does
   - Show model capabilities
   - Display sample results
   - Provide use case examples

3. **Clearer Labels:**
   - "PCA Feature 1 (V1)" instead of just "V1"
   - Group features logically
   - Add field descriptions
   - Show valid ranges where known

4. **Sample Management:**
   - Sample transaction library
   - Categorize by genuine/fraud/risk-tier
   - Include transaction metadata
   - Allow sample comparison

---

### 11.3 Design System

**Current State:**
- Tailwind CSS utility classes
- Custom colors (primary, success, danger)
- Badge component (variants)
- Card component
- LoadingSpinner component

**Recommended:**
- Establish consistent color palette
- Define typography scale
- Create button system
- Standardize spacing
- Professional fintech aesthetic

---

## 12. Audit Conclusion

### 12.1 Critical Findings

**What Works:**
- ✅ Single Prediction page uses correct schema
- ✅ Batch Prediction validates correctly
- ✅ Backend API schemas are correct
- ✅ Validation logic is thorough

**What's Broken:**
- ❌ Model Comparison uses completely wrong schema
- ❌ No verified sample transactions from test dataset
- ❌ Users confused by PCA feature labels
- ❌ No CSV template for batch upload
- ❌ Drift monitoring shows placeholder data

**What's Misleading:**
- ⚠️ Implies users can "create" transactions easily
- ⚠️ Doesn't explain PCA anonymization
- ⚠️ Hardcoded sample has no source attribution
- ⚠️ Model Comparison shows unrelated fields

---

### 12.2 Redesign Priorities

**Priority 1 (Blocking):**
1. Fix Model Comparison schema
2. Create verified sample transaction library
3. Implement two-mode prediction (sample vs advanced)

**Priority 2 (High):**
4. Add CSV template download
5. Explain PCA features clearly
6. Add Help/About section
7. Remove/fix placeholder drift data

**Priority 3 (Medium):**
8. Improve mobile responsiveness
9. Add field tooltips
10. Create sample CSV datasets
11. Improve error messages

**Priority 4 (Nice to Have):**
12. Dark mode
13. Keyboard shortcuts
14. Advanced filtering
15. Export improvements

---

### 12.3 Ready for Redesign

**Audit Complete:** ✅

**Key Insights:**
- Backend schema is correct and working
- Single Prediction and Batch Prediction are functionally correct
- Model Comparison is completely broken and must be rewritten
- User experience suffers from technical complexity
- Need verified sample transactions from test dataset
- PCA features require clear explanation

**Next Step:**
Proceed with comprehensive frontend redesign, following the strict requirements:
- Fix Model Comparison schema
- Create professional fintech UI
- Implement two-mode prediction
- Provide verified samples
- Add comprehensive user guidance
- Do NOT modify models or backend schemas

---

**Audit Date:** 2026-12-17  
**Files Reviewed:** 19 frontend files, 1 backend schema file, API documentation  
**Status:** COMPLETE - Ready for redesign phase

---

## 13. Phase 2 Pull Inspection Addendum (Remaining Gaps Found on `frontend-redesign-phase-2`)

Following pull of commit `5a19fbd`, a full verification of all remaining pages and contracts identified these specific gaps still requiring resolution:

1. **Synthetic Sample Data (`frontend/src/data/sampleTransactions.js`):**
   - `sample_002` (all zeros) and `sample_004`–`sample_006` contain fabricated constant/linear PCA values rather than verified rows from the saved test dataset (`data/processed/X_test.csv`). Must be replaced by an API-backed verified sample loader (`GET /api/v1/samples`) reading real rows from `X_test.csv` / `y_test.csv` with an explicit `"not configured"` state when unavailable.
2. **Model Comparison Endpoint & CSV Upload (`frontend/src/pages/ModelComparison.jsx`):**
   - Currently calls `predictSingle` twice instead of `POST /api/v1/predict/compare`.
   - Missing single-row CSV upload option and `Badge` variant mismatch (`variant="red"` / `"green"` / `"yellow"` instead of `Badge.jsx`'s `danger` / `success` / `low` / `medium` / `high`).
3. **Single Prediction Mode B CSV Row Import & Tooltips (`frontend/src/pages/SinglePrediction.jsx`):**
   - Needs CSV row import in Mode B, field tooltips explaining `Time`, `Amount`, and anonymized `V1`–`V28`, `Badge` variant alignment, and clear separation between probability, threshold (`0.15` vs `0.50`), and risk tier (`<15%`, `15–75%`, `>=75%`).
4. **Overview Completeness (`frontend/src/pages/Overview.jsx`):**
   - Needs welcome subtitle `"Analyze transactions, identify potential fraud and compare machine learning model predictions."`, all 4 Quick Actions (`Check a transaction`, `Upload transactions`, `Compare models`, `View transaction history`), recent prediction activity table/summary, and zero-division guards when `total_predictions === 0`.
5. **Un-redesigned Pages (`BatchPrediction.jsx`, `TransactionHistory.jsx`, `Analytics.jsx`, `Monitoring.jsx`):**
   - `BatchPrediction.jsx` lacks the 9-step guided workflow, pre-submission CSV preview table, validation status panel, and Low/Medium/High risk-tier result summary cards.
   - `TransactionHistory.jsx` lacks search filtering, readable labels, `ErrorMessage` prop compatibility (`error={error}`), and a Transaction Detail modal using only stored DB fields.
   - `Analytics.jsx` needs model-version color mapping independent of array index, clear empty states, and explicit separation of API history vs. offline dataset evaluation.
   - `Monitoring.jsx` needs explicit handling for all 4 drift states (`Baseline not configured`, `Insufficient monitoring data`, `Actual drift measurement available`, `Monitoring unavailable`), removal of hardcoded expected fraud rate claims (`"10-15%"`), and live backend health/readiness cards.
6. **Cleanup:** Remove leftover backup files `frontend/src/pages/SinglePrediction_OLD.jsx` and `frontend/src/pages/ModelComparison_OLD.jsx`.
