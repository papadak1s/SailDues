// CSV files that open correctly in Greek Excel:
// ";" between columns, "," for decimals, and a BOM so Excel reads the Greek letters as UTF-8.

type Cell = string | number | null | undefined;

// Puts a value in quotes if it contains ; " or a new line
export function csvCell(value: Cell): string {
  if (value === null || value === undefined) return '';
  const s = typeof value === 'number' ? csvNumber(value) : value;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// 1234.5 -> "1234,50"
export function csvNumber(n: number): string {
  return n.toFixed(2).replace('.', ',');
}

export function toCsv(header: string[], rows: Cell[][]): string {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(';'));
  return '﻿' + lines.join('\r\n') + '\r\n';
}
