'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { 
  FileText, Image as ImageIcon, Video, Terminal, Database, Calculator, 
  Cpu, Box, ShieldCheck, Wrench, Check, Music, Settings, 
  Code2, Scale, PenTool, Hash, RefreshCw, Layers, Lock,
  Globe, Share2, Sparkles, FolderArchive, Binary
} from 'lucide-react';

interface AnimatedToolIconProps {
  categoryId?: string;
  category?: string;
  isProcessing?: boolean;
  isComplete?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  isHovered?: boolean;
}

export function AnimatedToolIcon({
  categoryId = 'misc',
  category = '',
  isProcessing = false,
  isComplete = false,
  size = 'md',
  className = '',
  isHovered = false
}: AnimatedToolIconProps) {
  const cat = (categoryId + ' ' + category).toLowerCase();

  // Color-coded enterprise badges (Odoo/Zoho style)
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
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
        >
          <RefreshCw size={iconSizes} strokeWidth={2} />
        </motion.div>
      </div>
    );
  }

  // 2. If operation completed, render animated green checkmark with SVG draw
  if (isComplete) {
    return (
      <div className={`${sizeClasses} bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 shadow-sm ${className}`}>
        <motion.svg
          width={iconSizes}
          height={iconSizes}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <motion.path
            d="M20 6L9 17L4 12"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        </motion.svg>
      </div>
    );
  }

  // 3. Domain Micro-Animations on Hover / Idle
  return (
    <div className={`${sizeClasses} ${badgeStyle.bg} ${badgeStyle.text} border ${badgeStyle.border} flex items-center justify-center shrink-0 shadow-enterprise transition-all ${className}`}>
      {/* PDF / Document: sheet lift / tilt */}
      {domainType === 'pdf' && (
        <motion.div
          animate={isHovered ? { translateY: -2, rotate: -4 } : { translateY: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 450, damping: 25 }}
        >
          <FileText size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* Image / Design: corner reticle expansion */}
      {domainType === 'image' && (
        <motion.div
          animate={isHovered ? { scale: 1.15 } : { scale: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        >
          <ImageIcon size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* Audio / Waveform: 3 vertical equalizer bars */}
      {domainType === 'audio' && (
        <div className="flex items-center gap-[2.5px] h-4">
          <span className={`w-[2.5px] rounded-full bg-current ${isHovered ? 'eq-bar-1' : 'h-2.5'}`} />
          <span className={`w-[2.5px] rounded-full bg-current ${isHovered ? 'eq-bar-2' : 'h-4'}`} />
          <span className={`w-[2.5px] rounded-full bg-current ${isHovered ? 'eq-bar-3' : 'h-2'}`} />
        </div>
      )}

      {/* Dev / SQL / Code: bracket expansion < > */}
      {domainType === 'dev' && (
        <motion.div
          animate={isHovered ? { scale: 1.12 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
          className="flex items-center"
        >
          <Code2 size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* Finance / Calculator: tactile click scale */}
      {domainType === 'finance' && (
        <motion.div
          animate={isHovered ? { scale: 1.12 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <Calculator size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* AI / OCR: cognitive scan pulse */}
      {domainType === 'ai' && (
        <motion.div
          animate={isHovered ? { rotate: [0, -6, 6, 0] } : { rotate: 0 }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
        >
          <Cpu size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* 3D / CAD: isometric rotation */}
      {domainType === '3d' && (
        <motion.div
          animate={isHovered ? { rotateY: 180 } : { rotateY: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Box size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* Hardware / Network: connection pulse */}
      {domainType === 'hardware' && (
        <motion.div
          animate={isHovered ? { scale: 1.12 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <Binary size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* Legal & Compliance: balance scale tilt */}
      {domainType === 'legal' && (
        <motion.div
          animate={isHovered ? { rotate: [-4, 4, 0] } : { rotate: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Scale size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* Security & Cryptography: lock engage */}
      {domainType === 'security' && (
        <motion.div
          animate={isHovered ? { scale: 1.12 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <ShieldCheck size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* Writing & Content: pen tilt */}
      {domainType === 'writing' && (
        <motion.div
          animate={isHovered ? { rotate: -12, translateY: -1 } : { rotate: 0, translateY: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        >
          <PenTool size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* Converter / Gear: spring turn on hover */}
      {domainType === 'converter' && (
        <motion.div
          animate={isHovered ? { rotate: 90 } : { rotate: 0 }}
          transition={{ type: 'spring', stiffness: 350, damping: 22 }}
        >
          <Settings size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}

      {/* Fallback */}
      {domainType === 'misc' && (
        <motion.div
          animate={isHovered ? { scale: 1.1 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <Wrench size={iconSizes} strokeWidth={1.75} />
        </motion.div>
      )}
    </div>
  );
}
