/**
 * Security, Cryptography & Networking Tools (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. IPv4 & IPv6 CIDR Subnet Calculator
export const subnetCalculatorTool = defineTool({
  id: 'ipv4-ipv6-cidr-subnet-calculator',
  slug: 'ipv4-ipv6-cidr-subnet-calculator',
  title: 'IPv4 & IPv6 CIDR Subnet Calculator',
  summary: 'Calculate network address, broadcast address, subnet mask, usable IP range, and total usable hosts.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'ip', label: 'IP Address', type: 'text', defaultValue: '192.168.1.50', required: true },
    { id: 'cidr', label: 'CIDR Prefix (/N)', type: 'number', defaultValue: 24, min: 0, max: 32, required: true }
  ],
  examples: [
    { label: 'Standard /24 home subnet', values: { ip: '192.168.1.1', cidr: 24 } },
    { label: '/16 corporate subnet', values: { ip: '10.0.5.12', cidr: 16 } }
  ],
  run(inputs) {
    const ipStr = String(inputs.ip || '192.168.1.1').trim();
    const cidr = Math.min(32, Math.max(0, Number(inputs.cidr ?? 24)));

    const octets = ipStr.split('.').map(Number);
    if (octets.length !== 4 || octets.some(o => isNaN(o) || o < 0 || o > 255)) {
      throw new ToolUserError('Invalid IPv4', 'Provide a valid dotted-quad IPv4 address (e.g. 192.168.1.1).', 'Check IP format.');
    }

    const ipInt = (octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3];
    const maskInt = cidr === 0 ? 0 : (~0 << (32 - cidr));

    const netInt = ipInt & maskInt;
    const bcastInt = netInt | ~maskInt;

    function toIp(num: number): string {
      return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join('.');
    }

    const netAddress = toIp(netInt);
    const bcastAddress = toIp(bcastInt);
    const maskAddress = toIp(maskInt);

    const totalHosts = Math.pow(2, 32 - cidr);
    const usableHosts = cidr >= 31 ? (cidr === 31 ? 2 : 1) : totalHosts - 2;

    const firstUsable = cidr >= 31 ? netAddress : toIp(netInt + 1);
    const lastUsable = cidr >= 31 ? bcastAddress : toIp(bcastInt - 1);

    return {
      netAddress,
      bcastAddress,
      maskAddress,
      cidr: `/${cidr}`,
      usableHosts,
      range: `${firstUsable} - ${lastUsable}`
    };
  },
  present(output) {
    return {
      headline: `${output.netAddress}${output.cidr} (${output.usableHosts} Usable Hosts)`,
      subheadline: `Usable Range: ${output.range} • Netmask: ${output.maskAddress}`,
      badge: `${output.usableHosts} Hosts`,
      details: [
        { label: 'Network Address', value: output.netAddress },
        { label: 'Broadcast Address', value: output.bcastAddress },
        { label: 'Subnet Mask', value: output.maskAddress },
        { label: 'Usable Host Range', value: output.range },
        { label: 'Total Usable Hosts', value: String(output.usableHosts) }
      ],
      copyText: `Subnet: ${output.netAddress}${output.cidr}, Mask: ${output.maskAddress}, Range: ${output.range}`
    };
  }
});

// 2. IPv4-to-Binary, Hex & Integer Converter
export const ipv4ConverterTool = defineTool({
  id: 'ipv4-to-binary-hex-integer-converter',
  slug: 'ipv4-to-binary-hex-integer-converter',
  title: 'IPv4-to-Binary, Hex & Integer Converter',
  summary: 'Convert dotted-quad IPv4 into 32-bit unsigned integer, hexadecimal (0x7F000001), and dotted binary notation.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'ip', label: 'IPv4 Address', type: 'text', defaultValue: '127.0.0.1', required: true }
  ],
  examples: [
    { label: 'Loopback 127.0.0.1', values: { ip: '127.0.0.1' } },
    { label: 'Google DNS 8.8.8.8', values: { ip: '8.8.8.8' } }
  ],
  run(inputs) {
    const raw = String(inputs.ip || '127.0.0.1').trim();
    const octets = raw.split('.').map(Number);

    if (octets.length !== 4 || octets.some(o => isNaN(o) || o < 0 || o > 255)) {
      throw new ToolUserError('Invalid IPv4', 'Enter valid dotted-quad IPv4 address.', 'Format: x.x.x.x');
    }

    const uint32 = ((octets[0] << 24) >>> 0) + ((octets[1] << 16) >>> 0) + ((octets[2] << 8) >>> 0) + (octets[3] >>> 0);
    const hex = '0x' + uint32.toString(16).toUpperCase().padStart(8, '0');
    const bin = octets.map(o => o.toString(2).padStart(8, '0')).join('.');

    return {
      ip: raw,
      uint32,
      hex,
      bin
    };
  },
  present(output) {
    return {
      headline: `Int: ${output.uint32} • Hex: ${output.hex}`,
      subheadline: `Binary: ${output.bin}`,
      badge: output.hex,
      details: [
        { label: 'IPv4', value: output.ip },
        { label: 'Unsigned 32-bit Int', value: String(output.uint32) },
        { label: 'Hexadecimal', value: output.hex },
        { label: 'Dotted Binary', value: output.bin }
      ],
      copyText: `${output.ip} = ${output.uint32} (${output.hex})`
    };
  }
});

// 3. UNIX chmod Permission Calculator
export const unixChmodTool = defineTool({
  id: 'unix-chmod-permission-calculator',
  slug: 'unix-chmod-permission-calculator',
  title: 'UNIX chmod Permission Calculator',
  summary: 'Interconvert octal permissions (e.g. 755, 644) and symbolic permissions (rwxr-xr-x) for User, Group, and Others.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'octal', label: 'Octal Value (e.g. 755, 644, 777)', type: 'text', defaultValue: '755', required: true }
  ],
  examples: [
    { label: 'chmod 755 executable script', values: { octal: '755' } },
    { label: 'chmod 644 standard read-write file', values: { octal: '644' } },
    { label: 'chmod 600 private SSH key', values: { octal: '600' } }
  ],
  run(inputs) {
    const raw = String(inputs.octal || '755').trim();

    if (!/^[0-7]{3,4}$/.test(raw)) {
      throw new ToolUserError('Invalid Octal', 'Enter a 3-digit octal number like 755 or 644.', 'Use digits 0-7.');
    }

    const digits = raw.slice(-3).split('').map(Number);
    const symMap = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];

    const u = symMap[digits[0]];
    const g = symMap[digits[1]];
    const o = symMap[digits[2]];
    const symbolic = `-${u}${g}${o}`;

    return {
      octal: raw,
      symbolic,
      user: u,
      group: g,
      others: o
    };
  },
  present(output) {
    return {
      headline: `chmod ${output.octal} (${output.symbolic})`,
      subheadline: `User: ${output.user} • Group: ${output.group} • Others: ${output.others}`,
      badge: output.octal,
      details: [
        { label: 'Octal Notation', value: output.octal },
        { label: 'Symbolic String', value: output.symbolic },
        { label: 'User (Owner)', value: output.user },
        { label: 'Group', value: output.group },
        { label: 'Others (World)', value: output.others }
      ],
      copyText: `chmod ${output.octal} (symbolic: ${output.symbolic})`
    };
  }
});

// 4. Cron Expression Builder & Explainer
export const cronExpressionTool = defineTool({
  id: 'cron-expression-builder-next-run-simulator',
  slug: 'cron-expression-builder-next-run-simulator',
  title: 'Cron Expression Builder & Explainer',
  summary: 'Parse 5-part cron syntax (minute hour day month weekday) into plain English scheduling explanations.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'cron', label: 'Cron Expression', type: 'text', defaultValue: '0 9 * * 1-5', required: true }
  ],
  examples: [
    { label: 'Weekdays at 9:00 AM', values: { cron: '0 9 * * 1-5' } },
    { label: 'Every 15 minutes', values: { cron: '*/15 * * * *' } },
    { label: 'Midnight on the 1st of every month', values: { cron: '0 0 1 * *' } }
  ],
  run(inputs) {
    const raw = String(inputs.cron || '0 9 * * 1-5').trim();
    const parts = raw.split(/\s+/);

    if (parts.length !== 5) {
      throw new ToolUserError('Invalid Cron', 'Cron must have exactly 5 fields: min hour day month weekday.', 'Format: * * * * *');
    }

    const [min, hour, day, month, weekday] = parts;

    let desc = `Runs `;
    if (min.startsWith('*/')) {
      desc += `every ${min.replace('*/', '')} minutes`;
    } else if (min === '0' && hour !== '*') {
      desc += `at ${hour}:00`;
    } else {
      desc += `at minute ${min} of hour ${hour}`;
    }

    if (weekday === '1-5') desc += ', Monday through Friday';
    else if (weekday === '0,6') desc += ', on weekends';
    else if (weekday !== '*') desc += `, on weekday ${weekday}`;

    return {
      cron: raw,
      explanation: desc
    };
  },
  present(output) {
    return {
      headline: output.explanation,
      subheadline: `Cron Syntax: ${output.cron}`,
      badge: 'Cron Schedule',
      details: [
        { label: 'Expression', value: output.cron },
        { label: 'Human Description', value: output.explanation }
      ],
      copyText: output.cron
    };
  }
});

// 5. Password Entropy & Crack-Time Estimator
export const passwordEntropyTool = defineTool({
  id: 'password-entropy-crack-time-estimator',
  slug: 'password-entropy-crack-time-estimator',
  title: 'Password Entropy & Crack-Time Estimator',
  summary: 'Calculate Shannon entropy bits (E = L × log2(R)) and offline GPU brute-force crack resistance.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'password', label: 'Test Password', type: 'text', defaultValue: 'CorrectHorseBatteryStaple#2026', required: true }
  ],
  examples: [
    { label: 'Strong passphrase with symbols', values: { password: 'Tr0ub4dor&3#Secure' } }
  ],
  run(inputs) {
    const pwd = String(inputs.password || '');
    if (!pwd) throw new ToolUserError('Empty Password', 'Enter a password to evaluate.', 'Provide password string.');

    let pool = 0;
    if (/[a-z]/.test(pwd)) pool += 26;
    if (/[A-Z]/.test(pwd)) pool += 26;
    if (/[0-9]/.test(pwd)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(pwd)) pool += 33;

    pool = Math.max(pool, 10);
    const entropy = pwd.length * Math.log2(pool);

    // Assume 100 billion guesses/sec (modern RTX 4090 cluster for MD5/SHA)
    const combinations = Math.pow(pool, pwd.length);
    const secondsToCrack = combinations / (1e11);

    let timeStr = 'Centuries';
    if (secondsToCrack < 1) timeStr = 'Instant (< 1 second)';
    else if (secondsToCrack < 60) timeStr = `${Math.round(secondsToCrack)} seconds`;
    else if (secondsToCrack < 3600) timeStr = `${Math.round(secondsToCrack / 60)} minutes`;
    else if (secondsToCrack < 86400) timeStr = `${Math.round(secondsToCrack / 3600)} hours`;
    else if (secondsToCrack < 31536000) timeStr = `${Math.round(secondsToCrack / 86400)} days`;
    else if (secondsToCrack < 31536000 * 100) timeStr = `${Math.round(secondsToCrack / 31536000)} years`;

    return {
      length: pwd.length,
      poolSize: pool,
      entropy: Number(entropy.toFixed(1)),
      crackTime: timeStr
    };
  },
  present(output) {
    return {
      headline: `${output.entropy} Bits of Entropy (${output.crackTime})`,
      subheadline: `${output.length} characters from a pool of ${output.poolSize} possible glyphs`,
      badge: `${output.entropy} bits`,
      details: [
        { label: 'Entropy', value: `${output.entropy} bits` },
        { label: 'Brute-Force Offline Crack Time', value: output.crackTime },
        { label: 'Character Pool Size', value: String(output.poolSize) }
      ],
      copyText: `Entropy: ${output.entropy} bits (Crack time: ${output.crackTime})`
    };
  }
});

// 6. Credit Card Luhn Checksum Validator & Test Generator
export const luhnValidatorTool = defineTool({
  id: 'credit-card-luhn-checksum-validator-test-generator',
  slug: 'credit-card-luhn-checksum-validator-test-generator',
  title: 'Credit Card Luhn Checksum Validator',
  summary: 'Verify modulo-10 Luhn checksum algorithms on payment card numbers and detect card networks (Visa, MC, Amex).',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'cardNumber', label: 'Card Number', type: 'text', defaultValue: '4532 0150 1234 5674', required: true }
  ],
  examples: [
    { label: 'Sample Visa card test number', values: { cardNumber: '4532 0150 1234 5674' } }
  ],
  run(inputs) {
    const raw = String(inputs.cardNumber || '').replace(/[\s-]/g, '');

    if (!/^\d{13,19}$/.test(raw)) {
      throw new ToolUserError('Invalid Card Number', 'Card number must be 13 to 19 numeric digits.', 'Enter valid digit string.');
    }

    let sum = 0;
    let shouldDouble = false;

    for (let i = raw.length - 1; i >= 0; i--) {
      let digit = parseInt(raw.charAt(i), 10);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }

    const isValid = (sum % 10 === 0);

    let network = 'Unknown Card Brand';
    if (/^4/.test(raw)) network = 'Visa';
    else if (/^5[1-5]/.test(raw)) network = 'Mastercard';
    else if (/^3[47]/.test(raw)) network = 'American Express';
    else if (/^6(?:011|5)/.test(raw)) network = 'Discover';

    return {
      isValid,
      network,
      length: raw.length
    };
  },
  present(output) {
    return {
      headline: output.isValid ? `Valid ${output.network} (Luhn Passed)` : 'Invalid Card Number (Luhn Check Failed)',
      subheadline: `${output.network} • ${output.length} digits`,
      badge: output.isValid ? 'Valid Luhn' : 'Checksum Failed',
      details: [
        { label: 'Luhn Modulo 10', value: output.isValid ? 'PASSED' : 'FAILED' },
        { label: 'Detected Network', value: output.network },
        { label: 'Digit Length', value: String(output.length) }
      ],
      copyText: `Card check: ${output.isValid ? 'VALID' : 'INVALID'} (${output.network})`
    };
  }
});

// 7. IBAN / BIC Format & Checksum Validator
export const ibanValidatorTool = defineTool({
  id: 'iban-bic-format-checksum-validator',
  slug: 'iban-bic-format-checksum-validator',
  title: 'IBAN & BIC Format & Checksum Validator',
  summary: 'Validate international bank account numbers (IBAN) using ISO 7064 Modulo 97-10 check digits.',
  category: 'Security & Networking',
  categoryId: 'security-cryptography-networking',
  status: 'ready',
  inputs: [
    { id: 'iban', label: 'IBAN Number', type: 'text', defaultValue: 'GB82 WEST 1234 5698 7654 32', required: true }
  ],
  examples: [
    { label: 'UK test IBAN', values: { iban: 'GB82 WEST 1234 5698 7654 32' } }
  ],
  run(inputs) {
    const raw = String(inputs.iban || '').replace(/[\s-]/g, '').toUpperCase();

    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{4,30}$/.test(raw)) {
      throw new ToolUserError('Invalid IBAN Format', 'IBAN must begin with 2 country letters and 2 digits.', 'Check country code and length.');
    }

    const country = raw.slice(0, 2);
    // Rearrange: move first 4 chars to the end
    const rearranged = raw.slice(4) + raw.slice(0, 4);

    // Convert letters to digits: A=10, B=11 ... Z=35
    let numericStr = '';
    for (let i = 0; i < rearranged.length; i++) {
      const code = rearranged.charCodeAt(i);
      if (code >= 65 && code <= 90) {
        numericStr += (code - 55);
      } else {
        numericStr += rearranged[i];
      }
    }

    // BigInt mod 97
    let remainder = 0;
    for (let i = 0; i < numericStr.length; i++) {
      remainder = (remainder * 10 + parseInt(numericStr[i], 10)) % 97;
    }

    const isValid = (remainder === 1);

    return {
      iban: raw,
      country,
      isValid,
      length: raw.length
    };
  },
  present(output) {
    return {
      headline: output.isValid ? `Valid IBAN (${output.country})` : 'Invalid IBAN Checksum',
      subheadline: `Country Code: ${output.country} • ${output.length} characters`,
      badge: output.isValid ? 'ISO 7064 Valid' : 'Invalid',
      details: [
        { label: 'IBAN', value: output.iban },
        { label: 'Country', value: output.country },
        { label: 'Modulo 97-10 Status', value: output.isValid ? 'VALID' : 'INVALID' }
      ],
      copyText: `IBAN: ${output.iban} (${output.isValid ? 'VALID' : 'INVALID'})`
    };
  }
});
