import type { ToolCategory, ToolItem } from '@banao/shared-types';

export const TOOL_CATEGORIES: ToolCategory[] = [
  {
    "id": "calculators-units",
    "title": "Calculators & Units",
    "part": 1,
    "description": "High-performance browser tools for Calculators & Units. 100% ephemeral and private.",
    "iconName": "Calculator",
    "toolCount": 38
  },
  {
    "id": "pdf-documents",
    "title": "PDF & Documents",
    "part": 1,
    "description": "High-performance browser tools for PDF & Documents. 100% ephemeral and private.",
    "iconName": "FileText",
    "toolCount": 30
  },
  {
    "id": "image-design",
    "title": "Image & Design",
    "part": 1,
    "description": "High-performance browser tools for Image & Design. 100% ephemeral and private.",
    "iconName": "Image",
    "toolCount": 26
  },
  {
    "id": "developer-security",
    "title": "Developer & Security",
    "part": 1,
    "description": "High-performance browser tools for Developer & Security. 100% ephemeral and private.",
    "iconName": "Terminal",
    "toolCount": 24
  },
  {
    "id": "audio-video",
    "title": "Audio & Video",
    "part": 1,
    "description": "High-performance browser tools for Audio & Video. 100% ephemeral and private.",
    "iconName": "Video",
    "toolCount": 14
  },
  {
    "id": "business-creators",
    "title": "Business & Creators",
    "part": 1,
    "description": "High-performance browser tools for Business & Creators. 100% ephemeral and private.",
    "iconName": "Briefcase",
    "toolCount": 12
  },
  {
    "id": "local-ai-ocr",
    "title": "Local AI & OCR",
    "part": 1,
    "description": "High-performance browser tools for Local AI & OCR. 100% ephemeral and private.",
    "iconName": "Cpu",
    "toolCount": 10
  },
  {
    "id": "p2p-interactive",
    "title": "P2P & Interactive",
    "part": 1,
    "description": "High-performance browser tools for P2P & Interactive. 100% ephemeral and private.",
    "iconName": "Zap",
    "toolCount": 10
  },
  {
    "id": "data-analytics-sql-spreadsheets",
    "title": "Data Analytics, SQL & Spreadsheets",
    "part": 2,
    "description": "High-performance browser tools for Data Analytics, SQL & Spreadsheets. 100% ephemeral and private.",
    "iconName": "Database",
    "toolCount": 21
  },
  {
    "id": "3d-cad-spatial-browser-tools",
    "title": "3D, CAD & Spatial Browser Tools",
    "part": 2,
    "description": "High-performance browser tools for 3D, CAD & Spatial Browser Tools. 100% ephemeral and private.",
    "iconName": "Box",
    "toolCount": 21
  },
  {
    "id": "hardware-device-browser-diagnostics",
    "title": "Hardware, Device & Browser Diagnostics",
    "part": 2,
    "description": "High-performance browser tools for Hardware, Device & Browser Diagnostics. 100% ephemeral and private.",
    "iconName": "Sliders",
    "toolCount": 21
  },
  {
    "id": "security-cryptography-networking",
    "title": "Security, Cryptography & Networking",
    "part": 2,
    "description": "High-performance browser tools for Security, Cryptography & Networking. 100% ephemeral and private.",
    "iconName": "Terminal",
    "toolCount": 21
  },
  {
    "id": "web-design-css-svg-accessibility",
    "title": "Web Design, CSS, SVG & Accessibility",
    "part": 2,
    "description": "High-performance browser tools for Web Design, CSS, SVG & Accessibility. 100% ephemeral and private.",
    "iconName": "Palette",
    "toolCount": 21
  },
  {
    "id": "music-audio-production-creative-studios",
    "title": "Music, Audio Production & Creative Studios",
    "part": 2,
    "description": "High-performance browser tools for Music, Audio Production & Creative Studios. 100% ephemeral and private.",
    "iconName": "Video",
    "toolCount": 21
  },
  {
    "id": "math-science-engineering-education",
    "title": "Math, Science, Engineering & Education",
    "part": 2,
    "description": "High-performance browser tools for Math, Science, Engineering & Education. 100% ephemeral and private.",
    "iconName": "Binary",
    "toolCount": 21
  },
  {
    "id": "reading-writing-ebooks-subtitles-fonts",
    "title": "Reading, Writing, eBooks, Subtitles & Fonts",
    "part": 2,
    "description": "High-performance browser tools for Reading, Writing, eBooks, Subtitles & Fonts. 100% ephemeral and private.",
    "iconName": "BookOpen",
    "toolCount": 21
  },
  {
    "id": "business-finance-freelance-productivity",
    "title": "Business, Finance, Freelance & Productivity",
    "part": 2,
    "description": "High-performance browser tools for Business, Finance, Freelance & Productivity. 100% ephemeral and private.",
    "iconName": "Briefcase",
    "toolCount": 21
  },
  {
    "id": "camera-qr-ar-p2p-interactive-micro-apps",
    "title": "Camera, QR/AR, P2P & Interactive Micro-Apps",
    "part": 2,
    "description": "High-performance browser tools for Camera, QR/AR, P2P & Interactive Micro-Apps. 100% ephemeral and private.",
    "iconName": "Zap",
    "toolCount": 21
  },
  {
    "id": "gis-maps-astronomy-geospatial-tools",
    "title": "GIS, Maps, Astronomy & Geospatial Tools",
    "part": 3,
    "description": "High-performance browser tools for GIS, Maps, Astronomy & Geospatial Tools. 100% ephemeral and private.",
    "iconName": "Compass",
    "toolCount": 21
  },
  {
    "id": "genetics-bioinformatics-health-fitness-lab",
    "title": "Genetics, Bioinformatics, Health & Fitness Lab",
    "part": 3,
    "description": "High-performance browser tools for Genetics, Bioinformatics, Health & Fitness Lab. 100% ephemeral and private.",
    "iconName": "Activity",
    "toolCount": 21
  },
  {
    "id": "photography-cinema-color-science-print-production",
    "title": "Photography, Cinema, Color Science & Print Production",
    "part": 3,
    "description": "High-performance browser tools for Photography, Cinema, Color Science & Print Production. 100% ephemeral and private.",
    "iconName": "Binary",
    "toolCount": 21
  },
  {
    "id": "electronics-iot-embedded-robotics",
    "title": "Electronics, IoT, Embedded & Robotics",
    "part": 3,
    "description": "High-performance browser tools for Electronics, IoT, Embedded & Robotics. 100% ephemeral and private.",
    "iconName": "Radio",
    "toolCount": 21
  },
  {
    "id": "legal-compliance-privacy-open-source-governance",
    "title": "Legal, Compliance, Privacy & Open-Source Governance",
    "part": 3,
    "description": "High-performance browser tools for Legal, Compliance, Privacy & Open-Source Governance. 100% ephemeral and private.",
    "iconName": "ShieldCheck",
    "toolCount": 21
  },
  {
    "id": "social-media-podcasting-streaming-creator-ops",
    "title": "Social Media, Podcasting, Streaming & Creator Ops",
    "part": 3,
    "description": "High-performance browser tools for Social Media, Podcasting, Streaming & Creator Ops. 100% ephemeral and private.",
    "iconName": "Share2",
    "toolCount": 21
  },
  {
    "id": "gaming-tabletop-rpgs-interactive-sandboxes",
    "title": "Gaming, Tabletop RPGs & Interactive Sandboxes",
    "part": 3,
    "description": "High-performance browser tools for Gaming, Tabletop RPGs & Interactive Sandboxes. 100% ephemeral and private.",
    "iconName": "Zap",
    "toolCount": 21
  },
  {
    "id": "home-diy-woodwork-sewing-everyday-life",
    "title": "Home, DIY, Woodwork, Sewing & Everyday Life",
    "part": 3,
    "description": "High-performance browser tools for Home, DIY, Woodwork, Sewing & Everyday Life. 100% ephemeral and private.",
    "iconName": "Wrench",
    "toolCount": 21
  },
  {
    "id": "devops-cloud-architecture-kubernetes-git-workflows",
    "title": "DevOps, Cloud Architecture, Kubernetes & Git Workflows",
    "part": 3,
    "description": "High-performance browser tools for DevOps, Cloud Architecture, Kubernetes & Git Workflows. 100% ephemeral and private.",
    "iconName": "Server",
    "toolCount": 21
  },
  {
    "id": "language-linguistics-travel-cultural-utilities",
    "title": "Language, Linguistics, Travel & Cultural Utilities",
    "part": 3,
    "description": "High-performance browser tools for Language, Linguistics, Travel & Cultural Utilities. 100% ephemeral and private.",
    "iconName": "Globe",
    "toolCount": 21
  }
];

export type UserCategoryId = 'pdf' | 'image' | 'converter' | 'calculator' | 'professional' | 'fun';

export interface UserCategory {
  id: UserCategoryId;
  title: string;
  name: string;
  description: string;
  iconName: string;
  badgeColor: string;
}

export const USER_CATEGORIES: UserCategory[] = [
  {
    id: 'pdf',
    title: 'PDF',
    name: 'PDF Tools',
    description: 'Merge, compress, sign, annotate, watermark, and organize PDF documents with zero uploads.',
    iconName: 'FileText',
    badgeColor: 'red'
  },
  {
    id: 'image',
    title: 'Image',
    name: 'Image & Photos',
    description: 'Compress, crop, resize, convert (JPG, PNG, WebP, SVG), pick colors, and edit photos directly in your browser.',
    iconName: 'Image',
    badgeColor: 'blue'
  },
  {
    id: 'converter',
    title: 'Converter',
    name: 'Unit & Data Converters',
    description: 'Convert physical units (length, weight, temperature), data formats (JSON, CSV, YAML), and text encodings.',
    iconName: 'ArrowLeftRight',
    badgeColor: 'emerald'
  },
  {
    id: 'calculator',
    title: 'Calculator',
    name: 'Calculators',
    description: 'Everyday math, home loans, EMI, compound interest, salary, sales tax, and fitness calculators.',
    iconName: 'Calculator',
    badgeColor: 'amber'
  },
  {
    id: 'professional',
    title: 'Professional',
    name: 'Professional & Business',
    description: 'Generate invoices, receipts, pay stubs, email signatures, timers, QR codes, and resumes.',
    iconName: 'Briefcase',
    badgeColor: 'purple'
  },
  {
    id: 'fun',
    title: 'Fun',
    name: 'Fun & Utilities',
    description: '2048 offline game, aesthetic text generators, typewriter simulator, and creative utilities.',
    iconName: 'Smile',
    badgeColor: 'pink'
  }
];

export function getUserCategoryForTool(tool: ToolItem): UserCategoryId {
  const s = (tool.slug || '').toLowerCase();
  const c = (tool.categoryId || tool.category || '').toLowerCase();

  // 1. PDF
  if (s.includes('pdf') || c.includes('pdf')) {
    return 'pdf';
  }

  // 2. Image
  if (
    s.includes('image') || s.includes('jpg') || s.includes('png') || s.includes('webp') ||
    s.includes('svg') || s.includes('gif') || s.includes('crop') || s.includes('flipper') ||
    s.includes('palette') || s.includes('gradient') || s.includes('color-picker') ||
    s.includes('ocr') || s.includes('frame') || s.includes('photo') || c.includes('image') ||
    c.includes('image-design') || c.includes('photography') || c.includes('cinema')
  ) {
    return 'image';
  }

  // 2b. Audio/Video → fun (creative media tools)
  if (
    s.includes('audio') || s.includes('video') || s.includes('mp3') || s.includes('mp4') ||
    s.includes('wav') || s.includes('ogg') || s.includes('flac') || s.includes('waveform') ||
    s.includes('recorder') || s.includes('music') || s.includes('beat') || s.includes('tempo') ||
    s.includes('podcast') || s.includes('subtitle') || s.includes('caption') || s.includes('srt') ||
    c.includes('audio-video') || c.includes('audio') || c.includes('music')
  ) {
    return 'fun';
  }

  // 3. Calculator
  if (
    s.includes('calc') || s.includes('mortgage') || s.includes('loan') || s.includes('growth') ||
    s.includes('compound') || s.includes('retirement') || s.includes('salary') || s.includes('tax') ||
    s.includes('margin') || s.includes('markup') || s.includes('bmi') || s.includes('bmr') ||
    s.includes('tdee') || s.includes('ratio') || s.includes('percentage') || s.includes('distance') ||
    s.includes('bearing') || s.includes('fraction') || s.includes('discount') || s.includes('tip') ||
    s.includes('bill-split') || s.includes('age-calculator')
  ) {
    return 'calculator';
  }

  // 4. Converter
  if (
    s.includes('convert') || s.includes('to-') || s.includes('-to-') || s.includes('base64') ||
    s.includes('hash') || s.includes('timestamp') || s.includes('epoch') || s.includes('morse') ||
    s.includes('braille') || s.includes('binary') || s.includes('roman') || s.includes('storage') ||
    s.includes('bandwidth') || s.includes('yaml') || s.includes('json') || s.includes('csv') ||
    s.includes('xml') || s.includes('sql') || s.includes('url-percent') || s.includes('jwt') ||
    s.includes('uuid') || s.includes('unit-converter') || s.includes('miles') || s.includes('meters') ||
    s.includes('liters') || s.includes('gallons') || s.includes('lbs') || s.includes('kg') ||
    s.includes('inches') || s.includes('feet') || s.includes('ounces') || s.includes('grams') ||
    s.includes('hours') || s.includes('seconds')
  ) {
    return 'converter';
  }

  // 4b. Developer & Security tools → converter (dev utilities)
  if (
    s.includes('encoder') || s.includes('decoder') || s.includes('cipher') ||
    s.includes('encrypt') || s.includes('decrypt') || s.includes('regex') ||
    s.includes('diff') || s.includes('lint') || s.includes('minif') || s.includes('prettif') ||
    s.includes('format') || s.includes('beautif') || s.includes('token') || s.includes('key-gen') ||
    s.includes('checksum') || s.includes('crc') || s.includes('ssh') || s.includes('ssl') ||
    s.includes('certificate') || s.includes('ping') || s.includes('whois') || s.includes('dns') ||
    s.includes('ip-') || s.includes('-ip') || s.includes('subnet') || s.includes('cidr') ||
    c.includes('developer') || c.includes('security') || c.includes('cryptography') ||
    c.includes('developer-security') || c.includes('security-cryptography') ||
    c.includes('devops') || c.includes('web-design')
  ) {
    return 'converter';
  }

  // 5. Fun / Creative
  if (
    s.includes('2048') || s.includes('game') || s.includes('vaporwave') || s.includes('glitch') ||
    s.includes('lorem') || s.includes('unscrambler') || s.includes('typewriter') ||
    s.includes('metronome') || s.includes('dice') || s.includes('spinner') ||
    s.includes('random') || s.includes('shuffle') || s.includes('emoji') ||
    s.includes('ascii') || s.includes('aesthetic') || s.includes('meme') ||
    c.includes('game') || c.includes('gaming') || c.includes('tabletop') || c.includes('rpg') ||
    c.includes('p2p-interactive') || c.includes('camera-qr-ar')
  ) {
    return 'fun';
  }

  // 6. Professional (default for business documents, legal, resume, signature, timer, qr, etc.)
  return 'professional';
}
