/**
 * Answers come from strangers, so a cell that starts like a formula (= + - @) would run when the owner opens the
 * download in Excel or Sheets. Those cells get a leading apostrophe, which spreadsheets show as plain text.
 */
export function csvCell(value: string): string {
  let s = String(value).replace(/\r\n|\r/g, '\n');
  if (/^[=+\-@\t\r]/.test(String(value)) || /^[=+\-@\t]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** A CSV with a byte-order mark, so Excel reads accents and other languages correctly. */
export function toCsv(headers: string[], rows: string[][]): string {
  return '﻿' + [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}
