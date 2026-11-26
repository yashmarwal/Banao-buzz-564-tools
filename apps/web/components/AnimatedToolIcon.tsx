'use client';

import React from 'react';
import {
  FileText, Image as ImageIcon, Video, Terminal, Database, Calculator, 
  Cpu, Box, ShieldCheck, Wrench, Check, Music, Settings, 
  Code2, Scale, PenTool, Hash, RefreshCw, Layers, Lock,
  Globe, Share2, Sparkles, FolderArchive, Binary
} from 'lucide-react';
import { getToolGlyph } from './ToolGlyph';

interface AnimatedToolIconProps {
  categoryId?: string;
  category?: string;
  /** When the icon represents one specific tool, pass its slug/title so it gets
   *  its own glyph instead of the shared category icon. */
  slug?: string;
  title?: string;
  isProcessing?: boolean;
  isComplete?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  isHovered?: boolean;
}

export function AnimatedToolIcon({
  categoryId = 'misc',
  category = '',
  slug,
  title = '',
  isProcessing = false,
  isComplete = false,
  size = 'md',
  className = '',
  isHovered = false
}: AnimatedToolIconProps) {
  const cat = (categoryId + ' ' + category).toLowerCase();

  // Color-coded category badges
  let badgeStyle = {
    bg: 'bg-[#F3F4F6]',
    text: 'text-[#4B5563]',
    border: 'border-[#E5E7EB]',
    stroke: '#4B5563'
  };
  let domainType: 
    | 'pdf' | 'image' | 'audio' | 'dev' | 'finance' | 'ai' 
    | '3d' | 'hardware' | 'legal' | 'writing' | 'security' 
    | 'converter' | 'misc' = 'misc';

  if (cat.includes('pdf') || cat.includes('document')) {
    badgeStyle = { bg: 'bg-[#FEF2F2]', text: 'text-[#DC2626]', border: 'border-[#FEE2E2]', stroke: '#DC2626' };
    domainType = 'pdf';
  } else if (cat.includes('image') || cat.includes('design') || cat.includes('photo') || cat.includes('svg')) {
    badgeStyle = { bg: 'bg-[#F0F9FF]', text: 'text-[#0284C7]', border: 'border-[#E0F2FE]', stroke: '#0284C7' };
    domainType = 'image';
  } else if (cat.includes('audio') || cat.includes('video') || cat.includes('music') || cat.includes('media')) {
    badgeStyle = { bg: 'bg-[#F5F3FF]', text: 'text-[#6D28D9]', border: 'border-[#EDE9FE]', stroke: '#6D28D9' };
    domainType = 'audio';
  } else if (cat.includes('dev') || cat.includes('sql') || cat.includes('code') || cat.includes('json') || cat.includes('regex')) {
    badgeStyle = { bg: 'bg-[#F0FDFA]', text: 'text-[#0F766E]', border: 'border-[#CCFBF1]', stroke: '#0F766E' };
    domainType = 'dev';
  } else if (cat.includes('finance') || cat.includes('calculator') || cat.includes('math') || cat.includes('tax')) {
    badgeStyle = { bg: 'bg-[#FFFBEB]', text: 'text-[#B45309]', border: 'border-[#FEF3C7]', stroke: '#B45309' };
    domainType = 'finance';
  } else if (cat.includes('ai') || cat.includes('ocr') || cat.includes('neural')) {
    badgeStyle = { bg: 'bg-[#EFF6FF]', text: 'text-[#1D4ED8]', border: 'border-[#DBEAFE]', stroke: '#1D4ED8' };
    domainType = 'ai';
  } else if (cat.includes('3d') || cat.includes('cad') || cat.includes('spatial') || cat.includes('mesh')) {
    badgeStyle = { bg: 'bg-[#ECFDF5]', text: 'text-[#047857]', border: 'border-[#D1FAE5]', stroke: '#047857' };
    domainType = '3d';
  } else if (cat.includes('hardware') || cat.includes('network') || cat.includes('system') || cat.includes('benchmark')) {
    badgeStyle = { bg: 'bg-[#F1F5F9]', text: 'text-[#334155]', border: 'border-[#E2E8F0]', stroke: '#334155' };
    domainType = 'hardware';
  } else if (cat.includes('legal') || cat.includes('compliance') || cat.includes('contract')) {
    badgeStyle = { bg: 'bg-[#EEF2FF]', text: 'text-[#4338CA]', border: 'border-[#E0E7FF]', stroke: '#4338CA' };
    domainType = 'legal';
  } else if (cat.includes('security') || cat.includes('crypto') || cat.includes('hash') || cat.includes('cipher')) {
    badgeStyle = { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', border: 'border-[#D1FAE5]', stroke: '#059669' };
    domainType = 'security';
  } else if (cat.includes('writing') || cat.includes('text') || cat.includes('markdown')) {
    badgeStyle = { bg: 'bg-[#FDF4FF]', text: 'text-[#C026D3]', border: 'border-[#FAE8FF]', stroke: '#C026D3' };
    domainType = 'writing';
  } else if (cat.includes('converter') || cat.includes('format') || cat.includes('encoder')) {
    badgeStyle = { bg: 'bg-[#F3F4F6]', text: 'text-[#4B5563]', border: 'border-[#E5E7EB]', stroke: '#4B5563' };
    domainType = 'converter';
  }

  const sizeClasses = {
    sm: 'w-7 h-7 rounded-md text-xs',
    md: 'w-9 h-9 rounded-lg text-sm',
    lg: 'w-11 h-11 rounded-lg text-base',
    xl: 'w-14 h-14 rounded-xl text-xl'
  }[size];

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 22,
    xl: 28
  }[size];

  // 1. If executing, show high-contrast rotating spinner
  if (isProcessing) {
    return (
      <div className={`${sizeClasses} ${badgeStyle.bg} ${badgeStyle.text} border ${badgeStyle.border} flex items-center justify-center shrink-0 shadow-sm ${className}`}>
        <div className="animate-spin">
          <RefreshCw size={iconSizes} strokeWidth={2} />
        </div>
      </div>
    );
  }

  // 2. If operation completed, render animated green checkmark
  if (isComplete) {
    return (
      <div className={`${sizeClasses} bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 shadow-sm ${className}`}>
        <svg
          width={iconSizes}
          height={iconSizes}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-transform duration-200 scale-100"
        >
          <path d="M20 6L9 17L4 12" />
        </svg>
      </div>
    );
  }

  const ToolGlyph = slug ? getToolGlyph({ slug, title: title || category, category }) : null;

  // 3. Domain Micro-Animations on Hover / Idle (hardware accelerated CSS transitions)
  return (
    <div className={`${sizeClasses} ${badgeStyle.bg} ${badgeStyle.text} border ${badgeStyle.border} flex items-center justify-center shrink-0 shadow-sm transition-[color,background-color,border-color,box-shadow,transform] duration-200 ${className}`}>
      {ToolGlyph ? (
        <div className={`transition-transform duration-200 ${isHovered ? 'scale-110' : ''}`}>
          <ToolGlyph size={iconSizes} strokeWidth={1.75} />
        </div>
      ) : null}

      {/* PDF / Document: sheet lift / tilt */}
      {!ToolGlyph && domainType === 'pdf' && (
        <div className={`transition-transform duration-200 ${isHovered ? '-translate-y-0.5 -rotate-3' : ''}`}>
          <FileText size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* Image / Design: corner reticle expansion */}
      {!ToolGlyph && domainType === 'image' && (
        <div className={`transition-transform duration-200 ${isHovered ? 'scale-110' : ''}`}>
          <ImageIcon size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* Audio / Waveform: 3 vertical equalizer bars */}
      {!ToolGlyph && domainType === 'audio' && (
        <div className="flex items-center gap-[2.5px] h-4">
          <span className={`w-[2.5px] rounded-full bg-current ${isHovered ? 'eq-bar-1' : 'h-2.5'}`} />
          <span className={`w-[2.5px] rounded-full bg-current ${isHovered ? 'eq-bar-2' : 'h-4'}`} />
          <span className={`w-[2.5px] rounded-full bg-current ${isHovered ? 'eq-bar-3' : 'h-2'}`} />
        </div>
      )}

      {/* Dev / SQL / Code: bracket expansion < > */}
      {!ToolGlyph && domainType === 'dev' && (
        <div className={`transition-transform duration-150 flex items-center ${isHovered ? 'scale-110' : ''}`}>
          <Code2 size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* Finance / Calculator: tactile click scale */}
      {!ToolGlyph && domainType === 'finance' && (
        <div className={`transition-transform duration-150 ${isHovered ? 'scale-110' : ''}`}>
          <Calculator size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* AI / OCR: cognitive scan pulse */}
      {!ToolGlyph && domainType === 'ai' && (
        <div className={`transition-transform duration-300 ${isHovered ? 'rotate-6 scale-105' : ''}`}>
          <Cpu size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* 3D / CAD: isometric rotation */}
      {!ToolGlyph && domainType === '3d' && (
        <div className={`transition-transform duration-300 ${isHovered ? 'rotate-12 scale-105' : ''}`}>
          <Box size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* Hardware / Network: connection pulse */}
      {!ToolGlyph && domainType === 'hardware' && (
        <div className={`transition-transform duration-150 ${isHovered ? 'scale-110' : ''}`}>
          <Binary size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* Legal & Compliance: balance scale tilt */}
      {!ToolGlyph && domainType === 'legal' && (
        <div className={`transition-transform duration-300 ${isHovered ? '-rotate-6 scale-105' : ''}`}>
          <Scale size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* Security & Cryptography: lock engage */}
      {!ToolGlyph && domainType === 'security' && (
        <div className={`transition-transform duration-150 ${isHovered ? 'scale-110' : ''}`}>
          <ShieldCheck size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* Writing & Content: pen tilt */}
      {!ToolGlyph && domainType === 'writing' && (
        <div className={`transition-transform duration-200 ${isHovered ? '-rotate-12 -translate-y-0.5' : ''}`}>
          <PenTool size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* Converter / Gear: spring turn on hover */}
      {!ToolGlyph && domainType === 'converter' && (
        <div className={`transition-transform duration-300 ${isHovered ? 'rotate-90' : ''}`}>
          <Settings size={iconSizes} strokeWidth={1.75} />
        </div>
      )}

      {/* Fallback */}
      {!ToolGlyph && domainType === 'misc' && (
        <div className={`transition-transform duration-150 ${isHovered ? 'scale-110' : ''}`}>
          <Wrench size={iconSizes} strokeWidth={1.75} />
        </div>
      )}
    </div>
  );
}
