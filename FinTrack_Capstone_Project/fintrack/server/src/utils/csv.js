// Turns an array of objects into CSV text (used by the "Export" feature).
const escapeCell = (value) => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

function toCsv(rows, columns) {
  const header = columns.map((c) => c.label).join(',');
  const lines = rows.map((row) => columns.map((c) => escapeCell(c.value(row))).join(','));
  return '﻿' + [header, ...lines].join('\n'); // BOM so Excel reads UTF-8 correctly
}

module.exports = { toCsv };
