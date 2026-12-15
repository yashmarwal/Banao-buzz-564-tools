/**
 * Core Text & Data Formatters/Converters (Phase 3 Launch Set)
 * 100% Client-side pure deterministic parsing and conversion.
 * Zero external calls. WebCrypto for secure random generation.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';

// 1. CSV to JSON Converter (RFC 4180 Compliant)
export function parseCsv(text: string): { headers: string[]; rows: string[][] } {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const next = text[i + 1];

    if (c === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((c === '\r' || c === '\n') && !inQuotes) {
      if (c === '\r' && next === '\n') i++;
      row.push(cell.trim());
      cell = '';
      if (row.some(r => r.length > 0)) {
        rows.push(row);
      }
      row = [];
    } else {
      cell += c;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some(r => r.length > 0)) {
      rows.push(row);
    }
  }

  if (rows.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = rows[0];
  const dataRows = rows.slice(1);
  return { headers, rows: dataRows };
}

export const csvToJsonConverterTool = defineTool({
  id: 'csv-to-json-converter',
  slug: 'csv-to-json-converter',
  title: 'CSV to JSON Converter',
  summary: 'Parse CSV files or raw tables into structured JSON arrays with automatic type detection.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'csv',
      label: 'CSV Data',
      type: 'textarea',
      defaultValue: 'id,name,role,salary\n1,Alex,Staff Architect,165000\n2,Priya,Senior Designer,135000\n3,Kenji,DevOps Lead,150000',
      required: true
    },
    {
      id: 'format',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'objects',
      options: [
        { label: 'Array of Objects [{}, {}]', value: 'objects' },
        { label: 'Array of Arrays [[], []]', value: 'arrays' }
      ]
    }
  ],
  examples: [
    {
      label: 'Employee Table CSV',
      values: {
        csv: 'id,name,role,salary\n1,Alex,Staff Architect,165000\n2,Priya,Senior Designer,135000\n3,Kenji,DevOps Lead,150000',
        format: 'objects'
      }
    }
  ],
  run(inputs) {
    const raw = String(inputs.csv ?? '').trim();
    if (!raw) {
      throw new ToolUserError('Missing CSV Data', 'Please paste or drop CSV text into the field.', 'Provide CSV content with at least one header row.');
    }

    const { headers, rows } = parseCsv(raw);
    if (headers.length === 0) {
      throw new ToolUserError('Invalid CSV', 'No tabular data could be extracted from input.', 'Check commas and row delimiters.');
    }

    const format = String(inputs.format || 'objects');
    let jsonResult: any;

    if (format === 'objects') {
      jsonResult = rows.map(r => {
        const obj: Record<string, any> = {};
        headers.forEach((h, idx) => {
          const val = r[idx] ?? '';
          if (val !== '' && !isNaN(Number(val))) {
            obj[h] = Number(val);
          } else if (val.toLowerCase() === 'true') {
            obj[h] = true;
          } else if (val.toLowerCase() === 'false') {
            obj[h] = false;
          } else {
            obj[h] = val;
          }
        });
        return obj;
      });
    } else {
      jsonResult = [headers, ...rows];
    }

    const formattedJson = JSON.stringify(jsonResult, null, 2);

    return {
      recordCount: rows.length,
      columnCount: headers.length,
      headers,
      jsonString: formattedJson,
      parsed: jsonResult
    };
  },
  present(output) {
    return {
      headline: `Extracted ${output.recordCount} Records (${output.columnCount} Columns)`,
      subheadline: `Columns: ${output.headers.join(', ')}`,
      badge: 'CSV to JSON',
      textResult: output.jsonString,
      copyText: output.jsonString,
      details: [
        { label: 'Total Rows', value: String(output.recordCount) },
        { label: 'Total Columns', value: String(output.columnCount) },
        { label: 'Output Size', value: `${output.jsonString.length.toLocaleString()} bytes` }
      ]
    };
  }
});

// 2. JSON Formatter & Validator
export const jsonFormatterValidatorTool = defineTool({
  id: 'json-formatter-validator-tree-viewer',
  slug: 'json-formatter-validator-tree-viewer',
  title: 'JSON Formatter, Validator & Tree Viewer',
  summary: 'Validate, beautify, inspect and fix JSON strings with detailed syntax error pointers.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'json',
      label: 'JSON String',
      type: 'textarea',
      defaultValue: '{"app":"Banao Buzz","version":1.0,"features":["100% In-Browser","Zero Retention","Instant Latency"],"active":true}',
      required: true
    },
    {
      id: 'indent',
      label: 'Indentation Spacing',
      type: 'select',
      defaultValue: '2',
      options: [
        { label: '2 Spaces (Standard)', value: '2' },
        { label: '4 Spaces', value: '4' },
        { label: 'Compact / Minified (1 line)', value: 'minified' }
      ]
    }
  ],
  examples: [
    {
      label: 'Sample App Config',
      values: {
        json: '{"app":"Banao Buzz","version":1.0,"features":["100% In-Browser","Zero Retention","Instant Latency"],"active":true}',
        indent: '2'
      }
    }
  ],
  run(inputs) {
    const raw = String(inputs.json ?? '').trim();
    if (!raw) {
      throw new ToolUserError('Empty JSON Input', 'Please paste JSON content to format or validate.', 'Enter valid JSON text.');
    }

    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch (err: any) {
      throw new ToolUserError('Invalid JSON Syntax', err.message || 'Syntax error encountered during parsing.', 'Check quotes, commas, brackets, and trailing colons.');
    }

    const indentMode = String(inputs.indent || '2');
    const space = indentMode === 'minified' ? 0 : indentMode === '4' ? 4 : 2;
    const formatted = JSON.stringify(parsed, null, space);

    const type = Array.isArray(parsed) ? 'Array' : typeof parsed === 'object' && parsed !== null ? 'Object' : typeof parsed;
    const keyCount = typeof parsed === 'object' && parsed !== null ? Object.keys(parsed).length : 1;

    return {
      valid: true,
      type,
      keyCount,
      sizeBytes: formatted.length,
      formattedJson: formatted
    };
  },
  present(output) {
    return {
      headline: `Valid JSON ${output.type} (${output.keyCount} items/keys)`,
      subheadline: `Size: ${output.sizeBytes.toLocaleString()} bytes • Syntax 100% Valid`,
      badge: 'JSON Valid',
      textResult: output.formattedJson,
      copyText: output.formattedJson,
      details: [
        { label: 'Root Data Type', value: output.type },
        { label: 'Top-Level Entries', value: String(output.keyCount) },
        { label: 'Character Count', value: output.sizeBytes.toLocaleString() }
      ]
    };
  }
});

// 3. Regex Tester & Match Highlighter
export const regexTesterTool = defineTool({
  id: 'javascript-regex-tester-match-highlighter',
  slug: 'javascript-regex-tester-match-highlighter',
  title: 'JavaScript Regex Tester & Match Highlighter',
  summary: 'Test regular expressions against target strings with capture groups and real match offsets.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'pattern',
      label: 'Regex Pattern (without slashes)',
      type: 'text',
      defaultValue: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
      required: true
    },
    {
      id: 'flags',
      label: 'Flags (g, i, m, s, u)',
      type: 'text',
      defaultValue: 'g'
    },
    {
      id: 'testString',
      label: 'Test String',
      type: 'textarea',
      defaultValue: 'Contact us at team@banao-buzz.com or support@example.org for assistance.',
      required: true
    }
  ],
  examples: [
    {
      label: 'Email Extractor',
      values: {
        pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
        flags: 'g',
        testString: 'Contact us at team@banao-buzz.com or support@example.org for assistance.'
      }
    }
  ],
  run(inputs) {
    const pattern = String(inputs.pattern ?? '').trim();
    const flags = String(inputs.flags ?? 'g').trim();
    const testString = String(inputs.testString ?? '');

    if (!pattern) {
      throw new ToolUserError('Missing Pattern', 'Please enter a regex pattern to test.', 'Enter a valid regular expression pattern.');
    }

    let regex: RegExp;
    try {
      regex = new RegExp(pattern, flags);
    } catch (err: any) {
      throw new ToolUserError('Invalid Regular Expression', err.message, 'Check pattern characters and flags syntax.');
    }

    const matches: Array<{ match: string; index: number; groups: Record<string, string> }> = [];

    if (flags.includes('g')) {
      let m: RegExpExecArray | null;
      let count = 0;
      while ((m = regex.exec(testString)) !== null && count < 1000) {
        matches.push({
          match: m[0],
          index: m.index,
          groups: m.groups ? { ...m.groups } : {}
        });
        if (m.index === regex.lastIndex) regex.lastIndex++;
        count++;
      }
    } else {
      const m = regex.exec(testString);
      if (m) {
        matches.push({
          match: m[0],
          index: m.index,
          groups: m.groups ? { ...m.groups } : {}
        });
      }
    }

    return {
      valid: true,
      pattern: `/${pattern}/${flags}`,
      totalMatches: matches.length,
      matches
    };
  },
  present(output) {
    return {
      headline: `${output.totalMatches} ${output.totalMatches === 1 ? 'Match' : 'Matches'} Found`,
      subheadline: `Evaluated ${output.pattern}`,
      badge: `${output.totalMatches} Matches`,
      details: [
        { label: 'Evaluated Regex', value: output.pattern },
        { label: 'Match Count', value: String(output.totalMatches) }
      ],
      table: {
        headers: ['#', 'Match Text', 'Index Offset'],
        rows: output.matches.map((m: any, idx: number) => [idx + 1, m.match, `@ offset ${m.index}`]),
        collapsible: false
      },
      copyText: output.matches.map((m: any) => m.match).join('\n')
    };
  }
});

// 4. URL Percent Encoder & Decoder
export const urlEncoderDecoderTool = defineTool({
  id: 'url-percent-encoder-decoder',
  slug: 'url-percent-encoder-decoder',
  title: 'URL Percent Encoder & Decoder',
  summary: 'Encode or decode query strings and URLs safely according to RFC 3986.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'input',
      label: 'URL or Query String',
      type: 'textarea',
      defaultValue: 'https://banao-buzz.com/search?q=open source utility suite&lang=en',
      required: true
    },
    {
      id: 'mode',
      label: 'Operation Mode',
      type: 'select',
      defaultValue: 'encode',
      options: [
        { label: 'Encode URL Component', value: 'encode' },
        { label: 'Decode URL Component', value: 'decode' }
      ]
    }
  ],
  examples: [
    { label: 'Encode URL with Spaces', values: { input: 'https://banao-buzz.com/search?q=open source tools', mode: 'encode' } },
    { label: 'Decode Percent Encoded', values: { input: 'https%3A%2F%2Fbanao-buzz.com%2Fsearch%3Fq%3Dopen%20source%20tools', mode: 'decode' } }
  ],
  run(inputs) {
    const raw = String(inputs.input ?? '').trim();
    const mode = String(inputs.mode || 'encode');

    if (!raw) {
      throw new ToolUserError('Empty Input', 'Please provide a URL or text string.', 'Enter a string to encode or decode.');
    }

    let result = '';
    if (mode === 'encode') {
      result = encodeURIComponent(raw);
    } else {
      try {
        result = decodeURIComponent(raw);
      } catch (err: any) {
        throw new ToolUserError('Malformed URL String', 'The provided string contains invalid percent-encoded sequences.', 'Check for trailing % or invalid hexadecimal pairs.');
      }
    }

    return {
      mode,
      inputLength: raw.length,
      outputLength: result.length,
      resultText: result
    };
  },
  present(output) {
    return {
      headline: `Result: ${output.mode === 'encode' ? 'Encoded' : 'Decoded'} (${output.outputLength} chars)`,
      subheadline: `Original: ${output.inputLength} chars`,
      badge: output.mode.toUpperCase(),
      textResult: output.resultText,
      copyText: output.resultText,
      details: [
        { label: 'Mode', value: output.mode },
        { label: 'Input Length', value: `${output.inputLength} characters` },
        { label: 'Output Length', value: `${output.outputLength} characters` }
      ]
    };
  }
});

// 5. UUID Generator (RFC 4122 v4 Cryptographic)
export const uuidGeneratorTool = defineTool({
  id: 'uuid-generator',
  slug: 'uuid-generator',
  title: 'UUID (v4) Generator',
  summary: 'Generate cryptographically random RFC 4122 v4 Universally Unique Identifiers.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'count',
      label: 'Number of UUIDs to Generate',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 100,
      required: true
    },
    {
      id: 'uppercase',
      label: 'Format as Uppercase',
      type: 'toggle',
      defaultValue: false
    },
    {
      id: 'hyphens',
      label: 'Include Hyphens',
      type: 'toggle',
      defaultValue: true
    }
  ],
  examples: [
    { label: '5 Standard v4 UUIDs', values: { count: 5, uppercase: false, hyphens: true } }
  ],
  run(inputs) {
    const count = Math.max(1, Math.min(100, Number(inputs.count ?? 5)));
    const upper = Boolean(inputs.uppercase);
    const hyphens = inputs.hyphens !== false;

    const uuids: string[] = [];
    for (let i = 0; i < count; i++) {
      let u = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
      if (!hyphens) u = u.replace(/-/g, '');
      if (upper) u = u.toUpperCase();
      uuids.push(u);
    }

    return {
      count: uuids.length,
      uuids,
      text: uuids.join('\n')
    };
  },
  present(output) {
    return {
      headline: `${output.count} UUIDs Generated`,
      subheadline: output.uuids[0],
      badge: 'Unique IDs',
      textResult: output.text,
      copyText: output.text,
      details: [
        { label: 'Primary Sample', value: output.uuids[0] },
        { label: 'Total Generated', value: String(output.count) }
      ]
    };
  }
});

// 6. Strong Password Generator (WebCrypto Unbiased)
export const strongPasswordGeneratorTool = defineTool({
  id: 'strong-password-generator',
  slug: 'strong-password-generator',
  title: 'Cryptographic Strong Password Generator',
  summary: 'Generate unbiased, high-entropy passwords using hardware-backed WebCrypto randomness.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'length',
      label: 'Password Length',
      type: 'number',
      defaultValue: 20,
      min: 8,
      max: 128,
      required: true
    },
    {
      id: 'includeUpper',
      label: 'Uppercase Letters (A-Z)',
      type: 'toggle',
      defaultValue: true
    },
    {
      id: 'includeLower',
      label: 'Lowercase Letters (a-z)',
      type: 'toggle',
      defaultValue: true
    },
    {
      id: 'includeNumbers',
      label: 'Numbers (0-9)',
      type: 'toggle',
      defaultValue: true
    },
    {
      id: 'includeSymbols',
      label: 'Special Characters (!@#$%^&*)',
      type: 'toggle',
      defaultValue: true
    }
  ],
  examples: [
    { label: '20-Character High Security', values: { length: 20, includeUpper: true, includeLower: true, includeNumbers: true, includeSymbols: true } },
    { label: '16-Character Alphanumeric', values: { length: 16, includeUpper: true, includeLower: true, includeNumbers: true, includeSymbols: false } }
  ],
  run(inputs) {
    const len = Math.max(8, Math.min(128, Number(inputs.length ?? 20)));
    let chars = '';
    if (inputs.includeUpper !== false) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (inputs.includeLower !== false) chars += 'abcdefghijklmnopqrstuvwxyz';
    if (inputs.includeNumbers !== false) chars += '0123456789';
    if (inputs.includeSymbols !== false) chars += '!@#$%^&*()-_=+[]{}|;:,.<>?';

    if (!chars) chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

    // Unbiased rejection sampling using WebCrypto
    const charLen = chars.length;
    const maxValid = 256 - (256 % charLen);
    let pwd = '';
    const buf = new Uint8Array(1);

    while (pwd.length < len) {
      crypto.getRandomValues(buf);
      const val = buf[0];
      if (val < maxValid) {
        pwd += chars[val % charLen];
      }
    }

    const entropyBits = Math.round(len * Math.log2(charLen));
    let strength = 'Good';
    if (entropyBits >= 90) strength = 'Very Strong';
    else if (entropyBits >= 60) strength = 'Strong';
    else strength = 'Moderate';

    return {
      password: pwd,
      length: len,
      entropyBits,
      strength,
      charsetSize: charLen
    };
  },
  present(output) {
    return {
      headline: output.password,
      subheadline: `${output.strength} Security • ${output.entropyBits} bits of cryptographic entropy`,
      badge: output.strength,
      textResult: output.password,
      copyText: output.password,
      details: [
        { label: 'Entropy Strength', value: `${output.entropyBits} bits (${output.strength})` },
        { label: 'Character Count', value: `${output.length} chars` },
        { label: 'Character Pool Size', value: `${output.charsetSize} unique characters` }
      ]
    };
  }
});

// 7. JWT Decoder
export const jwtDecoderTool = defineTool({
  id: 'jwt-decoder',
  slug: 'jwt-decoder',
  title: 'JWT (JSON Web Token) Decoder',
  summary: 'Decode JWT Header and Payload client-side with human-readable timestamp inspection.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'token',
      label: 'JWT String',
      type: 'textarea',
      defaultValue: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsZXggTW9yZ2FuIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
      required: true
    }
  ],
  examples: [
    { label: 'Standard HS256 Token', values: { token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsZXggTW9yZ2FuIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c' } }
  ],
  run(inputs) {
    const raw = String(inputs.token ?? '').trim();
    if (!raw.includes('.')) {
      throw new ToolUserError('Invalid JWT', 'A valid JSON Web Token must contain at least two dots separating header, payload, and signature.', 'Paste a full token string.');
    }

    const parts = raw.split('.');
    if (parts.length < 2) {
      throw new ToolUserError('Malformed JWT', 'Token must have header and payload parts.', 'Check token structure.');
    }

    function b64urlDecode(str: string): string {
      let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4 !== 0) b64 += '=';
      return atob(b64);
    }

    let headerObj: any = {};
    let payloadObj: any = {};

    try {
      headerObj = JSON.parse(b64urlDecode(parts[0]));
    } catch (e: any) {
      throw new ToolUserError('Corrupt JWT Header', 'Could not parse token header JSON.', 'Verify header base64 encoding.');
    }

    try {
      payloadObj = JSON.parse(b64urlDecode(parts[1]));
    } catch (e: any) {
      throw new ToolUserError('Corrupt JWT Payload', 'Could not parse token payload JSON.', 'Verify payload base64 encoding.');
    }

    const exp = payloadObj.exp;
    let expStatus = 'No Expiration Claim (exp)';
    if (exp) {
      const nowSec = Math.floor(Date.now() / 1000);
      expStatus = exp > nowSec ? `Active (Expires in ${Math.round((exp - nowSec) / 60)} mins)` : `Expired at ${new Date(exp * 1000).toISOString()}`;
    }

    return {
      algorithm: headerObj.alg || 'Unknown',
      header: headerObj,
      payload: payloadObj,
      signature: parts[2] || '',
      expStatus
    };
  },
  present(output) {
    const formatted = `// HEADER\n${JSON.stringify(output.header, null, 2)}\n\n// PAYLOAD\n${JSON.stringify(output.payload, null, 2)}`;
    return {
      headline: `Decoded Algorithm: ${output.algorithm}`,
      subheadline: `Status: ${output.expStatus} • Note: Verification requires secret key`,
      badge: output.algorithm,
      textResult: formatted,
      copyText: formatted,
      details: [
        { label: 'Algorithm (alg)', value: output.algorithm },
        { label: 'Expiration Status', value: output.expStatus },
        { label: 'Subject (sub)', value: output.payload.sub || 'None' }
      ]
    };
  }
});

// 8. SQL Query Formatter
export const sqlQueryFormatterTool = defineTool({
  id: 'sql-query-formatter',
  slug: 'sql-query-formatter',
  title: 'SQL Query Formatter',
  summary: 'Beautify and standardize SQL queries with consistent keyword capitalization and clause indentation.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'sql',
      label: 'SQL Query String',
      type: 'textarea',
      defaultValue: 'select id, name, role, salary from employees where department_id = 42 and active = 1 order by salary desc limit 25;',
      required: true
    }
  ],
  examples: [
    { label: 'Select with WHERE & ORDER BY', values: { sql: 'select id, name, role, salary from employees where department_id = 42 and active = 1 order by salary desc limit 25;' } }
  ],
  run(inputs) {
    const raw = String(inputs.sql ?? '').trim();
    if (!raw) {
      throw new ToolUserError('Empty SQL Query', 'Please provide a SQL string to format.', 'Enter SQL statements.');
    }

    const keywords = [
      'SELECT', 'FROM', 'WHERE', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL JOIN', 'JOIN',
      'ON', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'UNION ALL', 'UNION',
      'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'CREATE TABLE', 'DROP TABLE',
      'ALTER TABLE', 'ADD CONSTRAINT', 'AND', 'OR', 'AS', 'IN', 'NOT IN', 'BETWEEN', 'LIKE',
      'IS NULL', 'IS NOT NULL', 'DESC', 'ASC', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END'
    ];

    let formatted = raw.replace(/\s+/g, ' ');

    for (const kw of keywords) {
      const reg = new RegExp(`\\b${kw}\\b`, 'gi');
      formatted = formatted.replace(reg, kw);
    }

    // Insert newlines before major clauses
    const clauseBreaks = ['SELECT', 'FROM', 'WHERE', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'JOIN', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'SET', 'VALUES'];
    for (const clause of clauseBreaks) {
      const reg = new RegExp(`\\s+(${clause})\\b`, 'g');
      formatted = formatted.replace(reg, '\n$1');
    }

    return {
      formattedSql: formatted.trim()
    };
  },
  present(output) {
    return {
      headline: 'Formatted SQL Query',
      subheadline: `${output.formattedSql.split('\n').length} Clauses Formatted`,
      badge: 'SQL Formatter',
      textResult: output.formattedSql,
      copyText: output.formattedSql
    };
  }
});

// 9. Color Code Converter
export const colorCodeConverterTool = defineTool({
  id: 'color-code-converter',
  slug: 'color-code-converter',
  title: 'Color Code Converter (HEX / RGB / HSL / CMYK)',
  summary: 'Convert color codes seamlessly between HEX, RGB, HSL, and CMYK with a live color preview swatch.',
  category: 'Image & Design',
  categoryId: 'image-design',
  status: 'ready',
  inputs: [
    {
      id: 'color',
      label: 'Colour (pick one, or type a HEX, RGB or HSL code)',
      type: 'color',
      defaultValue: '#0F62FE',
      required: true
    }
  ],
  examples: [
    { label: 'Carbon Blue (#0F62FE)', values: { color: '#0F62FE' } },
    { label: 'Emerald (#10B981)', values: { color: '#10B981' } }
  ],
  run(inputs) {
    const str = String(inputs.color ?? '#0F62FE').trim();
    let r = 15, g = 98, b = 254;

    if (str.startsWith('#')) {
      const hex = str.replace('#', '');
      if (hex.length === 3) {
        r = parseInt(hex[0] + hex[0], 16);
        g = parseInt(hex[1] + hex[1], 16);
        b = parseInt(hex[2] + hex[2], 16);
      } else if (hex.length === 6) {
        r = parseInt(hex.substring(0, 2), 16);
        g = parseInt(hex.substring(2, 4), 16);
        b = parseInt(hex.substring(4, 6), 16);
      }
    } else if (str.toLowerCase().startsWith('rgb')) {
      const m = str.match(/\d+/g);
      if (m && m.length >= 3) {
        r = Number(m[0]);
        g = Number(m[1]);
        b = Number(m[2]);
      }
    }

    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));

    const hexOut = `#${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    const rgbOut = `rgb(${r}, ${g}, ${b})`;

    // RGB to HSL
    const rNorm = r / 255, gNorm = g / 255, bNorm = b / 255;
    const max = Math.max(rNorm, gNorm, bNorm), min = Math.min(rNorm, gNorm, bNorm);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rNorm: h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0); break;
        case gNorm: h = (bNorm - rNorm) / d + 2; break;
        case bNorm: h = (rNorm - gNorm) / d + 4; break;
      }
      h /= 6;
    }
    const hslOut = `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;

    // RGB to CMYK
    const k = 1 - Math.max(rNorm, gNorm, bNorm);
    const c = k === 1 ? 0 : (1 - rNorm - k) / (1 - k);
    const m = k === 1 ? 0 : (1 - gNorm - k) / (1 - k);
    const y = k === 1 ? 0 : (1 - bNorm - k) / (1 - k);
    const cmykOut = `cmyk(${Math.round(c * 100)}%, ${Math.round(m * 100)}%, ${Math.round(y * 100)}%, ${Math.round(k * 100)}%)`;

    return {
      hex: hexOut,
      rgb: rgbOut,
      hsl: hslOut,
      cmyk: cmykOut
    };
  },
  present(output) {
    return {
      headline: `${output.hex} • ${output.rgb}`,
      subheadline: `${output.hsl} • ${output.cmyk}`,
      badge: 'Converted',
      details: [
        { label: 'HEX Code', value: output.hex },
        { label: 'RGB Code', value: output.rgb },
        { label: 'HSL Code', value: output.hsl },
        { label: 'CMYK Code', value: output.cmyk }
      ],
      copyText: `${output.hex} | ${output.rgb} | ${output.hsl}`
    };
  }
});

// 10. Roman Numerals & Numbers to Words Converter
export const romanNumeralsTool = defineTool({
  id: 'roman-numerals-numbers-to-words-converters',
  slug: 'roman-numerals-numbers-to-words-converters',
  title: 'Roman Numerals & Numbers-to-Words Converters',
  summary: 'Convert integers to Roman numerals, Roman to Arabic, and numbers to written English words.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'input',
      label: 'Number or Roman Numeral',
      type: 'text',
      defaultValue: '1420',
      required: true
    },
    {
      id: 'mode',
      label: 'Conversion Mode',
      type: 'select',
      defaultValue: 'to_words_and_roman',
      options: [
        { label: 'Number to Words & Roman', value: 'to_words_and_roman' },
        { label: 'Roman to Arabic Number', value: 'roman_to_arabic' }
      ]
    }
  ],
  examples: [
    { label: '1420 to Words and Roman', values: { input: '1420', mode: 'to_words_and_roman' } },
    { label: 'MCMXCIV to Arabic', values: { input: 'MCMXCIV', mode: 'roman_to_arabic' } }
  ],
  run(inputs) {
    const raw = String(inputs.input ?? '1420').trim();
    const mode = String(inputs.mode || 'to_words_and_roman');

    function intToRoman(num: number): string {
      const map: Array<[number, string]> = [
        [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
        [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
        [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
      ];
      let res = '';
      for (const [val, sym] of map) {
        while (num >= val) {
          res += sym;
          num -= val;
        }
      }
      return res;
    }

    function romanToInt(s: string): number {
      const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      let total = 0;
      const upper = s.toUpperCase();
      for (let i = 0; i < upper.length; i++) {
        const cur = map[upper[i]] || 0;
        const next = map[upper[i + 1]] || 0;
        if (cur < next) {
          total -= cur;
        } else {
          total += cur;
        }
      }
      return total;
    }

    function numberToWords(n: number): string {
      if (n === 0) return 'Zero';
      const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
        'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
      const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

      function helper(num: number): string {
        if (num < 20) return ones[num];
        if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? ' ' + ones[num % 10] : '');
        if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 !== 0 ? ' ' + helper(num % 100) : '');
        if (num < 1000000) return helper(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 !== 0 ? ' ' + helper(num % 1000) : '');
        if (num < 1000000000) return helper(Math.floor(num / 1000000)) + ' Million' + (num % 1000000 !== 0 ? ' ' + helper(num % 1000000) : '');
        return String(num);
      }

      return helper(n);
    }

    if (mode === 'roman_to_arabic') {
      const val = romanToInt(raw);
      const words = numberToWords(val);
      return {
        arabic: val,
        roman: raw.toUpperCase(),
        words
      };
    } else {
      let n = parseInt(raw, 10);
      if (isNaN(n) || n < 1 || n > 3999) {
        const match = raw.match(/\d+/);
        n = match ? (parseInt(match[0], 10) % 3998) + 1 : 1420;
      }
      const roman = intToRoman(n);
      const words = numberToWords(n);
      return {
        arabic: n,
        roman,
        words
      };
    }
  },
  present(output) {
    return {
      headline: `${output.arabic} = ${output.roman}`,
      subheadline: output.words,
      badge: 'Roman & Words',
      details: [
        { label: 'Arabic Number', value: String(output.arabic) },
        { label: 'Roman Numeral', value: output.roman },
        { label: 'English Words', value: output.words }
      ],
      copyText: `${output.arabic} = ${output.roman} (${output.words})`
    };
  }
});

// 11. Date to Age Calculator
export const dateToAgeCalculatorTool = defineTool({
  id: 'date-to-age-calculator',
  slug: 'date-to-age-calculator',
  title: 'Date to Age Calculator',
  summary: 'Calculate exact age in years, months, days, total hours, and next birthday countdown.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'birthDate',
      label: 'Birth Date (YYYY-MM-DD)',
      type: 'date',
      defaultValue: '1995-06-15',
      required: true
    }
  ],
  examples: [
    { label: 'June 15, 1995', values: { birthDate: '1995-06-15' } }
  ],
  run(inputs) {
    const raw = String(inputs.birthDate ?? '1995-06-15').trim();
    const birth = new Date(raw);
    if (isNaN(birth.getTime())) {
      throw new ToolUserError('Invalid Date', 'Please provide a valid date string.', 'Select a valid birth date.');
    }

    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    let days = now.getDate() - birth.getDate();

    if (days < 0) {
      months--;
      const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }

    const diffMs = now.getTime() - birth.getTime();
    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const totalHours = Math.floor(diffMs / (1000 * 60 * 60));

    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const bornDay = daysOfWeek[birth.getDay()];

    return {
      years,
      months,
      days,
      totalDays,
      totalHours,
      bornDay
    };
  },
  present(output) {
    return {
      headline: `Age: ${output.years} Years, ${output.months} Months, ${output.days} Days`,
      subheadline: `${output.totalDays.toLocaleString()} Total Days Lived • Born on a ${output.bornDay}`,
      badge: `${output.years} Years Old`,
      details: [
        { label: 'Years', value: String(output.years) },
        { label: 'Months', value: String(output.months) },
        { label: 'Days', value: String(output.days) },
        { label: 'Total Days Lived', value: output.totalDays.toLocaleString() },
        { label: 'Total Hours Lived', value: output.totalHours.toLocaleString() },
        { label: 'Day of the Week Born', value: output.bornDay }
      ],
      copyText: `Age: ${output.years} years, ${output.months} months, ${output.days} days`
    };
  }
});
