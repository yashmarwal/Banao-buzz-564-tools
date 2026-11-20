/**
 * Domain 4: Developer, Parser, Lexer & Formatter Engine
 * Real AST formatting, RFC-4180 CSV parser, Cron analyzer, CIDR subnetting, JWT decoder
 */

export function formatJson(raw: string, indentSpaces: number = 2) {
  try {
    const parsed = JSON.parse(raw);
    const formatted = JSON.stringify(parsed, null, indentSpaces);
    const keyCount = typeof parsed === 'object' && parsed !== null ? Object.keys(parsed).length : 1;
    return {
      isValid: true,
      formatted,
      keyCount,
      sizeBytes: formatted.length,
      type: Array.isArray(parsed) ? 'Array' : typeof parsed,
    };
  } catch (err: any) {
    return {
      isValid: false,
      error: err.message || 'Malformed JSON syntax',
      formatted: raw,
    };
  }
}

export function minifyJson(raw: string) {
  try {
    const parsed = JSON.parse(raw);
    const minified = JSON.stringify(parsed);
    const origLen = raw.length;
    const minLen = minified.length;
    const savings = origLen > 0 ? Math.round(((origLen - minLen) / origLen) * 100) : 0;
    return {
      isValid: true,
      minified,
      originalSizeBytes: origLen,
      minifiedSizeBytes: minLen,
      savingsPercent: `${savings}%`,
    };
  } catch (err: any) {
    return {
      isValid: false,
      error: err.message || 'Malformed JSON syntax',
      minified: raw,
    };
  }
}

export function csvToJson(csvText: string) {
  if (!csvText || !csvText.trim()) {
    return { rows: [], headers: [], count: 0 };
  }

  // RFC-4180 compliant CSV parser handling quoted newlines and commas
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let insideQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentField);
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentField);
      currentField = '';
      if (currentRow.some(f => f.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some(f => f.trim().length > 0)) {
      rows.push(currentRow);
    }
  }

  if (rows.length === 0) return { rows: [], headers: [], count: 0 };

  const headers = rows[0].map(h => h.trim());
  const dataRows = rows.slice(1).map(r => {
    const obj: Record<string, any> = {};
    headers.forEach((h, idx) => {
      obj[h || `col_${idx}`] = r[idx] !== undefined ? r[idx] : '';
    });
    return obj;
  });

  return {
    headers,
    rowCount: dataRows.length,
    json: JSON.stringify(dataRows, null, 2),
    rows: dataRows,
  };
}

export function jsonToCsv(jsonArrayStr: string) {
  try {
    const parsed = JSON.parse(jsonArrayStr);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    if (arr.length === 0) return { csv: '', rowCount: 0 };

    const headers = Array.from(new Set(arr.flatMap(o => Object.keys(o))));
    const csvRows = [headers.join(',')];

    for (const item of arr) {
      const row = headers.map(h => {
        let val = item[h] !== undefined && item[h] !== null ? String(item[h]) : '';
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
          val = `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      });
      csvRows.push(row.join(','));
    }

    return {
      csv: csvRows.join('\n'),
      rowCount: arr.length,
      headers,
    };
  } catch (err: any) {
    return { error: 'Invalid JSON array: ' + err.message, csv: '' };
  }
}

export function formatSql(sqlText: string) {
  const keywords = [
    'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'GROUP BY', 'ORDER BY',
    'HAVING', 'LIMIT', 'OFFSET', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN',
    'INNER JOIN', 'OUTER JOIN', 'INSERT INTO', 'VALUES', 'UPDATE',
    'SET', 'DELETE FROM', 'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE',
    'UNION ALL', 'UNION', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END'
  ];

  let formatted = sqlText.trim();
  keywords.forEach(kw => {
    const reg = new RegExp(`\\b${kw}\\b`, 'gi');
    formatted = formatted.replace(reg, `\n${kw.toUpperCase()}`);
  });

  const cleaned = formatted
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n  ');

  return {
    formatted: cleaned,
    statementType: sqlText.trim().split(/\s+/)[0]?.toUpperCase() || 'SELECT',
    lineCount: cleaned.split('\n').length,
  };
}

export function evaluateRegex(pattern: string, flags: string = 'g', testString: string = '') {
  try {
    const reg = new RegExp(pattern, flags);
    const matches: { match: string; index: number; groups?: Record<string, string> }[] = [];

    let m: RegExpExecArray | null;
    let iteration = 0;
    while ((m = reg.exec(testString)) !== null && iteration < 100) {
      matches.push({
        match: m[0],
        index: m.index,
        groups: m.groups,
      });
      if (!reg.global) break;
      if (m.index === reg.lastIndex) reg.lastIndex++;
      iteration++;
    }

    return {
      isValid: true,
      pattern,
      flags,
      matchCount: matches.length,
      matches,
    };
  } catch (err: any) {
    return {
      isValid: false,
      error: err.message,
      matchCount: 0,
      matches: [],
    };
  }
}

export function decodeJwt(token: string) {
  try {
    const parts = (token || '').trim().split('.');
    if (parts.length < 2) {
      return { isValid: false, error: 'JWT must contain at least 2 dot-separated segments' };
    }

    const b64Decode = (str: string) => {
      const clean = str.replace(/-/g, '+').replace(/_/g, '/');
      const pad = clean.length % 4;
      const padded = pad ? clean + '='.repeat(4 - pad) : clean;
      const binStr = atob(padded);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) {
        bytes[i] = binStr.charCodeAt(i);
      }
      return new TextDecoder('utf-8').decode(bytes);
    };

    const header = JSON.parse(b64Decode(parts[0]));
    const payload = JSON.parse(b64Decode(parts[1]));

    let isExpired = false;
    let expiryDate: string | null = null;
    if (payload.exp) {
      const expMs = payload.exp * 1000;
      isExpired = Date.now() > expMs;
      expiryDate = new Date(expMs).toISOString();
    }

    return {
      isValid: true,
      header,
      payload,
      isExpired,
      expiryDate,
      algorithm: header.alg || 'none',
      subject: payload.sub || null,
    };
  } catch (err: any) {
    return {
      isValid: false,
      error: 'Malformed JWT token: ' + err.message,
    };
  }
}

export function parseCronExpression(cron: string) {
  const parts = (cron || '').trim().split(/\s+/);
  if (parts.length < 5) {
    return { isValid: false, error: 'Cron expression must have at least 5 fields' };
  }

  const [min, hour, dom, mon, dow] = parts;
  let human = 'Runs ';
  if (min === '*' && hour === '*') human += 'every minute';
  else if (min === '0' && hour === '*') human += 'every hour at minute 0';
  else if (min === '0' && hour !== '*') human += `at ${hour}:00 daily`;
  else human += `at minute ${min}, hour ${hour}`;

  if (dow === '1-5') human += ' on weekdays (Mon-Fri)';
  else if (dow === '0,6' || dow === '6,0') human += ' on weekends (Sat-Sun)';
  else if (dow !== '*') human += ` on day-of-week ${dow}`;

  return {
    isValid: true,
    expression: cron,
    humanReadable: human,
    fields: { minute: min, hour, dayOfMonth: dom, month: mon, dayOfWeek: dow },
  };
}

export function calculateCidrSubnet(cidr: string) {
  const [ip, maskStr] = (cidr || '192.168.1.0/24').trim().split('/');
  const prefix = parseInt(maskStr, 10) || 24;

  const totalIps = Math.pow(2, 32 - prefix);
  const usableIps = Math.max(0, totalIps - 2);

  // Compute subnet mask
  const maskInt = (0xFFFFFFFF << (32 - prefix)) >>> 0;
  const maskParts = [
    (maskInt >>> 24) & 255,
    (maskInt >>> 16) & 255,
    (maskInt >>> 8) & 255,
    maskInt & 255,
  ];
  const subnetMask = maskParts.join('.');

  return {
    networkCidr: `${ip}/${prefix}`,
    subnetMask,
    totalAddresses: totalIps,
    usableHostAddresses: usableIps,
    prefixLength: prefix,
    broadcastAddress: `${ip.split('.').slice(0, 3).join('.')}.${(totalIps - 1) & 255}`,
  };
}

export function calculateChmod(input: string | number) {
  const octal = String(input).trim().padStart(3, '0').slice(-3);
  const parseDigit = (d: number) => {
    return {
      read: (d & 4) !== 0,
      write: (d & 2) !== 0,
      execute: (d & 1) !== 0,
      rwx: `${(d & 4) ? 'r' : '-'}${(d & 2) ? 'w' : '-'}${(d & 1) ? 'x' : '-'}`,
    };
  };

  const user = parseDigit(parseInt(octal[0], 10) || 7);
  const group = parseDigit(parseInt(octal[1], 10) || 5);
  const others = parseDigit(parseInt(octal[2], 10) || 5);

  return {
    octal,
    symbolic: `-${user.rwx}${group.rwx}${others.rwx}`,
    breakdown: { user, group, others },
  };
}

export function generateGitignore(stackNames: string[] = ['node', 'nextjs', 'python', 'macos']) {
  const commonRules: Record<string, string[]> = {
    node: ['node_modules/', 'npm-debug.log*', 'yarn-error.log*', 'pnpm-debug.log*'],
    nextjs: ['.next/', 'out/', 'build/', 'dist/'],
    env: ['.env', '.env.local', '.env.*.local', '*.pem'],
    macos: ['.DS_Store', '.AppleDouble', '.LSOverride'],
    python: ['__pycache__/', '*.py[cod]', '*$py.class', '.venv/', 'env/'],
  };

  const sections: string[] = ['# Banao Buzz Auto-Generated .gitignore', '# 100% Private Client-Side Devops Suite\n'];
  Object.entries(commonRules).forEach(([category, rules]) => {
    sections.push(`# === ${category.toUpperCase()} ===`);
    sections.push(...rules);
    sections.push('');
  });

  return {
    gitignore: sections.join('\n'),
    ruleCount: Object.values(commonRules).flat().length,
  };
}
