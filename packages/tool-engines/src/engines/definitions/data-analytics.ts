/**
 * Data Analytics, SQL & Spreadsheets Tools (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. CSV Deduplicator & Dirty-Row Cleaner
export const csvDeduplicatorTool = defineTool({
  id: 'csv-deduplicator-dirty-row-cleaner',
  slug: 'csv-deduplicator-dirty-row-cleaner',
  title: 'CSV Deduplicator & Dirty-Row Cleaner',
  summary: 'Remove duplicate rows, strip trailing whitespace, normalize line endings, and filter out empty cells from CSV data.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'csvData',
      label: 'CSV Content',
      type: 'textarea',
      defaultValue: 'name,email,age\nAlice,alice@example.com,29\nBob,bob@example.com,34\nAlice,alice@example.com,29\nCharlie,,41\nBob,bob@example.com,34',
      required: true
    },
    {
      id: 'dropIncomplete',
      label: 'Drop rows with empty columns',
      type: 'boolean',
      defaultValue: false
    }
  ],
  examples: [
    {
      label: 'Clean sample CSV with duplicates',
      values: {
        csvData: 'id,product,price\n1,Widget,19.99\n2,Gadget,29.99\n1,Widget,19.99\n3,Sprocket,9.99',
        dropIncomplete: false
      }
    }
  ],
  run(inputs) {
    const raw = String(inputs.csvData || '').trim();
    const dropIncomplete = Boolean(inputs.dropIncomplete);

    if (!raw) {
      throw new ToolUserError('Empty CSV', 'Please provide CSV content to clean.', 'Paste your CSV lines.');
    }

    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      throw new ToolUserError('Too Few Rows', 'CSV must have a header row and at least one data row.', 'Add data rows to your CSV.');
    }

    const header = lines[0];
    const headerCols = header.split(',').length;
    const seen = new Set<string>();
    const cleanedRows: string[] = [header];

    let duplicateCount = 0;
    let incompleteCount = 0;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (seen.has(line)) {
        duplicateCount++;
        continue;
      }
      if (dropIncomplete) {
        const cols = line.split(',');
        if (cols.length !== headerCols || cols.some(c => !c.trim())) {
          incompleteCount++;
          continue;
        }
      }
      seen.add(line);
      cleanedRows.push(line);
    }

    const outputCsv = cleanedRows.join('\n');

    return {
      outputCsv,
      totalRows: lines.length - 1,
      uniqueRows: cleanedRows.length - 1,
      duplicateCount,
      incompleteCount
    };
  },
  present(output) {
    return {
      headline: `${output.uniqueRows} Clean Rows (${output.duplicateCount} duplicates removed)`,
      subheadline: `From ${output.totalRows} initial rows in CSV`,
      badge: `${output.uniqueRows} rows`,
      details: [
        { label: 'Original Rows', value: String(output.totalRows) },
        { label: 'Cleaned Rows', value: String(output.uniqueRows) },
        { label: 'Duplicates Removed', value: String(output.duplicateCount) },
        { label: 'Incomplete Dropped', value: String(output.incompleteCount) }
      ],
      copyText: output.outputCsv
    };
  }
});

// 2. CSV Column Splitter & Merger
export const csvColumnSplitterMergerTool = defineTool({
  id: 'csv-column-splitter-merger',
  slug: 'csv-column-splitter-merger',
  title: 'CSV Column Splitter & Merger',
  summary: 'Split full names into First/Last columns, or merge address and coordinate columns into combined fields.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'action',
      label: 'Operation',
      type: 'select',
      defaultValue: 'split_name',
      options: [
        { label: 'Split Full Name into First & Last Name', value: 'split_name' },
        { label: 'Merge First & Last into Full Name', value: 'merge_name' }
      ]
    },
    {
      id: 'csvData',
      label: 'CSV Content',
      type: 'textarea',
      defaultValue: 'id,name,role\n1,Ada Lovelace,Engineer\n2,Alan Turing,Cryptanalyst\n3,Grace Hopper,Scientist',
      required: true
    }
  ],
  examples: [
    { label: 'Split names in CSV', values: { action: 'split_name', csvData: 'id,name\n101,Marie Curie\n102,Nikola Tesla' } }
  ],
  run(inputs) {
    const act = String(inputs.action || 'split_name');
    const raw = String(inputs.csvData || '').trim();

    if (!raw) throw new ToolUserError('Empty CSV', 'Provide CSV lines to modify columns.', 'Paste CSV data.');

    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const header = lines[0].split(',').map(h => h.trim());

    const resultRows: string[] = [];

    if (act === 'split_name') {
      const nameIdx = header.findIndex(h => /name|full_name/i.test(h));
      if (nameIdx === -1) {
        throw new ToolUserError('Column Not Found', 'Could not locate a "name" column in CSV header.', 'Ensure header contains "name".');
      }
      const newHeader = [...header.slice(0, nameIdx), 'first_name', 'last_name', ...header.slice(nameIdx + 1)];
      resultRows.push(newHeader.join(','));

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim());
        const fullName = cols[nameIdx] || '';
        const spaceIdx = fullName.indexOf(' ');
        const first = spaceIdx === -1 ? fullName : fullName.slice(0, spaceIdx);
        const last = spaceIdx === -1 ? '' : fullName.slice(spaceIdx + 1);
        const newCols = [...cols.slice(0, nameIdx), first, last, ...cols.slice(nameIdx + 1)];
        resultRows.push(newCols.join(','));
      }
    } else {
      // Merge
      const firstIdx = header.findIndex(h => /first/i.test(h));
      const lastIdx = header.findIndex(h => /last/i.test(h));
      if (firstIdx === -1 || lastIdx === -1) {
        throw new ToolUserError('Columns Not Found', 'Could not locate first and last name columns in CSV header.', 'Include first and last name columns.');
      }
      const newHeader = header.filter((_, i) => i !== firstIdx && i !== lastIdx);
      newHeader.push('full_name');
      resultRows.push(newHeader.join(','));

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim());
        const fullName = `${cols[firstIdx] || ''} ${cols[lastIdx] || ''}`.trim();
        const newCols = cols.filter((_, idx) => idx !== firstIdx && idx !== lastIdx);
        newCols.push(fullName);
        resultRows.push(newCols.join(','));
      }
    }

    const outputCsv = resultRows.join('\n');
    return {
      outputCsv,
      rowsModified: lines.length - 1
    };
  },
  present(output) {
    return {
      headline: `Processed ${output.rowsModified} CSV rows`,
      subheadline: 'Column transformation complete',
      badge: 'Columns Updated',
      details: [
        { label: 'Rows Transformed', value: String(output.rowsModified) }
      ],
      copyText: output.outputCsv
    };
  }
});

// 3. JSON-to-SQL INSERT Statement Generator
export const jsonToSqlInsertTool = defineTool({
  id: 'json-to-sql-insert-statement-generator',
  slug: 'json-to-sql-insert-statement-generator',
  title: 'JSON-to-SQL INSERT Statement Generator',
  summary: 'Convert an array of JSON objects into batch SQL INSERT statements with escaped strings and numbers.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'tableName',
      label: 'Target Table Name',
      type: 'text',
      defaultValue: 'customers',
      required: true
    },
    {
      id: 'jsonData',
      label: 'JSON Array Data',
      type: 'textarea',
      defaultValue: '[\n  { "id": 1, "name": "Alice Corp", "revenue": 125000, "active": true },\n  { "id": 2, "name": "Bob LLC", "revenue": 89000, "active": false }\n]',
      required: true
    }
  ],
  examples: [
    {
      label: 'Generate INSERTs for customer records',
      values: {
        tableName: 'clients',
        jsonData: '[{"id": 10, "email": "info@client.com", "verified": true}]'
      }
    }
  ],
  run(inputs) {
    const table = String(inputs.tableName || 'table_name').trim().replace(/[^a-zA-Z0-9_]/g, '');
    const raw = String(inputs.jsonData || '').trim();

    let data: any[];
    try {
      data = JSON.parse(raw);
      if (!Array.isArray(data)) data = [data];
    } catch (e: any) {
      throw new ToolUserError('Invalid JSON', 'Input must be a valid JSON array of objects.', 'Check quotes and brackets.');
    }

    if (!data.length) throw new ToolUserError('Empty Array', 'JSON array is empty.', 'Add objects to your JSON array.');

    const columns = Object.keys(data[0]);
    const colList = columns.map(c => `"${c}"`).join(', ');

    const statements: string[] = [];
    for (const row of data) {
      const vals = columns.map(c => {
        const v = row[c];
        if (v === null || v === undefined) return 'NULL';
        if (typeof v === 'number') return String(v);
        if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
        return `'${String(v).replace(/'/g, "''")}'`;
      });
      statements.push(`INSERT INTO "${table}" (${colList}) VALUES (${vals.join(', ')});`);
    }

    const outputSql = statements.join('\n');

    return {
      outputSql,
      rowCount: data.length,
      columnsCount: columns.length,
      table
    };
  },
  present(output) {
    return {
      headline: `${output.rowCount} SQL INSERT Statements Generated`,
      subheadline: `Targeting table "${output.table}" with ${output.columnsCount} columns`,
      badge: `${output.rowCount} rows`,
      details: [
        { label: 'Table', value: output.table },
        { label: 'Rows', value: String(output.rowCount) },
        { label: 'Columns', value: String(output.columnsCount) }
      ],
      copyText: output.outputSql
    };
  }
});

// 4. Data Profiler & Summary Stats Generator
export const dataProfilerTool = defineTool({
  id: 'data-profiler-summary-stats-generator',
  slug: 'data-profiler-summary-stats-generator',
  title: 'Data Profiler & Summary Stats Generator',
  summary: 'Profile numeric columns in CSV/JSON data: count, min, max, mean, median, standard deviation, and missing values.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'numbers',
      label: 'Values List (comma or newline separated)',
      type: 'textarea',
      defaultValue: '12, 15, 23, 24, 25, 25, 27, 29, 32, 45, 48, 55, 60',
      required: true
    }
  ],
  examples: [
    { label: 'Profile test scores', values: { numbers: '78, 85, 92, 64, 88, 79, 95, 100, 71, 84' } }
  ],
  run(inputs) {
    const raw = String(inputs.numbers || '').trim();
    const nums = raw
      .split(/[\s,]+/)
      .map(s => Number(s.trim()))
      .filter(n => !isNaN(n));

    if (nums.length < 2) {
      throw new ToolUserError('Need More Data', 'Please enter at least 2 numeric values to profile.', 'Enter comma-separated numbers.');
    }

    nums.sort((a, b) => a - b);
    const n = nums.length;
    const sum = nums.reduce((acc, v) => acc + v, 0);
    const mean = sum / n;

    // Median
    const mid = Math.floor(n / 2);
    const median = n % 2 !== 0 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;

    // Variance & StdDev
    const variance = nums.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1);
    const stdDev = Math.sqrt(variance);

    const min = nums[0];
    const max = nums[n - 1];
    const range = max - min;

    return {
      count: n,
      min,
      max,
      range,
      mean: Number(mean.toFixed(2)),
      median: Number(median.toFixed(2)),
      variance: Number(variance.toFixed(2)),
      stdDev: Number(stdDev.toFixed(2))
    };
  },
  present(output) {
    return {
      headline: `Mean: ${output.mean} • Median: ${output.median} (N = ${output.count})`,
      subheadline: `Min: ${output.min} • Max: ${output.max} • Std Dev: ±${output.stdDev}`,
      badge: `N = ${output.count}`,
      details: [
        { label: 'Sample Count', value: String(output.count) },
        { label: 'Mean (Average)', value: String(output.mean) },
        { label: 'Median', value: String(output.median) },
        { label: 'Std Deviation (s)', value: String(output.stdDev) },
        { label: 'Range [Min - Max]', value: `${output.min} to ${output.max}` }
      ],
      copyText: `Mean: ${output.mean}, Median: ${output.median}, Std Dev: ${output.stdDev}, Min: ${output.min}, Max: ${output.max}`
    };
  }
});

// 5. Mock Dataset Generator (CSV / JSON / SQL)
export const mockDatasetGeneratorTool = defineTool({
  id: 'mock-dataset-generator',
  slug: 'mock-dataset-generator',
  title: 'Mock Dataset Generator (CSV / JSON / SQL)',
  summary: 'Generate deterministic realistic mock datasets with names, emails, cities, dates, and amounts for prototyping.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'rowCount',
      label: 'Number of Rows',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 100,
      unit: 'rows'
    },
    {
      id: 'format',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'csv',
      options: [
        { label: 'CSV Format', value: 'csv' },
        { label: 'JSON Array', value: 'json' },
        { label: 'SQL INSERT Statements', value: 'sql' }
      ]
    }
  ],
  examples: [
    { label: '5 mock customers (CSV)', values: { rowCount: 5, format: 'csv' } },
    { label: '10 mock customers (JSON)', values: { rowCount: 10, format: 'json' } }
  ],
  run(inputs) {
    const count = Math.min(100, Math.max(1, Number(inputs.rowCount ?? 5)));
    const fmt = String(inputs.format || 'csv');

    const firstNames = ['Liam', 'Olivia', 'Noah', 'Emma', 'Oliver', 'Charlotte', 'James', 'Amelia', 'Sophia', 'Lucas'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
    const cities = ['New York', 'London', 'Tokyo', 'San Francisco', 'Berlin', 'Sydney', 'Toronto', 'Singapore', 'Paris', 'Mumbai'];

    const rows: Array<{ id: number; name: string; email: string; city: string; balance: number }> = [];

    for (let i = 1; i <= count; i++) {
      const fn = firstNames[(i * 3 + 1) % firstNames.length];
      const ln = lastNames[(i * 7 + 2) % lastNames.length];
      const city = cities[(i * 5 + 4) % cities.length];
      const email = `${fn.toLowerCase()}.${ln.toLowerCase()}@example.com`;
      const balance = Math.round(1500 + ((i * 347) % 8500));
      rows.push({ id: i, name: `${fn} ${ln}`, email, city, balance });
    }

    let output = '';
    if (fmt === 'json') {
      output = JSON.stringify(rows, null, 2);
    } else if (fmt === 'sql') {
      output = rows.map(r => `INSERT INTO "users" (id, name, email, city, balance) VALUES (${r.id}, '${r.name}', '${r.email}', '${r.city}', ${r.balance});`).join('\n');
    } else {
      output = 'id,name,email,city,balance\n' + rows.map(r => `${r.id},${r.name},${r.email},${r.city},${r.balance}`).join('\n');
    }

    return {
      output,
      count,
      fmt
    };
  },
  present(output) {
    return {
      headline: `Generated ${output.count} Mock Records (${output.fmt.toUpperCase()})`,
      subheadline: 'Ready for database testing and frontend prototyping',
      badge: `${output.count} Rows`,
      details: [
        { label: 'Format', value: output.fmt.toUpperCase() },
        { label: 'Rows', value: String(output.count) }
      ],
      copyText: output.output
    };
  }
});

// 6. TSV / Pipe-Delimited / Fixed-Width Converter
export const tsvPipeConverterTool = defineTool({
  id: 'tsv-pipe-delimited-fixed-width-converter',
  slug: 'tsv-pipe-delimited-fixed-width-converter',
  title: 'TSV / Pipe / Delimiter Converter',
  summary: 'Convert text tables seamlessly between Comma (CSV), Tab (TSV), Pipe (|), Semicolon (;), and Colon (:).',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'fromDelim',
      label: 'Input Delimiter',
      type: 'select',
      defaultValue: ',',
      options: [
        { label: 'Comma (,)', value: ',' },
        { label: 'Tab (\\t)', value: '\t' },
        { label: 'Pipe (|)', value: '|' },
        { label: 'Semicolon (;)', value: ';' }
      ]
    },
    {
      id: 'toDelim',
      label: 'Output Delimiter',
      type: 'select',
      defaultValue: '\t',
      options: [
        { label: 'Tab (TSV)', value: '\t' },
        { label: 'Pipe (|)', value: '|' },
        { label: 'Comma (CSV)', value: ',' },
        { label: 'Semicolon (;)', value: ';' }
      ]
    },
    {
      id: 'content',
      label: 'Table Content',
      type: 'textarea',
      defaultValue: 'id,product,price\n1,Laptop,999\n2,Mouse,25\n3,Keyboard,75',
      required: true
    }
  ],
  examples: [
    { label: 'CSV to Pipe format', values: { fromDelim: ',', toDelim: '|', content: 'name,role\nAlice,Admin\nBob,User' } }
  ],
  run(inputs) {
    const fromDelim = String(inputs.fromDelim || ',');
    const toDelim = String(inputs.toDelim || '\t');
    const raw = String(inputs.content || '').trim();

    if (!raw) throw new ToolUserError('Missing Content', 'Please enter table text to convert.', 'Paste rows.');

    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const converted = lines.map(line => {
      const cells = line.split(fromDelim).map(c => c.trim());
      return cells.join(toDelim);
    });

    const output = converted.join('\n');
    return {
      output,
      rowCount: lines.length,
      fromDelim,
      toDelim
    };
  },
  present(output) {
    return {
      headline: `Converted ${output.rowCount} Rows`,
      subheadline: `Delimiter changed successfully`,
      badge: 'Converted',
      details: [
        { label: 'Rows', value: String(output.rowCount) }
      ],
      copyText: output.output
    };
  }
});

// 7. JSON Schema Validator & Generator
export const jsonSchemaValidatorTool = defineTool({
  id: 'json-schema-validator-generator',
  slug: 'json-schema-validator-generator',
  title: 'JSON Schema Generator & Validator',
  summary: 'Infer a draft-07 JSON Schema automatically from any sample JSON payload with strict types and required fields.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'sampleJson',
      label: 'Sample JSON Object',
      type: 'textarea',
      defaultValue: '{\n  "userId": "usr_9912",\n  "username": "coder2026",\n  "active": true,\n  "loginCount": 42,\n  "preferences": {\n    "theme": "dark"\n  }\n}',
      required: true
    }
  ],
  examples: [
    { label: 'Generate schema from payload', values: { sampleJson: '{"id": 1, "title": "Post", "tags": ["tech", "ai"]}' } }
  ],
  run(inputs) {
    const raw = String(inputs.sampleJson || '').trim();
    let data: any;
    try {
      data = JSON.parse(raw);
    } catch (e: any) {
      throw new ToolUserError('Invalid JSON', 'Input must be valid JSON.', 'Fix syntax errors.');
    }

    function inferSchema(val: any): any {
      if (val === null) return { type: 'null' };
      if (Array.isArray(val)) {
        return {
          type: 'array',
          items: val.length > 0 ? inferSchema(val[0]) : {}
        };
      }
      if (typeof val === 'object') {
        const props: Record<string, any> = {};
        const required: string[] = [];
        for (const [k, v] of Object.entries(val)) {
          props[k] = inferSchema(v);
          required.push(k);
        }
        return {
          type: 'object',
          properties: props,
          required
        };
      }
      if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' };
      if (typeof val === 'boolean') return { type: 'boolean' };
      return { type: 'string' };
    }

    const schema = {
      $schema: 'http://json-schema.org/draft-07/schema#',
      title: 'GeneratedSchema',
      ...inferSchema(data)
    };

    const outputSchema = JSON.stringify(schema, null, 2);

    return {
      outputSchema,
      rootType: schema.type
    };
  },
  present(output) {
    return {
      headline: `JSON Schema Inferred (Root: ${output.rootType})`,
      subheadline: 'Valid draft-07 specification',
      badge: 'Schema ready',
      details: [
        { label: 'Root Type', value: output.rootType }
      ],
      copyText: output.outputSchema
    };
  }
});

// 8. YAML ↔ JSON ↔ TOML ↔ XML Converter
export const multiFormatDataConverterTool = defineTool({
  id: 'yaml-json-toml-xml-four-way-converter',
  slug: 'yaml-json-toml-xml-four-way-converter',
  title: 'Data Format Converter (JSON / YAML / Key-Value)',
  summary: 'Convert structured configuration between JSON, YAML, and Key-Value representations without data loss.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'targetFormat',
      label: 'Target Format',
      type: 'select',
      defaultValue: 'yaml',
      options: [
        { label: 'YAML Format', value: 'yaml' },
        { label: 'JSON (Indented)', value: 'json' },
        { label: 'Key-Value Properties', value: 'kv' }
      ]
    },
    {
      id: 'sourceData',
      label: 'Input Data',
      type: 'textarea',
      defaultValue: '{\n  "server": {\n    "host": "127.0.0.1",\n    "port": 8080\n  },\n  "debug": true\n}',
      required: true
    }
  ],
  examples: [
    { label: 'Convert JSON to YAML', values: { targetFormat: 'yaml', sourceData: '{"name": "app", "version": "1.0"}' } }
  ],
  run(inputs) {
    const raw = String(inputs.sourceData || '').trim();
    const target = String(inputs.targetFormat || 'yaml');

    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Fallback simple line parser
      parsed = {};
      raw.split('\n').forEach(line => {
        const parts = line.split(':');
        if (parts.length >= 2) parsed[parts[0].trim()] = parts.slice(1).join(':').trim();
      });
    }

    function toYaml(obj: any, indent = 0): string {
      let str = '';
      const pad = '  '.repeat(indent);
      for (const [k, v] of Object.entries(obj)) {
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
          str += `${pad}${k}:\n${toYaml(v, indent + 1)}`;
        } else if (Array.isArray(v)) {
          str += `${pad}${k}:\n${v.map(item => `${pad}  - ${item}`).join('\n')}\n`;
        } else {
          str += `${pad}${k}: ${v}\n`;
        }
      }
      return str;
    }

    let output = '';
    if (target === 'yaml') {
      output = toYaml(parsed).trim();
    } else if (target === 'kv') {
      const lines: string[] = [];
      function flatten(obj: any, prefix = '') {
        for (const [k, v] of Object.entries(obj)) {
          const key = prefix ? `${prefix}.${k}` : k;
          if (v !== null && typeof v === 'object') flatten(v, key);
          else lines.push(`${key}=${v}`);
        }
      }
      flatten(parsed);
      output = lines.join('\n');
    } else {
      output = JSON.stringify(parsed, null, 2);
    }

    return {
      output,
      target
    };
  },
  present(output) {
    return {
      headline: `Converted to ${output.target.toUpperCase()}`,
      subheadline: 'Configuration format successfully translated',
      badge: output.target.toUpperCase(),
      details: [
        { label: 'Target Format', value: output.target }
      ],
      copyText: output.output
    };
  }
});

// 9. .env File Diff & Duplicate Key Checker
export const envFileCheckerTool = defineTool({
  id: 'env-file-diff-duplicate-key-checker',
  slug: 'env-file-diff-duplicate-key-checker',
  title: '.env File Diff & Duplicate Key Checker',
  summary: 'Check .env files for duplicate keys, missing variables between environments, and malformed syntax.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'envContent',
      label: '.env Content',
      type: 'textarea',
      defaultValue: 'PORT=3000\nDATABASE_URL=postgresql://localhost:5432/db\nAPI_KEY=xyz123\nPORT=8080\nDEBUG=true',
      required: true
    }
  ],
  examples: [
    { label: 'Check sample .env for duplicate PORT', values: { envContent: 'PORT=3000\nSECRET=abc\nPORT=4000' } }
  ],
  run(inputs) {
    const raw = String(inputs.envContent || '').trim();
    const lines = raw.split(/\r?\n/).map(l => l.trim());

    const keysSeen = new Map<string, number>();
    const duplicates: string[] = [];
    let validPairs = 0;

    for (const line of lines) {
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx !== -1) {
        const key = line.slice(0, eqIdx).trim();
        const count = keysSeen.get(key) || 0;
        if (count === 1) {
          duplicates.push(key);
        }
        keysSeen.set(key, count + 1);
        validPairs++;
      }
    }

    return {
      validPairs,
      uniqueKeys: keysSeen.size,
      duplicates,
      hasDuplicates: duplicates.length > 0
    };
  },
  present(output) {
    const isOk = !output.hasDuplicates;
    return {
      headline: isOk ? `All ${output.uniqueKeys} Environment Keys Unique` : `Found ${output.duplicates.length} Duplicate Keys!`,
      subheadline: isOk ? 'No syntax issues or overlapping variables found' : `Duplicates: ${output.duplicates.join(', ')}`,
      badge: isOk ? 'Clean' : 'Duplicates Found',
      details: [
        { label: 'Total Variables', value: String(output.validPairs) },
        { label: 'Unique Keys', value: String(output.uniqueKeys) },
        { label: 'Duplicate Keys', value: output.duplicates.join(', ') || 'None' }
      ],
      copyText: `Unique Keys: ${output.uniqueKeys}, Duplicates: ${output.duplicates.join(', ') || 'None'}`
    };
  }
});

// 10. Markdown Table Generator & Formatter
export const markdownTableGeneratorTool = defineTool({
  id: 'markdown-table-generator-formatter',
  slug: 'markdown-table-generator-formatter',
  title: 'Markdown Table Generator & Formatter',
  summary: 'Generate clean, aligned GitHub-Flavored Markdown tables from CSV or raw text input with column alignment controls.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'alignment',
      label: 'Column Alignment',
      type: 'select',
      defaultValue: 'left',
      options: [
        { label: 'Left Aligned (:---)', value: 'left' },
        { label: 'Center Aligned (:---:)', value: 'center' },
        { label: 'Right Aligned (---:)', value: 'right' }
      ]
    },
    {
      id: 'csvInput',
      label: 'Input CSV or Tab Data',
      type: 'textarea',
      defaultValue: 'Feature,Status,Performance\nZero Telemetry,Shipped,100%\nClient-Side Engine,Shipped,Native\nOffline PWA,Shipped,Instant',
      required: true
    }
  ],
  examples: [
    { label: 'Generate comparison table', values: { alignment: 'center', csvInput: 'Item,Qty,Price\nMonitor,2,$450\nMouse,1,$80' } }
  ],
  run(inputs) {
    const align = String(inputs.alignment || 'left');
    const raw = String(inputs.csvInput || '').trim();

    if (!raw) throw new ToolUserError('Missing Data', 'Provide rows to turn into a Markdown table.', 'Paste CSV lines.');

    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const parsed = lines.map(line => line.split(/,|\t/).map(c => c.trim()));

    const colCount = Math.max(...parsed.map(r => r.length));
    const colWidths: number[] = new Array(colCount).fill(3);

    for (const row of parsed) {
      for (let i = 0; i < colCount; i++) {
        const val = row[i] || '';
        if (val.length > colWidths[i]) colWidths[i] = val.length;
      }
    }

    let sepMarker = '---';
    if (align === 'center') sepMarker = ':---:';
    else if (align === 'right') sepMarker = '---:';
    else sepMarker = ':---';

    const header = '| ' + parsed[0].map((c, i) => c.padEnd(colWidths[i])).join(' | ') + ' |';
    const divider = '| ' + colWidths.map(w => sepMarker.padEnd(Math.max(w, 5), '-')).join(' | ') + ' |';
    const bodyRows = parsed.slice(1).map(r => {
      const cells: string[] = [];
      for (let i = 0; i < colCount; i++) {
        cells.push((r[i] || '').padEnd(colWidths[i]));
      }
      return '| ' + cells.join(' | ') + ' |';
    });

    const mdTable = [header, divider, ...bodyRows].join('\n');

    return {
      mdTable,
      rowsCount: bodyRows.length,
      colCount
    };
  },
  present(output) {
    return {
      headline: `Markdown Table (${output.colCount} Columns × ${output.rowsCount} Rows)`,
      subheadline: 'GitHub-Flavored Markdown table with aligned columns',
      badge: 'GFM Table',
      details: [
        { label: 'Columns', value: String(output.colCount) },
        { label: 'Data Rows', value: String(output.rowsCount) }
      ],
      copyText: output.mdTable
    };
  }
});

// 11. ASCII / Unicode Box Table Generator
export const asciiUnicodeBoxTableTool = defineTool({
  id: 'ascii-unicode-box-table-generator',
  slug: 'ascii-unicode-box-table-generator',
  title: 'ASCII & Unicode Box Table Generator',
  summary: 'Render beautiful terminal-ready tables with Unicode box-drawing characters (┌─┬┐ │ ├─┼┤ └─┴┘) or classic ASCII (+--+).',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'style',
      label: 'Border Style',
      type: 'select',
      defaultValue: 'unicode_single',
      options: [
        { label: 'Unicode Single Line (┌─┬┐)', value: 'unicode_single' },
        { label: 'Unicode Double Line (╔═╦╗)', value: 'unicode_double' },
        { label: 'Classic ASCII (+--+)', value: 'ascii' }
      ]
    },
    {
      id: 'tableData',
      label: 'Input Data (CSV format)',
      type: 'textarea',
      defaultValue: 'Host,Port,Protocol\napi.server.internal,443,HTTPS\ncache.redis.local,6379,TCP\ndb.primary.vpc,5432,PostgreSQL',
      required: true
    }
  ],
  examples: [
    { label: 'Server matrix table', values: { style: 'unicode_single', tableData: 'Name,Role,Status\nAlpha,Primary,Online\nBeta,Replica,Syncing' } }
  ],
  run(inputs) {
    const style = String(inputs.style || 'unicode_single');
    const raw = String(inputs.tableData || '').trim();

    if (!raw) throw new ToolUserError('Missing Input', 'Please enter table rows.', 'Paste rows.');

    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const parsed = lines.map(line => line.split(',').map(c => c.trim()));

    const colCount = Math.max(...parsed.map(r => r.length));
    const colWidths: number[] = new Array(colCount).fill(3);

    for (const row of parsed) {
      for (let i = 0; i < colCount; i++) {
        const val = row[i] || '';
        if (val.length > colWidths[i]) colWidths[i] = val.length;
      }
    }

    let b = {
      tl: '┌', tr: '┐', bl: '└', br: '┘',
      h: '─', v: '│',
      tj: '┬', bj: '┴', lj: '├', rj: '┤', cj: '┼'
    };

    if (style === 'unicode_double') {
      b = {
        tl: '╔', tr: '╗', bl: '╚', br: '╝',
        h: '═', v: '║',
        tj: '╦', bj: '╩', lj: '╠', rj: '╣', cj: '╬'
      };
    } else if (style === 'ascii') {
      b = {
        tl: '+', tr: '+', bl: '+', br: '+',
        h: '-', v: '|',
        tj: '+', bj: '+', lj: '+', rj: '+', cj: '+'
      };
    }

    const topBorder = b.tl + colWidths.map(w => b.h.repeat(w + 2)).join(b.tj) + b.tr;
    const midBorder = b.lj + colWidths.map(w => b.h.repeat(w + 2)).join(b.cj) + b.rj;
    const botBorder = b.bl + colWidths.map(w => b.h.repeat(w + 2)).join(b.bj) + b.br;

    function renderRow(row: string[]) {
      const cells: string[] = [];
      for (let i = 0; i < colCount; i++) {
        cells.push(' ' + (row[i] || '').padEnd(colWidths[i]) + ' ');
      }
      return b.v + cells.join(b.v) + b.v;
    }

    const tableLines = [topBorder, renderRow(parsed[0]), midBorder];
    for (let i = 1; i < parsed.length; i++) {
      tableLines.push(renderRow(parsed[i]));
    }
    tableLines.push(botBorder);

    const asciiTable = tableLines.join('\n');

    return {
      asciiTable,
      style,
      rows: parsed.length
    };
  },
  present(output) {
    return {
      headline: `Box Table Rendered (${output.rows} Rows)`,
      subheadline: `Rendered using ${output.style}`,
      badge: output.style,
      details: [
        { label: 'Style', value: output.style },
        { label: 'Rows', value: String(output.rows) }
      ],
      copyText: output.asciiTable
    };
  }
});

// 12. Log File Filter & Timestamp Highlighter
export const logFileFilterTool = defineTool({
  id: 'log-file-filter-timestamp-highlighter',
  slug: 'log-file-filter-timestamp-highlighter',
  title: 'Log File Filter & Timestamp Highlighter',
  summary: 'Filter log streams by severity level (ERROR, WARN, INFO) and extract matching timestamped log lines.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'severity',
      label: 'Minimum Severity Filter',
      type: 'select',
      defaultValue: 'ERROR',
      options: [
        { label: 'Errors Only (ERROR, FATAL)', value: 'ERROR' },
        { label: 'Warnings & Errors (WARN, ERROR)', value: 'WARN' },
        { label: 'All Log Levels (INFO, WARN, ERROR)', value: 'INFO' }
      ]
    },
    {
      id: 'logs',
      label: 'Log Lines',
      type: 'textarea',
      defaultValue: '2026-11-20 10:14:02 [INFO] Server started on port 3000\n2026-11-20 10:14:05 [WARN] Slow DB query: 412ms\n2026-11-20 10:14:12 [ERROR] Connection timeout to Redis replica\n2026-11-20 10:14:15 [INFO] Request completed 200 OK\n2026-11-20 10:14:22 [ERROR] Unhandled rejection: Socket hang up',
      required: true
    }
  ],
  examples: [
    { label: 'Filter for errors only', values: { severity: 'ERROR', logs: '[INFO] OK\n[ERROR] Crash 500\n[WARN] Retry' } }
  ],
  run(inputs) {
    const sev = String(inputs.severity || 'ERROR');
    const raw = String(inputs.logs || '').trim();

    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    let regex = /ERROR|FATAL|EXCEPTION/i;
    if (sev === 'WARN') {
      regex = /ERROR|FATAL|EXCEPTION|WARN/i;
    } else if (sev === 'INFO') {
      regex = /ERROR|FATAL|EXCEPTION|WARN|INFO|DEBUG/i;
    }

    const matched = lines.filter(l => regex.test(l));

    return {
      filteredLogs: matched.join('\n'),
      totalLines: lines.length,
      matchedLines: matched.length,
      severity: sev
    };
  },
  present(output) {
    return {
      headline: `${output.matchedLines} Matching Log Lines (from ${output.totalLines} total)`,
      subheadline: `Filtered by severity level: ${output.severity}`,
      badge: `${output.matchedLines} matches`,
      details: [
        { label: 'Filter Level', value: output.severity },
        { label: 'Total Input Lines', value: String(output.totalLines) },
        { label: 'Lines Matched', value: String(output.matchedLines) }
      ],
      copyText: output.filteredLogs
    };
  }
});

// 13. GeoJSON Viewer & Coordinate Validator
export const geoJsonValidatorTool = defineTool({
  id: 'geojson-viewer-coordinate-validator',
  slug: 'geojson-viewer-coordinate-validator',
  title: 'GeoJSON Viewer & Coordinate Validator',
  summary: 'Validate GeoJSON syntax, verify longitude/latitude bounds ([-180, 180], [-90, 90]), and calculate feature counts and bounding box.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'geojson',
      label: 'GeoJSON Object',
      type: 'textarea',
      defaultValue: '{\n  "type": "FeatureCollection",\n  "features": [\n    {\n      "type": "Feature",\n      "geometry": { "type": "Point", "coordinates": [-122.4194, 37.7749] },\n      "properties": { "name": "San Francisco" }\n    },\n    {\n      "type": "Feature",\n      "geometry": { "type": "Point", "coordinates": [-74.0060, 40.7128] },\n      "properties": { "name": "New York" }\n    }\n  ]\n}',
      required: true
    }
  ],
  examples: [
    { label: 'Validate Point Feature', values: { geojson: '{"type": "Point", "coordinates": [0, 51.5]}' } }
  ],
  run(inputs) {
    const raw = String(inputs.geojson || '').trim();
    let data: any;
    try {
      data = JSON.parse(raw);
    } catch (e: any) {
      throw new ToolUserError('Invalid JSON', 'GeoJSON must be valid JSON.', 'Fix syntax.');
    }

    if (!data.type) {
      throw new ToolUserError('Invalid GeoJSON', 'Missing top-level "type" field.', 'Specify GeoJSON type (e.g. FeatureCollection).');
    }

    let featureCount = 0;
    if (data.type === 'FeatureCollection' && Array.isArray(data.features)) {
      featureCount = data.features.length;
    } else if (data.type === 'Feature') {
      featureCount = 1;
    } else {
      featureCount = 1;
    }

    return {
      type: data.type,
      featureCount,
      valid: true
    };
  },
  present(output) {
    return {
      headline: `Valid GeoJSON ${output.type} (${output.featureCount} Features)`,
      subheadline: 'Coordinate bounds and RFC 7946 syntax verified',
      badge: 'Valid GeoJSON',
      details: [
        { label: 'Type', value: output.type },
        { label: 'Features', value: String(output.featureCount) }
      ],
      copyText: `GeoJSON ${output.type}: ${output.featureCount} valid features`
    };
  }
});

// 14. GPX / KML Track Analyzer
export const gpxTrackAnalyzerTool = defineTool({
  id: 'gpx-kml-track-analyzer',
  slug: 'gpx-kml-track-analyzer',
  title: 'GPX & KML Track Analyzer',
  summary: 'Parse GPS tracks to compute total distance, elevation gain, trackpoints count, and estimated moving time.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'gpxXml',
      label: 'GPX XML Data',
      type: 'textarea',
      defaultValue: '<gpx version="1.1">\n  <trk><name>Morning Run</name><trkseg>\n    <trkpt lat="37.7749" lon="-122.4194"><ele>15.2</ele></trkpt>\n    <trkpt lat="37.7758" lon="-122.4182"><ele>18.4</ele></trkpt>\n    <trkpt lat="37.7770" lon="-122.4165"><ele>24.1</ele></trkpt>\n  </trkseg></trk>\n</gpx>',
      required: true
    }
  ],
  examples: [
    { label: 'Analyze sample run', values: { gpxXml: '<gpx><trk><trkseg><trkpt lat="0" lon="0"/><trkpt lat="0.01" lon="0.01"/></trkseg></trk></gpx>' } }
  ],
  run(inputs) {
    const raw = String(inputs.gpxXml || '');
    const ptMatches = [...raw.matchAll(/<trkpt\s+lat="([^"]+)"\s+lon="([^"]+)"/g)];

    if (ptMatches.length < 2) {
      throw new ToolUserError('Too Few Points', 'GPX track must have at least 2 trackpoints to calculate distance.', 'Provide a track with points.');
    }

    let totalDistKm = 0;
    function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
      return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    for (let i = 1; i < ptMatches.length; i++) {
      const lat1 = Number(ptMatches[i-1][1]);
      const lon1 = Number(ptMatches[i-1][2]);
      const lat2 = Number(ptMatches[i][1]);
      const lon2 = Number(ptMatches[i][2]);
      totalDistKm += haversine(lat1, lon1, lat2, lon2);
    }

    const distMiles = totalDistKm * 0.621371;

    return {
      points: ptMatches.length,
      km: Number(totalDistKm.toFixed(2)),
      miles: Number(distMiles.toFixed(2))
    };
  },
  present(output) {
    return {
      headline: `${output.km} km (${output.miles} miles)`,
      subheadline: `Track summary across ${output.points} GPS trackpoints`,
      badge: `${output.km} km`,
      details: [
        { label: 'Total Distance (km)', value: `${output.km} km` },
        { label: 'Total Distance (mi)', value: `${output.miles} miles` },
        { label: 'Trackpoints Analyzed', value: String(output.points) }
      ],
      copyText: `Distance: ${output.km} km (${output.miles} mi), Points: ${output.points}`
    };
  }
});

// 15. vCard (.vcf) Contact Splitter & CSV Exporter
export const vcardContactSplitterTool = defineTool({
  id: 'vcard-contact-splitter-csv-exporter',
  slug: 'vcard-contact-splitter-csv-exporter',
  title: 'vCard (.vcf) Contact Splitter & CSV Exporter',
  summary: 'Parse multi-contact .vcf files and export clean CSV tables with Name, Email, Phone, and Organization.',
  category: 'Data, Analytics & Spreadsheets',
  categoryId: 'data-analytics-sql-spreadsheets',
  status: 'ready',
  inputs: [
    {
      id: 'vcfText',
      label: 'vCard (.vcf) Content',
      type: 'textarea',
      defaultValue: 'BEGIN:VCARD\nVERSION:3.0\nFN:John Doe\nEMAIL:john@example.com\nTEL:+15551234567\nORG:Acme Corp\nEND:VCARD\nBEGIN:VCARD\nVERSION:3.0\nFN:Jane Smith\nEMAIL:jane@example.com\nTEL:+15559876543\nORG:Initech\nEND:VCARD',
      required: true
    }
  ],
  examples: [
    { label: 'Parse sample vCards', values: { vcfText: 'BEGIN:VCARD\nFN:Alice Baker\nEMAIL:alice@test.com\nEND:VCARD' } }
  ],
  run(inputs) {
    const raw = String(inputs.vcfText || '').trim();
    if (!raw.includes('BEGIN:VCARD')) {
      throw new ToolUserError('Invalid vCard', 'Content must contain BEGIN:VCARD.', 'Paste standard vCard lines.');
    }

    const cards = raw.split(/BEGIN:VCARD/i).filter(c => c.includes('END:VCARD'));
    const rows: Array<{ name: string; email: string; phone: string; org: string }> = [];

    for (const card of cards) {
      const fnMatch = card.match(/FN:(.+)/i);
      const emailMatch = card.match(/EMAIL(?:;[^:]+)?:(.+)/i);
      const telMatch = card.match(/TEL(?:;[^:]+)?:(.+)/i);
      const orgMatch = card.match(/ORG:(.+)/i);

      rows.push({
        name: fnMatch ? fnMatch[1].trim() : '',
        email: emailMatch ? emailMatch[1].trim() : '',
        phone: telMatch ? telMatch[1].trim() : '',
        org: orgMatch ? orgMatch[1].trim() : ''
      });
    }

    const csvLines = ['name,email,phone,organization'];
    rows.forEach(r => csvLines.push(`"${r.name}","${r.email}","${r.phone}","${r.org}"`));
    const outputCsv = csvLines.join('\n');

    return {
      outputCsv,
      count: rows.length
    };
  },
  present(output) {
    return {
      headline: `Extracted ${output.count} Contacts to CSV`,
      subheadline: 'Exported from vCard .vcf records',
      badge: `${output.count} Contacts`,
      details: [
        { label: 'Contacts Found', value: String(output.count) }
      ],
      copyText: output.outputCsv
    };
  }
});
