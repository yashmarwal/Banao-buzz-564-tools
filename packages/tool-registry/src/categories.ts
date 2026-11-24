import type { ToolCategory, ToolItem } from '@banao/shared-types';

/**
 * Public taxonomy.
 *
 * The catalog is curated around what people actually search for: documents,
 * images, writing, developer utilities, money maths, unit conversion, business
 * paperwork and everyday helpers. Every tool in `tools-data.ts` carries one of
 * these eight ids as its `categoryId`, so this file is the single source of
 * truth for grouping, navigation and sitemaps.
 */
export const TOOL_CATEGORIES: ToolCategory[] = [
  {
    id: 'pdf',
    title: 'PDF & Documents',
    part: 1,
    description: 'Merge, split, compress, sign, convert and OCR PDF files locally.',
    iconName: 'FileText',
    toolCount: 0
  },
  {
    id: 'image',
    title: 'Image & Media',
    part: 1,
    description: 'Compress, resize, crop and convert photos — plus thumbnails and palettes.',
    iconName: 'Image',
    toolCount: 0
  },
  {
    id: 'text',
    title: 'Text & Writing',
    part: 1,
    description: 'Count, clean, compare, reformat and grade text in one place.',
    iconName: 'Type',
    toolCount: 0
  },
  {
    id: 'developer',
    title: 'Developer Tools',
    part: 1,
    description: 'JSON, SQL, hashes, tokens, regex, CIDR, cron and code converters.',
    iconName: 'Terminal',
    toolCount: 0
  },
  {
    id: 'calculator',
    title: 'Calculators & Finance',
    part: 1,
    description: 'Loans, salary, tax, profit, health and everyday maths with verified formulas.',
    iconName: 'Calculator',
    toolCount: 0
  },
  {
    id: 'converter',
    title: 'Converters & Units',
    part: 1,
    description: 'Temperature, distance, weight, volume, time zones and currencies.',
    iconName: 'ArrowLeftRight',
    toolCount: 0
  },
  {
    id: 'business',
    title: 'Business & Marketing',
    part: 2,
    description: 'Invoices, receipts, resumes, signatures, QR codes and campaign links.',
    iconName: 'Briefcase',
    toolCount: 0
  },
  {
    id: 'everyday',
    title: 'Productivity & Everyday',
    part: 2,
    description: 'Timers, pickers, planners and small helpers for daily life.',
    iconName: 'Sparkles',
    toolCount: 0
  }
];

export type UserCategoryId =
  | 'pdf'
  | 'image'
  | 'text'
  | 'developer'
  | 'calculator'
  | 'converter'
  | 'business'
  | 'everyday';

export interface UserCategory {
  id: UserCategoryId;
  title: string;
  name: string;
  description: string;
  iconName: string;
  badgeColor: string;
}

export const USER_CATEGORIES: UserCategory[] = [
  {
    id: 'pdf',
    title: 'PDF',
    name: 'PDF & Documents',
    description: 'Merge, split, compress, sign and convert documents without uploading them.',
    iconName: 'FileText',
    badgeColor: 'red'
  },
  {
    id: 'image',
    title: 'Image',
    name: 'Image & Media',
    description: 'Compress, resize, crop and convert images, plus thumbnails and colour palettes.',
    iconName: 'Image',
    badgeColor: 'blue'
  },
  {
    id: 'text',
    title: 'Text',
    name: 'Text & Writing',
    description: 'Word counts, cleanup, diffs, case conversion and readability checks.',
    iconName: 'Type',
    badgeColor: 'emerald'
  },
  {
    id: 'developer',
    title: 'Developer',
    name: 'Developer Tools',
    description: 'Format JSON and SQL, decode tokens, hash strings and inspect networks.',
    iconName: 'Terminal',
    badgeColor: 'indigo'
  },
  {
    id: 'calculator',
    title: 'Calculators',
    name: 'Calculators & Finance',
    description: 'Loans, interest, salary, tax, percentages and health calculators.',
    iconName: 'Calculator',
    badgeColor: 'amber'
  },
  {
    id: 'converter',
    title: 'Converters',
    name: 'Converters & Units',
    description: 'Convert units, temperatures, lengths, weights, time zones and currencies.',
    iconName: 'ArrowLeftRight',
    badgeColor: 'teal'
  },
  {
    id: 'business',
    title: 'Business',
    name: 'Business & Marketing',
    description: 'Invoices, receipts, resumes, email signatures, QR codes and UTM links.',
    iconName: 'Briefcase',
    badgeColor: 'violet'
  },
  {
    id: 'everyday',
    title: 'Everyday',
    name: 'Productivity & Everyday',
    description: 'Focus timers, random pickers, planners and quick daily helpers.',
    iconName: 'Sparkles',
    badgeColor: 'rose'
  }
];

const USER_CATEGORY_IDS = new Set<string>(USER_CATEGORIES.map(category => category.id));

/**
 * Category resolution is explicit: each catalog entry stores its group id.
 * Anything without a known id falls back to the closest sensible group instead
 * of silently landing in a bucket nobody browses.
 */
export function getUserCategoryForTool(tool: ToolItem): UserCategoryId {
  const id = (tool.categoryId || '').toLowerCase();
  if (USER_CATEGORY_IDS.has(id)) return id as UserCategoryId;

  const s = (tool.slug || '').toLowerCase();
  if (s.includes('pdf') || s.includes('ocr')) return 'pdf';
  if (/image|jpg|png|webp|svg|gif|heic|avif|color|palette/.test(s)) return 'image';
  if (/json|sql|base64|hash|jwt|uuid|regex|cidr|chmod|cron|yaml|docker|git/.test(s)) return 'developer';
  if (/convert|converter|-to-/.test(s)) return 'converter';
  if (/calc|tax|salary|loan|mortgage|tip|bmi|gpa|interest/.test(s)) return 'calculator';
  if (/invoice|resume|signature|qr|barcode|utm/.test(s)) return 'business';
  if (/count|word|text|markdown|diff|slug/.test(s)) return 'text';
  return 'everyday';
}
