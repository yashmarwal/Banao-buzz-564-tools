'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { 
  FileText, Image, Video, Terminal, Database, Calculator, 
  Cpu, Zap, Box, Compass, Activity, ShieldCheck, Wrench, 
  Check, ArrowDown, Music, Settings, Radio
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

  // Muted Enterprise App Badges (Odoo/Zoho Style)
  let badgeClasses = 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]';
  let domainType: 'pdf' | 'image' | 'audio' | 'dev' | 'finance' | 'ai' | '3d' | 'gear' | 'security' | 'misc' = 'misc';

  if (cat.includes('pdf') || cat.includes('document')) {
    badgeClasses = 'bg-[#FEF2F2] text-[#DC2626] border-[#FEE2E2]';
    domainType = 'pdf';
  } else if (cat.includes('image') || cat.includes('design') || cat.includes('photo')) {
    badgeClasses = 'bg-[#F0F9FF] text-[#0284C7] border-[#E0F2FE]';
    domainType = 'image';
  } else if (cat.includes('audio') || cat.includes('video') || cat.includes('music')) {
    badgeClasses = 'bg-[#F5F3FF] text-[#7C3AED] border-[#EDE9FE]';
    domainType = 'audio';
  } else if (cat.includes('dev') || cat.includes('sql') || cat.includes('data') || cat.includes('git')) {
    badgeClasses = 'bg-[#F0FDFA] text-[#0F766E] border-[#CCFBF1]';
    domainType = 'dev';
  } else if (cat.includes('finance') || cat.includes('calculator') || cat.includes('math')) {
    badgeClasses = 'bg-[#FFFBEB] text-[#B45309] border-[#FEF3C7]';
    domainType = 'finance';
  } else if (cat.includes('ai') || cat.includes('ocr')) {
    badgeClasses = 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]';
    domainType = 'ai';
  } else if (cat.includes('3d') || cat.includes('cad') || cat.includes('spatial')) {
    badgeClasses = 'bg-[#EEF2FF] text-[#4F46E5] border-[#E0E7FF]';
    domainType = '3d';
  } else if (cat.includes('security') || cat.includes('crypto') || cat.includes('legal')) {
    badgeClasses = 'bg-[#ECFDF5] text-[#059669] border-[#D1FAE5]';
    domainType = 'security';
  } else if (cat.includes('converter') || cat.includes('formatter')) {
    badgeClasses = 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]';
    domainType = 'gear';
  }

  const sizeDimensions = {
    sm: 'w-7 h-7 rounded text-xs',
    md: 'w-9 h-9 rounded-md text-sm',
    lg: 'w-11 h-11 rounded-lg text-base',
    xl: 'w-14 h-14 rounded-xl text-xl'
  }[size];

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 22,
    xl: 28
  }[size];

  // If operation completed, render animated green checkmark
  if (isComplete) {
    return (
      <div className={`${sizeDimensions} bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 shadow-sm ${className}`}>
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

  // Render specific domain animation
  return (
    <div className={`${sizeDimensions} ${badgeClasses} border flex items-center justify-center shrink-0 shadow-enterprise transition-colors ${className}`}>
      {/* 1. PDF / Document: Subtly fanned pages on hover */}
      {domainType === 'pdf' && (
        <motion.div
          animate={isHovered ? { translateY: -2, rotate: -3 } : { translateY: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        >
          <FileText size={iconSizes} />
        </motion.div>
      )}

      {/* 2. Gear / Converter: Spring 90deg turn on hover, continuous spin when processing */}
      {domainType === 'gear' && (
        <motion.div
          animate={isProcessing ? { rotate: 360 } : isHovered ? { rotate: 90 } : { rotate: 0 }}
          transition={isProcessing 
            ? { repeat: Infinity, duration: 1.2, ease: 'linear' }
            : { type: 'spring', stiffness: 300, damping: 20 }
          }
        >
          <Settings size={iconSizes} />
        </motion.div>
      )}

      {/* 3. Audio / Waveform: 3 vertical equalizer bars */}
      {domainType === 'audio' && (
        <div className="flex items-center gap-[2px] h-4">
          <span className={`w-[2px] rounded-full bg-current ${isHovered || isProcessing ? 'eq-bar-1' : 'h-3'}`}></span>
          <span className={`w-[2px] rounded-full bg-current ${isHovered || isProcessing ? 'eq-bar-2' : 'h-4'}`}></span>
          <span className={`w-[2px] rounded-full bg-current ${isHovered || isProcessing ? 'eq-bar-3' : 'h-2'}`}></span>
        </div>
      )}

      {/* 4. Dev / SQL */}
      {domainType === 'dev' && (
        <motion.div
          animate={isHovered ? { scale: 1.08 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <Terminal size={iconSizes} />
        </motion.div>
      )}

      {/* 5. Finance / Calculator */}
      {domainType === 'finance' && (
        <motion.div
          animate={isHovered ? { scale: 1.08 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <Calculator size={iconSizes} />
        </motion.div>
      )}

      {/* 6. AI / OCR */}
      {domainType === 'ai' && (
        <motion.div
          animate={isHovered ? { rotate: [0, -5, 5, 0] } : { rotate: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Cpu size={iconSizes} />
        </motion.div>
      )}

      {/* 7. Image / Design */}
      {domainType === 'image' && (
        <motion.div
          animate={isHovered ? { scale: 1.08 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <Image size={iconSizes} />
        </motion.div>
      )}

      {/* 8. 3D / CAD */}
      {domainType === '3d' && (
        <motion.div
          animate={isHovered ? { rotateY: 180 } : { rotateY: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Box size={iconSizes} />
        </motion.div>
      )}

      {/* 9. Security */}
      {domainType === 'security' && (
        <motion.div
          animate={isHovered ? { scale: 1.08 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <ShieldCheck size={iconSizes} />
        </motion.div>
      )}

      {/* 10. Fallback */}
      {domainType === 'misc' && (
        <motion.div
          animate={isHovered ? { scale: 1.08 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          <Wrench size={iconSizes} />
        </motion.div>
      )}
    </div>
  );
}
