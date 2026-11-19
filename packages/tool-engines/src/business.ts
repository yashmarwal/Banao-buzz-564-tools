export interface EmailSignatureData {
  name: string;
  fullName: string;
  title: string;
  jobTitle: string;
  company: string;
  companyName: string;
  email: string;
  phone?: string;
  website?: string;
  htmlSignature: string;
}

export function generateEmailSignature(params: {
  fullName?: string;
  name?: string;
  jobTitle?: string;
  title?: string;
  companyName?: string;
  company?: string;
  email?: string;
  phone?: string;
  website?: string;
}): EmailSignatureData {
  const name = params.fullName || params.name || 'Alex Morgan';
  const title = params.jobTitle || params.title || 'Principal Systems Architect';
  const company = params.companyName || params.company || 'Enterprise Cloud Solutions';
  const email = params.email || 'alex.morgan@enterprise.io';
  const phone = params.phone || '+1 (555) 234-5678';
  const website = params.website || 'https://enterprise.io';

  const htmlSignature = `
<table cellpadding="0" cellspacing="0" border="0" style="font-family: Arial, sans-serif; font-size: 13px; color: #111827; line-height: 1.4;">
  <tr>
    <td style="padding-right: 14px; vertical-align: top; border-right: 2px solid #0F62FE;">
      <div style="width: 48px; height: 48px; border-radius: 8px; background-color: #0F62FE; color: #FFFFFF; font-weight: bold; font-size: 20px; text-align: center; line-height: 48px;">
        ${name.charAt(0)}
      </div>
    </td>
    <td style="padding-left: 14px; vertical-align: top;">
      <div style="font-size: 15px; font-weight: bold; color: #111827;">${name}</div>
      <div style="font-size: 12px; color: #4B5563; margin-top: 1px;">${title} &bull; <strong style="color: #0F62FE;">${company}</strong></div>
      <div style="font-size: 11px; color: #6B7280; margin-top: 6px;">
        <span>📧 <a href="mailto:${email}" style="color: #0F62FE; text-decoration: none;">${email}</a></span>
        ${phone ? `<span style="margin-left: 10px;">📞 ${phone}</span>` : ''}
        ${website ? `<span style="margin-left: 10px;">🌐 <a href="${website}" style="color: #0F62FE; text-decoration: none;">${website}</a></span>` : ''}
      </div>
    </td>
  </tr>
</table>
  `.trim();

  return {
    name,
    fullName: name,
    title,
    jobTitle: title,
    company,
    companyName: company,
    email,
    phone,
    website,
    htmlSignature
  };
}

export interface ATSAnalysisResult {
  score: number;
  matchPercentage: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  totalResumeWords: number;
  recommendations: string[];
}

export function analyzeResumeATS(resume: string, jobDescription: string): ATSAnalysisResult {
  const sanitize = (text: string) => text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const extractTokens = (text: string) => Array.from(new Set(sanitize(text).split(/\s+/).filter(w => w.length > 3)));

  const resumeTokens = new Set(extractTokens(resume));
  const jobTokens = extractTokens(jobDescription);

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const token of jobTokens) {
    if (resumeTokens.has(token)) {
      matchedKeywords.push(token);
    } else {
      missingKeywords.push(token);
    }
  }

  const matchRatio = jobTokens.length > 0 ? (matchedKeywords.length / jobTokens.length) : 1;
  const score = Math.round(matchRatio * 100);

  const recommendations: string[] = [];
  if (score < 60) {
    recommendations.push('Incorporate more core technical skills from the target job description.');
  }
  if (missingKeywords.length > 0) {
    recommendations.push(`Consider adding these missing keywords: ${missingKeywords.slice(0, 5).join(', ')}.`);
  }
  recommendations.push('Ensure standard headings (Experience, Education, Skills) are formatted in clean text.');

  return {
    score,
    matchPercentage: `${score}%`,
    matchedKeywords: matchedKeywords.slice(0, 15),
    missingKeywords: missingKeywords.slice(0, 10),
    totalResumeWords: resume.trim().split(/\s+/).length,
    recommendations
  };
}
