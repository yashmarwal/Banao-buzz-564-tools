/**
 * Developer Security & Productivity Tools (100% Client-Side Pure TypeScript)
 * All 8 remaining tools to complete 100% of developer-security
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. HTML / CSS / JS Minifier & Beautifier
export const htmlCssJsMinifierTool = defineTool({
  id: 'html-css-js-minifier-beautifier',
  slug: 'html-css-js-minifier-beautifier',
  title: 'HTML / CSS / JS Minifier & Beautifier',
  summary: 'Minify to save bandwidth or beautify with clean indentation for HTML, CSS, and JavaScript.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'mode',
      label: 'Operation Mode',
      type: 'select',
      defaultValue: 'minify',
      options: [
        { label: 'Minify (Compress)', value: 'minify' },
        { label: 'Beautify (Format)', value: 'beautify' }
      ]
    },
    {
      id: 'language',
      label: 'Code Language',
      type: 'select',
      defaultValue: 'json',
      options: [
        { label: 'JSON / JavaScript', value: 'json' },
        { label: 'CSS Stylesheet', value: 'css' },
        { label: 'HTML Markup', value: 'html' }
      ]
    },
    {
      id: 'code',
      label: 'Source Code',
      type: 'textarea',
      defaultValue: '{\n  "name": "Banao Buzz",\n  "fast": true,\n  "offline": true\n}',
      required: true
    }
  ],
  examples: [
    {
      label: 'Minify JSON object',
      values: {
        mode: 'minify',
        language: 'json',
        code: '{\n  "version": 2,\n  "ready": true\n}'
      }
    }
  ],
  run(inputs) {
    const mode = String(inputs.mode || 'minify');
    const lang = String(inputs.language || 'json');
    const raw = String(inputs.code || '').trim();

    if (!raw) {
      throw new ToolUserError('Missing Input', 'Please paste code to format or minify.', 'Provide code in the text box.');
    }

    let output = '';
    const originalSize = new TextEncoder().encode(raw).length;

    if (lang === 'json') {
      try {
        const parsed = JSON.parse(raw);
        output = mode === 'minify' ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2);
      } catch (err: any) {
        // Fallback simple line trimmer if not valid JSON
        output = mode === 'minify' 
          ? raw.replace(/\s+/g, ' ').replace(/\s*([\{\}\[\]:,;])\s*/g, '$1')
          : raw.split('\n').map(l => l.trim()).join('\n');
      }
    } else if (lang === 'css') {
      if (mode === 'minify') {
        output = raw
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/\s+/g, ' ')
          .replace(/\s*([\{\};:,])\s*/g, '$1')
          .replace(/;}/g, '}')
          .trim();
      } else {
        output = raw
          .replace(/\s*\{\s*/g, ' {\n  ')
          .replace(/\s*;\s*/g, ';\n  ')
          .replace(/\s*\}\s*/g, '\n}\n')
          .replace(/\n\s*\n/g, '\n')
          .trim();
      }
    } else {
      // HTML
      if (mode === 'minify') {
        output = raw
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/>\s+</g, '><')
          .replace(/\s+/g, ' ')
          .trim();
      } else {
        // Simple HTML indent
        let formatted = '';
        let indent = 0;
        const tokens = raw.replace(/>\s*</g, '><').split(/(?=<)|(?<=>)/);
        for (const token of tokens) {
          if (!token.trim()) continue;
          if (token.startsWith('</')) {
            indent = Math.max(0, indent - 1);
          }
          formatted += '  '.repeat(indent) + token.trim() + '\n';
          if (token.startsWith('<') && !token.startsWith('</') && !token.endsWith('/>') && !token.startsWith('<!')) {
            indent++;
          }
        }
        output = formatted.trim();
      }
    }

    const newSize = new TextEncoder().encode(output).length;
    const diff = originalSize - newSize;
    const savingsPercent = originalSize > 0 ? ((diff / originalSize) * 100).toFixed(1) : '0';

    return {
      output,
      originalSize,
      newSize,
      savingsPercent,
      mode,
      lang
    };
  },
  present(output) {
    const isMin = output.mode === 'minify';
    return {
      headline: isMin ? `Minified: saved ${output.savingsPercent}%` : 'Beautified successfully',
      subheadline: `${output.originalSize} bytes → ${output.newSize} bytes (${output.lang.toUpperCase()})`,
      badge: isMin ? `${output.savingsPercent}% Saved` : 'Formatted',
      details: [
        { label: 'Language', value: output.lang.toUpperCase() },
        { label: 'Original Size', value: `${output.originalSize} B` },
        { label: 'Processed Size', value: `${output.newSize} B` },
        { label: 'Size Difference', value: `${output.originalSize - output.newSize} B` }
      ],
      copyText: output.output
    };
  }
});

/** Split a shell command into words the way a shell does: quotes group, backslash escapes, "\<newline>" continues. */
function shellWords(input: string): string[] {
  const words: string[] = [];
  let current = '';
  let inWord = false;
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote === "'") {
      if (ch === "'") quote = null;
      else current += ch;
    } else if (quote === '"') {
      if (ch === '"') quote = null;
      else if (ch === '\\' && i + 1 < input.length && '"\\$`'.includes(input[i + 1])) current += input[++i];
      else current += ch;
    } else if (ch === '\\') {
      const next = input[i + 1];
      if (next === '\n') i++; // line continuation
      else if (next === '\r' && input[i + 2] === '\n') i += 2;
      else if (next !== undefined) { current += next; inWord = true; i++; }
    } else if (ch === "'" || ch === '"') {
      quote = ch;
      inWord = true;
    } else if (/\s/.test(ch)) {
      if (inWord || current) words.push(current);
      current = '';
      inWord = false;
    } else {
      current += ch;
      inWord = true;
    }
  }
  if (inWord || current) words.push(current);
  return words;
}

/** Read the parts of a cURL command that matter for generating a request. */
function parseCurl(raw: string): { url: string; method: string; headers: Record<string, string>; body: string | null } {
  const words = shellWords(raw);
  let url = '';
  let method = '';
  let forceGet = false;
  const headers: Record<string, string> = {};
  const bodies: string[] = [];
  for (let i = 1; i < words.length; i++) {
    const w = words[i];
    const takeValue = (flag: string): string | null => {
      if (w === flag) return words[++i] ?? null;
      if (w.startsWith(flag + '=')) return w.slice(flag.length + 1);
      return null;
    };
    let v: string | null;
    if ((v = takeValue('-X')) !== null || (v = takeValue('--request')) !== null) method = v.toUpperCase();
    else if ((v = takeValue('-H')) !== null || (v = takeValue('--header')) !== null) {
      const colon = v.indexOf(':');
      if (colon > 0) headers[v.slice(0, colon).trim()] = v.slice(colon + 1).trim();
    } else if (
      (v = takeValue('--data-raw')) !== null || (v = takeValue('--data-binary')) !== null ||
      (v = takeValue('--data-urlencode')) !== null || (v = takeValue('--data')) !== null || (v = takeValue('-d')) !== null
    ) bodies.push(v);
    else if ((v = takeValue('--url')) !== null) url = v;
    else if (w === '-G' || w === '--get') forceGet = true;
    else if (/^https?:\/\//i.test(w)) url = w;
  }
  const body = bodies.length > 0 ? bodies.join('&') : null;
  if (!method) method = body !== null && !forceGet ? 'POST' : 'GET';
  return { url: url || 'https://api.example.com', method, headers, body: forceGet ? null : body };
}

// 2. cURL-to-Code Converter (Fetch, Python requests, Go)
export const curlToCodeTool = defineTool({
  id: 'curl-to-code-converter',
  slug: 'curl-to-code-converter',
  title: 'cURL-to-Code Converter',
  summary: 'Instantly convert cURL shell commands into idiomatic JavaScript Fetch, Python requests, or Go code.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'targetLanguage',
      label: 'Target Language',
      type: 'select',
      defaultValue: 'javascript',
      options: [
        { label: 'JavaScript (Fetch)', value: 'javascript' },
        { label: 'Python (requests)', value: 'python' },
        { label: 'Go (net/http)', value: 'go' }
      ]
    },
    {
      id: 'curlCommand',
      label: 'cURL Command',
      type: 'textarea',
      defaultValue: `curl -X POST "https://api.example.com/v1/users" \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer my_secret_token" \\\n  -d '{"name": "Alice", "role": "admin"}'`,
      required: true
    }
  ],
  examples: [
    {
      label: 'Simple GET request',
      values: {
        targetLanguage: 'python',
        curlCommand: 'curl -H "Accept: application/json" https://api.github.com/users/octocat'
      }
    }
  ],
  run(inputs) {
    const raw = String(inputs.curlCommand || '').trim();
    const lang = String(inputs.targetLanguage || 'javascript');

    if (!raw.startsWith('curl')) {
      throw new ToolUserError('Invalid cURL Command', 'The input must begin with "curl".', 'Paste a standard cURL command line.');
    }

    const parsed = parseCurl(raw);
    const { url, method, headers, body } = parsed;
    // A body is sent exactly as curl would send it: as the plain string it is.
    const bodyLiteral = body === null ? null : JSON.stringify(body);

    let generatedCode = '';

    if (lang === 'javascript') {
      const headerStr = Object.keys(headers).length > 0
        ? JSON.stringify(headers, null, 4).replace(/\n/g, '\n  ')
        : '{}';
      generatedCode = `const response = await fetch(${JSON.stringify(url)}, {
  method: "${method}",
  headers: ${headerStr}${bodyLiteral ? `,\n  body: ${bodyLiteral}` : ''}
});

const data = await response.text();
console.log(data);`;
    } else if (lang === 'python') {
      const pyHeaders = `headers = ${Object.keys(headers).length > 0 ? JSON.stringify(headers, null, 4) : '{}'}\n`;
      const pyData = bodyLiteral ? `data = ${bodyLiteral}\n` : '';
      generatedCode = `import requests

url = ${JSON.stringify(url)}
${pyHeaders}${pyData}
response = requests.${method.toLowerCase()}(
    url,
    headers=headers${bodyLiteral ? ',\n    data=data' : ''}
)

print(response.status_code)
print(response.text)`;
    } else {
      generatedCode = `package main

import (
\t"fmt"
\t"io"
\t"net/http"${bodyLiteral ? '\n\t"strings"' : ''}
)

func main() {
\tclient := &http.Client{}
\treq, err := http.NewRequest("${method}", ${JSON.stringify(url)}, ${bodyLiteral ? `strings.NewReader(${bodyLiteral})` : 'nil'})
\tif err != nil {
\t\tpanic(err)
\t}
${Object.entries(headers).map(([k, v]) => `\treq.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`).join('\n')}

\tresp, err := client.Do(req)
\tif err != nil {
\t\tpanic(err)
\t}
\tdefer resp.Body.Close()

\tbody, _ := io.ReadAll(resp.Body)
\tfmt.Println(string(body))
}`;
    }

    return {
      code: generatedCode,
      url,
      method,
      lang
    };
  },
  present(output) {
    return {
      headline: `${output.method} ${output.url}`,
      subheadline: `Converted to ${output.lang.toUpperCase()}`,
      badge: output.method,
      details: [
        { label: 'Language', value: output.lang },
        { label: 'HTTP Method', value: output.method },
        { label: 'Target URL', value: output.url }
      ],
      copyText: output.code
    };
  }
});

// 3. ERD Database Studio (Export SQL / Prisma / Drizzle)
export const erdDatabaseStudioTool = defineTool({
  id: 'erd-database-studio',
  slug: 'erd-database-studio',
  title: 'ERD Database Studio',
  summary: 'Define database tables and columns and instantly export production SQL DDL, Prisma schema, or Drizzle schema.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'format',
      label: 'Export Format',
      type: 'select',
      defaultValue: 'sql',
      options: [
        { label: 'PostgreSQL DDL (SQL)', value: 'sql' },
        { label: 'Prisma Schema (.prisma)', value: 'prisma' },
        { label: 'Drizzle ORM (TypeScript)', value: 'drizzle' }
      ]
    },
    {
      id: 'tableName',
      label: 'Table Name',
      type: 'text',
      defaultValue: 'users',
      required: true
    },
    {
      id: 'columns',
      label: 'Columns (name:type per line)',
      type: 'textarea',
      defaultValue: 'id:uuid:pk\nemail:string:unique\nfull_name:string\ncreated_at:timestamp',
      help: 'Format: column_name:type:attribute (e.g. id:uuid:pk, email:string:unique, age:number)'
    }
  ],
  examples: [
    {
      label: 'Products table schema',
      values: {
        format: 'sql',
        tableName: 'products',
        columns: 'id:uuid:pk\ntitle:string\nprice_cents:number\nin_stock:boolean'
      }
    }
  ],
  run(inputs) {
    const format = String(inputs.format || 'sql');
    const table = String(inputs.tableName || 'users').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    const colLines = String(inputs.columns || '').trim().split('\n').filter(Boolean);

    if (!colLines.length) {
      throw new ToolUserError('No Columns Defined', 'Please provide at least one column definition.', 'Add column rows like id:uuid:pk');
    }

    const parsedCols = colLines.map(line => {
      const parts = line.split(':').map(s => s.trim().toLowerCase());
      return {
        name: parts[0] || 'col',
        type: parts[1] || 'string',
        attr: parts[2] || ''
      };
    });

    let code = '';

    if (format === 'sql') {
      const colDefs = parsedCols.map(c => {
        let sqlType = 'TEXT';
        if (c.type === 'uuid') sqlType = 'UUID';
        else if (c.type === 'number') sqlType = 'INTEGER';
        else if (c.type === 'boolean') sqlType = 'BOOLEAN';
        else if (c.type === 'timestamp') sqlType = 'TIMESTAMPTZ DEFAULT NOW()';

        let extra = '';
        if (c.attr === 'pk') extra = ' PRIMARY KEY DEFAULT gen_random_uuid()';
        else if (c.attr === 'unique') extra = ' UNIQUE NOT NULL';
        else if (c.attr === 'notnull') extra = ' NOT NULL';

        return `  "${c.name}" ${sqlType}${extra}`;
      });

      code = `CREATE TABLE "${table}" (\n${colDefs.join(',\n')}\n);`;
    } else if (format === 'prisma') {
      const fields = parsedCols.map(c => {
        let pType = 'String';
        if (c.type === 'number') pType = 'Int';
        else if (c.type === 'boolean') pType = 'Boolean';
        else if (c.type === 'timestamp') pType = 'DateTime @default(now())';

        let pAttr = '';
        if (c.attr === 'pk') pAttr = ' @id @default(uuid())';
        else if (c.attr === 'unique') pAttr = ' @unique';

        return `  ${c.name.padEnd(14)} ${pType}${pAttr}`;
      });

      code = `model ${table.charAt(0).toUpperCase() + table.slice(1)} {\n${fields.join('\n')}\n}`;
    } else {
      // Drizzle
      const fields = parsedCols.map(c => {
        if (c.attr === 'pk') return `  ${c.name}: uuid('${c.name}').defaultRandom().primaryKey(),`;
        if (c.type === 'timestamp') return `  ${c.name}: timestamp('${c.name}').defaultNow().notNull(),`;
        if (c.type === 'number') return `  ${c.name}: integer('${c.name}'),`;
        if (c.type === 'boolean') return `  ${c.name}: boolean('${c.name}').default(false),`;
        return `  ${c.name}: text('${c.name}')${c.attr === 'unique' ? '.unique()' : ''},`;
      });

      code = `import { pgTable, text, uuid, integer, boolean, timestamp } from 'drizzle-orm/pg-core';\n\nexport const ${table} = pgTable('${table}', {\n${fields.join('\n')}\n});`;
    }

    return {
      code,
      format,
      table,
      columnCount: parsedCols.length
    };
  },
  present(output) {
    return {
      headline: `Table "${output.table}" (${output.columnCount} columns)`,
      subheadline: `Exported to ${output.format.toUpperCase()}`,
      badge: output.format.toUpperCase(),
      details: [
        { label: 'Table Name', value: output.table },
        { label: 'Columns', value: String(output.columnCount) },
        { label: 'Format', value: output.format }
      ],
      copyText: output.code
    };
  }
});

// 4. Docker run to docker-compose.yml Converter
export const dockerRunToComposeTool = defineTool({
  id: 'docker-run-to-docker-composeyml-converter',
  slug: 'docker-run-to-docker-composeyml-converter',
  title: 'Docker run to docker-compose.yml Converter',
  summary: 'Convert command-line "docker run" flags into a structured, production-ready docker-compose.yml file.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'command',
      label: 'Docker Run Command',
      type: 'textarea',
      defaultValue: 'docker run -d --name redis-cache -p 6379:6379 -v redis-data:/data --restart always redis:7-alpine',
      required: true
    }
  ],
  examples: [
    {
      label: 'Nginx container with port and volume',
      values: {
        command: 'docker run -d --name my-web -p 8080:80 -v ./html:/usr/share/nginx/html nginx:alpine'
      }
    }
  ],
  run(inputs) {
    const raw = String(inputs.command || '').trim();

    if (!raw.startsWith('docker run')) {
      throw new ToolUserError('Invalid Command', 'Command must start with "docker run".', 'Paste a docker run command.');
    }

    // Name
    const nameMatch = raw.match(/--name\s+([^\s]+)/);
    const serviceName = nameMatch ? nameMatch[1] : 'app';

    // Ports
    const ports: string[] = [];
    const portRegex = /(?:-p|--publish)\s+([^\s]+)/g;
    let pMatch;
    while ((pMatch = portRegex.exec(raw)) !== null) {
      ports.push(pMatch[1].replace(/['"]/g, ''));
    }

    // Volumes
    const volumes: string[] = [];
    const volRegex = /(?:-v|--volume)\s+([^\s]+)/g;
    let vMatch;
    while ((vMatch = volRegex.exec(raw)) !== null) {
      volumes.push(vMatch[1].replace(/['"]/g, ''));
    }

    // Environment variables
    const envs: string[] = [];
    const envRegex = /(?:-e|--env)\s+([^\s]+)/g;
    let eMatch;
    while ((eMatch = envRegex.exec(raw)) !== null) {
      envs.push(eMatch[1].replace(/['"]/g, ''));
    }

    // Restart policy
    const restartMatch = raw.match(/--restart\s+([^\s]+)/);
    const restart = restartMatch ? restartMatch[1] : null;

    // Image (last token not matching flags)
    const tokens = raw.split(/\s+/).filter(t => t.length > 0);
    const image = tokens[tokens.length - 1];

    let compose = `version: '3.8'\n\nservices:\n  ${serviceName}:\n    image: ${image}\n    container_name: ${serviceName}`;

    if (restart) {
      compose += `\n    restart: ${restart}`;
    }

    if (ports.length > 0) {
      compose += `\n    ports:\n${ports.map(p => `      - "${p}"`).join('\n')}`;
    }

    if (envs.length > 0) {
      compose += `\n    environment:\n${envs.map(e => `      - ${e}`).join('\n')}`;
    }

    if (volumes.length > 0) {
      compose += `\n    volumes:\n${volumes.map(v => `      - ${v}`).join('\n')}`;
    }

    return {
      compose,
      serviceName,
      image,
      portsCount: ports.length,
      volumesCount: volumes.length
    };
  },
  present(output) {
    return {
      headline: `Service "${output.serviceName}" (${output.image})`,
      subheadline: 'Converted to docker-compose.yml',
      badge: 'docker-compose',
      details: [
        { label: 'Service Name', value: output.serviceName },
        { label: 'Image', value: output.image },
        { label: 'Ports Mapped', value: String(output.portsCount) },
        { label: 'Volumes', value: String(output.volumesCount) }
      ],
      copyText: output.compose
    };
  }
});

// 5. URL-to-Responsive Breakpoint Previewer
export const urlResponsiveBreakpointTool = defineTool({
  id: 'url-to-responsive-breakpoint-previewer',
  slug: 'url-to-responsive-breakpoint-previewer',
  title: 'Responsive Breakpoint Presets & Viewport Calculator',
  summary: 'Calculate layout dimensions, safe media query thresholds, and viewport scaling for modern mobile, tablet, and desktop viewports.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'targetWidth',
      label: 'Viewport Width (px)',
      type: 'number',
      defaultValue: 390,
      min: 240,
      max: 3840,
      unit: 'px',
      required: true
    },
    {
      id: 'targetHeight',
      label: 'Viewport Height (px)',
      type: 'number',
      defaultValue: 844,
      min: 240,
      max: 2160,
      unit: 'px',
      required: true
    }
  ],
  examples: [
    { label: 'iPhone 14 standard portrait', values: { targetWidth: 390, targetHeight: 844 } },
    { label: 'iPad Air landscape', values: { targetWidth: 1180, targetHeight: 820 } },
    { label: 'Desktop Full HD', values: { targetWidth: 1920, targetHeight: 1080 } }
  ],
  run(inputs) {
    const w = Number(inputs.targetWidth ?? 390);
    const h = Number(inputs.targetHeight ?? 844);

    let deviceClass = 'Mobile';
    let tailwindBreakpoint = 'base (< 640px)';
    if (w >= 1536) {
      deviceClass = 'Extra Large Desktop';
      tailwindBreakpoint = '2xl (≥ 1536px)';
    } else if (w >= 1280) {
      deviceClass = 'Desktop';
      tailwindBreakpoint = 'xl (≥ 1280px)';
    } else if (w >= 1024) {
      deviceClass = 'Small Desktop / Laptop';
      tailwindBreakpoint = 'lg (≥ 1024px)';
    } else if (w >= 768) {
      deviceClass = 'Tablet Portrait';
      tailwindBreakpoint = 'md (≥ 768px)';
    } else if (w >= 640) {
      deviceClass = 'Large Mobile / Phablet';
      tailwindBreakpoint = 'sm (≥ 640px)';
    }

    const aspectRatio = (w / h).toFixed(2);
    const orientation = w > h ? 'Landscape' : w < h ? 'Portrait' : 'Square';
    const mediaQuery = `@media (min-width: ${w}px) and (orientation: ${orientation.toLowerCase()})`;

    return {
      w,
      h,
      deviceClass,
      tailwindBreakpoint,
      aspectRatio,
      orientation,
      mediaQuery
    };
  },
  present(output) {
    return {
      headline: `${output.deviceClass} (${output.w} × ${output.h} px)`,
      subheadline: `Tailwind: ${output.tailwindBreakpoint} • ${output.orientation}`,
      badge: output.orientation,
      details: [
        { label: 'Width', value: `${output.w} px` },
        { label: 'Height', value: `${output.h} px` },
        { label: 'Aspect Ratio', value: output.aspectRatio },
        { label: 'Tailwind Target', value: output.tailwindBreakpoint },
        { label: 'CSS Media Query', value: output.mediaQuery }
      ],
      copyText: output.mediaQuery
    };
  }
});

// 6. XML / HTML Entity Escaper
export const xmlHtmlEntityEscaperTool = defineTool({
  id: 'xml-html-entity-escaper',
  slug: 'xml-html-entity-escaper',
  title: 'XML / HTML Entity Escaper & Unescaper',
  summary: 'Safely encode special XML and HTML entities (& < > " \') for embedding, or unescape HTML entities back to raw text.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'action',
      label: 'Action',
      type: 'select',
      defaultValue: 'escape',
      options: [
        { label: 'Escape (Encode Entities)', value: 'escape' },
        { label: 'Unescape (Decode Entities)', value: 'unescape' }
      ]
    },
    {
      id: 'text',
      label: 'Input String',
      type: 'textarea',
      defaultValue: '<div class="banner">5 > 3 & "quote"</div>',
      required: true
    }
  ],
  examples: [
    { label: 'Escape HTML tags', values: { action: 'escape', text: '<script>alert("XSS & fun")</script>' } },
    { label: 'Unescape entities', values: { action: 'unescape', text: '&lt;h1&gt;Hello &amp; Welcome&lt;/h1&gt;' } }
  ],
  run(inputs) {
    const action = String(inputs.action || 'escape');
    const raw = String(inputs.text || '');

    let result = '';
    if (action === 'escape') {
      result = raw
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    } else {
      result = raw
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&#x27;/g, "'");
    }

    return {
      result,
      action,
      charsCount: result.length
    };
  },
  present(output) {
    return {
      headline: output.action === 'escape' ? 'Entities Escaped' : 'Entities Unescaped',
      subheadline: `${output.charsCount} characters output`,
      badge: output.action === 'escape' ? 'Encoded' : 'Decoded',
      details: [
        { label: 'Action', value: output.action },
        { label: 'Character Count', value: String(output.charsCount) }
      ],
      copyText: output.result
    };
  }
});

// 7. List Converter & Duplicate Line Remover
export const listConverterDuplicateRemoverTool = defineTool({
  id: 'list-converter-duplicate-line-remover',
  slug: 'list-converter-duplicate-line-remover',
  title: 'List Converter & Duplicate Line Remover',
  summary: 'Deduplicate lines, sort alphabetically or by length, trim whitespace, remove empty lines, and format as JSON/CSV array.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'sortMode',
      label: 'Sorting',
      type: 'select',
      defaultValue: 'az',
      options: [
        { label: 'A to Z (Alphabetical)', value: 'az' },
        { label: 'Z to A (Reverse)', value: 'za' },
        { label: 'By Line Length (Shortest First)', value: 'length' },
        { label: 'Original Order (No Sorting)', value: 'none' }
      ]
    },
    {
      id: 'outputFormat',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'lines',
      options: [
        { label: 'Plain Lines', value: 'lines' },
        { label: 'Comma-Separated (CSV)', value: 'csv' },
        { label: 'JSON String Array', value: 'json' }
      ]
    },
    {
      id: 'lines',
      label: 'Input Items (one per line)',
      type: 'textarea',
      defaultValue: 'apple\nbanana\norange\napple\ngrape\nbanana\npear',
      required: true
    }
  ],
  examples: [
    {
      label: 'Clean and deduplicate fruit list',
      values: {
        sortMode: 'az',
        outputFormat: 'lines',
        lines: 'apple\nbanana\norange\napple\ngrape\nbanana'
      }
    }
  ],
  run(inputs) {
    const raw = String(inputs.lines || '');
    const sort = String(inputs.sortMode || 'az');
    const fmt = String(inputs.outputFormat || 'lines');

    const originalLines = raw.split('\n').map(l => l.trim()).filter(Boolean);
    const uniqueSet = new Set<string>();

    for (const line of originalLines) {
      uniqueSet.add(line);
    }

    const uniqueLines = Array.from(uniqueSet);

    if (sort === 'az') {
      uniqueLines.sort((a, b) => a.localeCompare(b));
    } else if (sort === 'za') {
      uniqueLines.sort((a, b) => b.localeCompare(a));
    } else if (sort === 'length') {
      uniqueLines.sort((a, b) => a.length - b.length || a.localeCompare(b));
    }

    let resultText = '';
    if (fmt === 'csv') {
      resultText = uniqueLines.join(', ');
    } else if (fmt === 'json') {
      resultText = JSON.stringify(uniqueLines, null, 2);
    } else {
      resultText = uniqueLines.join('\n');
    }

    const removedCount = originalLines.length - uniqueLines.length;

    return {
      resultText,
      originalCount: originalLines.length,
      uniqueCount: uniqueLines.length,
      removedCount,
      sort,
      fmt
    };
  },
  present(output) {
    return {
      headline: `${output.uniqueCount} Unique Items (${output.removedCount} duplicates removed)`,
      subheadline: `From ${output.originalCount} total input lines`,
      badge: `${output.uniqueCount} items`,
      details: [
        { label: 'Original Count', value: String(output.originalCount) },
        { label: 'Unique Count', value: String(output.uniqueCount) },
        { label: 'Duplicates Removed', value: String(output.removedCount) },
        { label: 'Sort Applied', value: output.sort }
      ],
      copyText: output.resultText
    };
  }
});

// 8. URL Slug Generator
export const urlSlugGeneratorTool = defineTool({
  id: 'url-slug-generator',
  slug: 'url-slug-generator',
  title: 'URL Slug Generator',
  summary: 'Convert article titles and raw strings into SEO-friendly, clean, lowercased URL slugs with diacritic normalization.',
  category: 'Developer & Security',
  categoryId: 'developer-security',
  status: 'ready',
  inputs: [
    {
      id: 'separator',
      label: 'Word Separator',
      type: 'select',
      defaultValue: '-',
      options: [
        { label: 'Hyphen (kebab-case)', value: '-' },
        { label: 'Underscore (snake_case)', value: '_' }
      ]
    },
    {
      id: 'title',
      label: 'Input Title / String',
      type: 'text',
      defaultValue: '10 Secrets of Modern Web Design in 2026! (How to Build Fast & Beautiful Apps)',
      required: true
    }
  ],
  examples: [
    { label: 'Blog post title to slug', values: { separator: '-', title: 'The Ultimate Guide to React 19 & Next.js!' } }
  ],
  run(inputs) {
    const raw = String(inputs.title || '').trim();
    const sep = String(inputs.separator || '-');

    if (!raw) {
      throw new ToolUserError('Missing Input', 'Please enter a title to convert into a slug.', 'Type or paste a title.');
    }

    // Normalize unicode (diacritics: é -> e)
    const normalized = raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    // Replace non-alphanumeric with separator
    const slug = normalized
      .replace(/[^a-z0-9]+/g, sep)
      .replace(new RegExp(`^\\${sep}+|\\${sep}+$`, 'g'), '');

    return {
      slug,
      original: raw,
      length: slug.length
    };
  },
  present(output) {
    return {
      headline: output.slug,
      subheadline: `URL Slug (${output.length} characters)`,
      badge: 'SEO Friendly',
      details: [
        { label: 'Generated Slug', value: output.slug },
        { label: 'Character Count', value: String(output.length) }
      ],
      copyText: output.slug
    };
  }
});
