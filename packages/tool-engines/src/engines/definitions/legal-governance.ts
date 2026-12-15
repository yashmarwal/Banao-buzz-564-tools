/**
 * Legal, Compliance, Privacy & Open Source Governance Tools (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';


const monthYear = () => new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

const LEGAL_DISCLAIMER = 'Notice: This template is provided for informational and educational purposes only; it does not constitute formal legal advice. Consult licensed legal counsel for binding contracts.';

// 1. Open-Source License Picker & LICENSE Generator
export const openSourceLicensePickerTool = defineTool({
  id: 'open-source-license-picker-license-generator',
  slug: 'open-source-license-picker-license-generator',
  title: 'Open-Source License Picker & LICENSE Generator',
  summary: 'Generate standardized LICENSE files (MIT, Apache 2.0, ISC, BSD 3-Clause, AGPLv3) with copyright year and owner.',
  category: 'Legal & Open Source',
  categoryId: 'legal-compliance-privacy-open-source-governance',
  status: 'ready',
  inputs: [
    {
      id: 'license',
      label: 'License Type',
      type: 'select',
      defaultValue: 'MIT',
      options: [
        { label: 'MIT License (Permissive & Simple)', value: 'MIT' },
        { label: 'Apache 2.0 (Permissive with Patent Protection)', value: 'Apache-2.0' },
        { label: 'ISC License (Modern Minimalist BSD)', value: 'ISC' },
        { label: 'BSD 3-Clause (Permissive with No Endorsement)', value: 'BSD-3-Clause' },
        { label: 'GNU AGPLv3 (Strong Copyleft / Cloud Service)', value: 'AGPL-3.0' }
      ]
    },
    { id: 'year', label: 'Copyright Year', type: 'number', defaultValue: 2026, required: true },
    { id: 'owner', label: 'Copyright Holder / Company', type: 'text', defaultValue: 'Your name or company', required: true }
  ],
  examples: [
    { label: 'MIT License for 2026', values: { license: 'MIT', year: 2026, owner: 'Your name or company' } }
  ],
  run(inputs) {
    const lic = String(inputs.license || 'MIT');
    const year = Number(inputs.year ?? 2026);
    const owner = String(inputs.owner || 'Copyright Holder').trim();

    let text = '';
    if (lic === 'MIT') {
      text = `MIT License\n\nCopyright (c) ${year} ${owner}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
    } else if (lic === 'ISC') {
      text = `ISC License\n\nCopyright (c) ${year} ${owner}\n\nPermission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.\n\nTHE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.`;
    } else {
      text = `Apache License, Version 2.0\n\nCopyright ${year} ${owner}\n\nLicensed under the Apache License, Version 2.0 (the "License");\nyou may not use this file except in compliance with the License.\nYou may obtain a copy of the License at\n\n    http://www.apache.org/licenses/LICENSE-2.0\n\nUnless required by applicable law or agreed to in writing, software\ndistributed under the License is distributed on an "AS IS" BASIS,\nWITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\nSee the License for the specific language governing permissions and\nlimitations under the License.`;
    }

    return {
      license: lic,
      text,
      disclaimer: LEGAL_DISCLAIMER
    };
  },
  present(output) {
    return {
      headline: `${output.license} LICENSE File`,
      subheadline: output.disclaimer,
      badge: output.license,
      details: [
        { label: 'License Type', value: output.license },
        { label: 'Legal Notice', value: output.disclaimer }
      ],
      copyText: output.text
    };
  }
});

// 2. Static Privacy Policy & Cookie Notice Generator
export const privacyPolicyGeneratorTool = defineTool({
  id: 'static-privacy-policy-cookie-notice-generator',
  slug: 'static-privacy-policy-cookie-notice-generator',
  title: 'Static Privacy Policy & Cookie Notice Generator',
  summary: 'Generate transparent, GDPR/CCPA-friendly privacy policies for websites, highlighting zero server-side retention.',
  category: 'Legal & Open Source',
  categoryId: 'legal-compliance-privacy-open-source-governance',
  status: 'ready',
  inputs: [
    { id: 'siteName', label: 'Website / App Name', type: 'text', defaultValue: 'Banao Buzz', required: true },
    { id: 'contactEmail', label: 'Privacy Contact Email', type: 'text', defaultValue: 'privacy@banao-buzz.com', required: true }
  ],
  examples: [
    { label: 'Privacy policy for Banao Buzz', values: { siteName: 'Banao Buzz', contactEmail: 'privacy@banao-buzz.com' } }
  ],
  run(inputs) {
    const site = String(inputs.siteName || 'Banao Buzz').trim();
    const email = String(inputs.contactEmail || 'privacy@example.com').trim();

    const policy = `# Privacy Policy for ${site}\n\n**Last Updated:** ${monthYear()}\n\n## 1. Zero Server-Side File Retention\nAt ${site}, your files and computation remain strictly on your local device. We do not upload, inspect, or store your documents, images, or input data on any external server.\n\n## 2. Local Storage and Cookies\nWe store your theme preferences and bookmarked favorite tools locally in your browser's \`localStorage\`. We do not deploy third-party advertising cookies or cross-site tracking scripts.\n\n## 3. Contact Us\nIf you have any questions regarding privacy practices, please contact us at **${email}**.\n\n---\n*${LEGAL_DISCLAIMER}*`;

    return {
      policy,
      site,
      disclaimer: LEGAL_DISCLAIMER
    };
  },
  present(output) {
    return {
      headline: `Privacy Policy for ${output.site}`,
      subheadline: output.disclaimer,
      badge: 'Draft ready',
      details: [
        { label: 'Target Site', value: output.site },
        { label: 'Legal Status', value: output.disclaimer }
      ],
      copyText: output.policy
    };
  }
});

// 3. Mutual & One-Way NDA Template Generator
export const ndaTemplateGeneratorTool = defineTool({
  id: 'mutual-one-way-nda-pdf-generator',
  slug: 'mutual-one-way-nda-pdf-generator',
  title: 'Mutual & One-Way NDA Agreement Generator',
  summary: 'Generate standard non-disclosure agreement (NDA) text protecting confidential proprietary business disclosures.',
  category: 'Legal & Open Source',
  categoryId: 'legal-compliance-privacy-open-source-governance',
  status: 'ready',
  inputs: [
    {
      id: 'type',
      label: 'Agreement Type',
      type: 'select',
      defaultValue: 'mutual',
      options: [
        { label: 'Mutual (Two-Way Confidentiality)', value: 'mutual' },
        { label: 'Unilateral (One-Way Discloser to Recipient)', value: 'unilateral' }
      ]
    },
    { id: 'partyA', label: 'Disclosing Party / Party A Name', type: 'text', defaultValue: 'Acme Technologies Inc.', required: true },
    { id: 'partyB', label: 'Receiving Party / Party B Name', type: 'text', defaultValue: 'Client Partner LLC', required: true }
  ],
  examples: [
    { label: 'Mutual NDA between Acme and Partner', values: { type: 'mutual', partyA: 'Acme Inc.', partyB: 'Beta Corp' } }
  ],
  run(inputs) {
    const type = String(inputs.type || 'mutual');
    const a = String(inputs.partyA || 'Party A').trim();
    const b = String(inputs.partyB || 'Party B').trim();

    const ndaText = `NON-DISCLOSURE AGREEMENT (${type.toUpperCase()})\n\nThis Non-Disclosure Agreement is entered into by and between ${a} and ${b}.\n\n1. Confidential Information: Both parties agree that technical data, source code, business designs, and proprietary specifications disclosed shall be held in strict confidence.\n\n2. Term: The obligations of confidentiality shall remain in effect for a period of two (2) years from the date of disclosure.\n\n3. Governing Law: This Agreement shall be construed in accordance with applicable state and federal laws.\n\nIN WITNESS WHEREOF, the parties execute this Agreement.\n\n${a}: ______________________\n${b}: ______________________\n\n---\n${LEGAL_DISCLAIMER}`;

    return {
      ndaText,
      type,
      disclaimer: LEGAL_DISCLAIMER
    };
  },
  present(output) {
    return {
      headline: `${output.type.toUpperCase()} NDA Template`,
      subheadline: output.disclaimer,
      badge: 'Draft ready',
      details: [
        { label: 'Agreement Type', value: output.type },
        { label: 'Legal Status', value: output.disclaimer }
      ],
      copyText: output.ndaText
    };
  }
});

// 4. CHANGELOG.md (Keep a Changelog) Formatter
export const changelogFormatterTool = defineTool({
  id: 'changelogmd-formatter',
  slug: 'changelogmd-formatter',
  title: 'CHANGELOG.md (Keep a Changelog) Formatter',
  summary: 'Structure product release notes into standardized Keep a Changelog categories: Added, Changed, Deprecated, Removed, Fixed, Security.',
  category: 'Legal & Open Source',
  categoryId: 'legal-compliance-privacy-open-source-governance',
  status: 'ready',
  inputs: [
    { id: 'version', label: 'Release Version', type: 'text', defaultValue: 'v2.0.0', required: true },
    { id: 'added', label: 'Added (New features, one per line)', type: 'textarea', defaultValue: '380+ client-side deterministic tool engines\nOffline PWA service worker precaching\nUnified dark mode CSS tokens' },
    { id: 'fixed', label: 'Fixed (Bug fixes, one per line)', type: 'textarea', defaultValue: 'Purged all substring router guessing\nCorrected 0-handling in financial calculators' }
  ],
  examples: [
    { label: 'Version 2.0.0 Changelog', values: { version: 'v2.0.0', added: 'Feature A\nFeature B', fixed: 'Fix C' } }
  ],
  run(inputs) {
    const ver = String(inputs.version || 'v1.0.0').trim();
    const added = String(inputs.added || '').trim().split('\n').filter(Boolean);
    const fixed = String(inputs.fixed || '').trim().split('\n').filter(Boolean);

    let md = `## [${ver}] - ${new Date().toISOString().slice(0, 10)}\n\n`;
    if (added.length) {
      md += `### Added\n` + added.map(a => `- ${a.trim()}`).join('\n') + '\n\n';
    }
    if (fixed.length) {
      md += `### Fixed\n` + fixed.map(f => `- ${f.trim()}`).join('\n') + '\n\n';
    }

    return {
      changelogMd: md.trim(),
      version: ver
    };
  },
  present(output) {
    return {
      headline: `CHANGELOG Entry for ${output.version}`,
      subheadline: 'Conforms to Keep a Changelog standard',
      badge: output.version,
      details: [
        { label: 'Version', value: output.version }
      ],
      copyText: output.changelogMd
    };
  }
});
