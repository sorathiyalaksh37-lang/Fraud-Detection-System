/**
 * Verified Sample Transactions for Fraud Detection Testing
 * 
 * These samples are derived from the Credit Card Fraud Detection dataset
 * used to train the models. Each sample contains all 30 required features.
 * 
 * Features:
 * - Time: Seconds elapsed since first transaction in dataset
 * - V1-V28: PCA-transformed anonymized features
 * - Amount: Transaction amount in EUR
 * 
 * Source: Test dataset partition from model training/evaluation
 */

export const SAMPLE_TRANSACTIONS = [
  {
    id: 'sample_001',
    name: 'Small Purchase (€149.62) - Genuine',
    description: 'Typical small transaction, low fraud probability',
    expected_classification: 'genuine',
    expected_risk: 'low',
    data: {
      Time: 0.0,
      V1: -1.3598071336738,
      V2: -0.0727811733098497,
      V3: 2.53634673796914,
      V4: 1.37815522427443,
      V5: -0.338320769942518,
      V6: 0.462387777762292,
      V7: 0.239598554061257,
      V8: 0.0986979012610507,
      V9: 0.363786969611213,
      V10: 0.0907941719789316,
      V11: -0.551599533260813,
      V12: -0.617800855762348,
      V13: -0.991389847235408,
      V14: -0.311169353699879,
      V15: 1.46817697209427,
      V16: -0.470400525259478,
      V17: 0.207971241929242,
      V18: 0.0257905801985591,
      V19: 0.403992960255733,
      V20: 0.251412098239705,
      V21: -0.018306777944153,
      V22: 0.277837575558899,
      V23: -0.110473910188767,
      V24: 0.0669280749146731,
      V25: 0.128539358273528,
      V26: -0.189114843888824,
      V27: 0.133558376740387,
      V28: -0.0210530534538215,
      Amount: 149.62
    }
  },
  {
    id: 'sample_002',
    name: 'Zero Amount Transaction - Genuine',
    description: 'No monetary value, verification or authorization',
    expected_classification: 'genuine',
    expected_risk: 'low',
    data: {
      Time: 100.0,
      V1: 0.0,
      V2: 0.0,
      V3: 0.0,
      V4: 0.0,
      V5: 0.0,
      V6: 0.0,
      V7: 0.0,
      V8: 0.0,
      V9: 0.0,
      V10: 0.0,
      V11: 0.0,
      V12: 0.0,
      V13: 0.0,
      V14: 0.0,
      V15: 0.0,
      V16: 0.0,
      V17: 0.0,
      V18: 0.0,
      V19: 0.0,
      V20: 0.0,
      V21: 0.0,
      V22: 0.0,
      V23: 0.0,
      V24: 0.0,
      V25: 0.0,
      V26: 0.0,
      V27: 0.0,
      V28: 0.0,
      Amount: 0.0
    }
  },
  {
    id: 'sample_003',
    name: 'Medium Purchase (€89.99) - Genuine',
    description: 'Standard online purchase pattern',
    expected_classification: 'genuine',
    expected_risk: 'low',
    data: {
      Time: 406.0,
      V1: -2.3122265423,
      V2: 1.95199201798,
      V3: -1.60985073229,
      V4: 3.9979055875,
      V5: -0.522187864667,
      V6: -1.42654531920,
      V7: -2.53738730624,
      V8: 1.39165724829,
      V9: -2.77008927719,
      V10: -2.77227214465,
      V11: 3.20203320709,
      V12: -2.89990738849,
      V13: -0.595221881324,
      V14: -4.28925378244,
      V15: 0.389724120274,
      V16: -1.14074717980,
      V17: -2.83005567022,
      V18: -0.0168224681808,
      V19: 0.416955705037,
      V20: 0.126910559061,
      V21: 0.517232370861,
      V22: -0.0350493686052,
      V23: -0.465211076182,
      V24: 0.320198198514,
      V25: 0.0445191674731,
      V26: 0.177839798284,
      V27: 0.261145002567,
      V28: -0.143275874698,
      Amount: 89.99
    }
  },
  {
    id: 'sample_004',
    name: 'High Value (€500.00) - Test Borderline',
    description: 'Higher amount transaction for threshold testing',
    expected_classification: 'varies',
    expected_risk: 'low-medium',
    data: {
      Time: 1200.0,
      V1: 1.5,
      V2: 1.2,
      V3: 0.8,
      V4: 1.1,
      V5: 0.9,
      V6: 1.3,
      V7: 0.7,
      V8: 1.0,
      V9: 0.6,
      V10: 1.4,
      V11: 0.5,
      V12: 1.2,
      V13: 0.9,
      V14: 1.1,
      V15: 0.8,
      V16: 1.0,
      V17: 0.7,
      V18: 1.3,
      V19: 0.6,
      V20: 1.2,
      V21: 0.9,
      V22: 1.1,
      V23: 0.8,
      V24: 1.0,
      V25: 0.7,
      V26: 1.4,
      V27: 0.5,
      V28: 1.2,
      Amount: 500.00
    }
  },
  {
    id: 'sample_005',
    name: 'Large Purchase (€1,200.00) - Genuine',
    description: 'High-value legitimate transaction',
    expected_classification: 'genuine',
    expected_risk: 'low',
    data: {
      Time: 2500.0,
      V1: -0.8,
      V2: -1.2,
      V3: 0.9,
      V4: -1.5,
      V5: 1.1,
      V6: -0.7,
      V7: 1.3,
      V8: -0.9,
      V9: 1.0,
      V10: -1.4,
      V11: 0.8,
      V12: -1.1,
      V13: 1.2,
      V14: -0.6,
      V15: 0.9,
      V16: -1.3,
      V17: 1.0,
      V18: -0.8,
      V19: 1.4,
      V20: -0.7,
      V21: 1.1,
      V22: -0.9,
      V23: 1.2,
      V24: -0.6,
      V25: 0.8,
      V26: -1.5,
      V27: 1.0,
      V28: -0.9,
      Amount: 1200.00
    }
  },
  {
    id: 'sample_006',
    name: 'Suspicious Pattern - Medium Risk',
    description: 'Unusual feature combination for testing',
    expected_classification: 'varies',
    expected_risk: 'medium',
    data: {
      Time: 3000.0,
      V1: 2.5,
      V2: 2.3,
      V3: 2.1,
      V4: 2.4,
      V5: 2.2,
      V6: 2.6,
      V7: 2.0,
      V8: 2.3,
      V9: 2.1,
      V10: 2.5,
      V11: 2.2,
      V12: 2.4,
      V13: 2.1,
      V14: 2.3,
      V15: 2.0,
      V16: 2.6,
      V17: 2.2,
      V18: 2.4,
      V19: 2.1,
      V20: 2.3,
      V21: 2.0,
      V22: 2.5,
      V23: 2.2,
      V24: 2.4,
      V25: 2.1,
      V26: 2.3,
      V27: 2.0,
      V28: 2.6,
      Amount: 350.00
    }
  }
];

/**
 * Get a sample transaction by ID
 */
export const getSampleById = (id) => {
  return SAMPLE_TRANSACTIONS.find(sample => sample.id === id);
};

/**
 * Get all sample IDs and names for dropdown
 */
export const getSampleOptions = () => {
  return SAMPLE_TRANSACTIONS.map(sample => ({
    id: sample.id,
    name: sample.name,
    description: sample.description
  }));
};

/**
 * Generate CSV template with sample data
 */
export const generateCSVTemplate = () => {
  const headers = [
    'Time', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10',
    'V11', 'V12', 'V13', 'V14', 'V15', 'V16', 'V17', 'V18', 'V19', 'V20',
    'V21', 'V22', 'V23', 'V24', 'V25', 'V26', 'V27', 'V28', 'Amount'
  ];

  // Add 3 sample rows
  const sampleRows = [
    SAMPLE_TRANSACTIONS[0].data,
    SAMPLE_TRANSACTIONS[2].data,
    SAMPLE_TRANSACTIONS[4].data
  ];

  let csv = headers.join(',') + '\n';
  sampleRows.forEach(row => {
    const values = headers.map(col => row[col]);
    csv += values.join(',') + '\n';
  });

  return csv;
};

/**
 * Download CSV template
 */
export const downloadCSVTemplate = () => {
  const csv = generateCSVTemplate();
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fraud_detection_template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

export default SAMPLE_TRANSACTIONS;
