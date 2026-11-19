export function formatJSON(raw: string, indent = 2): { formatted: string; isValid: boolean; error?: string } {
  try {
    const parsed = JSON.parse(raw);
    return {
      formatted: JSON.stringify(parsed, null, indent),
      isValid: true
    };
  } catch (err: any) {
    return {
      formatted: raw,
      isValid: false,
      error: err.message
    };
  }
}

export function minifyJSON(raw: string): { minified: string; isValid: boolean; error?: string } {
  try {
    const parsed = JSON.parse(raw);
    return {
      minified: JSON.stringify(parsed),
      isValid: true
    };
  } catch (err: any) {
    return {
      minified: raw,
      isValid: false,
      error: err.message
    };
  }
}

export function csvToJSON(csvText: string, delimiter = ','): { json: string; rowCount: number } {
  const lines = csvText.trim().split('\n');
  if (lines.length === 0) return { json: '[]', rowCount: 0 };

  const headers = lines[0].split(delimiter).map(h => h.trim().replace(/^["']|["']$/g, ''));
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const currentLine = lines[i].trim();
    if (!currentLine) continue;
    const values = currentLine.split(delimiter).map(v => v.trim().replace(/^["']|["']$/g, ''));
    const obj: Record<string, string> = {};
    headers.forEach((header, index) => {
      obj[header] = values[index] !== undefined ? values[index] : '';
    });
    rows.push(obj);
  }

  return {
    json: JSON.stringify(rows, null, 2),
    rowCount: rows.length
  };
}

export function formatSQL(sqlText: string): string {
  const keywords = [
    'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'ORDER BY', 'GROUP BY', 
    'HAVING', 'LIMIT', 'OFFSET', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 
    'INNER JOIN', 'OUTER JOIN', 'ON', 'INSERT INTO', 'VALUES', 
    'UPDATE', 'SET', 'DELETE', 'CREATE TABLE', 'DROP TABLE', 'ALTER TABLE'
  ];

  let formatted = sqlText.trim();
  keywords.forEach(kw => {
    const regex = new RegExp(`\\b${kw}\\b`, 'gi');
    formatted = formatted.replace(regex, `\n${kw}`);
  });

  return formatted
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n  ');
}

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function escapeHTMLEntities(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function unescapeHTMLEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'");
}

export function convertTextCase(text: string, targetCase: 'title' | 'upper' | 'lower' | 'snake' | 'camel' | 'kebab'): string {
  if (targetCase === 'upper') return text.toUpperCase();
  if (targetCase === 'lower') return text.toLowerCase();
  if (targetCase === 'title') {
    return text.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
  }
  if (targetCase === 'snake') {
    return text.trim().toLowerCase().replace(/\s+/g, '_');
  }
  if (targetCase === 'kebab') {
    return generateSlug(text);
  }
  if (targetCase === 'camel') {
    return text
      .toLowerCase()
      .replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase());
  }
  return text;
}
