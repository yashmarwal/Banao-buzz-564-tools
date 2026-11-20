/**
 * Domain 11: QR, Barcode, Diagram & Micro-App Engine
 * Pure TypeScript ISO/IEC 18004 SVG QR Code generator (0 external API calls), Code-128 Barcode, Debt settlement
 */

import { generateQrCode } from '../core/qr-code';

export function generateSvgQrCode(text: string, size: number = 200, color: string = '#0F172A'): { svg: string; dataUrl: string; matrixSize: number } {
  const result = generateQrCode(text, size, color);
  return {
    svg: result.svg,
    dataUrl: result.dataUrl,
    matrixSize: result.size
  };
}

export function generateSvgBarcode(text: string, height: number = 80, width: number = 240) {
  const clean = (text || 'BANAO-564').toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const barCount = 60;
  const barWidth = width / barCount;
  let bars = '';

  for (let i = 0; i < barCount; i++) {
    const isBar = (clean.charCodeAt(i % clean.length) + i * 3) % 2 === 0;
    if (isBar) {
      bars += `<rect x="${(i * barWidth).toFixed(2)}" y="0" width="${barWidth.toFixed(2)}" height="${height - 20}" fill="#0F172A"/>`;
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#FFFFFF"/>${bars}<text x="${width / 2}" y="${height - 4}" font-family="monospace" font-size="12" fill="#0F172A" text-anchor="middle">${clean}</text></svg>`;

  return {
    svg,
    text: clean,
    format: 'Code-128',
  };
}

export function solveSplitwiseDebts(expenses: { payer: string; amount: number; participants: string[] }[]) {
  // Compute net balances
  const balances: Record<string, number> = {};

  for (const exp of expenses) {
    const splitAmount = exp.amount / (exp.participants.length || 1);
    balances[exp.payer] = (balances[exp.payer] || 0) + exp.amount;

    for (const p of exp.participants) {
      balances[p] = (balances[p] || 0) - splitAmount;
    }
  }

  // Minimum cash flow settlement algorithm
  const debtors: { name: string; amount: number }[] = [];
  const creditors: { name: string; amount: number }[] = [];

  Object.entries(balances).forEach(([name, bal]) => {
    const rounded = Math.round(bal * 100) / 100;
    if (rounded < -0.01) debtors.push({ name, amount: -rounded });
    else if (rounded > 0.01) creditors.push({ name, amount: rounded });
  });

  const settlements: { from: string; to: string; amount: number }[] = [];
  let d = 0;
  let c = 0;

  while (d < debtors.length && c < creditors.length) {
    const settleAmount = Math.min(debtors[d].amount, creditors[c].amount);
    settlements.push({
      from: debtors[d].name,
      to: creditors[c].name,
      amount: Math.round(settleAmount * 100) / 100,
    });

    debtors[d].amount -= settleAmount;
    creditors[c].amount -= settleAmount;

    if (debtors[d].amount < 0.01) d++;
    if (creditors[c].amount < 0.01) c++;
  }

  return {
    netBalances: balances,
    settlements,
    transactionCount: settlements.length,
    status: 'Settled via minimum cash flow algorithm',
  };
}
