'use client';

import React, { useState } from 'react';
import { X, Send, Sparkles, CheckCircle2, Mail } from 'lucide-react';
import { useDelayedUnmount } from '@/hooks/useDelayedUnmount';
import { FEEDBACK_EMAIL } from '@/lib/feedback';

interface RequestToolModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RequestToolModal({ isOpen, onClose }: RequestToolModalProps) {
  const [toolName, setToolName] = useState('');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const { mounted, closing } = useDelayedUnmount(isOpen);

  if (!mounted) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolName.trim()) return;

    try {
      const stored = localStorage.getItem('banao_tool_requests_v1');
      const list = stored ? JSON.parse(stored) : [];
      list.push({
        name: toolName.trim(),
        description: description.trim(),
        createdAt: new Date().toISOString()
      });
      localStorage.setItem('banao_tool_requests_v1', JSON.stringify(list));
    } catch {}

    setSubmitted(true);
  };

  const handleClose = () => {
    setSubmitted(false);
    setToolName('');
    setDescription('');
    onClose();
  };

  const mailtoHref = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
    `Tool request: ${toolName.trim()}`
  )}&body=${encodeURIComponent(`Tool: ${toolName.trim()}\n\nWhat it should do:\n${description.trim() || '(not specified)'}`)}`;

  return (
    <div 
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm ${closing ? 'backdrop-out' : 'backdrop-in'}`}
      inert={closing}
      onClick={onClose}
    >
      <div 
        className={`w-full max-w-md bg-surface border border-border-subtle rounded-2xl shadow-2xl p-6 text-text-primary ${closing ? 'modal-out' : 'modal-in'}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-modal-title"
      >
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent" />
            <h3 id="request-modal-title" className="text-base font-bold text-text-primary">
              Request a New Tool
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-canvas transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h4 className="text-sm font-bold text-text-primary">Saved on this device</h4>
            <p className="text-xs text-text-secondary">
              This site has no request server, so your idea was stored in this browser only. Email it to the
              maintainers to actually send it.
            </p>
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-xs font-bold text-white transition-colors shadow-sm"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email this request</span>
            </a>
            <div className="pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl border border-border-subtle hover:bg-canvas text-xs font-semibold text-text-secondary transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            <div className="space-y-1.5">
              <label htmlFor="req-tool-name" className="text-xs font-semibold text-text-primary">
                Tool Name or Concept <span className="text-red-500">*</span>
              </label>
              <input
                id="req-tool-name"
                type="text"
                value={toolName}
                onChange={(e) => setToolName(e.target.value)}
                placeholder="e.g. Heic to PNG converter, GST invoice generator"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-subtle bg-canvas text-xs sm:text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="req-tool-desc" className="text-xs font-semibold text-text-primary">
                What should it do? (Optional)
              </label>
              <textarea
                id="req-tool-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what input you provide and the exact output you expect to get..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-subtle bg-canvas text-xs sm:text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-border-subtle hover:bg-canvas text-xs font-semibold text-text-secondary transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-xs font-bold text-white transition-colors shadow-sm flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Request</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
