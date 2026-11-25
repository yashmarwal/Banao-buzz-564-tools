'use client';

import React, { useState } from 'react';
import { Mail, MessageCircle } from 'lucide-react';
import { ENQUIRY_LIMITS, checkEnquiry, enquirySubject, enquiryText, mailtoTooLong, mailtoUrl, whatsappUrl } from '@/lib/cloud/contact';
import { CountedField } from '../ui';

const LINK = 'inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border-2 border-pop-ink px-4 text-[14px] font-extrabold shadow-toon-sm transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black';

/**
 * A visitor fills this in and taps WhatsApp or Email. Nothing is sent to us and nothing is kept: the buttons are plain
 * links that open the visitor's own app with one structured message, addressed to the page's owner.
 */
export function ContactForm({ pageName, email, whatsapp }: { pageName: string; email: string | null; whatsapp: string | null }) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const enquiry = { pageName, name, contact, message };
  const text = enquiryText(enquiry);
  const wa = whatsapp ? whatsappUrl(whatsapp, text) : null;
  const mail = email ? mailtoUrl(email, enquirySubject(enquiry), text) : null;

  // A link that would open with an incomplete message does nothing, and says what is missing.
  const guard = (e: React.MouseEvent) => {
    const found = checkEnquiry(enquiry);
    setProblem(found);
    if (found) e.preventDefault();
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} noValidate aria-label={`Contact ${pageName}`} className="space-y-4">
      <CountedField id="enquiry-name" label="Your name" value={name} onChange={setName} max={ENQUIRY_LIMITS.name} />
      <CountedField id="enquiry-contact" label="Your phone or email (optional)" value={contact} onChange={setContact} max={ENQUIRY_LIMITS.contact} hint="So they can reply to you" />
      <CountedField id="enquiry-message" label="Your message" value={message} onChange={setMessage} max={ENQUIRY_LIMITS.message} multiline rows={4} />
      {problem && <p role="alert" className="text-[13px] font-bold text-pop-coral">{problem}</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        {wa && (
          <a href={wa} onClick={guard} target="_blank" rel="noopener noreferrer" className={`${LINK} bg-[#25D366] text-[#052e16]`}>
            <MessageCircle className="h-5 w-5" aria-hidden="true" /> Send on WhatsApp
          </a>
        )}
        {mail && (
          <a href={mail} onClick={guard} className={`${LINK} bg-pop-sun text-pop-ink`}>
            <Mail className="h-5 w-5" aria-hidden="true" /> Send by email
          </a>
        )}
      </div>
      {mail && mailtoTooLong(mail) && (
        <p role="status" className="text-[12.5px] font-semibold text-text-secondary">This message is long. Some email apps cut off long messages, so shorten it or use WhatsApp.</p>
      )}
      <p className="text-[12px] leading-relaxed text-text-muted">This opens your own WhatsApp or email app with your message ready to send. Nothing is sent to or kept by this website.</p>
    </form>
  );
}
