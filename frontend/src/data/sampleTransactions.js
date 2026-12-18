/**
 * Schema constants and CSV helpers for the 30-feature Credit Card Fraud dataset.
 *
 * Strictly enforces the 30 original model features (Time, V1-V28, Amount)
 * without fabricating synthetic PCA values.
 */

export const REQUIRED_FEATURES = [
  'Time',
  'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10',
  'V11', 'V12', 'V13', 'V14', 'V15', 'V16', 'V17', 'V18', 'V19', 'V20',
  'V21', 'V22', 'V23', 'V24', 'V25', 'V26', 'V27', 'V28',
  'Amount',
];

export const PCA_FEATURES = REQUIRED_FEATURES.filter((f) => f.startsWith('V'));

export const getFeatureDescription = (feature) => {
  if (feature === 'Time') {
    return 'Seconds elapsed between this transaction and the first transaction in the dataset (>= 0).';
  }
  if (feature === 'Amount') {
    return 'Transaction monetary amount in EUR (>= 0).';
  }
  return `Anonymized PCA component ${feature} from original dataset scaling (cannot be derived from merchant/type).`;
};

/**
 * Parse and strictly validate a CSV string containing 30-feature transactions.
 * Preserves exact row order and never silently drops invalid rows.
 */
export const parseTransactionsCSV = (csvText, { maxRows = 1000 } = {}) => {
  if (!csvText || !csvText.trim()) {
    throw new Error('The CSV file is empty.');
  }

  const lines = csvText
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('CSV file must include a header row and at least one transaction row.');
  }

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));

  const missingColumns = REQUIRED_FEATURES.filter((col) => !headers.includes(col));
  if (missingColumns.length > 0) {
    throw new Error(`Missing required column(s): ${missingColumns.join(', ')}`);
  }

  const colIndexMap = {};
  REQUIRED_FEATURES.forEach((col) => {
    colIndexMap[col] = headers.indexOf(col);
  });

  const dataLines = lines.slice(1);
  if (dataLines.length > maxRows) {
    throw new Error(`CSV contains ${dataLines.length} rows, exceeding maximum of ${maxRows}.`);
  }

  const transactions = [];
  for (let i = 0; i < dataLines.length; i += 1) {
    const rowNum = i + 1;
    const rawValues = dataLines[i].split(',');

    if (rawValues.length !== headers.length) {
      throw new Error(
        `Row ${rowNum} has ${rawValues.length} columns, expected ${headers.length} to match header.`
      );
    }

    const txn = {};
    for (const col of REQUIRED_FEATURES) {
      const raw = (rawValues[colIndexMap[col]] || '').trim();
      if (raw === '') {
        throw new Error(`Row ${rowNum}: missing value for required column "${col}".`);
      }
      const lower = raw.toLowerCase();
      if (lower === 'nan' || lower === 'inf' || lower === '-inf' || lower === 'infinity' || lower === '-infinity') {
        throw new Error(`Row ${rowNum}: non-finite value "${raw}" in column "${col}".`);
      }
      const numVal = Number(raw);
      if (Number.isNaN(numVal) || !Number.isFinite(numVal)) {
        throw new Error(`Row ${rowNum}: "${col}" must be a finite number (got "${raw}").`);
      }
      if ((col === 'Time' || col === 'Amount') && numVal < 0) {
        throw new Error(`Row ${rowNum}: "${col}" must be >= 0 (got ${numVal}).`);
      }
      txn[col] = numVal;
    }

    transactions.push(txn);
  }

  return transactions;
};

/**
 * Download a CSV template populated ONLY with verified samples returned from backend /api/v1/samples.
 * If no verified samples are available, downloads a header-only template cleanly without fake rows.
 */
export const downloadCSVTemplate = (verifiedSamples = []) => {
  const headers = REQUIRED_FEATURES.join(',');
  const rows = (verifiedSamples || [])
    .slice(0, 3)
    .map((sample) => REQUIRED_FEATURES.map((col) => sample.features[col]).join(','));

  const csvContent = rows.length > 0 ? `${headers}\n${rows.join('\n')}\n` : `${headers}\n`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fraudguard_transactions_template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};
