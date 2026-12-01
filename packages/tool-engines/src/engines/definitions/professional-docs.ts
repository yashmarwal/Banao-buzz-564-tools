/**
 * Professional Documents & Productivity Generators (Phase 3 Launch Set)
 * 100% In-Browser PDF creation using pdf-lib and pure HTML generators.
 * Normal-user UX: instant downloadable documents, zero server dependency.
 */

import { PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib';
import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import { pdfCurrencyLabel, currencySymbol, formatMoney, CURRENCY_OPTIONS } from '../../currency';
import { fitText, parseInvoiceLines, printable, readNumber } from './pdf-safe';

const money = (amount: number, currency?: string, min = 0, max = 2) =>
  formatMoney(amount, currency, { minimumFractionDigits: min, maximumFractionDigits: max });

function uint8ArrayToDataUrl(bytes: Uint8Array, mime = 'application/pdf'): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

// 1. GST / VAT Invoice Generator (Real PDF)
/** The four looks of the invoice sheet. The PDF keeps its own layout for now. */
/** A money amount as people read it on a screen: grouped thousands, two decimals. */
function shownMoney(symbol: string, n: number) {
  return `${symbol}${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const INVOICE_TEMPLATES = [
  { value: 'modern', label: 'Modern: blue accents' },
  { value: 'classic', label: 'Classic: serif, ruled' },
  { value: 'minimal', label: 'Minimal: plain grey' },
  { value: 'bold', label: 'Bold: dark header' }
];

export const gstVatInvoiceGeneratorTool = defineTool({
  id: 'gst-vat-invoice-generator',
  slug: 'gst-vat-invoice-generator',
  title: 'GST / VAT Invoice Generator (PDF)',
  summary: 'Generate standardized business invoices with itemized tax breakdowns and export directly to PDF.',
  category: 'Business & Creators',
  categoryId: 'business-creators',
  status: 'ready',
  inputs: [
    {
      id: 'sellerName',
      label: 'Seller / Business Name',
      type: 'text',
      defaultValue: 'Acme Solutions Pvt Ltd',
      required: true
    },
    {
      id: 'buyerName',
      label: 'Buyer / Client Name',
      type: 'text',
      defaultValue: 'Apex Global Enterprises',
      required: true
    },
    {
      id: 'invoiceNumber',
      label: 'Invoice Number',
      type: 'text',
      defaultValue: 'INV-2026-0042',
      required: true
    },
    {
      id: 'taxPercent',
      label: 'GST / VAT Rate (%)',
      type: 'number',
      unit: '%',
      defaultValue: 18,
      min: 0,
      max: 50
    },
    {
      id: 'currency',
      label: 'Currency',
      type: 'select',
      defaultValue: 'INR',
      options: CURRENCY_OPTIONS
    },
    {
      id: 'template',
      label: 'Look of the invoice',
      type: 'select',
      defaultValue: 'modern',
      options: INVOICE_TEMPLATES.map((t) => ({ label: t.label, value: t.value }))
    },
    {
      id: 'items',
      label: 'Line Items (Format: Item, Qty, Price per line)',
      type: 'textarea',
      defaultValue: 'Cloud Architecture Consulting, 1, 1200\nUI/UX Performance Audit, 1, 800\nSoftware Licensing, 5, 150',
      required: true
    }
  ],
  examples: [
    {
      label: 'Tech Consulting Invoice',
      values: {
        sellerName: 'Acme Solutions Pvt Ltd',
        buyerName: 'Apex Global Enterprises',
        invoiceNumber: 'INV-2026-0042',
        taxPercent: 18,
        items: 'Cloud Architecture Consulting, 1, 1200\nUI/UX Performance Audit, 1, 800\nSoftware Licensing, 5, 150'
      }
    }
  ],
  async run(inputs) {
    // The page and fonts first: what was typed is checked against what the font can print.
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 841.89]); // A4
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const { width, height } = page.getSize();

    const seller = printable(font, inputs.sellerName || 'Acme Solutions', 'Seller / Business Name', 'sellerName');
    const buyer = printable(font, inputs.buyerName || 'Apex Enterprises', 'Buyer / Client Name', 'buyerName');
    const invNo = printable(font, inputs.invoiceNumber || 'INV-001', 'Invoice Number', 'invoiceNumber');
    const taxRate = readNumber(inputs.taxPercent ?? 18, 'The GST / VAT rate', { min: 0, max: 100, fieldId: 'taxPercent' });
    const symbol = pdfCurrencyLabel(inputs.currency);
    const lineItems = parseInvoiceLines(String(inputs.items || ''), font);

    const subtotal = Math.round(lineItems.reduce((sum, item) => sum + item.total, 0) * 100) / 100;
    const taxAmount = (subtotal * taxRate) / 100;
    const cgst = taxAmount / 2;
    const sgst = taxAmount / 2;
    const grandTotal = subtotal + taxAmount;

    // Blue header accent
    page.drawRectangle({ x: 40, y: height - 60, width: width - 80, height: 4, color: rgb(0.06, 0.38, 0.99) });
    page.drawText('TAX INVOICE', { x: 40, y: height - 90, size: 20, font: fontBold, color: rgb(0.07, 0.09, 0.15) });
    page.drawText(fitText(fontBold, `Invoice No: ${invNo}`, 11, 160), { x: width - 200, y: height - 90, size: 11, font: fontBold, color: rgb(0.2, 0.22, 0.26) });

    page.drawText(fitText(font, `Seller: ${seller}`, 10, width - 80), { x: 40, y: height - 120, size: 10, font, color: rgb(0.3, 0.33, 0.38) });
    page.drawText(fitText(font, `Bill To: ${buyer}`, 10, width - 80), { x: 40, y: height - 135, size: 10, font, color: rgb(0.3, 0.33, 0.38) });
    page.drawText(`Date: ${new Date().toLocaleDateString()}`, { x: width - 200, y: height - 105, size: 10, font, color: rgb(0.3, 0.33, 0.38) });

    let curY = height - 170;
    page.drawText('Description', { x: 40, y: curY, size: 10, font: fontBold });
    page.drawText('Qty', { x: 340, y: curY, size: 10, font: fontBold });
    page.drawText('Unit Price', { x: 400, y: curY, size: 10, font: fontBold });
    page.drawText('Total', { x: 490, y: curY, size: 10, font: fontBold });
    page.drawLine({ start: { x: 40, y: curY - 5 }, end: { x: width - 40, y: curY - 5 }, thickness: 1, color: rgb(0.8, 0.82, 0.86) });

    curY -= 20;
    for (const item of lineItems) {
      page.drawText(fitText(font, item.description, 9, 290), { x: 40, y: curY, size: 9, font });
      page.drawText(String(item.qty), { x: 340, y: curY, size: 9, font });
      page.drawText(`${symbol}${item.unitPrice.toFixed(2)}`, { x: 400, y: curY, size: 9, font });
      page.drawText(`${symbol}${item.total.toFixed(2)}`, { x: 490, y: curY, size: 9, font });
      curY -= 18;
    }

    curY -= 15;
    page.drawLine({ start: { x: 340, y: curY + 5 }, end: { x: width - 40, y: curY + 5 }, thickness: 1, color: rgb(0.8, 0.82, 0.86) });
    page.drawText(`Subtotal:`, { x: 340, y: curY - 10, size: 10, font });
    page.drawText(`${symbol}${subtotal.toFixed(2)}`, { x: 490, y: curY - 10, size: 10, font });
    page.drawText(`Tax (${taxRate}%):`, { x: 340, y: curY - 25, size: 10, font });
    page.drawText(`${symbol}${taxAmount.toFixed(2)}`, { x: 490, y: curY - 25, size: 10, font });
    page.drawText(`TOTAL DUE:`, { x: 340, y: curY - 45, size: 12, font: fontBold, color: rgb(0.06, 0.38, 0.99) });
    page.drawText(`${symbol}${grandTotal.toFixed(2)}`, { x: 490, y: curY - 45, size: 12, font: fontBold, color: rgb(0.06, 0.38, 0.99) });

    const pdfBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(pdfBytes);

    return {
      invoiceNumber: invNo,
      seller: { name: seller },
      buyer: { name: buyer },
      items: lineItems,
      subtotal,
      taxRate,
      taxAmount,
      cgst,
      sgst,
      grandTotal,
      symbol,
      displaySymbol: currencySymbol(inputs.currency),
      dataUrl,
      downloadFilename: `${invNo}.pdf`
    };
  },
  present(output) {
    return {
      headline: `Grand Total: ${shownMoney(output.displaySymbol, output.grandTotal)}`,
      subheadline: `Invoice ${output.invoiceNumber} • Subtotal: ${shownMoney(output.displaySymbol, output.subtotal)} • Tax: ${shownMoney(output.displaySymbol, output.taxAmount)}`,
      badge: 'Invoice PDF',
      // The result is the invoice itself, laid out as a sheet (see InvoiceSheetViewer); the PDF is still the download.
      customViewer: 'invoice-sheet',
      customData: {
        invoiceNumber: output.invoiceNumber,
        symbol: output.displaySymbol,
        seller: output.seller,
        buyer: output.buyer,
        items: output.items,
        subtotal: output.subtotal,
        taxRate: output.taxRate,
        taxAmount: output.taxAmount,
        cgst: output.cgst,
        sgst: output.sgst,
        grandTotal: output.grandTotal
      },
      preview: {
        type: 'pdf',
        dataUrl: output.dataUrl
      },
      download: {
        filename: output.downloadFilename,
        content: output.dataUrl,
        mimeType: 'application/pdf'
      },
      details: [
        { label: 'Invoice Number', value: output.invoiceNumber },
        { label: 'Seller', value: output.seller.name },
        { label: 'Buyer', value: output.buyer.name },
        { label: 'Subtotal', value: money(output.subtotal, output.currency, 2, 2) },
        { label: `Tax (${output.taxRate}%)`, value: money(output.taxAmount, output.currency, 2, 2) },
        { label: 'Grand Total', value: money(output.grandTotal, output.currency, 2, 2) }
      ],
      copyText: `Invoice ${output.invoiceNumber}: Total ${shownMoney(output.displaySymbol, output.grandTotal)}`
    };
  },
  /** The invoice as it will read, computed as the person types: no PDF, so it is instant. Null while the form is incomplete. */
  livePreview(inputs: Record<string, any>) {
    // the PDF font is only needed to check characters; a stand-in lets a half-typed form show what it can
    const stand_in = { encodeText: (t: string) => t, widthOfTextAtSize: (t: string) => t.length * 5 } as unknown as PDFFont;
    try {
      const lines = parseInvoiceLines(String(inputs.items || ''), stand_in);
      const taxRate = readNumber(inputs.taxPercent ?? 18, 'The GST / VAT rate', { min: 0, max: 100, fieldId: 'taxPercent' });
      const subtotal = Math.round(lines.reduce((sum, item) => sum + item.total, 0) * 100) / 100;
      const taxAmount = (subtotal * taxRate) / 100;
      const grandTotal = subtotal + taxAmount;
      return {
        customViewer: 'invoice-sheet',
        customData: {
          template: INVOICE_TEMPLATES.some((t) => t.value === inputs.template) ? inputs.template : 'modern',
          invoiceNumber: String(inputs.invoiceNumber || 'INV-001'),
          symbol: currencySymbol(inputs.currency),
          seller: { name: String(inputs.sellerName || 'Acme Solutions') },
          buyer: { name: String(inputs.buyerName || 'Apex Enterprises') },
          items: lines,
          subtotal,
          taxRate,
          taxAmount,
          cgst: taxAmount / 2,
          sgst: taxAmount / 2,
          grandTotal
        }
      };
    } catch {
      return null;
    }
  }
});

// 2. Payment Receipt Generator (with PAID Stamp)
/** The receipt as a document: the same shape the preview and the finished result both use. */
function receiptDocument(d: { receiptNo: string; payer: string; amount: number; method: string; purpose: string; symbol: string }) {
  return {
    customViewer: 'document-sheet',
    customData: {
      title: 'RECEIPT',
      stamp: 'PAID',
      number: d.receiptNo,
      symbol: d.symbol,
      parties: [{ label: 'Received from', name: d.payer }],
      meta: [{ label: 'Payment method', value: d.method }],
      lines: [{ description: d.purpose, amount: d.amount }],
      totals: [{ label: 'Amount received', value: d.amount, strong: true }]
    }
  };
}

export const paymentReceiptGeneratorTool = defineTool({
  id: 'payment-receipt-generator-with-paid-stamp',
  slug: 'payment-receipt-generator-with-paid-stamp',
  title: 'Payment Receipt Generator (with PAID Stamp)',
  summary: 'Issue verified payment receipts featuring an official green PAID badge and instant PDF export.',
  category: 'Business & Creators',
  categoryId: 'business-creators',
  status: 'ready',
  inputs: [
    {
      id: 'currency',
      label: 'Currency',
      type: 'select',
      defaultValue: 'INR',
      options: CURRENCY_OPTIONS
    },
    {
      id: 'receiptNo',
      label: 'Receipt Number',
      type: 'text',
      defaultValue: 'REC-2026-881',
      required: true
    },
    {
      id: 'receivedFrom',
      label: 'Received From (Customer)',
      type: 'text',
      defaultValue: 'Sarah Connor',
      required: true
    },
    {
      id: 'amount',
      label: 'Amount Paid',
      type: 'number',
      defaultValue: 450,
      min: 0,
      required: true
    },
    {
      id: 'paymentMethod',
      label: 'Payment Method',
      type: 'select',
      defaultValue: 'Credit Card',
      options: [
        { label: 'Credit Card / Debit Card', value: 'Credit Card' },
        { label: 'Bank Wire / ACH', value: 'Bank Transfer' },
        { label: 'UPI / Digital Wallet', value: 'UPI / Wallet' },
        { label: 'Cash', value: 'Cash' }
      ]
    },
    {
      id: 'purpose',
      label: 'Payment For / Description',
      type: 'text',
      defaultValue: 'Web Development Consultation (Phase 1)',
      required: true
    }
  ],
  examples: [
    { label: '450 Consultation Receipt', values: { receiptNo: 'REC-2026-881', receivedFrom: 'Sarah Connor', amount: 450, paymentMethod: 'Credit Card', purpose: 'Web Development Consultation' } }
  ],
  async run(inputs) {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 420]); // Half A4 landscape
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const { width, height } = page.getSize();

    const recNo = printable(font, inputs.receiptNo || 'REC-001', 'Receipt No', 'receiptNo');
    const payer = printable(font, inputs.receivedFrom || 'Customer', 'Received From', 'receivedFrom');
    const amt = readNumber(inputs.amount ?? 450, 'The amount', { min: 0, max: 1_000_000_000_000, fieldId: 'amount' });
    const method = printable(font, inputs.paymentMethod || 'Credit Card', 'Payment Method', 'paymentMethod');
    const purpose = printable(font, inputs.purpose || 'Services Rendered', 'Payment For / Description', 'purpose');
    const symbol = pdfCurrencyLabel(inputs.currency);

    page.drawRectangle({ x: 30, y: height - 40, width: width - 60, height: 4, color: rgb(0.1, 0.65, 0.35) });
    page.drawText('OFFICIAL PAYMENT RECEIPT', { x: 30, y: height - 70, size: 16, font: fontBold, color: rgb(0.07, 0.09, 0.15) });
    page.drawText(fitText(fontBold, `Receipt No: ${recNo}`, 10, 150), { x: width - 180, y: height - 70, size: 10, font: fontBold });

    page.drawText(fitText(font, `Received From: ${payer}`, 11, width - 60), { x: 30, y: height - 110, size: 11, font });
    page.drawText(fitText(font, `Payment Method: ${method}`, 11, width - 60), { x: 30, y: height - 130, size: 11, font });
    page.drawText(fitText(font, `Description: ${purpose}`, 11, 390), { x: 30, y: height - 150, size: 11, font });
    page.drawText(`Date: ${new Date().toLocaleDateString()}`, { x: 30, y: height - 170, size: 11, font });

    page.drawText(`AMOUNT PAID: ${symbol}${amt.toFixed(2)}`, { x: 30, y: height - 210, size: 15, font: fontBold, color: rgb(0.1, 0.65, 0.35) });

    // Official PAID stamp box
    page.drawRectangle({ x: width - 160, y: height - 180, width: 110, height: 45, borderColor: rgb(0.1, 0.65, 0.35), borderWidth: 2 });
    page.drawText('PAID', { x: width - 135, y: height - 153, size: 24, font: fontBold, color: rgb(0.1, 0.65, 0.35) });

    const pdfBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(pdfBytes);

    return {
      receiptNo: recNo,
      payer,
      amount: amt,
      method,
      purpose,
      dataUrl,
      downloadFilename: `${recNo}.pdf`
    };
  },
  livePreview(inputs: Record<string, any>) {
    try {
      const amount = readNumber(inputs.amount ?? 450, 'The amount', { min: 0, max: 1_000_000_000_000, fieldId: 'amount' });
      return receiptDocument({
        receiptNo: String(inputs.receiptNo || 'REC-001'),
        payer: String(inputs.receivedFrom || 'Customer'),
        amount,
        method: String(inputs.paymentMethod || 'Credit Card'),
        purpose: String(inputs.purpose || 'Services Rendered'),
        symbol: currencySymbol(inputs.currency)
      });
    } catch {
      return null;
    }
  },
  present(output) {
    return {
      headline: `Payment Received: ${money(output.amount, output.currency, 2, 2)} (PAID)`,
      ...receiptDocument({ receiptNo: output.receiptNo, payer: output.payer, amount: output.amount, method: output.method, purpose: output.purpose, symbol: currencySymbol(output.currency) }),
      subheadline: `Receipt #${output.receiptNo} • ${output.payer} • ${output.method}`,
      badge: 'PAID',
      preview: {
        type: 'pdf',
        dataUrl: output.dataUrl
      },
      download: {
        filename: output.downloadFilename,
        content: output.dataUrl,
        mimeType: 'application/pdf'
      },
      details: [
        { label: 'Receipt #', value: output.receiptNo },
        { label: 'Payer', value: output.payer },
        { label: 'Amount', value: money(output.amount, output.currency, 2, 2) },
        { label: 'Payment Method', value: output.method },
        { label: 'Purpose', value: output.purpose }
      ],
      copyText: `Payment Receipt #${output.receiptNo}: ${money(output.amount, output.currency, 2, 2)} Paid by ${output.payer}`
    };
  }
});

// 3. Pay Stub Generator (PDF)
export const payStubGeneratorTool = defineTool({
  id: 'pay-stub-generator',
  slug: 'pay-stub-generator',
  title: 'Pay Stub Generator (PDF)',
  summary: 'Create itemized employee pay stubs showing gross earnings, statutory withholdings, and net take-home pay.',
  category: 'Business & Creators',
  categoryId: 'business-creators',
  status: 'ready',
  inputs: [
    {
      id: 'currency',
      label: 'Currency',
      type: 'select',
      defaultValue: 'INR',
      options: CURRENCY_OPTIONS
    },
    {
      id: 'employer',
      label: 'Employer / Company Name',
      type: 'text',
      defaultValue: 'Apex Systems Corp',
      required: true
    },
    {
      id: 'employee',
      label: 'Employee Full Name',
      type: 'text',
      defaultValue: 'Morgan Freeman',
      required: true
    },
    {
      id: 'grossSalary',
      label: 'Gross Pay for Period',
      type: 'number',
      defaultValue: 3500,
      min: 0,
      required: true
    },
    {
      id: 'fedTaxPercent',
      label: 'Federal Tax Withholding (%)',
      type: 'number',
      unit: '%',
      defaultValue: 12,
      min: 0,
      max: 40
    }
  ],
  examples: [
    { label: '3,500 Gross Pay Stub', values: { employer: 'Apex Systems Corp', employee: 'Morgan Freeman', grossSalary: 3500, fedTaxPercent: 12 } }
  ],
  async run(inputs) {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 420]);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const { width, height } = page.getSize();

    const employer = printable(font, inputs.employer || 'Employer Corp', 'Employer', 'employer');
    const employee = printable(font, inputs.employee || 'Employee', 'Employee', 'employee');
    const gross = readNumber(inputs.grossSalary ?? 3500, 'The gross pay', { min: 0, max: 1_000_000_000_000, fieldId: 'grossSalary' });
    const fedTaxRate = readNumber(inputs.fedTaxPercent ?? 12, 'The tax rate', { min: 0, max: 100, fieldId: 'fedTaxPercent' }) / 100;
    const symbol = pdfCurrencyLabel(inputs.currency);

    const fedTax = gross * fedTaxRate;
    const socSec = gross * 0.062;
    const medicare = gross * 0.0145;
    const totalDeductions = fedTax + socSec + medicare;
    const netPay = Math.max(0, gross - totalDeductions);

    page.drawRectangle({ x: 30, y: height - 40, width: width - 60, height: 4, color: rgb(0.06, 0.38, 0.99) });
    page.drawText('EMPLOYEE EARNINGS STATEMENT (PAY STUB)', { x: 30, y: height - 70, size: 14, font: fontBold });

    page.drawText(fitText(font, `Company: ${employer}`, 10, 330), { x: 30, y: height - 100, size: 10, font });
    page.drawText(fitText(font, `Employee: ${employee}`, 10, 330), { x: 30, y: height - 115, size: 10, font });
    page.drawText(`Period Ending: ${new Date().toLocaleDateString()}`, { x: width - 180, y: height - 100, size: 10, font });

    let curY = height - 150;
    page.drawText(`Gross Earnings: ${symbol}${gross.toFixed(2)}`, { x: 30, y: curY, size: 11, font: fontBold });
    curY -= 25;
    page.drawText(`Federal Income Tax: -${symbol}${fedTax.toFixed(2)}`, { x: 30, y: curY, size: 10, font });
    curY -= 15;
    page.drawText(`Social Security (6.2%): -${symbol}${socSec.toFixed(2)}`, { x: 30, y: curY, size: 10, font });
    curY -= 15;
    page.drawText(`Medicare (1.45%): -${symbol}${medicare.toFixed(2)}`, { x: 30, y: curY, size: 10, font });
    curY -= 25;
    page.drawText(`NET TAKE-HOME PAY: ${symbol}${netPay.toFixed(2)}`, { x: 30, y: curY, size: 14, font: fontBold, color: rgb(0.06, 0.38, 0.99) });

    const pdfBytes = await doc.save();
    const dataUrl = uint8ArrayToDataUrl(pdfBytes);

    return {
      employer,
      employee,
      gross,
      netPay,
      deductions: totalDeductions,
      dataUrl,
      downloadFilename: `paystub-${employee.toLowerCase().replace(/\s+/g, '-')}.pdf`
    };
  },
  livePreview(inputs: Record<string, any>) {
    try {
      const gross = readNumber(inputs.grossSalary ?? 3500, 'The gross pay', { min: 0, max: 1_000_000_000_000, fieldId: 'grossSalary' });
      const rate = readNumber(inputs.fedTaxPercent ?? 12, 'The tax rate', { min: 0, max: 100, fieldId: 'fedTaxPercent' }) / 100;
      const fed = gross * rate;
      const soc = gross * 0.062;
      const medi = gross * 0.0145;
      const net = Math.max(0, gross - (fed + soc + medi));
      return {
        customViewer: 'document-sheet',
        customData: {
          title: 'EARNINGS STATEMENT (PAY STUB)',
          symbol: currencySymbol(inputs.currency),
          parties: [{ label: 'Company', name: String(inputs.employer || 'Employer Corp') }, { label: 'Employee', name: String(inputs.employee || 'Employee') }],
          meta: [],
          lines: [{ description: 'Gross earnings', amount: gross }],
          totals: [
            { label: 'Federal income tax', value: -fed },
            { label: 'Social Security (6.2%)', value: -soc },
            { label: 'Medicare (1.45%)', value: -medi },
            { label: 'Net take-home', value: net, strong: true }
          ]
        }
      };
    } catch {
      return null;
    }
  },
  present(output) {
    return {
      headline: `Net Take-Home Pay: ${money(output.netPay, output.currency, 2, 2)}`,
      customViewer: 'document-sheet',
      customData: {
        title: 'EARNINGS STATEMENT (PAY STUB)',
        symbol: currencySymbol(output.currency),
        parties: [{ label: 'Company', name: output.employer }, { label: 'Employee', name: output.employee }],
        meta: [],
        lines: [{ description: 'Gross earnings', amount: output.gross }],
        totals: [
          { label: 'Total deductions', value: -output.deductions },
          { label: 'Net take-home', value: output.netPay, strong: true }
        ]
      },
      subheadline: `Gross: ${money(output.gross, output.currency, 2, 2)} • Total Deductions: ${money(output.deductions, output.currency, 2, 2)}`,
      badge: 'Pay Stub',
      preview: {
        type: 'pdf',
        dataUrl: output.dataUrl
      },
      download: {
        filename: output.downloadFilename,
        content: output.dataUrl,
        mimeType: 'application/pdf'
      },
      details: [
        { label: 'Employer', value: output.employer },
        { label: 'Employee', value: output.employee },
        { label: 'Gross Pay', value: money(output.gross, output.currency, 2, 2) },
        { label: 'Total Deductions', value: money(output.deductions, output.currency, 2, 2) },
        { label: 'Net Take-Home', value: money(output.netPay, output.currency, 2, 2) }
      ]
    };
  }
});

// 4. HTML Email Signature Generator
export const htmlEmailSignatureGeneratorTool = defineTool({
  id: 'html-email-signature-generator',
  slug: 'html-email-signature-generator',
  title: 'HTML Email Signature Generator',
  summary: 'Create polished, cross-client HTML email signatures compatible with Gmail, Outlook, and Apple Mail.',
  category: 'Business & Creators',
  categoryId: 'business-creators',
  status: 'ready',
  inputs: [
    {
      id: 'fullName',
      label: 'Full Name',
      type: 'text',
      defaultValue: 'Alex Morgan',
      required: true
    },
    {
      id: 'jobTitle',
      label: 'Job Title',
      type: 'text',
      defaultValue: 'Principal Staff Architect',
      required: true
    },
    {
      id: 'companyName',
      label: 'Company / Organization',
      type: 'text',
      defaultValue: 'Apex Systems Global',
      required: true
    },
    {
      id: 'email',
      label: 'Email Address',
      type: 'text',
      defaultValue: 'alex@apexsystems.com',
      required: true
    },
    {
      id: 'phone',
      label: 'Phone Number',
      type: 'text',
      defaultValue: '+1 (555) 392-8472'
    },
    {
      id: 'website',
      label: 'Website URL',
      type: 'text',
      defaultValue: 'https://apexsystems.com'
    }
  ],
  examples: [
    {
      label: 'Standard Corporate Signature',
      values: {
        fullName: 'Alex Morgan',
        jobTitle: 'Principal Staff Architect',
        companyName: 'Apex Systems Global',
        email: 'alex@apexsystems.com',
        phone: '+1 (555) 392-8472',
        website: 'https://apexsystems.com'
      }
    }
  ],
  run(inputs) {
    const name = String(inputs.fullName || 'Alex Morgan');
    const title = String(inputs.jobTitle || 'Executive');
    const company = String(inputs.companyName || 'Enterprise');
    const email = String(inputs.email || 'alex@example.com');
    const phone = String(inputs.phone || '');
    const web = String(inputs.website || '');

    const html = `<table cellpadding="0" cellspacing="0" border="0" style="font-family: Arial, sans-serif; font-size: 13px; color: #333333; line-height: 1.4;">
  <tr>
    <td style="padding-right: 14px; vertical-align: top; border-right: 2px solid #0F62FE;">
      <div style="font-weight: bold; font-size: 15px; color: #111827;">${name}</div>
      <div style="color: #6B7280; font-size: 12px; margin-top: 2px;">${title}</div>
      <div style="font-weight: 600; color: #0F62FE; font-size: 12px; margin-top: 2px;">${company}</div>
    </td>
    <td style="padding-left: 14px; vertical-align: middle;">
      <div><a href="mailto:${email}" style="color: #0F62FE; text-decoration: none;">${email}</a></div>
      ${phone ? `<div><span style="color: #6B7280;">Tel:</span> ${phone}</div>` : ''}
      ${web ? `<div><a href="${web}" style="color: #6B7280; text-decoration: none;">${web.replace(/^https?:\/\//, '')}</a></div>` : ''}
    </td>
  </tr>
</table>`;

    return {
      htmlSignature: html,
      name,
      title,
      company
    };
  },
  present(output) {
    return {
      headline: `Signature for ${output.name}`,
      subheadline: `${output.title} at ${output.company}`,
      badge: 'Email Signature',
      textResult: output.htmlSignature,
      copyText: output.htmlSignature,
      details: [
        { label: 'Full Name', value: output.name },
        { label: 'Title', value: output.title },
        { label: 'Company', value: output.company }
      ]
    };
  }
});

// 5. Countdown Timer with Alarm Presets
export const countdownTimerTool = defineTool({
  id: 'countdown-timer-with-alarm-presets',
  slug: 'countdown-timer-with-alarm-presets',
  title: 'Countdown Timer with Alarm Presets',
  summary: 'In-browser precision countdown timer with customizable quick-select minute presets and chime alerts.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'durationMinutes',
      label: 'Timer Duration (Minutes)',
      type: 'number',
      unit: 'min',
      defaultValue: 5,
      min: 1,
      max: 180,
      required: true
    },
    {
      id: 'alarmSound',
      label: 'Alarm Sound Preset',
      type: 'select',
      defaultValue: 'chime',
      options: [
        { label: 'Gentle Chime', value: 'chime' },
        { label: 'Digital Bell', value: 'bell' },
        { label: 'Beep Alert', value: 'beep' }
      ]
    }
  ],
  examples: [
    { label: '5 Minute Timer', values: { durationMinutes: 5, alarmSound: 'chime' } },
    { label: '25 Minute Pomodoro', values: { durationMinutes: 25, alarmSound: 'bell' } }
  ],
  run(inputs) {
    const mins = Math.max(1, Math.min(180, Number(inputs.durationMinutes ?? 5)));
    const totalSec = mins * 60;
    const formatted = `${String(mins).padStart(2, '0')}:00`;

    const presets = [
      { label: '1m', minutes: 1, desc: 'Quick Check' },
      { label: '3m', minutes: 3, desc: 'Tea / Boiling' },
      { label: '5m', minutes: 5, desc: 'Quick Break' },
      { label: '10m', minutes: 10, desc: 'Standup' },
      { label: '15m', minutes: 15, desc: 'Break' },
      { label: '25m', minutes: 25, desc: 'Pomodoro' },
      { label: '30m', minutes: 30, desc: 'Meeting' },
      { label: '45m', minutes: 45, desc: 'Deep Work' },
      { label: '60m', minutes: 60, desc: '1 Hour' }
    ];

    return {
      durationMinutes: mins,
      durationSeconds: totalSec,
      formattedTarget: formatted,
      alarmSound: String(inputs.alarmSound || 'chime'),
      status: 'Ready',
      presets
    };
  },
  present(output) {
    return {
      headline: `Timer Set: ${output.formattedTarget} (${output.durationMinutes} Minutes)`,
      subheadline: `Alarm Sound: ${output.alarmSound} • Ready to start in browser`,
      badge: `${output.durationMinutes}m Ready`,
      customViewer: 'countdown-timer',
      details: [
        { label: 'Target Duration', value: `${output.durationMinutes} minutes (${output.durationSeconds} seconds)` },
        { label: 'Formatted Display', value: output.formattedTarget },
        { label: 'Selected Alarm', value: output.alarmSound }
      ],
      copyText: `Timer: ${output.formattedTarget}`
    };
  }
});

// 6. Pomodoro Focus Timer
export const pomodoroFocusTimerTool = defineTool({
  id: 'pomodoro-focus-timer',
  slug: 'pomodoro-focus-timer',
  title: 'Pomodoro Focus Timer',
  summary: 'Track 25-minute focused work intervals with structured short and long break cycles.',
  category: 'Business & Creators',
  categoryId: 'business-creators',
  status: 'ready',
  inputs: [
    {
      id: 'workDuration',
      label: 'Work Session Duration (Minutes)',
      type: 'number',
      unit: 'min',
      defaultValue: 25,
      min: 10,
      max: 60,
      required: true
    },
    {
      id: 'breakDuration',
      label: 'Short Break Duration (Minutes)',
      type: 'number',
      unit: 'min',
      defaultValue: 5,
      min: 1,
      max: 30
    },
    {
      id: 'cycles',
      label: 'Cycles Before Long Break',
      type: 'number',
      defaultValue: 4,
      min: 1,
      max: 10
    }
  ],
  examples: [
    { label: 'Classic 25/5 Pomodoro (4 Cycles)', values: { workDuration: 25, breakDuration: 5, cycles: 4 } }
  ],
  run(inputs) {
    const w = Math.max(10, Math.min(60, Number(inputs.workDuration ?? 25)));
    const b = Math.max(1, Math.min(30, Number(inputs.breakDuration ?? 5)));
    const c = Math.max(1, Math.min(10, Number(inputs.cycles ?? 4)));

    const workSec = w * 60;
    const breakSec = b * 60;
    const longBreakSec = 15 * 60;
    const totalEstMins = (w * c) + (b * (c - 1)) + 15;

    return {
      workDurationSeconds: workSec,
      breakDurationSeconds: breakSec,
      longBreakDurationSeconds: longBreakSec,
      cycles: c,
      totalEstimatedTimeMinutes: totalEstMins,
      status: 'Ready'
    };
  },
  present(output) {
    return {
      headline: `Focus Sprint: ${Math.round(output.workDurationSeconds / 60)}m Work / ${Math.round(output.breakDurationSeconds / 60)}m Break`,
      subheadline: `${output.cycles} Cycles Planned • Total Session: ~${output.totalEstimatedTimeMinutes} minutes`,
      badge: 'Pomodoro',
      customViewer: 'pomodoro-timer',
      details: [
        { label: 'Work Interval', value: `${Math.round(output.workDurationSeconds / 60)} minutes` },
        { label: 'Short Break', value: `${Math.round(output.breakDurationSeconds / 60)} minutes` },
        { label: 'Long Break', value: `${Math.round(output.longBreakDurationSeconds / 60)} minutes` },
        { label: 'Planned Cycles', value: String(output.cycles) }
      ],
      copyText: `Pomodoro Cycle: ${Math.round(output.workDurationSeconds / 60)}m work / ${Math.round(output.breakDurationSeconds / 60)}m break`
    };
  }
});
