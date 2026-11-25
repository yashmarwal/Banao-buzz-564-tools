'use client';

import React, { useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { FEEDBACK_EMAIL, type Mail as MailMessage } from '@/lib/feedback';

const BUTTON = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-pop-ink px-4 text-[13px] font-extrabold shadow-toon-sm transition-transform hover:-translate-y-0.5 active:translate-y-0 dark:border-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

/**
 * Opens the person's email app with the message written, and offers to copy it for anyone with no email app set up
 * (a plain link does nothing there). Nothing is sent to us.
 */
export function MailButtons({ message, sendLabel, onSend }: { message: MailMessage; sendLabel: string; onSend?: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${FEEDBACK_EMAIL}\nSubject: ${message.subject}\n\n${message.body.replace(/\r\n/g, '\n')}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* clipboard blocked: the email button still works */ }
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a href={message.href} onClick={onSend} className={`${BUTTON} bg-pop-sun text-pop-ink`}>
        <Mail className="h-4 w-4" aria-hidden="true" /> {sendLabel}
      </a>
      <button type="button" onClick={copy} className={`${BUTTON} bg-surface text-text-primary`}>
        {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy the message'}
      </button>
    </div>
  );
}
