'use client';

import { ColorField } from '@/components/ui/ColorField';
import React from 'react';
import type { Brief, StudioField } from '@/lib/studio/playbooks';

interface FieldGridProps {
  fields: StudioField[];
  values: Brief;
  onChange: (id: string, value: string | number) => void;
}

export function FieldGrid({ fields, values, onChange }: FieldGridProps) {
  if (!fields.length) {
    return (
      <p className="rounded-xl border-2 border-dashed border-border-strong bg-canvas px-4 py-6 text-center text-[13px] font-semibold text-text-muted">
        Pick at least one tool and its inputs will appear here.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map(field => {
        const value = values[field.id];
        const wide = field.type === 'textarea';
        const inputId = `studio-field-${field.id}`;

        return (
          <div key={field.id} className={wide ? 'sm:col-span-2' : ''}>
            <label
              htmlFor={inputId}
              className="mb-1.5 flex items-baseline justify-between gap-2 text-[12px] font-extrabold uppercase tracking-[0.06em] text-text-secondary"
            >
              <span>{field.label}</span>
              {field.unit ? (
                <span className="text-[11px] font-bold normal-case tracking-normal text-text-muted">
                  {field.unit}
                </span>
              ) : null}
            </label>

            {field.type === 'textarea' ? (
              <textarea
                id={inputId}
                value={String(value ?? '')}
                rows={4}
                placeholder={field.placeholder}
                onChange={event => onChange(field.id, event.target.value)}
                className="w-full resize-y rounded-xl border-2 border-pop-ink bg-surface px-3 py-2.5 font-mono text-[13px] leading-relaxed text-text-primary shadow-toon-sm outline-none placeholder:font-sans placeholder:text-text-muted focus:ring-2 focus:ring-accent/40"
              />
            ) : field.type === 'select' ? (
              <select
                id={inputId}
                value={String(value ?? '')}
                onChange={event => onChange(field.id, event.target.value)}
                className="w-full rounded-xl border-2 border-pop-ink bg-surface px-3 py-2.5 text-[13px] font-bold text-text-primary shadow-toon-sm outline-none focus:ring-2 focus:ring-accent/40"
              >
                {(field.options || []).map(option => (
                  <option key={String(option.value)} value={String(option.value)}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : field.type === 'color' ? (
              <ColorField id={inputId} value={String(value ?? '')} onChange={(v) => onChange(field.id, v)} label={field.label} />
            ) : (
              <input
                id={inputId}
                type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'time' ? 'time' : field.type === 'datetime' ? 'datetime-local' : 'text'}
                value={String(value ?? '')}
                min={field.min}
                max={field.max}
                step={field.step ?? (field.type === 'number' ? 'any' : undefined)}
                placeholder={field.placeholder}
                inputMode={field.type === 'number' ? 'decimal' : undefined}
                onChange={event => onChange(field.id, event.target.value)}
                className="w-full rounded-xl border-2 border-pop-ink bg-surface px-3 py-2.5 text-[13px] font-bold text-text-primary shadow-toon-sm outline-none placeholder:font-normal placeholder:text-text-muted focus:ring-2 focus:ring-accent/40"
              />
            )}

            {field.help ? (
              <p className="mt-1.5 text-[11.5px] font-medium leading-snug text-text-muted">{field.help}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
