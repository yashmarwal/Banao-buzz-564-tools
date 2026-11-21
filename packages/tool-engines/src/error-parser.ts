import { ToolItem, ToolErrorDetails } from '@banao/shared-types';
import { getToolDefinition } from './core/runner-framework';

export function getSampleInputsForTool(tool: ToolItem): Record<string, any> {
  const def = getToolDefinition(tool.slug || tool.id);
  if (def && def.examples && def.examples.length > 0 && def.examples[0].values) {
    return { ...def.examples[0].values };
  }

  const slug = tool.slug;

  if (slug.includes('jwt')) {
    return { input: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsZXggTW9yZ2FuIiwiYWRtaW4iOnRydWUsImlhdCI6MTY3MjUzOTAwMCwiZXhwIjoyMDgwMDAwMDAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c' };
  }
  if (slug.includes('contrast')) {
    return { fg: '#111827', bg: '#FFFFFF', input: '#111827' };
  }
  if (slug.includes('aspect-ratio')) {
    return { width: 1920, height: 1080, input: '1920' };
  }
  if (slug.includes('email-signature')) {
    return { fullName: 'Alex Morgan', jobTitle: 'Principal Systems Architect', companyName: 'Enterprise Cloud Solutions', email: 'alex.morgan@enterprise.io' };
  }
  if (slug.includes('resume') || slug.includes('ats')) {
    return { 
      input: 'Senior Full Stack Engineer with 8 years experience in TypeScript, React, Next.js, Node.js, and Cloud Architecture.',
      jobDescription: 'Seeking Senior Full Stack Engineer with expertise in TypeScript, React, Next.js, and Cloud Architecture.'
    };
  }
  if (slug.includes('youtube') || slug.includes('thumbnail')) {
    return { input: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' };
  }
  if (slug.includes('pdf-merger')) {
    return { outputName: 'merged-enterprise-document.pdf', files: [] };
  }
  if (slug.includes('markdown') || slug.includes('md-to-html')) {
    return { input: '# Enterprise Architecture 2026\n\nBanao Buzz runs **100% in client-side RAM** with *zero server storage*.\n\n### Core Tenets\n- Zero data retention\n- High-velocity WebAssembly processing\n- Daylight Enterprise UI standard\n\n```ts\nconst privacy = "airtight";\n```\n\n[Explore Documentation](https://banaobuzz.com)' };
  }
  if (slug.includes('regex')) {
    return { pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', flags: 'g', testString: 'Contact our architecture team at team@banaobuzz.com or enterprise-support@domain.org for inquiries.', input: 'team@banaobuzz.com' };
  }
  if (slug.includes('countdown-timer')) {
    return { durationMinutes: 5, alarmSound: 'chime', autoLoop: false };
  }
  if (slug.includes('timestamp') || slug.includes('epoch')) {
    return { input: Math.floor(Date.now() / 1000).toString() };
  }
  if (slug.includes('yaml')) {
    return { input: 'version: "3.9"\nservices:\n  gateway:\n    image: "nginx:alpine"\n    ports:\n      - "80:80"\n    environment:\n      NODE_ENV: "production"' };
  }
  if (slug.includes('discount') || slug.includes('tip') || slug.includes('bill-split')) {
    return { originalPrice: 120, discountPercent: 15, taxPercent: 8.5, tipPercent: 18, splitCount: 2, price: 120 };
  }
  if (slug.includes('storage') || slug.includes('byte') || slug.includes('file-size')) {
    return { value: 2048, fromUnit: 'MB', input: '2048' };
  }
  if (slug.includes('qr-code') || slug.includes('qr')) {
    return { input: 'https://banaobuzz.com', text: 'https://banaobuzz.com', size: 256 };
  }
  if (slug.includes('barcode')) {
    return { input: 'BANAO-BUZZ-564', code: 'BANAO-BUZZ-564' };
  }
  if (slug.includes('color-picker') || slug.includes('palette') || slug.includes('hex')) {
    return { input: '#0F62FE', hex: '#0F62FE' };
  }
  if (slug.includes('invoice') || slug.includes('receipt') || slug.includes('gst-vat')) {
    return { sellerName: 'Acme Global Technologies Inc.', buyerName: 'Apex Strategic Solutions LLC', currency: 'USD' };
  }
  if (slug.includes('pomodoro') || slug.includes('timer')) {
    return { workDuration: '25', breakDuration: '5' };
  }
  if (slug.includes('json')) {
    return { input: '{\n  "suite": "Banao Buzz",\n  "tier": "enterprise",\n  "tools": 560,\n  "offline": true\n}' };
  }
  if (slug.includes('base64')) {
    return { input: 'Banao Buzz Enterprise Suite 2026', mode: 'encode' };
  }
  if (slug.includes('mortgage') || slug.includes('amortization')) {
    return { principal: '300000', rate: '6.5', years: '30' };
  }
  if (slug.includes('loan-payment') || slug.includes('loan')) {
    return { principal: '25000', rate: '5.5', years: '5' };
  }
  if (slug.includes('investment') || slug.includes('compound-growth')) {
    return { principal: '10000', monthlyContribution: '500', rate: '8.0', years: '20' };
  }
  if (slug.includes('salary-converter') || slug.includes('salary')) {
    return { hourlyRate: '45', hoursPerWeek: '40', weeksPerYear: '52' };
  }
  if (slug.includes('profit-margin')) {
    return { cost: '65', revenue: '100' };
  }
  if (slug.includes('sales-tax')) {
    return { amount: '120', rate: '8.25', isReverse: false };
  }
  if (slug.includes('percentage')) {
    return { calcType: 'of', val1: '20', val2: '150' };
  }
  if (slug.includes('bmi')) {
    return { weight: '70', height: '175' };
  }
  if (slug.includes('csv-to-json')) {
    return { input: 'id,name,role,status\n1,Alex,Admin,Active\n2,Sam,Developer,Active\n3,Jordan,Viewer,Pending' };
  }
  if (slug.includes('sql')) {
    return { input: 'SELECT id, username, email, created_at FROM users WHERE status = \'active\' AND tier = \'enterprise\' ORDER BY created_at DESC LIMIT 50;' };
  }
  if (slug.includes('slug-generator') || slug.includes('url-slug')) {
    return { input: 'Enterprise Privacy & Zero Retention Architecture in 2026' };
  }
  if (slug.includes('word-character') || slug.includes('readability')) {
    return { input: 'Banao Buzz is an enterprise-grade utility suite providing 560+ high-craft browser tools with zero cloud retention.' };
  }
  if (slug.includes('docker-run')) {
    return { input: 'docker run -d -p 8080:80 --name web-gateway --restart always nginx:alpine' };
  }
  if (slug.includes('gitignore')) {
    return { input: 'Node, React, Python, macOS, Windows' };
  }
  if (slug.includes('license')) {
    return { input: 'Banao Systems Corp', licenseType: 'MIT' };
  }
  if (slug.includes('nda')) {
    return { partyA: 'Banao Systems Inc', partyB: 'Global Enterprise Corp' };
  }
  if (slug.includes('dmca')) {
    return { owner: 'Banao Enterprise', url: 'https://example.com/unauthorized-copy', input: 'Proprietary Source Asset v2' };
  }

  // Generic fallback from tool inputs
  const sample: Record<string, any> = {};
  if (tool.inputs && tool.inputs.length > 0) {
    for (const inp of tool.inputs) {
      if (inp.defaultValue !== undefined && inp.defaultValue !== '') {
        sample[inp.id] = inp.defaultValue;
      } else if (inp.type === 'number') {
        sample[inp.id] = 100;
      } else {
        sample[inp.id] = `${tool.title} input data`;
      }
    }
  } else {
    sample.input = `${tool.title} input data`;
  }
  return sample;
}

export function parseToolError(
  rawError: any,
  tool: ToolItem,
  inputs?: Record<string, any>
): ToolErrorDetails {
  const errMsg = typeof rawError === 'string' ? rawError : (rawError?.message || String(rawError || 'Unknown execution error'));
  const sample = getSampleInputsForTool(tool);

  // 1. JSON parsing issues
  if (/JSON|position|token|syntax/i.test(errMsg)) {
    return {
      code: 'ERR_SYNTAX_JSON',
      title: 'Invalid JSON Formatting',
      message: 'The text provided could not be parsed into valid JSON structure.',
      suggestion: 'Check for unquoted keys, mismatched curly braces {}, or trailing commas after the last item.',
      category: 'syntax',
      rawError: errMsg,
      sampleInputs: sample
    };
  }

  // 2. Base64 encoding/decoding issues
  if (/atob|btoa|base64|character.*bounds|invalid character/i.test(errMsg)) {
    return {
      code: 'ERR_ENCODING_BASE64',
      title: 'Base64 Format Incompatibility',
      message: 'The string contains characters that are not valid Base64 encoded data.',
      suggestion: 'Ensure the input consists of valid Base64 characters (A-Z, a-z, 0-9, +, /, =) or switch mode to "Encode".',
      category: 'encoding',
      rawError: errMsg,
      sampleInputs: sample
    };
  }

  // 3. Mathematical / Numerical bounds
  if (/NaN|division by zero|infinite|out of range|invalid number/i.test(errMsg)) {
    return {
      code: 'ERR_NUMERIC_BOUNDS',
      title: 'Numerical Calculation Boundary',
      message: 'A calculation resulted in an undefined or out-of-bounds numerical value.',
      suggestion: 'Verify that loan amounts, interest rates, or dimensional values are positive non-zero numbers.',
      category: 'bounds',
      rawError: errMsg,
      sampleInputs: sample
    };
  }

  // 4. Missing inputs
  if (/missing|required|empty|cannot read propert/i.test(errMsg)) {
    return {
      code: 'ERR_INPUT_REQUIRED',
      title: 'Missing Required Parameters',
      message: 'One or more required fields are empty or not formatted correctly.',
      suggestion: 'Please provide valid input in the fields above, or load the pre-verified sample.',
      category: 'missing_input',
      rawError: errMsg,
      sampleInputs: sample
    };
  }

  // 5. Default Runtime fallback
  return {
    code: 'ERR_PROCESS_RUNTIME',
    title: 'Execution Attention Required',
    message: 'The client-side engine encountered an unexpected condition while processing this utility.',
    suggestion: 'Verify input syntax and data types, or load the verified sample below to test standard execution.',
    category: 'runtime',
    rawError: errMsg,
    sampleInputs: sample
  };
}
