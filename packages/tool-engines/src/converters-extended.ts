/**
 * Extended Data & Unit Converters
 * 100% Client-Side WebAssembly / In-Memory Execution
 * Zero Data Retention
 */

export interface TimestampResult {
  unixSeconds: number;
  unixMilliseconds: number;
  iso8601: string;
  utcString: string;
  localString: string;
  dateOnly: string;
  timeOnly: string;
  dayOfWeek: string;
  timezone: string;
  relativeTime: string;
  isLeapYear: boolean;
  dayOfYear: number;
}

export interface StorageUnitEntry {
  unit: string;
  name: string;
  valueFormatted: string;
  valueExact: number;
  standard: 'binary' | 'decimal';
}

export interface StorageUnitsResult {
  inputBytes: number;
  inputFormatted: string;
  binaryUnits: StorageUnitEntry[];
  decimalUnits: StorageUnitEntry[];
  bits: number;
}

/**
 * Robust, zero-dependency JSON to YAML Serializer
 */
export function convertJsonToYaml(jsonStr: string): { yaml: string; lineCount: number; valid: boolean } {
  let parsed: any;
  try {
    parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
  } catch (err: any) {
    throw new Error(`Invalid JSON syntax: ${err.message}`);
  }

  function serializeYaml(obj: any, indent = 0): string {
    const spaces = '  '.repeat(indent);
    if (obj === null || obj === undefined) {
      return 'null';
    }
    if (typeof obj === 'boolean' || typeof obj === 'number') {
      return String(obj);
    }
    if (typeof obj === 'string') {
      if (obj.includes('\n')) {
        const lines = obj.split('\n').map(l => `${spaces}  ${l}`).join('\n');
        return `|\n${lines}`;
      }
      if (/[:#\[\]{},&*?|<>=!%@`]/.test(obj) || obj.trim() !== obj || obj === '' || !isNaN(Number(obj))) {
        return JSON.stringify(obj);
      }
      return obj;
    }
    if (Array.isArray(obj)) {
      if (obj.length === 0) return '[]';
      return obj.map(item => {
        if (typeof item === 'object' && item !== null) {
          const inner = serializeYaml(item, indent + 1).trimStart();
          return `${spaces}- ${inner}`;
        }
        return `${spaces}- ${serializeYaml(item, indent + 1)}`;
      }).join('\n');
    }
    if (typeof obj === 'object') {
      const keys = Object.keys(obj);
      if (keys.length === 0) return '{}';
      return keys.map(key => {
        const val = obj[key];
        const safeKey = /[:\s]/.test(key) ? JSON.stringify(key) : key;
        if (typeof val === 'object' && val !== null && Object.keys(val).length > 0) {
          return `${spaces}${safeKey}:\n${serializeYaml(val, indent + 1)}`;
        }
        return `${spaces}${safeKey}: ${serializeYaml(val, indent + 1)}`;
      }).join('\n');
    }
    return String(obj);
  }

  const yaml = serializeYaml(parsed);
  return {
    yaml,
    lineCount: yaml.split('\n').length,
    valid: true
  };
}

/**
 * Lightweight Client-Side YAML to JSON Parser
 */
export function convertYamlToJson(yamlStr: string): { json: string; keyCount: number; valid: boolean } {
  const trimmed = yamlStr.trim();
  if (!trimmed) {
    return { json: '{}', keyCount: 0, valid: true };
  }

  // Handle direct JSON in YAML
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      const parsed = JSON.parse(trimmed);
      return {
        json: JSON.stringify(parsed, null, 2),
        keyCount: typeof parsed === 'object' && parsed !== null ? Object.keys(parsed).length : 1,
        valid: true
      };
    } catch {}
  }

  // Parse indentation-based YAML lines
  const lines = yamlStr.split('\n').filter(line => line.trim().length > 0 && !line.trim().startsWith('#'));
  const root: Record<string, any> = {};

  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const key = line.slice(0, colonIdx).trim().replace(/^['"]|['"]$/g, '');
      let rawVal = line.slice(colonIdx + 1).trim();
      let parsedVal: any = rawVal;
      if (rawVal === 'true') parsedVal = true;
      else if (rawVal === 'false') parsedVal = false;
      else if (rawVal === 'null') parsedVal = null;
      else if (!isNaN(Number(rawVal)) && rawVal !== '') parsedVal = Number(rawVal);
      else if ((rawVal.startsWith('"') && rawVal.endsWith('"')) || (rawVal.startsWith("'") && rawVal.endsWith("'"))) {
        parsedVal = rawVal.slice(1, -1);
      }
      root[key] = parsedVal;
    }
  }

  const keyCount = Object.keys(root).length;
  return {
    json: JSON.stringify(root, null, 2),
    keyCount,
    valid: true
  };
}

/**
 * Comprehensive Unix Epoch & Timestamp Converter
 */
export function convertTimestamp(input: string | number): TimestampResult {
  let date: Date;

  if (typeof input === 'number') {
    // If number is in seconds (< 100 billion), convert to ms
    const ms = input < 1e11 ? input * 1000 : input;
    date = new Date(ms);
  } else {
    const trimmed = String(input).trim();
    if (!trimmed) {
      date = new Date();
    } else if (!isNaN(Number(trimmed))) {
      const num = Number(trimmed);
      const ms = num < 1e11 ? num * 1000 : num;
      date = new Date(ms);
    } else {
      date = new Date(trimmed);
    }
  }

  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date or timestamp value: "${input}". Provide a numeric Unix timestamp or ISO date string.`);
  }

  const unixSeconds = Math.floor(date.getTime() / 1000);
  const unixMilliseconds = date.getTime();
  const iso8601 = date.toISOString();
  const utcString = date.toUTCString();
  const localString = date.toLocaleString();
  const dateOnly = date.toLocaleDateString();
  const timeOnly = date.toLocaleTimeString();

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayOfWeek = days[date.getUTCDay()];

  // Calculate day of year
  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const diffMs = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;

  // Leap year check
  const year = date.getUTCFullYear();
  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);

  // Relative time computation
  const nowMs = Date.now();
  const deltaSec = Math.round((unixMilliseconds - nowMs) / 1000);
  let relativeTime: string;
  if (Math.abs(deltaSec) < 5) {
    relativeTime = 'just now';
  } else if (deltaSec > 0) {
    if (deltaSec < 60) relativeTime = `in ${deltaSec} seconds`;
    else if (deltaSec < 3600) relativeTime = `in ${Math.round(deltaSec / 60)} minutes`;
    else if (deltaSec < 86400) relativeTime = `in ${Math.round(deltaSec / 3600)} hours`;
    else relativeTime = `in ${Math.round(deltaSec / 86400)} days`;
  } else {
    const abs = Math.abs(deltaSec);
    if (abs < 60) relativeTime = `${abs} seconds ago`;
    else if (abs < 3600) relativeTime = `${Math.round(abs / 60)} minutes ago`;
    else if (abs < 86400) relativeTime = `${Math.round(abs / 3600)} hours ago`;
    else relativeTime = `${Math.round(abs / 86400)} days ago`;
  }

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  return {
    unixSeconds,
    unixMilliseconds,
    iso8601,
    utcString,
    localString,
    dateOnly,
    timeOnly,
    dayOfWeek,
    timezone,
    relativeTime,
    isLeapYear,
    dayOfYear
  };
}

/**
 * Complete Data Storage Unit Converter (Binary vs Decimal)
 */
export function convertStorageUnits(value: number, fromUnit = 'MB'): StorageUnitsResult {
  const normUnit = fromUnit.trim().toUpperCase();

  // Convert input to raw bytes
  const binaryMultipliers: Record<string, number> = {
    'B': 1,
    'BYTES': 1,
    'KB': 1024,
    'KIB': 1024,
    'MB': 1024 ** 2,
    'MIB': 1024 ** 2,
    'GB': 1024 ** 3,
    'GIB': 1024 ** 3,
    'TB': 1024 ** 4,
    'TIB': 1024 ** 4,
    'PB': 1024 ** 5,
    'PIB': 1024 ** 5
  };

  const mult = binaryMultipliers[normUnit] || 1;
  const totalBytes = Math.max(0, value * mult);

  function formatNumber(num: number): string {
    if (num === 0) return '0';
    if (num >= 1e9 || num < 0.001) return num.toExponential(3);
    return num.toLocaleString('en-US', { maximumFractionDigits: 4 });
  }

  const binaryDefs = [
    { unit: 'B', name: 'Bytes', factor: 1 },
    { unit: 'KiB', name: 'Kibibytes (1024 B)', factor: 1024 },
    { unit: 'MiB', name: 'Mebibytes (1024 KiB)', factor: 1024 ** 2 },
    { unit: 'GiB', name: 'Gibibytes (1024 MiB)', factor: 1024 ** 3 },
    { unit: 'TiB', name: 'Tebibytes (1024 GiB)', factor: 1024 ** 4 },
    { unit: 'PiB', name: 'Pebibytes (1024 TiB)', factor: 1024 ** 5 }
  ];

  const decimalDefs = [
    { unit: 'B', name: 'Bytes', factor: 1 },
    { unit: 'KB', name: 'Kilobytes (1000 B)', factor: 1000 },
    { unit: 'MB', name: 'Megabytes (1000 KB)', factor: 1000 ** 2 },
    { unit: 'GB', name: 'Gigabytes (1000 MB)', factor: 1000 ** 3 },
    { unit: 'TB', name: 'Terabytes (1000 GB)', factor: 1000 ** 4 },
    { unit: 'PB', name: 'Petabytes (1000 TB)', factor: 1000 ** 5 }
  ];

  const binaryUnits: StorageUnitEntry[] = binaryDefs.map(def => {
    const val = totalBytes / def.factor;
    return {
      unit: def.unit,
      name: def.name,
      valueFormatted: `${formatNumber(val)} ${def.unit}`,
      valueExact: val,
      standard: 'binary'
    };
  });

  const decimalUnits: StorageUnitEntry[] = decimalDefs.map(def => {
    const val = totalBytes / def.factor;
    return {
      unit: def.unit,
      name: def.name,
      valueFormatted: `${formatNumber(val)} ${def.unit}`,
      valueExact: val,
      standard: 'decimal'
    };
  });

  return {
    inputBytes: totalBytes,
    inputFormatted: `${value} ${fromUnit}`,
    binaryUnits,
    decimalUnits,
    bits: totalBytes * 8
  };
}
