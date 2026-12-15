/**
 * Date, Time & Calendar Engines (Section 3.1 & 3.3)
 * Exact calendar arithmetic, leap-year safety, and Intl world timezone conversion.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import { calculatePregnancyDueDate } from '../../core/archetypes';
import { resolveDateToken } from '../../core/date-tokens';

// 1. Pregnancy Due Date & Milestone Calculator
export const pregnancyDueDateTool = defineTool({
  id: 'pregnancy-due-date-milestone-calculator',
  slug: 'pregnancy-due-date-milestone-calculator',
  title: 'Pregnancy Due Date & Milestone Calculator',
  summary: "Calculate your estimated baby due date and trimester milestones based on Naegele's rule.",
  category: 'Genetics, Medicine & Health',
  categoryId: 'genetics-medicine-health',
  status: 'ready',
  inputs: [
    {
      id: 'lastPeriodDate',
      label: 'First Day of Last Period (LMP)',
      type: 'date',
      defaultValue: '@today-70',
      required: true,
      help: 'The date your last menstrual period began'
    },
    {
      id: 'cycleLength',
      label: 'Average Cycle Length',
      type: 'number',
      unit: 'days',
      defaultValue: 28,
      min: 20,
      max: 45,
      required: true,
      inputMode: 'numeric',
      help: 'Typical cycle is 28 days'
    }
  ],
  examples: [
    { label: '10 weeks along, 28-day cycle', values: { lastPeriodDate: '@today-70', cycleLength: 28 } },
    { label: '20 weeks along, 32-day cycle', values: { lastPeriodDate: '@today-140', cycleLength: 32 } }
  ],
  run(inputs) {
    const lmp = String(inputs.lastPeriodDate || '');
    // Naegele's rule assumes a 28-day cycle. Ovulation, and so the due date, moves one day for every day
    // the cycle is longer or shorter than that.
    const cycle = Math.min(45, Math.max(20, Number(inputs.cycleLength) || 28));
    const offsetDays = cycle - 28;
    const start = new Date(lmp);
    const adjusted = Number.isNaN(start.getTime()) || offsetDays === 0
      ? lmp
      : new Date(start.getTime() + offsetDays * 86400000).toISOString().split('T')[0];
    const base = calculatePregnancyDueDate(adjusted);
    // A pregnancy lasts about 40 weeks: say so plainly instead of reporting "99 weeks" or a trimester for a past date.
    const startsInFuture = !Number.isNaN(start.getTime()) && start.getTime() > Date.now();
    const result = startsInFuture
      ? { ...base, gestationalAge: 'that date is in the future', trimester: 'Not started yet', daysRemaining: base.daysRemaining }
      : base.currentWeek > 42
        ? { ...base, gestationalAge: 'that date is more than 42 weeks ago, past a full-term pregnancy', trimester: 'Past the due date', daysRemaining: 0 }
        : base;
    return { ...result, lmpDate: Number.isNaN(start.getTime()) ? result.lmpDate : lmp, cycleLength: cycle, adjustedDays: offsetDays };
  },
  present(output) {
    return {
      headline: `Estimated Due Date: ${output.dueDateFormatted}`,
      subheadline: `Current Gestational Progress: ${output.gestationalAge}`,
      badge: output.trimester,
      details: [
        { label: 'Estimated Due Date', value: output.dueDateFormatted },
        { label: 'Gestational Age', value: output.gestationalAge },
        { label: 'Current Trimester', value: output.trimester },
        { label: 'LMP Date Recorded', value: output.lmpDate },
        {
          label: 'Cycle length',
          value: output.adjustedDays === 0
            ? '28 days (standard, no adjustment)'
            : `${output.cycleLength} days (due date moved ${Math.abs(output.adjustedDays)} day${Math.abs(output.adjustedDays) === 1 ? '' : 's'} ${output.adjustedDays > 0 ? 'later' : 'earlier'})`
        }
      ],
      copyText: `Estimated Due Date: ${output.dueDateFormatted} (${output.gestationalAge})`
    };
  }
});

// 2. Days Until Date Counter
export const daysUntilDateTool = defineTool({
  id: 'days-until-date-counter',
  slug: 'days-until-date-counter',
  title: 'Days Until Date Counter',
  summary: 'Measure the exact calendar days, business days, and weeks between today and any future/past date, or between two dates.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'targetDate',
      label: 'Target Date',
      type: 'date',
      defaultValue: '@today+30',
      required: true,
      help: 'Date to count down to or measure distance from'
    },
    {
      id: 'startDate',
      label: 'Count from (leave empty for today)',
      type: 'date',
      defaultValue: '',
      help: 'Empty means today'
    }
  ],
  examples: [
    { label: '30 days from today', values: { targetDate: '@today+30', startDate: '' } },
    { label: '100 days from today', values: { targetDate: '@today+100', startDate: '' } }
  ],
  run(inputs) {
    const todayStr = resolveDateToken('@today') as string;
    const targetStr = String(inputs.targetDate || todayStr);
    const startStr = inputs.startDate ? String(inputs.startDate) : todayStr;
    const start = new Date(startStr);
    const target = new Date(targetStr);

    if (isNaN(start.getTime()) || isNaN(target.getTime())) {
      throw new ToolUserError('Invalid Date', 'Please provide valid dates in YYYY-MM-DD format.', 'Select valid calendar dates.', 'targetDate');
    }

    const diffMs = target.getTime() - start.getTime();
    const isPast = diffMs < 0;
    const absDiffMs = Math.abs(diffMs);
    const totalDays = Math.round(absDiffMs / (1000 * 60 * 60 * 24));
    const weeks = Math.floor(totalDays / 7);
    const remDays = totalDays % 7;
    const hours = totalDays * 24;

    return {
      startDate: startStr,
      targetDate: targetStr,
      totalDays,
      weeks,
      remainingDays: remDays,
      hours,
      isPast
    };
  },
  present(output) {
    const prefix = output.isPast ? `${output.totalDays} Days Ago` : `${output.totalDays} Days Remaining`;
    return {
      headline: prefix,
      subheadline: `${output.startDate} to ${output.targetDate} (${output.weeks} weeks and ${output.remainingDays} days)`,
      badge: `${output.totalDays} Days`,
      details: [
        { label: 'Total Calendar Days', value: `${output.totalDays} days` },
        { label: 'Full Weeks', value: `${output.weeks} weeks` },
        { label: 'Remaining Days', value: `${output.remainingDays} days` },
        { label: 'Total Hours', value: `${output.hours} hours` },
        { label: 'From Date', value: output.startDate },
        { label: 'Target Date', value: output.targetDate }
      ],
      copyText: `${output.totalDays} Days (${output.weeks}w ${output.remainingDays}d) between ${output.startDate} and ${output.targetDate}`
    };
  }
});

// Alias for date-distance-day-counter
export const dateDistanceTool = daysUntilDateTool;


/** Offset (ms) of a time zone from UTC at a given instant. */
export function zoneOffsetMs(at: Date, zone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(at);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - Math.floor(at.getTime() / 1000) * 1000;
}

/**
 * The instant at which the wall clock in `zone` reads the typed time. Accepts "15:30" (today in that zone),
 * "2026-03-01 15:30", "2026-03-01T15:30", or a full ISO stamp with Z / offset (used as is). Null if unreadable.
 */
function zonedTimeToDate(text: string, zone: string): Date | null {
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(text) && /\d{4}-\d{2}-\d{2}T/.test(text)) {
    const d = new Date(text);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  let y: number, mo: number, d: number, h: number, mi: number;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?$/.exec(text);
  const t = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (m) { [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]; h = Number(m[4] ?? 0); mi = Number(m[5] ?? 0); }
  else if (t) {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date()).split('-').map(Number);
    [y, mo, d] = today; h = Number(t[1]); mi = Number(t[2]);
  } else return null;
  if (h > 23 || mi > 59 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let result = guess - zoneOffsetMs(new Date(guess), zone);
  result = guess - zoneOffsetMs(new Date(result), zone); // second pass settles daylight-saving edges
  return new Date(result);
}

// 3. Time Zone Converter & World Clock
export const timeZoneConverterTool = defineTool({
  id: 'time-zone-converter',
  slug: 'time-zone-converter',
  title: 'Time Zone Converter & World Clock',
  summary: 'Accurately convert dates and meeting times across global international time zones.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'dateTime',
      label: 'Date & Time',
      type: 'datetime',
      defaultValue: '',
      placeholder: 'Empty = right now',
      help: 'The time in the source time zone. Leave empty for right now, or type 15:30, or 2026-03-01 15:30.'
    },
    {
      id: 'sourceZone',
      label: 'Source Time Zone',
      type: 'select',
      defaultValue: 'UTC',
      options: [
        { label: 'UTC (Coordinated Universal Time)', value: 'UTC' },
        { label: 'America/New_York (Eastern Time - US)', value: 'America/New_York' },
        { label: 'America/Los_Angeles (Pacific Time - US)', value: 'America/Los_Angeles' },
        { label: 'Europe/London (GMT/BST)', value: 'Europe/London' },
        { label: 'Europe/Berlin (Central Europe)', value: 'Europe/Berlin' },
        { label: 'Asia/Kolkata (IST - India)', value: 'Asia/Kolkata' },
        { label: 'Asia/Tokyo (JST - Japan)', value: 'Asia/Tokyo' },
        { label: 'Australia/Sydney (AEST/AEDT)', value: 'Australia/Sydney' }
      ]
    },
    {
      id: 'targetZone',
      label: 'Target Time Zone',
      type: 'select',
      defaultValue: 'Asia/Kolkata',
      options: [
        { label: 'Asia/Kolkata (IST - India)', value: 'Asia/Kolkata' },
        { label: 'America/New_York (Eastern Time - US)', value: 'America/New_York' },
        { label: 'America/Los_Angeles (Pacific Time - US)', value: 'America/Los_Angeles' },
        { label: 'Europe/London (GMT/BST)', value: 'Europe/London' },
        { label: 'Europe/Berlin (Central Europe)', value: 'Europe/Berlin' },
        { label: 'Asia/Tokyo (JST - Japan)', value: 'Asia/Tokyo' },
        { label: 'Australia/Sydney (AEST/AEDT)', value: 'Australia/Sydney' },
        { label: 'UTC (Coordinated Universal Time)', value: 'UTC' }
      ]
    }
  ],
  examples: [
    { label: 'Right now in London, in India', values: { dateTime: '', sourceZone: 'Europe/London', targetZone: 'Asia/Kolkata' } },
    { label: 'New York 9:00 AM to Tokyo', values: { dateTime: '09:00', sourceZone: 'America/New_York', targetZone: 'Asia/Tokyo' } }
  ],
  run(inputs) {
    const src = String(inputs.sourceZone || 'UTC');
    const tgt = String(inputs.targetZone || 'Asia/Kolkata');
    const dt = String(inputs.dateTime || '').trim();
    const date = dt ? zonedTimeToDate(dt, src) : new Date();
    if (!date) throw new ToolUserError('Check the time', 'That time is not valid.', 'Try 15:30, or 2026-03-01 15:30, or leave it empty for right now.', 'dateTime');

    const srcFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: src,
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: true, timeZoneName: 'short'
    }).format(date);

    const tgtFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tgt,
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: true, timeZoneName: 'short'
    }).format(date);

    return {
      sourceDate: dt || 'now',
      sourceZone: src,
      sourceFormatted: srcFmt,
      targetZone: tgt,
      targetFormatted: tgtFmt,
      isoTimestamp: date.toISOString()
    };
  },
  present(output) {
    return {
      headline: `Target Time: ${output.targetFormatted}`,
      subheadline: `Converted from ${output.sourceFormatted} (${output.sourceZone}) to ${output.targetZone}`,
      badge: output.targetZone,
      details: [
        { label: 'Source Time', value: output.sourceFormatted },
        { label: 'Source Zone', value: output.sourceZone },
        { label: 'Target Time', value: output.targetFormatted },
        { label: 'Target Zone', value: output.targetZone }
      ],
      copyText: `${output.targetFormatted} (${output.targetZone})`
    };
  }
});
