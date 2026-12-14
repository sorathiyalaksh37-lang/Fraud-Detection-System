# Dataset Limitations & Data Drift Readiness Report

## 1. Historical Dataset Limitations
1. **Age & Geographic Scope:** Transactions come from European cardholders over ~48 hours in September 2013 (`172,792` seconds). Fraud patterns, e-commerce flows, digital wallets, and attack vectors have evolved substantially since 2013.
2. **Anonymized PCA Features (`V1`–`V28`):** PCA transformations strip semantic meaning (merchant category, channel, country, card-present status), preventing human-interpretable fraud rules and obscuring how real-world feature shifts map onto PCA space.
3. **Absence of Customer Transaction History:** Each row is scored in isolation with zero account baseline (e.g., customer's typical spend distribution, usual home country, or historical chargeback history).
4. **Missing Velocity, Device & Graph Signals:** Critical production signals—transactions per 5m/1h/24h, distinct merchants per hour, IP/device fingerprint reuse, shipping-billing mismatches—do not exist in this dataset.
5. **Deduplication & Splitting Caveat:** `1,081` exact duplicate rows were removed for clean benchmarking; random stratified splitting across a 48-hour window does not measure multi-week/multi-month temporal decay.

## 2. Data Drift vs. Concept Drift
- **Data (Covariate) Drift:** The input distribution $P(X)$ changes over time (e.g., inflation shifts `Amount` upward, holiday spikes shift `Time` patterns, or PCA component distributions shift as payment processors upgrade).
- **Concept Drift:** The relationship $P(Y \mid X)$ changes—fraudsters adapt tactics so previously safe feature patterns become fraudulent, or legitimate behaviors change (e.g., rapid micro-payments for subscriptions) causing more False Positives.

## 3. Proposed Future Drift-Monitoring Strategy
| Monitoring Layer | Metric / Signal | Frequency | Alert Trigger (Example) |
| --- | --- | --- | --- |
| **Schema & Input Health** | Missing/NaN rate, `inf`, negative `Amount`, feature order mismatches | Real-time (per request) | Any schema violation rejected & logged |
| **Feature Distribution Drift** | Population Stability Index (PSI) & KS test on `Amount`, `Time`, top SHAP features (`V14`, `V4`, `V12`, `V10`, `V11`) | Daily / Weekly | `PSI > 0.10` (warning), `PSI > 0.25` (critical) |
| **Prediction & Alert Drift** | Share of `Low Risk` (`<0.15`), `Medium Risk` (`0.15–0.75`), `High Risk` (`>=0.75`) predictions | Hourly / Daily | Alert rate deviates `> 2×` baseline (`0.176%`) |
| **Delayed Label Performance** | Rolling Precision, Recall, PR-AUC on confirmed chargebacks/analyst labels | Weekly / Monthly | Rolling Precision `< 0.70` or Recall `< 0.75` |

## 4. Data Required for Real-World Production Fraud Detection
- **Entity & History Keys:** Hashed card/account ID, merchant ID, MCC, terminal/channel type (`CNP` vs `POS`).
- **Rolling Velocity Aggregations:** Count & sum of transactions over 5m, 1h, 24h, 7d windows per card, device, and IP.
- **Device & Network Telemetry:** Device fingerprint, IP geolocation, proxy/VPN indicators, velocity of distinct cards per device.
- **Feedback Loop Pipeline:** Verified fraud labels (`chargebacks` + analyst dispositions) captured with realistic 30–90 day label-delay tracking for scheduled retraining.
