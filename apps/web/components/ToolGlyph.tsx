'use client';

import React from 'react';
import {
  FileText, FileImage, FileType2, FileCode2, FileSpreadsheet, FilePlus2,
  Images, ImagePlus, Merge, Scissors, Minimize2, ArrowRightLeft, ArrowLeftRight,
  Type, AlignLeft, Terminal, Calculator, Briefcase, Sparkles, Zap, QrCode,
  Receipt, Percent, Landmark, Wallet, KeyRound, CaseSensitive, Braces, Regex,
  Palette, Scaling, CalendarDays, Binary, Hash, Lock, ShieldCheck, Code2,
  Crop, RotateCw, Smartphone, TrendingUp, Youtube, Globe, Music,
  Files, PenLine, Stamp, ListOrdered, Info, LayoutTemplate, Trash2,
  Highlighter, Eraser, Presentation, Mail, ReceiptText, ClipboardList,
  Clock, NotebookPen, Image as ImageIcon
} from 'lucide-react';
import { ToolItem } from '@banao/shared-types';
import { getUserCategoryForTool, UserCategoryId } from '@banao/tool-registry';

export type Glyph = React.ComponentType<{ className?: string; size?: number | string; strokeWidth?: number }>;

const CATEGORY_GLYPHS: Record<UserCategoryId, Glyph> = {
  pdf: FileText,
  image: ImageIcon,
  text: Type,
  developer: Terminal,
  calculator: Calculator,
  converter: ArrowLeftRight,
  business: Briefcase,
  everyday: Sparkles
};

/**
 * Exact slug → icon for tools whose names share a prefix (every PDF tool starts
 * with "pdf-"), so one category does not show thirteen identical documents.
 */
const SLUG_GLYPHS: Record<string, Glyph> = {
  'pdf-merger': Merge,
  'pdf-splitter': Scissors,
  'pdf-compressor': Minimize2,
  'pdf-rotate-pages': RotateCw,
  'pdf-delete-pages': Trash2,
  'pdf-page-reorder-duplicate': ListOrdered,
  'pdf-e-signature-pad': PenLine,
  'pdf-add-text-watermark': Stamp,
  'pdf-add-image-logo-watermark': ImagePlus,
  'pdf-highlighter-underline-strikethrough': Highlighter,
  'pdf-true-text-redactor': Eraser,
  'pdf-image-extractor': Images,
  'pdf-to-jpg-converter': FileImage,
  'pdf-to-png-converter': ImageIcon,
  'pdf-to-powerpoint-converter': Presentation,
  'pdf-to-plain-text-converter': AlignLeft,
  'pdf-to-markdown-converter': FileType2,
  'markdown-to-pdf-converter': FileCode2,
  'email-to-pdf-converter': Mail,
  'images-png-heic-to-pdf-converter': FilePlus2,
  'gst-vat-invoice-generator': ReceiptText,
  'payment-receipt-generator-with-paid-stamp': Receipt,
  'freelance-project-quote-proposal-pdf-builder': ClipboardList,
  'billable-time-tracker-timesheet-csv-pdf-exporter': Clock,
  'meeting-agenda-action-item-minutes-builder': NotebookPen,

  'image-compressor': Minimize2,
  'image-resizer': Scaling,
  'image-cropper': Crop,
  'image-flipper-rotator': RotateCw,
  'image-color-picker': Palette,
  'gif-maker-from-images': Images,
  'gps-photo-stamper': Stamp,
  'image-watermark-eraser': Eraser,
  'jpg-png-converter': FileImage,
  'webp-to-jpg-png-svg-converter': Images,
  'png-svg-converter': FileImage,
  'bulk-image-format-converter': Images,
  'linkedin-profile-frame-editor': ImagePlus
};

/** Token → icon rules, checked in order after the exact slug map. */
const TOKEN_RULES: Array<[string[], Glyph]> = [
  [['merge', 'combine', 'join'], Merge],
  [['split', 'separate'], Scissors],
  [['compress', 'shrink', 'optimize'], Minimize2],
  [['extract', 'extractor'], Images],
  [['rotate'], RotateCw],
  [['crop'], Crop],
  [['resize', 'resizer', 'scale'], Scaling],
  [['favicon'], Globe],
  [['qr', 'barcode'], QrCode],
  [['upi', 'payment'], Smartphone],
  [['invoice', 'receipt', 'quote', 'estimate'], Receipt],
  [['payslip', 'pay', 'stub'], Wallet],
  [['salary', 'wage', 'income'], Wallet],
  [['gst', 'vat', 'tax', 'discount', 'tip'], Percent],
  [['loan', 'mortgage', 'emi', 'amortization'], Landmark],
  [['roi', 'interest', 'growth', 'compound', 'investment'], TrendingUp],
  [['watermark'], Stamp],
  [['sign', 'signature'], PenLine],
  [['organize', 'reorder', 'sort'], ListOrdered],
  [['metadata', 'info'], Info],
  [['header', 'footer'], LayoutTemplate],
  [['protect', 'unlock', 'permission'], Lock],
  [['page', 'pages'], Files],
  [['password'], KeyRound],
  [['hash', 'md5', 'sha'], Hash],
  [['encrypt', 'cipher', 'aes'], Lock],
  [['jwt', 'token'], ShieldCheck],
  [['case', 'uppercase', 'lowercase', 'title'], CaseSensitive],
  [['word', 'character', 'letter', 'counter'], Type],
  [['json', 'yaml', 'xml', 'toml'], Braces],
  [['regex'], Regex],
  [['color', 'palette', 'gradient'], Palette],
  [['date', 'timestamp', 'age', 'countdown', 'time'], CalendarDays],
  [['base64', 'binary', 'hex'], Binary],
  [['svg', 'png', 'jpg', 'jpeg', 'webp', 'image', 'photo', 'img'], FileImage],
  [['excel', 'csv', 'spreadsheet'], FileSpreadsheet],
  [['youtube', 'video'], Youtube],
  [['audio', 'mp3', 'wav'], Music],
  [['markdown', 'lorem', 'text', 'slug'], FileType2],
  [['code', 'css', 'html', 'js', 'sql', 'uuid'], Code2],
  [['pdf'], FileText]
];

/** True when a slug token is the rule word or a form of it (merge / merger). */
function matchesToken(token: string, key: string): boolean {
  if (token === key) return true;
  if (key.length < 3) return false;
  return token.startsWith(key) || token.endsWith(key);
}

/** Distinct per-tool icon; falls back to the category glyph. */
export function getToolGlyph(tool: Pick<ToolItem, 'slug' | 'title' | 'category'>): Glyph {
  const slug = String(tool.slug || '').toLowerCase();
  const exact = SLUG_GLYPHS[slug];
  if (exact) return exact;

  const tokens = slug.split(/[^a-z0-9]+/).filter(Boolean);

  for (const [keys, glyph] of TOKEN_RULES) {
    if (keys.some((key) => tokens.some((token) => matchesToken(token, key)))) return glyph;
  }

  const category = String(tool.category || '');
  if (/pdf|document/i.test(category)) return FileText;
  if (/image|photo|design/i.test(category)) return ImageIcon;
  if (/text|writing/i.test(category)) return Type;
  if (/developer|code|data/i.test(category)) return Terminal;
  if (/calculat|financ|math/i.test(category)) return Calculator;
  if (/convert/i.test(category)) return ArrowRightLeft;
  if (/business/i.test(category)) return Briefcase;

  return CATEGORY_GLYPHS[getUserCategoryForTool(tool as ToolItem)] || Zap;
}
