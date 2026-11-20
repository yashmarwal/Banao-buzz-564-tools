/**
 * Domain 6: Data Analytics, CSV & In-Memory SQL Engine
 * Relational queries, pivot tables, Benford's law fraud detection, mock data generator
 */

export function executeInMemorySql(sql: string, dataset: Record<string, any>[]) {
  if (!dataset || dataset.length === 0) {
    return { rows: [], count: 0, query: sql };
  }

  // Parse simple SQL: SELECT cols FROM table WHERE col=val ORDER BY col LIMIT n
  const cleaned = sql.trim().replace(/\s+/g, ' ');
  let results = [...dataset];

  // 1. WHERE filter
  const whereMatch = cleaned.match(/WHERE\s+(.*?)(?:\s+ORDER BY|\s+GROUP BY|\s+LIMIT|$)/i);
  if (whereMatch) {
    const condition = whereMatch[1].trim();
    // Support col = 'val' or col > num
    const condMatch = condition.match(/([a-zA-Z0-9_]+)\s*(=|>|<|>=|<=|!=|LIKE)\s*['"]?([^'"]+)['"]?/i);
    if (condMatch) {
      const [, col, op, val] = condMatch;
      results = results.filter(row => {
        const rowVal = String(row[col] !== undefined ? row[col] : '').toLowerCase();
        const target = val.toLowerCase();
        if (op === '=') return rowVal === target;
        if (op === '!=') return rowVal !== target;
        if (op === 'LIKE') return rowVal.includes(target.replace(/%/g, ''));
        const numRow = parseFloat(rowVal);
        const numTarget = parseFloat(target);
        if (!isNaN(numRow) && !isNaN(numTarget)) {
          if (op === '>') return numRow > numTarget;
          if (op === '<') return numRow < numTarget;
          if (op === '>=') return numRow >= numTarget;
          if (op === '<=') return numRow <= numTarget;
        }
        return true;
      });
    }
  }

  // 2. ORDER BY
  const orderMatch = cleaned.match(/ORDER BY\s+([a-zA-Z0-9_]+)(?:\s+(ASC|DESC))?/i);
  if (orderMatch) {
    const col = orderMatch[1];
    const isDesc = (orderMatch[2] || 'ASC').toUpperCase() === 'DESC';
    results.sort((a, b) => {
      const va = a[col];
      const vb = b[col];
      if (typeof va === 'number' && typeof vb === 'number') {
        return isDesc ? vb - va : va - vb;
      }
      return isDesc ? String(vb).localeCompare(String(va)) : String(va).localeCompare(String(vb));
    });
  }

  // 3. LIMIT
  const limitMatch = cleaned.match(/LIMIT\s+(\d+)/i);
  if (limitMatch) {
    const limit = parseInt(limitMatch[1], 10);
    results = results.slice(0, limit);
  }

  // 4. SELECT projection
  const selectMatch = cleaned.match(/^SELECT\s+(.*?)\s+FROM/i);
  if (selectMatch && selectMatch[1].trim() !== '*') {
    const cols = selectMatch[1].split(',').map(c => c.trim());
    results = results.map(row => {
      const projected: Record<string, any> = {};
      cols.forEach(c => { projected[c] = row[c] !== undefined ? row[c] : null; });
      return projected;
    });
  }

  return {
    rows: results,
    count: results.length,
    originalCount: dataset.length,
    query: sql,
  };
}

export function aggregatePivotTable(data: Record<string, any>[], rowKey: string, valKey: string, aggregation: 'SUM' | 'COUNT' | 'AVG' = 'SUM') {
  if (!data || data.length === 0) return { pivotRows: [] };

  const groups: Record<string, number[]> = {};
  for (const item of data) {
    const key = String(item[rowKey] || 'Other');
    const n = parseFloat(item[valKey]);
    const val = Number.isFinite(n) ? n : 0;
    if (!groups[key]) groups[key] = [];
    groups[key].push(val);
  }

  const pivotRows = Object.entries(groups).map(([group, values]) => {
    let result = 0;
    if (aggregation === 'COUNT') result = values.length;
    else if (aggregation === 'AVG') result = values.reduce((a, b) => a + b, 0) / (values.length || 1);
    else result = values.reduce((a, b) => a + b, 0);

    return {
      [rowKey]: group,
      count: values.length,
      [aggregation.toLowerCase()]: Math.round(result * 100) / 100,
    };
  });

  return {
    rowKey,
    valKey,
    aggregation,
    pivotRows,
  };
}

export function analyzeBenfordsLaw(numbers: number[]) {
  // Benford's Law expected leading-digit distribution: P(d) = log10(1 + 1/d)
  const expected: Record<number, number> = {
    1: 30.1, 2: 17.6, 3: 12.5, 4: 9.7, 5: 7.9, 6: 6.7, 7: 5.8, 8: 5.1, 9: 4.6,
  };

  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  let validCount = 0;

  for (const n of numbers) {
    const abs = Math.abs(n);
    if (abs > 0) {
      const firstDigit = parseInt(String(abs).replace(/^0+/, '').replace(/\./, '')[0], 10);
      if (firstDigit >= 1 && firstDigit <= 9) {
        counts[firstDigit]++;
        validCount++;
      }
    }
  }

  const analysis = Object.entries(counts).map(([digitStr, count]) => {
    const digit = parseInt(digitStr, 10);
    const observedPct = validCount > 0 ? (count / validCount) * 100 : 0;
    const expPct = expected[digit];
    const diff = observedPct - expPct;
    return {
      digit,
      count,
      observedPercentage: `${observedPct.toFixed(1)}%`,
      expectedPercentage: `${expPct}%`,
      deviation: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`,
    };
  });

  return {
    validNumbersAnalyzed: validCount,
    analysis,
    complianceStatus: validCount >= 30 ? 'Statistical Sample Sufficient' : 'Insufficient Sample Size (<30 values)',
  };
}

export function generateMockDataset(rowCount: number = 100, format: 'json' | 'csv' = 'json') {
  const count = Math.max(5, Math.min(1000, rowCount || 100));
  const firstNames = ['Alex', 'Jordan', 'Taylor', 'Sam', 'Chris', 'Morgan', 'Casey', 'Riley'];
  const departments = ['Engineering', 'Finance', 'Design', 'Marketing', 'Product', 'Legal'];
  const cities = ['San Francisco', 'New York', 'London', 'Berlin', 'Tokyo', 'Bengaluru'];

  const rows: Record<string, any>[] = [];
  for (let i = 1; i <= count; i++) {
    rows.push({
      id: i,
      name: `${firstNames[i % firstNames.length]} ${String.fromCharCode(65 + (i % 26))}.`,
      department: departments[i % departments.length],
      city: cities[i % cities.length],
      salary: 60000 + (i * 750) % 80000,
      active: i % 5 !== 0,
      joinedYear: 2020 + (i % 5),
    });
  }

  return {
    rowCount: count,
    format,
    rows: format === 'json' ? rows : undefined,
    csv: format === 'csv'
      ? 'id,name,department,city,salary,active,joinedYear\n' + rows.map(r => `${r.id},"${r.name}",${r.department},${r.city},${r.salary},${r.active},${r.joinedYear}`).join('\n')
      : undefined,
  };
}
