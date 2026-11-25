/**
 * The contact form on a landing page keeps nothing and sends nothing. It builds one structured message and hands it to
 * the visitor's own WhatsApp or email app, addressed to the page's owner. These functions build that message and those
 * links, and are tested for the exact text.
 */
export const ENQUIRY_LIMITS = { name: 60, contact: 80, message: 500 } as const;

export interface Enquiry {
  /** The landing page's name, so the owner knows which page it came from. */
  pageName: string;
  name: string;
  /** How the visitor can be reached (optional). */
  contact: string;
  message: string;
}

const clean = (s: string) => s.replace(/\r\n?/g, '\n').trim();

/** The same lines for WhatsApp and email, so the owner reads the same thing either way. */
export function enquiryText(e: Enquiry): string {
  return [
    `New enquiry from your page "${clean(e.pageName)}"`,
    '',
    `Name: ${clean(e.name)}`,
    `Contact: ${clean(e.contact) || '-'}`,
    'Message:',
    clean(e.message)
  ].join('\n');
}

export function enquirySubject(e: Enquiry): string {
  return `Enquiry from ${clean(e.name)} via ${clean(e.pageName)}`;
}

/** wa.me wants the number as digits only. */
export function whatsappUrl(number: string, text: string): string {
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

export function mailtoUrl(email: string, subject: string, body: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Some email apps cut off very long links. Past this length the page warns and suggests WhatsApp or a shorter note. */
export const MAILTO_SAFE_LENGTH = 1800;
export const mailtoTooLong = (url: string) => url.length > MAILTO_SAFE_LENGTH;

/** What is wrong with the form, as a sentence, or null. Name and message are needed; contact is optional. */
export function checkEnquiry(e: Pick<Enquiry, 'name' | 'contact' | 'message'>): string | null {
  if (clean(e.name) === '') return 'Please tell them your name.';
  if (clean(e.name).length > ENQUIRY_LIMITS.name) return `Your name can be up to ${ENQUIRY_LIMITS.name} characters.`;
  if (clean(e.contact).length > ENQUIRY_LIMITS.contact) return `Contact details can be up to ${ENQUIRY_LIMITS.contact} characters.`;
  if (clean(e.message) === '') return 'Please write your message.';
  if (clean(e.message).length > ENQUIRY_LIMITS.message) return `Your message can be up to ${ENQUIRY_LIMITS.message} characters.`;
  return null;
}
