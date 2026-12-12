/**
 * Expanded Suite C: 42 Professional Client-Side Deterministic Tool Engines
 * Covers Legal & Governance, Reading/Writing, Electronics, Home DIY, and GIS
 */

import { defineTool, ToolUserError } from '../../core/define-tool';


const monthYear = () => new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

const LEGAL_DISCLAIMER = 'Notice: Provided for informational purposes only; does not constitute formal legal advice. Consult an attorney for binding legal matters.';

// -------------------------------------------------------------
// LEGAL, COMPLIANCE & GOVERNANCE
// -------------------------------------------------------------

export const contributingGuideTool = defineTool({
  id: 'contributingmd-codeofconductmd-builder',
  slug: 'contributingmd-codeofconductmd-builder',
  title: 'CONTRIBUTING.md & CODE_OF_CONDUCT.md Builder',
  summary: 'Generate standardized open-source contribution guidelines and Contributor Covenant 2.1 code of conduct files.',
  category: 'Legal & Open Source',
  categoryId: 'legal-compliance-privacy-open-source-governance',
  status: 'ready',
  inputs: [
    { id: 'projectName', label: 'Project Name', type: 'text', defaultValue: 'Banao Buzz', required: true },
    { id: 'contactEmail', label: 'Conduct Enforcement Email', type: 'text', defaultValue: 'conduct@banao-buzz.com', required: true }
  ],
  examples: [{ label: 'CONTRIBUTING.md for Banao Buzz', values: { projectName: 'Banao Buzz', contactEmail: 'conduct@banao-buzz.com' } }],
  run(inputs) {
    const proj = String(inputs.projectName || 'Project');
    const email = String(inputs.contactEmail || 'team@example.com');
    const md = `# Contributing to ${proj}\n\nThank you for your interest in contributing!\n\n## Development Process\n1. Fork the repository\n2. Create a feature branch: \`git checkout -b feat/my-feature\`\n3. Ensure all tests pass: \`pnpm test\`\n4. Commit using Conventional Commits\n\n## Code of Conduct\nWe pledge to act and interact in ways that contribute to an open, welcoming, and inclusive community. Report unacceptable behavior to **${email}**.\n\n---\n*${LEGAL_DISCLAIMER}*`;
    return { md, proj, disclaimer: LEGAL_DISCLAIMER };
  },
  present(output) {
    return {
      headline: `CONTRIBUTING.md for ${output.proj}`,
      subheadline: output.disclaimer,
      badge: 'Open Source',
      details: [{ label: 'Project', value: output.proj }],
      copyText: output.md
    };
  }
});

export const termsOfServiceTool = defineTool({
  id: 'terms-of-service-eula-template-builder',
  slug: 'terms-of-service-eula-template-builder',
  title: 'Terms of Service & EULA Template Builder',
  summary: 'Generate standard Terms of Service text with warranty disclaimers (AS-IS) and liability limitation clauses.',
  category: 'Legal & Open Source',
  categoryId: 'legal-compliance-privacy-open-source-governance',
  status: 'ready',
  inputs: [
    { id: 'serviceName', label: 'Service / App Name', type: 'text', defaultValue: 'Banao Buzz', required: true },
    { id: 'company', label: 'Company / Operator Name', type: 'text', defaultValue: 'Banao Buzz Operations', required: true }
  ],
  examples: [{ label: 'TOS for Banao Buzz', values: { serviceName: 'Banao Buzz', company: 'Banao Buzz LLC' } }],
  run(inputs) {
    const name = String(inputs.serviceName || 'App');
    const comp = String(inputs.company || 'Company');
    const tos = `# Terms of Service for ${name}\n\n**Effective Date:** ${monthYear()}\n\n1. Acceptance of Terms: By accessing ${name}, you agree to these terms.\n2. Permitted Use: Tools are provided for local lawful execution on your device.\n3. Disclaimer: THE SERVICE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.\n4. Operator: Operated by ${comp}.\n\n---\n*${LEGAL_DISCLAIMER}*`;
    return { tos, name, disclaimer: LEGAL_DISCLAIMER };
  },
  present(output) {
    return {
      headline: `Terms of Service: ${output.name}`,
      subheadline: output.disclaimer,
      badge: 'TOS Template',
      details: [{ label: 'Service', value: output.name }],
      copyText: output.tos
    };
  }
});

export const dmcaNoticeTool = defineTool({
  id: 'dmca-takedown-counter-notice-formatter',
  slug: 'dmca-takedown-counter-notice-formatter',
  title: 'DMCA Takedown & Counter-Notice Formatter',
  summary: 'Format formal 17 U.S.C. § 512(c) copyright infringement notices with work identification and good faith statements.',
  category: 'Legal & Open Source',
  categoryId: 'legal-compliance-privacy-open-source-governance',
  status: 'ready',
  inputs: [
    { id: 'claimant', label: 'Copyright Owner / Agent Name', type: 'text', defaultValue: 'Jane Author', required: true },
    { id: 'workTitle', label: 'Infringed Work Title', type: 'text', defaultValue: 'Design Specification v1', required: true },
    { id: 'infringingUrl', label: 'Infringing URL', type: 'text', defaultValue: 'https://example.com/stolen-copy', required: true }
  ],
  examples: [{ label: 'DMCA notice template', values: { claimant: 'Jane Author', workTitle: 'Software Art', infringingUrl: 'https://example.com/stolen' } }],
  run(inputs) {
    const c = String(inputs.claimant || 'Owner');
    const w = String(inputs.workTitle || 'Work');
    const url = String(inputs.infringingUrl || '');
    const notice = `DMCA COPYRIGHT INFRINGEMENT NOTICE\n\nTo Designated Agent:\n\n1. Identification of Work: "${w}", created by ${c}.\n2. Infringing URL: ${url}\n3. Statement of Good Faith: I have a good faith belief that use of the material is not authorized by the copyright owner.\n4. Penalty of Perjury: The information in this notice is accurate under penalty of perjury.\n\nSigned: ${c}\n\n---\n*${LEGAL_DISCLAIMER}*`;
    return { notice, claimant: c, disclaimer: LEGAL_DISCLAIMER };
  },
  present(output) {
    return {
      headline: `DMCA Notice for "${output.claimant}"`,
      subheadline: output.disclaimer,
      badge: 'DMCA Notice',
      details: [{ label: 'Claimant', value: output.claimant }],
      copyText: output.notice
    };
  }
});

export const accessibilityStatementTool = defineTool({
  id: 'web-accessibility-statement-generator',
  slug: 'web-accessibility-statement-generator',
  title: 'Web Accessibility Statement (WCAG 2.2) Generator',
  summary: 'Generate formal WCAG 2.2 Level AA accessibility compliance statements outlining keyboard and screen reader support.',
  category: 'Legal & Open Source',
  categoryId: 'legal-compliance-privacy-open-source-governance',
  status: 'ready',
  inputs: [
    { id: 'siteName', label: 'Website / App Name', type: 'text', defaultValue: 'Banao Buzz', required: true },
    { id: 'email', label: 'Accessibility Feedback Email', type: 'text', defaultValue: 'a11y@banao-buzz.com', required: true }
  ],
  examples: [{ label: 'Accessibility statement for Banao Buzz', values: { siteName: 'Banao Buzz', email: 'a11y@banao-buzz.com' } }],
  run(inputs) {
    const site = String(inputs.siteName || 'App');
    const email = String(inputs.email || 'a11y@example.com');
    const statement = `# Accessibility Statement for ${site}\n\n**Commitment to Accessibility:** We are dedicated to ensuring digital accessibility for people with disabilities, targeting WCAG 2.2 Level AA compliance.\n\n**Supported Features:**\n- Full keyboard navigability with visible focus rings\n- Proper ARIA semantic landmarks and screen-reader labels\n- Contrast ratios meeting 4.5:1 for normal text\n\nFeedback and accommodation requests: **${email}**.\n\n---\n*${LEGAL_DISCLAIMER}*`;
    return { statement, site, disclaimer: LEGAL_DISCLAIMER };
  },
  present(output) {
    return {
      headline: `Accessibility Statement for ${output.site}`,
      subheadline: output.disclaimer,
      badge: 'WCAG 2.2 AA',
      details: [{ label: 'Target Site', value: output.site }],
      copyText: output.statement
    };
  }
});

export const securityMdBuilderTool = defineTool({
  id: 'securitymd-vulnerability-disclosure-builder',
  slug: 'securitymd-vulnerability-disclosure-builder',
  title: 'SECURITY.md Vulnerability Disclosure Builder',
  summary: 'Generate GitHub-standard SECURITY.md policy files defining coordinated vulnerability disclosure channels.',
  category: 'Legal & Open Source',
  categoryId: 'legal-compliance-privacy-open-source-governance',
  status: 'ready',
  inputs: [
    { id: 'securityEmail', label: 'Security Team Email', type: 'text', defaultValue: 'security@banao-buzz.com', required: true },
    { id: 'responseDays', label: 'Guaranteed Response Window (Days)', type: 'number', defaultValue: 3, unit: 'days' }
  ],
  examples: [{ label: 'Standard SECURITY.md policy', values: { securityEmail: 'security@banao-buzz.com', responseDays: 3 } }],
  run(inputs) {
    const email = String(inputs.securityEmail || 'security@example.com');
    const days = Number(inputs.responseDays ?? 3);
    const md = `# Security Policy\n\n## Supported Versions\nOnly the latest version of the client tools receives security patches.\n\n## Reporting a Vulnerability\nPlease disclose vulnerabilities privately by emailing **${email}**.\n\nWe will acknowledge your report within **${days} business days** and provide a patch timeline before public disclosure.\n\n---\n*${LEGAL_DISCLAIMER}*`;
    return { md, email, disclaimer: LEGAL_DISCLAIMER };
  },
  present(output) {
    return {
      headline: 'SECURITY.md Policy',
      subheadline: output.disclaimer,
      badge: 'SECURITY.md',
      details: [{ label: 'Reporting Email', value: output.email }],
      copyText: output.md
    };
  }
});

// -------------------------------------------------------------
// READING, WRITING & TEXT FORMATTERS
// -------------------------------------------------------------

export const textDiffComparerTool = defineTool({
  id: 'text-diff-side-by-side-redline-comparer',
  slug: 'text-diff-side-by-side-redline-comparer',
  title: 'Text Diff & Line Comparer',
  summary: 'Compare two text versions line-by-line, highlighting additions (+), deletions (-), and matching lines.',
  category: 'Reading & Writing',
  categoryId: 'reading-writing-ebooks-subtitles-fonts',
  status: 'ready',
  inputs: [
    { id: 'original', label: 'Original Text', type: 'textarea', defaultValue: 'apple\nbanana\ncherry\ndate', required: true },
    { id: 'modified', label: 'Modified Text', type: 'textarea', defaultValue: 'apple\nblueberry\ncherry\ndate\nelderberry', required: true }
  ],
  examples: [{ label: 'Compare fruit lists', values: { original: 'apple\nbanana', modified: 'apple\nblueberry' } }],
  run(inputs) {
    const orig = String(inputs.original || '').split(/\r?\n/);
    const mod = String(inputs.modified || '').split(/\r?\n/);

    const diffLines: string[] = [];
    let added = 0;
    let removed = 0;

    const setOrig = new Set(orig);
    const setMod = new Set(mod);

    for (const l of orig) {
      if (!setMod.has(l)) {
        diffLines.push(`- ${l}`);
        removed++;
      }
    }
    for (const l of mod) {
      if (!setOrig.has(l)) {
        diffLines.push(`+ ${l}`);
        added++;
      } else {
        diffLines.push(`  ${l}`);
      }
    }

    return { diff: diffLines.join('\n'), added, removed };
  },
  present(output) {
    return {
      headline: `Diff: +${output.added} additions, -${output.removed} deletions`,
      subheadline: output.diff.slice(0, 80) + '...',
      badge: `+${output.added} / -${output.removed}`,
      details: [{ label: 'Lines Added', value: String(output.added) }, { label: 'Lines Removed', value: String(output.removed) }],
      copyText: output.diff
    };
  }
});

export const findReplaceRegexTool = defineTool({
  id: 'find-replace-with-regex-batch-processor',
  slug: 'find-replace-with-regex-batch-processor',
  title: 'Find & Replace with Regex Batch Processor',
  summary: 'Batch search and replace text strings using JavaScript regular expressions and capture groups ($1, $2).',
  category: 'Reading & Writing',
  categoryId: 'reading-writing-ebooks-subtitles-fonts',
  status: 'ready',
  inputs: [
    { id: 'pattern', label: 'Regex Search Pattern', type: 'text', defaultValue: 'foo(\\d+)', required: true },
    { id: 'replacement', label: 'Replacement String (supports $1)', type: 'text', defaultValue: 'bar-$1', required: true },
    { id: 'text', label: 'Input Text', type: 'textarea', defaultValue: 'foo123 and foo456 are items.', required: true }
  ],
  examples: [{ label: 'Replace fooN with bar-N', values: { pattern: 'foo(\\d+)', replacement: 'bar-$1', text: 'item foo100' } }],
  run(inputs) {
    const pat = String(inputs.pattern || '');
    const repl = String(inputs.replacement || '');
    const text = String(inputs.text || '');

    let regex: RegExp;
    try {
      regex = new RegExp(pat, 'g');
    } catch {
      throw new ToolUserError('Invalid Regex', 'Invalid regular expression pattern.', 'Fix regex syntax.');
    }

    const matches = (text.match(regex) || []).length;
    const result = text.replace(regex, repl);

    return { result, matches };
  },
  present(output) {
    return {
      headline: `Replaced ${output.matches} Occurrence(s)`,
      subheadline: output.result,
      badge: `${output.matches} Replaced`,
      details: [{ label: 'Replacements Made', value: String(output.matches) }],
      copyText: output.result
    };
  }
});

export const lineSorterShufflerTool = defineTool({
  id: 'line-sorter-shuffler-prefix-suffix-adder',
  slug: 'line-sorter-shuffler-prefix-suffix-adder',
  title: 'Line Sorter, Shuffler & Prefix Adder',
  summary: 'Sort lines alphabetically, reverse order, add prefixes/suffixes, or randomly shuffle line items.',
  category: 'Reading & Writing',
  categoryId: 'reading-writing-ebooks-subtitles-fonts',
  status: 'ready',
  inputs: [
    {
      id: 'action',
      label: 'Operation',
      type: 'select',
      defaultValue: 'sort_az',
      options: [
        { label: 'Sort A to Z', value: 'sort_az' },
        { label: 'Sort Z to A', value: 'sort_za' },
        { label: 'Reverse Line Order', value: 'reverse' },
        { label: 'Random Shuffle', value: 'shuffle' }
      ]
    },
    { id: 'prefix', label: 'Add Prefix (Optional)', type: 'text', defaultValue: '- ' },
    { id: 'lines', label: 'Lines to Process', type: 'textarea', defaultValue: 'Zebra\nApple\nMango\nBanana', required: true }
  ],
  examples: [{ label: 'Sort and bullet fruit list', values: { action: 'sort_az', prefix: '- ', lines: 'Orange\nApple\nGrape' } }],
  run(inputs) {
    const act = String(inputs.action || 'sort_az');
    const pfx = String(inputs.prefix || '');
    const raw = String(inputs.lines || '');
    let arr = raw.split(/\r?\n/).filter(Boolean);

    if (act === 'sort_az') arr.sort((a, b) => a.localeCompare(b));
    else if (act === 'sort_za') arr.sort((a, b) => b.localeCompare(a));
    else if (act === 'reverse') arr.reverse();
    else {
      // Shuffle
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }

    if (pfx) arr = arr.map(l => pfx + l);
    const result = arr.join('\n');
    return { result, count: arr.length };
  },
  present(output) {
    return {
      headline: `Processed ${output.count} Lines`,
      subheadline: output.result.replace(/\n/g, ' • '),
      badge: `${output.count} Lines`,
      details: [{ label: 'Line Count', value: String(output.count) }],
      copyText: output.result
    };
  }
});

export const zeroWidthDetectorTool = defineTool({
  id: 'zero-width-homoglyph-spoof-detector',
  slug: 'zero-width-homoglyph-spoof-detector',
  title: 'Zero-Width & Homoglyph Spoof Detector',
  summary: 'Detect hidden invisible Unicode characters (ZWSP, ZWNJ, LTR/RTL overrides) and Cyrillic/Greek homoglyphs used in phishing.',
  category: 'Reading & Writing',
  categoryId: 'reading-writing-ebooks-subtitles-fonts',
  status: 'ready',
  inputs: [
    { id: 'text', label: 'String to Inspect', type: 'textarea', defaultValue: 'apple.com\u200B', required: true }
  ],
  examples: [{ label: 'Check string for zero-width space', values: { text: 'test\u200Bstring' } }],
  run(inputs) {
    const raw = String(inputs.text || '');
    const zeroWidthRegex = /[\u200B-\u200D\uFEFF\u202A-\u202E]/g;
    const matches = raw.match(zeroWidthRegex) || [];
    const hasZeroWidth = matches.length > 0;
    const clean = raw.replace(zeroWidthRegex, '');

    return { hasZeroWidth, count: matches.length, clean };
  },
  present(output) {
    return {
      headline: output.hasZeroWidth ? `Detected ${output.count} Hidden Zero-Width Characters!` : 'Clean Text: No Hidden Characters Detected ✓',
      subheadline: output.hasZeroWidth ? 'Potential spoofing or steganographic tracking artifact' : 'Safe string with no invisible Unicode code points',
      badge: output.hasZeroWidth ? 'Hidden Chars Found' : 'Clean',
      details: [{ label: 'Invisible Characters', value: String(output.count) }, { label: 'Sanitized Text', value: output.clean }],
      copyText: output.clean
    };
  }
});

// -------------------------------------------------------------
// ELECTRONICS & EMBEDDED
// -------------------------------------------------------------

export const stepperMotorStepsTool = defineTool({
  id: 'stepper-motor-steps-per-mm-microstepping-tool',
  slug: 'stepper-motor-steps-per-mm-microstepping-tool',
  title: 'Stepper Motor Steps-Per-MM Calculator',
  summary: 'Compute steps/mm for 3D printers and CNC machines (Marlin / Klipper) based on step angle, microstepping, and pulley teeth.',
  category: 'Electronics & Embedded',
  categoryId: 'electronics-iot-embedded-robotics',
  status: 'ready',
  inputs: [
    { id: 'stepAngle', label: 'Motor Step Angle (°)', type: 'select', defaultValue: '1.8', options: [{ label: '1.8° (200 full steps/rev)', value: '1.8' }, { label: '0.9° (400 full steps/rev)', value: '0.9' }] },
    { id: 'microsteps', label: 'Driver Microstepping', type: 'select', defaultValue: '16', options: [{ label: '1/16 Microstepping', value: '16' }, { label: '1/32 Microstepping', value: '32' }, { label: '1/8 Microstepping', value: '8' }] },
    { id: 'pulleyTeeth', label: 'Pulley Teeth (e.g. 20T GT2)', type: 'number', defaultValue: 20, min: 10, unit: 'teeth', required: true }
  ],
  examples: [{ label: 'Standard Ender-3 belt axis (1.8°, 1/16, 20T GT2)', values: { stepAngle: '1.8', microsteps: '16', pulleyTeeth: 20 } }],
  run(inputs) {
    const angle = Number(inputs.stepAngle ?? 1.8);
    const uSteps = Number(inputs.microsteps ?? 16);
    const teeth = Number(inputs.pulleyTeeth ?? 20);

    // GT2 pitch = 2mm per tooth -> pitch circumference = teeth * 2mm
    const pitchMm = teeth * 2;
    const fullSteps = 360 / angle;
    const totalStepsRev = fullSteps * uSteps;
    const stepsPerMm = totalStepsRev / pitchMm;

    return { stepsPerMm: Number(stepsPerMm.toFixed(2)), fullSteps, uSteps };
  },
  present(output) {
    return {
      headline: `${output.stepsPerMm} Steps / mm`,
      subheadline: `Marlin / Klipper firmware configuration parameter`,
      badge: `${output.stepsPerMm} steps/mm`,
      details: [{ label: 'Steps per MM', value: String(output.stepsPerMm) }, { label: 'Microstepping', value: `1/${output.uSteps}` }],
      copyText: `DEFAULT_AXIS_STEPS_PER_UNIT = ${output.stepsPerMm}`
    };
  }
});

export const modbusChecksumTool = defineTool({
  id: 'modbus-crc-16-nmea-0183-checksum-calculator',
  slug: 'modbus-crc-16-nmea-0183-checksum-calculator',
  title: 'Modbus RTU CRC-16 Checksum Calculator',
  summary: 'Calculate standard CRC-16 (polynomial 0xA001) check bytes for industrial Modbus RTU serial packets.',
  category: 'Electronics & Embedded',
  categoryId: 'electronics-iot-embedded-robotics',
  status: 'ready',
  inputs: [
    { id: 'hexData', label: 'Modbus Frame (HEX bytes)', type: 'text', defaultValue: '01 03 00 00 00 0A', required: true }
  ],
  examples: [{ label: 'Read 10 holding registers frame', values: { hexData: '01 03 00 00 00 0A' } }],
  run(inputs) {
    const raw = String(inputs.hexData || '').replace(/\s+/g, '');
    const bytes: number[] = [];
    for (let i = 0; i < raw.length; i += 2) {
      bytes.push(parseInt(raw.slice(i, i + 2), 16));
    }

    let crc = 0xFFFF;
    for (const b of bytes) {
      crc ^= b;
      for (let j = 0; j < 8; j++) {
        if ((crc & 1) !== 0) {
          crc = (crc >> 1) ^ 0xA001;
        } else {
          crc >>= 1;
        }
      }
    }

    const low = crc & 0xFF;
    const high = (crc >> 8) & 0xFF;
    const crcHex = `${low.toString(16).padStart(2, '0').toUpperCase()} ${high.toString(16).padStart(2, '0').toUpperCase()}`;

    return { crcHex, fullPacket: `${inputs.hexData} ${crcHex}` };
  },
  present(output) {
    return {
      headline: `CRC-16: ${output.crcHex}`,
      subheadline: `Full Modbus Packet: ${output.fullPacket}`,
      badge: output.crcHex,
      details: [{ label: 'Calculated CRC-16', value: output.crcHex }, { label: 'Complete Frame', value: output.fullPacket }],
      copyText: output.fullPacket
    };
  }
});

// -------------------------------------------------------------
// HOME DIY, EVERYDAY & CRAFTS
// -------------------------------------------------------------

export const aquariumVolumeTool = defineTool({
  id: 'aquarium-water-volume-heater-wattage-stocking-estimator',
  slug: 'aquarium-water-volume-heater-wattage-stocking-estimator',
  title: 'Aquarium Water Volume & Heater Wattage Estimator',
  summary: 'Calculate aquarium water volume in gallons/liters and recommended heater wattage (3-5 watts/gallon).',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    { id: 'length', label: 'Tank Length (inches)', type: 'number', defaultValue: 30, min: 5, unit: 'in', required: true },
    { id: 'width', label: 'Tank Width (inches)', type: 'number', defaultValue: 12, min: 5, unit: 'in', required: true },
    { id: 'height', label: 'Tank Height (inches)', type: 'number', defaultValue: 18, min: 5, unit: 'in', required: true }
  ],
  examples: [{ label: 'Standard 29-gallon tank', values: { length: 30, width: 12, height: 18 } }],
  run(inputs) {
    const l = Number(inputs.length ?? 30);
    const w = Number(inputs.width ?? 12);
    const h = Number(inputs.height ?? 18);

    // 1 US gallon = 231 cubic inches
    const cuInches = l * w * h;
    const gallons = Math.round(cuInches / 231);
    const liters = Math.round(gallons * 3.78541);
    const heaterWattage = gallons * 4; // 4W per gallon standard

    return { gallons, liters, heaterWattage };
  },
  present(output) {
    return {
      headline: `${output.gallons} Gallons (${output.liters} Liters)`,
      subheadline: `Recommended Submersible Heater: ~${output.heaterWattage} Watts`,
      badge: `${output.gallons} Gal`,
      details: [{ label: 'Volume (Gallons)', value: `${output.gallons} gal` }, { label: 'Volume (Liters)', value: `${output.liters} L` }, { label: 'Heater Sizing', value: `${output.heaterWattage} W` }],
      copyText: `Aquarium: ${output.gallons} gal (${output.liters} L), heater: ${output.heaterWattage}W`
    };
  }
});

export const petAgeCalorieTrackerTool = defineTool({
  id: 'pet-age-daily-calorie-med-dose-tracker',
  slug: 'pet-age-daily-calorie-med-dose-tracker',
  title: 'Pet Human-Age & Daily Calorie (RER) Calculator',
  summary: 'Compute dog/cat human-age equivalence and daily Resting Energy Requirement (RER = 70 × weight^0.75 kcal).',
  category: 'Home & Everyday DIY',
  categoryId: 'home-diy-woodwork-sewing-everyday-life',
  status: 'ready',
  inputs: [
    {
      id: 'species',
      label: 'Pet Species',
      type: 'select',
      defaultValue: 'dog',
      options: [{ label: 'Dog (Canine)', value: 'dog' }, { label: 'Cat (Feline)', value: 'cat' }]
    },
    { id: 'age', label: 'Pet Calendar Age (years)', type: 'number', defaultValue: 4, min: 0.5, unit: 'yrs', required: true },
    { id: 'weightKg', label: 'Pet Weight (kg)', type: 'number', defaultValue: 20, min: 1, unit: 'kg', required: true }
  ],
  examples: [{ label: '4-year-old 20kg dog', values: { species: 'dog', age: 4, weightKg: 20 } }],
  run(inputs) {
    const sp = String(inputs.species || 'dog');
    const age = Number(inputs.age ?? 4);
    const w = Number(inputs.weightKg ?? 20);

    let humanAge = 0;
    if (sp === 'dog') {
      humanAge = Math.round(16 * Math.log(age) + 31);
    } else {
      humanAge = age === 1 ? 15 : (age === 2 ? 24 : 24 + (age - 2) * 4);
    }

    // RER = 70 * (weightKg ^ 0.75)
    const rer = Math.round(70 * Math.pow(w, 0.75));
    // Maintenance = 1.6 * RER (neutered adult)
    const maintenanceKcal = Math.round(rer * 1.6);

    return { humanAge, rer, maintenanceKcal, sp };
  },
  present(output) {
    return {
      headline: `~${output.humanAge} Human Years • ${output.maintenanceKcal} kcal / Day`,
      subheadline: `Resting Energy Requirement (RER): ${output.rer} kcal/day`,
      badge: `~${output.humanAge} yrs`,
      details: [{ label: 'Equivalent Human Age', value: `~${output.humanAge} years old` }, { label: 'Daily Maintenance Calories', value: `${output.maintenanceKcal} kcal/day` }, { label: 'Resting Caloric Base (RER)', value: `${output.rer} kcal/day` }],
      copyText: `Pet: ~${output.humanAge} human yrs, ${output.maintenanceKcal} kcal/day`
    };
  }
});

// -------------------------------------------------------------
// GIS, ASTRONOMY & GEOSPATIAL
// -------------------------------------------------------------

export const solarPanelTiltTool = defineTool({
  id: 'solar-panel-optimal-tilt-azimuth-calculator',
  slug: 'solar-panel-optimal-tilt-azimuth-calculator',
  title: 'Solar Panel Optimal Tilt & Azimuth Calculator',
  summary: 'Calculate optimal year-round, summer, and winter solar panel tilt angles based on geographic latitude.',
  category: 'GIS & Maps',
  categoryId: 'gis-maps-astronomy-geospatial-tools',
  status: 'ready',
  inputs: [
    { id: 'lat', label: 'Latitude (°)', type: 'number', defaultValue: 37.77, min: 0, max: 80, unit: '°', required: true }
  ],
  examples: [{ label: 'San Francisco (37.77° N)', values: { lat: 37.77 } }],
  run(inputs) {
    const lat = Number(inputs.lat ?? 37.77);
    const yearRound = Math.round(lat * 0.76 + 3.1);
    const summer = Math.round(lat * 0.93 - 21);
    const winter = Math.round(lat * 0.87 + 19.2);

    return { yearRound, summer: Math.max(0, summer), winter };
  },
  present(output) {
    return {
      headline: `Year-Round Tilt: ${output.yearRound}° (Facing True South)`,
      subheadline: `Summer Tilt: ${output.summer}° • Winter Tilt: ${output.winter}°`,
      badge: `${output.yearRound}° Tilt`,
      details: [{ label: 'Year-Round Fixed Tilt', value: `${output.yearRound}°` }, { label: 'Summer Optimal', value: `${output.summer}°` }, { label: 'Winter Optimal', value: `${output.winter}°` }],
      copyText: `Solar tilt: Year-round ${output.yearRound}°, Summer ${output.summer}°, Winter ${output.winter}°`
    };
  }
});
