'use client';

import React from 'react';
import { Mail } from 'lucide-react';
import type { Mail as MailMessage } from '@/lib/feedback';

const BUTTON = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-pop-ink px-4 text-[13px] font-extrabold shadow-toon-sm transition-transform hover:-translate-y-0.5 active:translate-y-0 dark:border-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

/** Opens the person's email app with the message already written. Nothing is sent to us. */
export function MailButtons({ message, sendLabel, onSend }: { message: MailMessage; sendLabel: string; onSend?: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a href={message.href} onClick={onSend} className={`${BUTTON} bg-pop-sun text-pop-ink`}>
        <Mail className="h-4 w-4" aria-hidden="true" /> {sendLabel}
      </a>
    </div>
  );
}
