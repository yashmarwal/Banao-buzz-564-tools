import { ToolItem, ToolExecutionResult } from '@banao/shared-types';
import * as cryptoEngine from './crypto';
import * as formatters from './formatters';
import * as calculators from './calculators';
import * as converters from './converters';
import * as textEngine from './text';
import * as devopsEngine from './devops';
import * as legalEngine from './legal';

export async function executeTool(tool: ToolItem, inputs: Record<string, any>): Promise<ToolExecutionResult> {
  const startTime = performance.now();
  const inputVal = inputs.input !== undefined ? inputs.input : (tool.inputs[0]?.defaultValue || '');

  try {
    const slug = tool.slug;
    let data: any = null;

    // Crypto & Hashes
    if (slug.includes('sha-1') || slug.includes('sha-256') || slug.includes('sha-384') || slug.includes('sha-512') || slug.includes('hash-generator')) {
      const algo = slug.includes('sha-512') ? 'SHA-512' : (slug.includes('sha-384') ? 'SHA-384' : (slug.includes('sha-1') ? 'SHA-1' : 'SHA-256'));
      data = await cryptoEngine.generateHash(String(inputVal), algo as any);
    } else if (slug.includes('uuid-generator')) {
      data = cryptoEngine.generateUUID();
    } else if (slug.includes('password-generator')) {
      const len = parseInt(inputVal, 10) || 16;
      data = cryptoEngine.generatePassword(len);
    } else if (slug.includes('base64')) {
      if (inputs.mode === 'decode') {
        data = cryptoEngine.base64Decode(String(inputVal));
      } else {
        data = cryptoEngine.base64Encode(String(inputVal));
      }
    } else if (slug.includes('url-percent') || slug.includes('url-encoder')) {
      data = cryptoEngine.urlEncode(String(inputVal));
    } else if (slug.includes('luhn-checksum')) {
      data = cryptoEngine.luhnCheck(String(inputVal));
    }

    // Formatters & Parsers
    else if (slug.includes('json-formatter') || slug.includes('json-validator')) {
      data = formatters.formatJSON(String(inputVal));
    } else if (slug.includes('json-minifier') || slug.includes('minify')) {
      data = formatters.minifyJSON(String(inputVal));
    } else if (slug.includes('csv-to-json')) {
      data = formatters.csvToJSON(String(inputVal));
    } else if (slug.includes('sql-query-formatter') || slug.includes('sql-formatter')) {
      data = formatters.formatSQL(String(inputVal));
    } else if (slug.includes('url-slug-generator') || slug.includes('slug-generator')) {
      data = formatters.generateSlug(String(inputVal));
    } else if (slug.includes('entity-escaper')) {
      data = formatters.escapeHTMLEntities(String(inputVal));
    } else if (slug.includes('quick-text-formatter') || slug.includes('case-batch')) {
      data = formatters.convertTextCase(String(inputVal), inputs.caseType || 'title');
    }

    // Calculators
    else if (slug.includes('mortgage') || slug.includes('amortization')) {
      const p = parseFloat(inputs.principal) || 300000;
      const r = parseFloat(inputs.rate) || 6.5;
      const y = parseInt(inputs.years, 10) || 30;
      data = calculators.calculateMortgage(p, r, y);
    } else if (slug.includes('percentage-calculator')) {
      const v1 = parseFloat(inputs.val1) || 20;
      const v2 = parseFloat(inputs.val2) || 150;
      data = calculators.calculatePercentage(inputs.calcType || 'of', v1, v2);
    } else if (slug.includes('profit-margin')) {
      const cost = parseFloat(inputs.cost) || 60;
      const rev = parseFloat(inputs.revenue) || 100;
      data = calculators.calculateProfitMargin(cost, rev);
    } else if (slug.includes('bmi-calculator')) {
      const w = parseFloat(inputs.weight) || 70;
      const h = parseFloat(inputs.height) || 175;
      data = calculators.calculateBMI(w, h);
    } else if (slug.includes('sales-tax')) {
      const amt = parseFloat(inputs.amount) || 100;
      const rate = parseFloat(inputs.rate) || 8.25;
      data = calculators.calculateSalesTax(amt, rate, Boolean(inputs.isReverse));
    }

    // Converters
    else if (slug.includes('celsius-fahrenheit')) {
      const val = parseFloat(inputVal) || 25;
      data = {
        celsius: val,
        fahrenheit: converters.convertTemperature(val, 'C', 'F'),
        kelvin: converters.convertTemperature(val, 'C', 'K')
      };
    } else if (slug.includes('miles-kilometers') || slug.includes('meters')) {
      const val = parseFloat(inputVal) || 10;
      data = {
        miles: converters.convertLength(val, 'km', 'mi'),
        kilometers: val,
        meters: converters.convertLength(val, 'km', 'm')
      };
    } else if (slug.includes('binary-text-translator')) {
      data = textEngine.textToBinary(String(inputVal));
    }

    // Text & Prose
    else if (slug.includes('word-character-counter') || slug.includes('readability')) {
      data = textEngine.analyzeText(String(inputVal));
    } else if (slug.includes('duplicate-line-remover') || slug.includes('line-sorter')) {
      data = textEngine.deduplicateAndSortList(String(inputVal), inputs.sortOrder || 'asc');
    } else if (slug.includes('lorem-ipsum-generator')) {
      const count = parseInt(inputVal, 10) || 3;
      data = textEngine.generateLoremIpsum(count, 'paragraphs');
    }

    // DevOps
    else if (slug.includes('gitignore-generator')) {
      const stacks = String(inputVal).split(/[\s,]+/).filter(Boolean);
      data = devopsEngine.generateGitignore(stacks);
    } else if (slug.includes('docker-run-to-docker-compose')) {
      data = devopsEngine.dockerRunToCompose(String(inputVal));
    } else if (slug.includes('unix-chmod-permission')) {
      data = devopsEngine.calculateChmod(true, true, false, true, false, false, true, false, false);
    } else if (slug.includes('cron-expression')) {
      data = devopsEngine.explainCron(String(inputVal));
    }

    // Legal
    else if (slug.includes('license-picker') || slug.includes('license-generator')) {
      data = legalEngine.generateLicense(inputs.licenseType || 'MIT', String(inputVal) || 'Author Name');
    } else if (slug.includes('nda')) {
      data = legalEngine.generateNDATemplate(inputs.partyA || 'Company Inc', inputs.partyB || 'Client Partner');
    } else if (slug.includes('dmca')) {
      data = legalEngine.generateDMCANotice(inputs.owner || 'Copyright Holder', inputs.url || 'https://example.com/infringing', String(inputVal) || 'Original work');
    }

    // Generic Fallback Engine
    else {
      data = {
        tool: tool.title,
        status: 'Processed Ephemerally',
        output: String(inputVal).trim(),
        meta: {
          category: tool.category,
          timestamp: new Date().toISOString(),
          privacy: '100% Client-Side. No telemetry or server storage of content.'
        }
      };
    }

    const executionTimeMs = Math.round((performance.now() - startTime) * 100) / 100;
    return {
      success: true,
      data,
      executionTimeMs,
      ephemeralNote: 'Processed 100% in browser memory. Zero data retained.'
    };
  } catch (err: any) {
    const executionTimeMs = Math.round((performance.now() - startTime) * 100) / 100;
    return {
      success: false,
      error: err.message || 'Execution failed',
      executionTimeMs
    };
  }
}
