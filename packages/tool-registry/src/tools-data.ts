import type { ToolItem } from '@banao/shared-types';

export const ALL_TOOLS: ToolItem[] = [
  {
    "id": "pdf-merger",
    "slug": "pdf-merger",
    "status": "ready",
    "title": "PDF Merger",
    "name": "PDF Merger",
    "description": "Combine multiple PDF files into a single document in custom page order.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "merger",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"PDF Merger\", \"active\": true, \"timestamp\": 1795150853477}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF Merger\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF Merger\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-splitter",
    "slug": "pdf-splitter",
    "status": "ready",
    "title": "PDF Splitter",
    "name": "PDF Splitter",
    "description": "Extract specific page ranges or split every page into separate PDF files.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "splitter",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"PDF Splitter\", \"active\": true, \"timestamp\": 1795150853477}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF Splitter\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF Splitter\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-compressor",
    "slug": "pdf-compressor",
    "status": "ready",
    "title": "PDF Compressor",
    "name": "PDF Compressor",
    "description": "Shrink a PDF on your device. Lossless cleanup keeps your text; the Smallest option turns pages into compressed images, best for scans.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "compressor",
      "documents"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-rotate-pages",
    "slug": "pdf-rotate-pages",
    "status": "ready",
    "title": "PDF Rotate Pages",
    "name": "PDF Rotate Pages",
    "description": "Rotate individual or all PDF pages by 90°, 180°, or 270° and save cleanly.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "rotate",
      "pages",
      "documents"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "select",
    "defaultSampleInput": "{\"rotation\": \"90\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-delete-pages",
    "slug": "pdf-delete-pages",
    "status": "ready",
    "title": "PDF Delete Pages",
    "name": "PDF Delete Pages",
    "description": "Remove pages from a PDF by number or range, for example 2, 4-6.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "delete",
      "pages",
      "documents"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "text",
    "defaultSampleInput": "{\"pagesToDelete\": \"2\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-page-reorder-duplicate",
    "slug": "pdf-page-reorder-duplicate",
    "status": "ready",
    "title": "PDF Page Reorder & Duplicate",
    "name": "PDF Page Reorder & Duplicate",
    "description": "Rearrange, reverse or duplicate PDF pages by typing the new page order, for example 3, 1, 2, 2.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "page",
      "reorder",
      "duplicate",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"PDF Page Reorder & Duplicate\", \"active\": true, \"timestamp\": 1795150853477}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF Page Reorder & Duplicate\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF Page Reorder & Duplicate\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-e-signature-pad",
    "slug": "pdf-e-signature-pad",
    "status": "ready",
    "title": "Sign PDF (Typed Signature Stamp)",
    "name": "Sign PDF (Typed Signature Stamp)",
    "description": "Stamp your typed name with the date and time on the first, last or every page of a PDF. A visible mark, not a certified digital signature.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "signature",
      "pad",
      "draw",
      "type",
      "upload",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "{\"fullName\": \"Alex Morgan\", \"jobTitle\": \"Principal Systems Architect\", \"companyName\": \"Enterprise Cloud Solutions\", \"email\": \"alex.morgan@enterprise.io\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"fullName\": \"Alex Morgan\", \"jobTitle\": \"Principal Systems Architect\", \"companyName\": \"Enterprise Cloud Solutions\", \"email\": \"alex.morgan@enterprise.io\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"fullName\": \"Alex Morgan\", \"jobTitle\": \"Principal Systems Architect\", \"companyName\": \"Enterprise Cloud Solutions\", \"email\": \"alex.morgan@enterprise.io\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-add-text-watermark",
    "slug": "pdf-add-text-watermark",
    "status": "ready",
    "title": "PDF Add Text Watermark",
    "name": "PDF Add Text Watermark",
    "description": "Stamp configurable diagonal or tiled text watermarks (e.g., DRAFT) onto PDF pages.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "add",
      "text",
      "watermark",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"PDF Add Text Watermark\", \"active\": true, \"timestamp\": 1795150853477}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF Add Text Watermark\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF Add Text Watermark\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-add-image-logo-watermark",
    "slug": "pdf-add-image-logo-watermark",
    "status": "ready",
    "title": "PDF Logo Watermark",
    "name": "PDF Logo Watermark",
    "description": "Stamp your own logo or picture on every page of a PDF, with the size, position and opacity you choose.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "add",
      "image",
      "logo",
      "watermark",
      "documents"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-highlighter-underline-strikethrough",
    "slug": "pdf-highlighter-underline-strikethrough",
    "status": "ready",
    "title": "PDF Highlighter, Underline & Strikethrough",
    "name": "PDF Highlighter, Underline & Strikethrough",
    "description": "Add a highlight, underline or strikethrough band across a PDF page at a height you choose. It marks a position on the page; it does not select text.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "highlighter",
      "underline",
      "strikethrough",
      "documents"
    ],
    "isOnline": false,
    "engineType": "text-analysis",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "High-performance browser tools for modern workflows with zero server retention.",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-image-extractor",
    "slug": "pdf-image-extractor",
    "status": "ready",
    "title": "PDF Page to Image",
    "name": "PDF Page to Image",
    "description": "Render a PDF page as a PNG or JPG image at the resolution you choose.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "image",
      "extractor",
      "documents"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-true-text-redactor",
    "slug": "pdf-true-text-redactor",
    "status": "ready",
    "title": "PDF Redactor (Black-Out Bands)",
    "name": "PDF Redactor (Black-Out Bands)",
    "description": "Black out a header, footer, middle or custom band on every page. The PDF is rebuilt from page images, so what is underneath cannot be copied out.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "true",
      "text",
      "redactor",
      "documents"
    ],
    "isOnline": false,
    "engineType": "text-analysis",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "High-performance browser tools for modern workflows with zero server retention.",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-to-jpg-converter",
    "slug": "pdf-to-jpg-converter",
    "status": "ready",
    "title": "PDF to JPG Converter",
    "name": "PDF to JPG Converter",
    "description": "Render PDF pages as high-resolution JPG images at selectable DPI.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "jpg",
      "converter",
      "documents"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-to-png-converter",
    "slug": "pdf-to-png-converter",
    "status": "ready",
    "title": "PDF to PNG Converter",
    "name": "PDF to PNG Converter",
    "description": "Render PDF pages as lossless PNG images with crisp typography.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "png",
      "converter",
      "documents"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-to-plain-text-converter",
    "slug": "pdf-to-plain-text-converter",
    "status": "ready",
    "title": "PDF to Plain Text (.txt) Converter",
    "name": "PDF to Plain Text (.txt) Converter",
    "description": "Extract raw plain text from multi-page PDF documents locally.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "plain",
      "text",
      "txt",
      "converter",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"PDF to Plain Text (.txt) Converter\", \"active\": true, \"timestamp\": 1795150853478}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF to Plain Text (.txt) Converter\", \"active\": true, \"timestamp\": 1795150853478}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF to Plain Text (.txt) Converter\", \"active\": true, \"timestamp\": 1795150853478}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-to-markdown-converter",
    "slug": "pdf-to-markdown-converter",
    "status": "ready",
    "title": "PDF to Markdown Converter",
    "name": "PDF to Markdown Converter",
    "description": "Extract the text of a PDF as Markdown, one section per page.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "markdown",
      "converter",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pdf-to-powerpoint-converter",
    "slug": "pdf-to-powerpoint-converter",
    "status": "ready",
    "title": "PDF to PowerPoint Converter",
    "name": "PDF to PowerPoint Converter",
    "description": "Turn each PDF page into a slide in a real .pptx file, as an exact picture or as editable text.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "pdf",
      "powerpoint",
      "pptx",
      "converter",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"PDF to PowerPoint (.pptx) Converter\", \"active\": true, \"timestamp\": 1795150853478}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF to PowerPoint (.pptx) Converter\", \"active\": true, \"timestamp\": 1795150853478}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"PDF to PowerPoint (.pptx) Converter\", \"active\": true, \"timestamp\": 1795150853478}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "images-png-heic-to-pdf-converter",
    "slug": "images-png-heic-to-pdf-converter",
    "status": "ready",
    "title": "Images to PDF Converter",
    "name": "Images to PDF Converter",
    "description": "Turn one or more JPG, PNG or WebP images into a PDF, one image per page, on A4, US Letter or the image size.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "images",
      "png",
      "heic",
      "pdf",
      "converter",
      "documents"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "markdown-to-pdf-converter",
    "slug": "markdown-to-pdf-converter",
    "status": "ready",
    "title": "Markdown to PDF Converter",
    "name": "Markdown to PDF Converter",
    "description": "Render .md files with clean typography and code blocks into downloadable PDFs.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "markdown",
      "pdf",
      "converter",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "email-to-pdf-converter",
    "slug": "email-to-pdf-converter",
    "status": "ready",
    "title": "Email to PDF Converter",
    "name": "Email to PDF Converter",
    "description": "Type or paste an email's sender, recipient, subject and body and save it as a clean PDF.",
    "part": 1,
    "category": "PDF & Documents",
    "categoryId": "pdf",
    "tags": [
      "email",
      "eml",
      "pdf",
      "converter",
      "documents"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "download",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Email (.eml) to PDF Converter\", \"active\": true, \"timestamp\": 1795150853478}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Email (.eml) to PDF Converter\", \"active\": true, \"timestamp\": 1795150853478}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Email (.eml) to PDF Converter\", \"active\": true, \"timestamp\": 1795150853478}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "image-compressor",
    "slug": "image-compressor",
    "status": "ready",
    "title": "Image Compressor",
    "name": "Image Compressor",
    "description": "Shrink JPG, PNG and WebP images and see the size before and after. If your image is already as small as it can get, you get it back unchanged.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "image",
      "compressor",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "image-resizer",
    "slug": "image-resizer",
    "status": "ready",
    "title": "Image Resizer",
    "name": "Image Resizer",
    "description": "Resize an image to exact pixel dimensions, with the aspect ratio locked if you like.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "image",
      "resizer",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "image-cropper",
    "slug": "image-cropper",
    "status": "ready",
    "title": "Image Cropper",
    "name": "Image Cropper",
    "description": "Crop an image to a preset ratio (1:1, 16:9, 4:3, 9:16) with optional zoom.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "image",
      "cropper",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "image-flipper-rotator",
    "slug": "image-flipper-rotator",
    "status": "ready",
    "title": "Image Flipper & Rotator",
    "name": "Image Flipper & Rotator",
    "description": "Flip images horizontally/vertically or rotate to any angle on Canvas.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "image",
      "flipper",
      "rotator",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "jpg-png-converter",
    "slug": "jpg-png-converter",
    "status": "ready",
    "title": "JPG ↔ PNG Converter",
    "name": "JPG ↔ PNG Converter",
    "description": "Convert between lossy JPG and lossless transparent PNG images.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "jpg",
      "png",
      "converter",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "webp-to-jpg-png-svg-converter",
    "slug": "webp-to-jpg-png-svg-converter",
    "status": "ready",
    "title": "WebP to JPG & PNG Converter",
    "name": "WebP to JPG & PNG Converter",
    "description": "Convert WebP images to JPG or PNG on your device.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "webp",
      "jpg",
      "png",
      "svg",
      "converter",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "legal-template",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "heic-to-jpg-png-converter",
    "slug": "heic-to-jpg-png-converter",
    "status": "ready",
    "title": "HEIC to JPG / PNG Converter",
    "name": "HEIC to JPG / PNG Converter",
    "description": "Convert Apple iPhone HEIC/HEIF photos into universal JPG or PNG files locally.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "heic",
      "jpg",
      "png",
      "converter",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "avif-to-jpg-png-converter",
    "slug": "avif-to-jpg-png-converter",
    "status": "ready",
    "title": "AVIF to JPG / PNG Converter",
    "name": "AVIF to JPG / PNG Converter",
    "description": "Decode next-gen AVIF images into JPG or transparent PNGs.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "avif",
      "jpg",
      "png",
      "converter",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "png-svg-converter",
    "slug": "png-svg-converter",
    "status": "ready",
    "title": "SVG to PNG Converter",
    "name": "SVG to PNG Converter",
    "description": "Render an SVG graphic into a crisp, high-resolution PNG image.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "png",
      "svg",
      "converter",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "bulk-image-format-converter",
    "slug": "bulk-image-format-converter",
    "status": "ready",
    "title": "Bulk Image Format Converter",
    "name": "Bulk Image Format Converter",
    "description": "Convert many images to JPG, PNG or WebP at once and download them together in one ZIP.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "bulk",
      "image",
      "format",
      "converter",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "image-color-picker",
    "slug": "image-color-picker",
    "status": "ready",
    "title": "Image Color Picker (HEX / RGB / HSL)",
    "name": "Image Color Picker (HEX / RGB / HSL)",
    "description": "Extract the dominant colours of an image as HEX and RGB values.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "image",
      "color",
      "picker",
      "hex",
      "rgb",
      "hsl",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "color-palette-generator",
    "slug": "color-palette-generator",
    "status": "ready",
    "title": "Color Palette Generator (Analogous / Complementary)",
    "name": "Color Palette Generator (Analogous / Complementary)",
    "description": "Generate harmonious 5-color palettes using color-theory rules.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "color",
      "palette",
      "generator",
      "analogous",
      "complementary",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "gif-maker-from-images",
    "slug": "gif-maker-from-images",
    "status": "ready",
    "title": "GIF Maker",
    "name": "GIF Maker",
    "description": "Turn two or more pictures into an animated GIF that loops, with the time per picture you choose.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "gif",
      "maker",
      "images",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "exif-gps-metadata-remover",
    "slug": "exif-gps-metadata-remover",
    "status": "ready",
    "title": "EXIF & GPS Metadata Remover",
    "name": "EXIF & GPS Metadata Remover",
    "description": "Strip camera model, timestamps, and GPS coordinates from photos before sharing.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "exif",
      "gps",
      "metadata",
      "remover",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "gis-geo",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "37.7749, -122.4194 to 40.7128, -74.0060",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "37.7749, -122.4194 to 40.7128, -74.0060",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "37.7749, -122.4194 to 40.7128, -74.0060",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "image-watermark-eraser",
    "slug": "image-watermark-eraser",
    "status": "ready",
    "title": "Image Watermark Eraser",
    "name": "Image Watermark Eraser",
    "description": "Draw a box over a watermark or stamp and it is filled in from the pixels around it. Best on plain backgrounds.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "image",
      "watermark",
      "eraser",
      "smart",
      "fill",
      "blur",
      "design"
    ],
    "isOnline": false,
    "engineType": "3d-spatial",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Image Watermark Eraser (Smart Fill / Blur)\", \"active\": true, \"timestamp\": 1795150853478}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Image Watermark Eraser (Smart Fill / Blur)\", \"active\": true, \"timestamp\": 1795150853478}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Image Watermark Eraser (Smart Fill / Blur)\", \"active\": true, \"timestamp\": 1795150853478}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "youtube-thumbnail-downloader",
    "slug": "youtube-thumbnail-downloader",
    "status": "ready",
    "title": "YouTube Thumbnail Downloader",
    "name": "YouTube Thumbnail Downloader",
    "description": "Fetch and download max-resolution (maxresdefault) thumbnails from any YouTube URL.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "youtube",
      "thumbnail",
      "downloader",
      "audio",
      "video"
    ],
    "isOnline": true,
    "engineType": "audio-synth",
    "outputType": "audio",
    "inputType": "textarea",
    "defaultSampleInput": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "image-to-favicon-apple-touch-icon-tester",
    "slug": "image-to-favicon-apple-touch-icon-tester",
    "status": "ready",
    "title": "Image-to-Favicon & Apple-Touch-Icon Tester",
    "name": "Image-to-Favicon & Apple-Touch-Icon Tester",
    "description": "Preview how any icon looks in dark/light browser tabs and iOS home screens.",
    "part": 2,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "image",
      "favicon",
      "apple",
      "touch",
      "icon",
      "tester",
      "camera",
      "p2p",
      "interactive",
      "micro",
      "apps"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "css-linear-radial-conic-gradient-generator",
    "slug": "css-linear-radial-conic-gradient-generator",
    "status": "ready",
    "title": "CSS Linear / Radial / Conic Gradient Generator",
    "name": "CSS Linear / Radial / Conic Gradient Generator",
    "description": "Build multi-stop gradients visually and copy CSS or Tailwind classes.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "css",
      "linear",
      "radial",
      "conic",
      "gradient",
      "generator",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": ".card { display: flex; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": ".card { display: flex; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": ".card { display: flex; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "css-mesh-gradient-generator-png-exporter",
    "slug": "css-mesh-gradient-generator-png-exporter",
    "status": "ready",
    "title": "CSS Mesh Gradient Generator & PNG Exporter",
    "name": "CSS Mesh Gradient Generator & PNG Exporter",
    "description": "Position color mesh points on Canvas and export as CSS or 4K PNG.",
    "part": 1,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "css",
      "mesh",
      "gradient",
      "generator",
      "png",
      "exporter",
      "image",
      "design"
    ],
    "isOnline": false,
    "engineType": "3d-spatial",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": ".card { display: flex; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": ".card { display: flex; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": ".card { display: flex; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "svg-path-optimizer-minifier",
    "slug": "svg-path-optimizer-minifier",
    "status": "ready",
    "title": "SVG Path Optimizer & Minifier",
    "name": "SVG Path Optimizer & Minifier",
    "description": "Round decimals and trim whitespace in an SVG path (the d attribute) to make it smaller.",
    "part": 2,
    "category": "Image & Media",
    "categoryId": "image",
    "tags": [
      "svg",
      "path",
      "optimizer",
      "minifier",
      "web",
      "design",
      "css",
      "accessibility"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "word-character-counter",
    "slug": "word-character-counter",
    "status": "ready",
    "title": "Word & Character Counter",
    "name": "Word & Character Counter",
    "description": "Count words, characters (with/without spaces), sentences, paragraphs, and reading time.",
    "part": 1,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "word",
      "character",
      "counter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "text-analysis",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "The quick brown fox jumps over the lazy dog. Banao Buzz provides private client-side utilities.",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "The quick brown fox jumps over the lazy dog. Banao Buzz provides private client-side utilities.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "The quick brown fox jumps over the lazy dog. Banao Buzz provides private client-side utilities.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "word-unscrambler",
    "slug": "word-unscrambler",
    "status": "ready",
    "title": "Word Unscrambler",
    "name": "Word Unscrambler",
    "description": "Find every English word you can make from a set of letters, using a 172,000-word Scrabble-style word list.",
    "part": 1,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "word",
      "unscrambler",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "text-analysis",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "High-performance browser tools for modern workflows with zero server retention.",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "quick-text-formatter",
    "slug": "quick-text-formatter",
    "status": "ready",
    "title": "Quick Text & Line Formatter",
    "name": "Quick Text & Line Formatter",
    "description": "Clean up a list or block of text: trim spaces, remove duplicate and blank lines, sort A to Z and change the letter case.",
    "part": 1,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "quick",
      "text",
      "formatter",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"tool\": \"Quick Text Formatter\",\n  \"status\": \"ready\"\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Quick Text Formatter\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Quick Text Formatter\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "text-replacement-tool",
    "slug": "text-replacement-tool",
    "status": "ready",
    "title": "Text Replacement Tool",
    "name": "Text Replacement Tool",
    "description": "Perform fast bulk find-and-replace across large pasted text blocks.",
    "part": 1,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "text",
      "replacement",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "text-analysis",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "High-performance browser tools for modern workflows with zero server retention.",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "list-converter-duplicate-line-remover",
    "slug": "list-converter-duplicate-line-remover",
    "status": "ready",
    "title": "List Converter & Duplicate Line Remover",
    "name": "List Converter & Duplicate Line Remover",
    "description": "Deduplicate, trim, sort, and transform newline-separated lists.",
    "part": 1,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "list",
      "converter",
      "duplicate",
      "line",
      "remover",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"List Converter & Duplicate Line Remover\", \"active\": true, \"timestamp\": 1795150853480}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"List Converter & Duplicate Line Remover\", \"active\": true, \"timestamp\": 1795150853480}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"List Converter & Duplicate Line Remover\", \"active\": true, \"timestamp\": 1795150853480}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "text-diff-side-by-side-redline-comparer",
    "slug": "text-diff-side-by-side-redline-comparer",
    "status": "ready",
    "title": "Text Diff & Line Comparer",
    "name": "Text Diff & Line Comparer",
    "description": "Compare two versions of a text line by line, with additions and deletions marked.",
    "part": 2,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "text",
      "diff",
      "side",
      "redline",
      "comparer",
      "reading",
      "writing",
      "ebooks",
      "subtitles",
      "fonts"
    ],
    "isOnline": false,
    "engineType": "text-analysis",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "Original text line 1\nOriginal text line 2\nOriginal text line 3",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "Original text line 1\nOriginal text line 2\nOriginal text line 3",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "Original text line 1\nOriginal text line 2\nOriginal text line 3",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "find-replace-with-regex-batch-processor",
    "slug": "find-replace-with-regex-batch-processor",
    "status": "ready",
    "title": "Find & Replace with Regex Batch Processor",
    "name": "Find & Replace with Regex Batch Processor",
    "description": "Find and replace text with JavaScript regular expressions and capture groups ($1, $2).",
    "part": 2,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "find",
      "replace",
      "regex",
      "batch",
      "processor",
      "reading",
      "writing",
      "ebooks",
      "subtitles",
      "fonts"
    ],
    "isOnline": false,
    "engineType": "3d-spatial",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "line-sorter-shuffler-prefix-suffix-adder",
    "slug": "line-sorter-shuffler-prefix-suffix-adder",
    "status": "ready",
    "title": "Line Sorter, Shuffler, Prefix/Suffix Adder",
    "name": "Line Sorter, Shuffler, Prefix/Suffix Adder",
    "description": "Wrap every line in quotes, HTML <li> tags, or number them in one click.",
    "part": 2,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "line",
      "sorter",
      "shuffler",
      "prefix",
      "suffix",
      "adder",
      "reading",
      "writing",
      "ebooks",
      "subtitles",
      "fonts"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "slug-camelcase-snakecase-pascalcase-batch-converter",
    "slug": "slug-camelcase-snakecase-pascalcase-batch-converter",
    "status": "ready",
    "title": "Slug, CamelCase, Snake_Case, PascalCase Batch Converter",
    "name": "Slug, CamelCase, Snake_Case, PascalCase Batch Converter",
    "description": "Convert lists of variable names or URLs across all programming cases.",
    "part": 2,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "slug",
      "camelcase",
      "snake",
      "case",
      "pascalcase",
      "batch",
      "converter",
      "reading",
      "writing",
      "ebooks",
      "subtitles",
      "fonts"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Slug, CamelCase, Snake_Case, PascalCase Batch Converter\", \"active\": true, \"timestamp\": 1795150853486}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Slug, CamelCase, Snake_Case, PascalCase Batch Converter\", \"active\": true, \"timestamp\": 1795150853486}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Slug, CamelCase, Snake_Case, PascalCase Batch Converter\", \"active\": true, \"timestamp\": 1795150853486}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "readability-prose-grader",
    "slug": "readability-prose-grader",
    "status": "ready",
    "title": "Readability & Prose Grader (Flesch-Kincaid)",
    "name": "Readability & Prose Grader (Flesch-Kincaid)",
    "description": "Get the Flesch Reading Ease score, grade level and a difficulty rating for any text.",
    "part": 2,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "readability",
      "prose",
      "grader",
      "flesch",
      "kincaid",
      "passive",
      "voice",
      "reading",
      "writing",
      "ebooks",
      "subtitles",
      "fonts"
    ],
    "isOnline": false,
    "engineType": "text-analysis",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "Banao Buzz is an open-source, private client-side utility suite.",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "Banao Buzz is an open-source, private client-side utility suite.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "Banao Buzz is an open-source, private client-side utility suite.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "lorem-ipsum-generator",
    "slug": "lorem-ipsum-generator",
    "status": "ready",
    "title": "Lorem Ipsum Generator",
    "name": "Lorem Ipsum Generator",
    "description": "Generate placeholder Latin paragraphs, starting with the classic \"Lorem ipsum\".",
    "part": 1,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "lorem",
      "ipsum",
      "generator",
      "p2p",
      "interactive"
    ],
    "isOnline": false,
    "engineType": "text-analysis",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "High-performance browser tools for modern workflows with zero server retention.",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "High-performance browser tools for modern workflows with zero server retention.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "markdown-table-generator-formatter",
    "slug": "markdown-table-generator-formatter",
    "status": "ready",
    "title": "Markdown Table Generator & Formatter",
    "name": "Markdown Table Generator & Formatter",
    "description": "Paste Excel/CSV cells and auto-align them into clean GitHub-flavored Markdown tables.",
    "part": 2,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "markdown",
      "table",
      "generator",
      "formatter",
      "data",
      "analytics",
      "sql",
      "spreadsheets"
    ],
    "isOnline": false,
    "engineType": "data-query",
    "outputType": "table",
    "inputType": "textarea",
    "defaultSampleInput": "# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "alt-text-quality-checker-character-counter",
    "slug": "alt-text-quality-checker-character-counter",
    "status": "ready",
    "title": "Alt-Text Quality Checker & Character Counter",
    "name": "Alt-Text Quality Checker & Character Counter",
    "description": "Audit image descriptions for length and unhelpful prefixes (\"image of...\").",
    "part": 3,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "alt",
      "text",
      "quality",
      "checker",
      "character",
      "counter",
      "social",
      "media",
      "podcasting",
      "streaming",
      "creator",
      "ops"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "subtitle-transcript-extractor",
    "slug": "subtitle-transcript-extractor",
    "status": "ready",
    "title": "Subtitle Transcript Extractor",
    "name": "Subtitle Transcript Extractor",
    "description": "Strip timestamps from .srt files to get clean, readable paragraph transcripts.",
    "part": 2,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "subtitle",
      "transcript",
      "extractor",
      "reading",
      "writing",
      "ebooks",
      "subtitles",
      "fonts"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Subtitle Transcript Extractor\", \"active\": true, \"timestamp\": 1795150853486}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Subtitle Transcript Extractor\", \"active\": true, \"timestamp\": 1795150853486}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Subtitle Transcript Extractor\", \"active\": true, \"timestamp\": 1795150853486}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "subtitle-time-shifter-converter",
    "slug": "subtitle-time-shifter-converter",
    "status": "ready",
    "title": "Subtitle (.srt) Time-Shifter",
    "name": "Subtitle (.srt) Time-Shifter",
    "description": "Shift subtitle timestamps forward or backward by milliseconds to fix audio sync.",
    "part": 2,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "subtitle",
      "srt",
      "vtt",
      "ass",
      "time",
      "shifter",
      "converter",
      "reading",
      "writing",
      "ebooks",
      "subtitles",
      "fonts"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Subtitle (.srt / .vtt / .ass) Time-Shifter & Converter\", \"active\": true, \"timestamp\": 1795150853486}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Subtitle (.srt / .vtt / .ass) Time-Shifter & Converter\", \"active\": true, \"timestamp\": 1795150853486}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Subtitle (.srt / .vtt / .ass) Time-Shifter & Converter\", \"active\": true, \"timestamp\": 1795150853486}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "roman-numerals-numbers-to-words-converters",
    "slug": "roman-numerals-numbers-to-words-converters",
    "status": "ready",
    "title": "Roman Numerals & Numbers-to-Words Converters",
    "name": "Roman Numerals & Numbers-to-Words Converters",
    "description": "Convert integers to Roman numerals or spelled-out English words.",
    "part": 1,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "roman",
      "numerals",
      "numbers",
      "words",
      "converters",
      "p2p",
      "interactive"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Roman Numerals & Numbers-to-Words Converters\", \"active\": true, \"timestamp\": 1795150853482}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Roman Numerals & Numbers-to-Words Converters\", \"active\": true, \"timestamp\": 1795150853482}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Roman Numerals & Numbers-to-Words Converters\", \"active\": true, \"timestamp\": 1795150853482}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "citation-bibtex-formatter",
    "slug": "citation-bibtex-formatter",
    "status": "ready",
    "title": "Citation & BibTeX Formatter (APA / MLA / Chicago)",
    "name": "Citation & BibTeX Formatter (APA / MLA / Chicago)",
    "description": "Format structured book/article metadata into clean bibliography entries offline.",
    "part": 2,
    "category": "Text & Writing",
    "categoryId": "text",
    "tags": [
      "citation",
      "bibtex",
      "formatter",
      "apa",
      "mla",
      "chicago",
      "reading",
      "writing",
      "ebooks",
      "subtitles",
      "fonts"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"tool\": \"Citation & BibTeX Formatter (APA / MLA / Chicago)\",\n  \"status\": \"ready\"\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Citation & BibTeX Formatter (APA / MLA / Chicago)\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Citation & BibTeX Formatter (APA / MLA / Chicago)\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "json-formatter-validator-tree-viewer",
    "slug": "json-formatter-validator-tree-viewer",
    "status": "ready",
    "title": "JSON Formatter, Validator & Tree Viewer",
    "name": "JSON Formatter, Validator & Tree Viewer",
    "description": "Pretty-print, minify, repair, and inspect JSON with pinpoint syntax error lines.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "json",
      "formatter",
      "validator",
      "tree",
      "viewer",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"service\": \"banao-buzz\",\n  \"status\": \"active\",\n  \"tools\": 584\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"service\": \"banao-buzz\",\n  \"status\": \"active\",\n  \"tools\": 584\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"service\": \"banao-buzz\",\n  \"status\": \"active\",\n  \"tools\": 584\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "csv-to-json-converter",
    "slug": "csv-to-json-converter",
    "status": "ready",
    "title": "CSV to JSON Converter",
    "name": "CSV to JSON Converter",
    "description": "Parse CSV files with custom delimiters into structured JSON arrays.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "csv",
      "json",
      "converter",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "data-query",
    "outputType": "table",
    "inputType": "textarea",
    "defaultSampleInput": "[{\"name\":\"Alice\",\"role\":\"Admin\"},{\"name\":\"Bob\",\"role\":\"Engineer\"}]",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "[{\"name\":\"Alice\",\"role\":\"Admin\"},{\"name\":\"Bob\",\"role\":\"Engineer\"}]",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "[{\"name\":\"Alice\",\"role\":\"Admin\"},{\"name\":\"Bob\",\"role\":\"Engineer\"}]",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "sql-query-formatter",
    "slug": "sql-query-formatter",
    "status": "ready",
    "title": "SQL Query Formatter (Multi-Dialect)",
    "name": "SQL Query Formatter (Multi-Dialect)",
    "description": "Format and indent SQL queries for PostgreSQL, MySQL, SQLite, and BigQuery.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "sql",
      "query",
      "formatter",
      "multi",
      "dialect",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "data-query",
    "outputType": "table",
    "inputType": "textarea",
    "defaultSampleInput": "SELECT id, tool_name, category FROM pwa_tools WHERE is_ephemeral = true ORDER BY usage_count DESC;",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "SELECT id, tool_name, category FROM pwa_tools WHERE is_ephemeral = true ORDER BY usage_count DESC;",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "SELECT id, tool_name, category FROM pwa_tools WHERE is_ephemeral = true ORDER BY usage_count DESC;",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "html-css-js-minifier-beautifier",
    "slug": "html-css-js-minifier-beautifier",
    "status": "ready",
    "title": "HTML / CSS / JS Minifier & Beautifier",
    "name": "HTML / CSS / JS Minifier & Beautifier",
    "description": "Compress or format web source code and inspect exact bytes saved.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "html",
      "css",
      "minifier",
      "beautifier",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "<div class=\"container\"><h1>Banao Buzz</h1><p>Zero retention client utility</p></div>",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<div class=\"container\"><h1>Banao Buzz</h1><p>Zero retention client utility</p></div>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<div class=\"container\"><h1>Banao Buzz</h1><p>Zero retention client utility</p></div>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "javascript-regex-tester-match-highlighter",
    "slug": "javascript-regex-tester-match-highlighter",
    "status": "ready",
    "title": "JavaScript Regex Tester & Match Highlighter",
    "name": "JavaScript Regex Tester & Match Highlighter",
    "description": "Test regex patterns live with capture-group highlights and replace previews.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "javascript",
      "regex",
      "tester",
      "match",
      "highlighter",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "jwt-decoder",
    "slug": "jwt-decoder",
    "status": "ready",
    "title": "JWT (JSON Web Token) Decoder",
    "name": "JWT (JSON Web Token) Decoder",
    "description": "Decode JWT headers, payloads, and expiration timestamps locally without sending tokens.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "jwt",
      "json",
      "web",
      "token",
      "decoder",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "crypto",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsZXggTW9yZ2FuIiwiYWRtaW4iOnRydWUsImlhdCI6MTY3MjUzOTAwMCwiZXhwIjoyMDgwMDAwMDAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsZXggTW9yZ2FuIiwiYWRtaW4iOnRydWUsImlhdCI6MTY3MjUzOTAwMCwiZXhwIjoyMDgwMDAwMDAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsZXggTW9yZ2FuIiwiYWRtaW4iOnRydWUsImlhdCI6MTY3MjUzOTAwMCwiZXhwIjoyMDgwMDAwMDAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "base64-text-file-encoder-decoder",
    "slug": "base64-text-file-encoder-decoder",
    "status": "ready",
    "title": "Base64 Text & File Encoder / Decoder",
    "name": "Base64 Text & File Encoder / Decoder",
    "description": "Encode/decode Base64 strings (standard or URL-safe) and convert files to Data URIs.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "base64",
      "text",
      "file",
      "encoder",
      "decoder",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "legal-template",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "Banao Buzz 564: Fast, Private, Offline-First PWA Tools.",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "Banao Buzz 564: Fast, Private, Offline-First PWA Tools.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "Banao Buzz 564: Fast, Private, Offline-First PWA Tools.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "url-percent-encoder-decoder",
    "slug": "url-percent-encoder-decoder",
    "status": "ready",
    "title": "URL Percent Encoder / Decoder",
    "name": "URL Percent Encoder / Decoder",
    "description": "Encode and decode query parameters and full URLs safely.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "url",
      "percent",
      "encoder",
      "decoder",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "uuid-generator",
    "slug": "uuid-generator",
    "status": "ready",
    "title": "UUID Generator (v1 / v4 / v7 / nil)",
    "name": "UUID Generator (v1 / v4 / v7 / nil)",
    "description": "Generate single or bulk UUIDs across versions v1, v4, and time-ordered v7.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "uuid",
      "generator",
      "nil",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "crypto",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "v4",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "v4",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "v4",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "strong-password-generator",
    "slug": "strong-password-generator",
    "status": "ready",
    "title": "Strong Password Generator",
    "name": "Strong Password Generator",
    "description": "Generate high-entropy random passwords with custom character sets via crypto.getRandomValues.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "strong",
      "password",
      "generator",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "crypto",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "16",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "16",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "16",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "sha-1-sha-256-sha-384-sha-512-hash-generator",
    "slug": "sha-1-sha-256-sha-384-sha-512-hash-generator",
    "status": "ready",
    "title": "SHA-1 / SHA-256 / SHA-384 / SHA-512 Hash Generator",
    "name": "SHA-1 / SHA-256 / SHA-384 / SHA-512 Hash Generator",
    "description": "Compute cryptographic hashes for text or dropped files using Web Crypto.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "sha",
      "256",
      "384",
      "512",
      "hash",
      "generator",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "crypto",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "Banao Buzz cryptographic integrity check",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "Banao Buzz cryptographic integrity check",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "Banao Buzz cryptographic integrity check",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "binary-text-translator",
    "slug": "binary-text-translator",
    "status": "ready",
    "title": "Binary ↔ Text Translator",
    "name": "Binary ↔ Text Translator",
    "description": "Convert ASCII/UTF-8 text into 8-bit binary strings and back.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "binary",
      "text",
      "translator",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Binary ↔ Text Translator\", \"active\": true, \"timestamp\": 1795150853480}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Binary ↔ Text Translator\", \"active\": true, \"timestamp\": 1795150853480}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Binary ↔ Text Translator\", \"active\": true, \"timestamp\": 1795150853480}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "xml-html-entity-escaper",
    "slug": "xml-html-entity-escaper",
    "status": "ready",
    "title": "XML / HTML Entity Escaper",
    "name": "XML / HTML Entity Escaper",
    "description": "Escape or unescape special HTML/XML characters (<, &, etc.).",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "xml",
      "html",
      "entity",
      "escaper",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "<div class=\"container\"><h1>Banao Buzz</h1><p>Zero retention client utility</p></div>",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<div class=\"container\"><h1>Banao Buzz</h1><p>Zero retention client utility</p></div>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<div class=\"container\"><h1>Banao Buzz</h1><p>Zero retention client utility</p></div>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "json-schema-validator-generator",
    "slug": "json-schema-validator-generator",
    "status": "ready",
    "title": "JSON Schema Validator & Generator",
    "name": "JSON Schema Validator & Generator",
    "description": "Infer a JSON Schema from sample payloads and validate incoming JSON against it.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "json",
      "schema",
      "validator",
      "generator",
      "data",
      "analytics",
      "sql",
      "spreadsheets"
    ],
    "isOnline": false,
    "engineType": "data-query",
    "outputType": "table",
    "inputType": "textarea",
    "defaultSampleInput": "{\"$schema\": \"http://json-schema.org/draft-07/schema#\", \"type\": \"object\", \"properties\": {\"name\": {\"type\": \"string\"}}}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"$schema\": \"http://json-schema.org/draft-07/schema#\", \"type\": \"object\", \"properties\": {\"name\": {\"type\": \"string\"}}}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"$schema\": \"http://json-schema.org/draft-07/schema#\", \"type\": \"object\", \"properties\": {\"name\": {\"type\": \"string\"}}}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "yaml-json-toml-xml-four-way-converter",
    "slug": "yaml-json-toml-xml-four-way-converter",
    "status": "ready",
    "title": "YAML ↔ JSON ↔ TOML ↔ XML Four-Way Converter",
    "name": "YAML ↔ JSON ↔ TOML ↔ XML Four-Way Converter",
    "description": "Convert config files cleanly between all four formats.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "yaml",
      "json",
      "toml",
      "xml",
      "four",
      "way",
      "converter",
      "data",
      "analytics",
      "sql",
      "spreadsheets"
    ],
    "isOnline": false,
    "engineType": "data-query",
    "outputType": "table",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"service\": \"banao-buzz\",\n  \"status\": \"active\",\n  \"tools\": 584\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"service\": \"banao-buzz\",\n  \"status\": \"active\",\n  \"tools\": 584\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"service\": \"banao-buzz\",\n  \"status\": \"active\",\n  \"tools\": 584\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "json-to-sql-insert-statement-generator",
    "slug": "json-to-sql-insert-statement-generator",
    "status": "ready",
    "title": "JSON-to-SQL INSERT Statement Generator",
    "name": "JSON-to-SQL INSERT Statement Generator",
    "description": "Convert JSON arrays into ready-to-run PostgreSQL, MySQL, or SQLite seed scripts.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "json",
      "sql",
      "insert",
      "statement",
      "generator",
      "data",
      "analytics",
      "spreadsheets"
    ],
    "isOnline": false,
    "engineType": "data-query",
    "outputType": "table",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"service\": \"banao-buzz\",\n  \"status\": \"active\",\n  \"tools\": 584\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"service\": \"banao-buzz\",\n  \"status\": \"active\",\n  \"tools\": 584\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"service\": \"banao-buzz\",\n  \"status\": \"active\",\n  \"tools\": 584\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "tsv-pipe-delimited-fixed-width-converter",
    "slug": "tsv-pipe-delimited-fixed-width-converter",
    "status": "ready",
    "title": "TSV / Pipe-Delimited / Fixed-Width Converter",
    "name": "TSV / Pipe-Delimited / Fixed-Width Converter",
    "description": "Convert legacy fixed-width text files into clean CSV or JSON.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "tsv",
      "pipe",
      "delimited",
      "fixed",
      "width",
      "converter",
      "data",
      "analytics",
      "sql",
      "spreadsheets"
    ],
    "isOnline": false,
    "engineType": "data-query",
    "outputType": "table",
    "inputType": "textarea",
    "defaultSampleInput": "SELECT id, name, category, rating FROM dataset WHERE rating >= 4 ORDER BY rating DESC;",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "SELECT id, name, category, rating FROM dataset WHERE rating >= 4 ORDER BY rating DESC;",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "SELECT id, name, category, rating FROM dataset WHERE rating >= 4 ORDER BY rating DESC;",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "base-n-programmer-calculator",
    "slug": "base-n-programmer-calculator",
    "status": "ready",
    "title": "Base-N Converter (BIN / OCT / DEC / HEX)",
    "name": "Base-N Converter (BIN / OCT / DEC / HEX)",
    "description": "Convert a whole number between binary, octal, decimal and hexadecimal.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "base",
      "programmer",
      "calculator",
      "bin",
      "oct",
      "dec",
      "hex",
      "math",
      "science",
      "engineering",
      "education"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "unix-chmod-permission-calculator",
    "slug": "unix-chmod-permission-calculator",
    "status": "ready",
    "title": "UNIX chmod Permission Calculator",
    "name": "UNIX chmod Permission Calculator",
    "description": "Enter an octal permission such as 755 to see the symbolic form (rwxr-xr-x) for user, group and others.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "unix",
      "chmod",
      "permission",
      "calculator",
      "security",
      "cryptography",
      "networking"
    ],
    "isOnline": false,
    "engineType": "crypto",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "755",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "755",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "755",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "cron-expression-builder-next-run-simulator",
    "slug": "cron-expression-builder-next-run-simulator",
    "status": "ready",
    "title": "Cron Expression Explainer",
    "name": "Cron Expression Explainer",
    "description": "Translate a 5-part cron expression into plain English.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "cron",
      "expression",
      "builder",
      "next",
      "run",
      "simulator",
      "security",
      "cryptography",
      "networking"
    ],
    "isOnline": false,
    "engineType": "crypto",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "0 9 * * 1-5",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "0 9 * * 1-5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "0 9 * * 1-5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "ipv4-ipv6-cidr-subnet-calculator",
    "slug": "ipv4-ipv6-cidr-subnet-calculator",
    "status": "ready",
    "title": "IPv4 & IPv6 CIDR Subnet Calculator",
    "name": "IPv4 & IPv6 CIDR Subnet Calculator",
    "description": "Compute network address, broadcast, usable host range, and wildcard masks.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "ipv4",
      "ipv6",
      "cidr",
      "subnet",
      "calculator",
      "security",
      "cryptography",
      "networking"
    ],
    "isOnline": false,
    "engineType": "crypto",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "192.168.1.0/24",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "192.168.1.0/24",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "192.168.1.0/24",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "ipv4-to-binary-hex-integer-converter",
    "slug": "ipv4-to-binary-hex-integer-converter",
    "status": "ready",
    "title": "IPv4-to-Binary, Hex & Integer Converter",
    "name": "IPv4-to-Binary, Hex & Integer Converter",
    "description": "Convert IP addresses across dotted-decimal, binary, and 32-bit integer formats.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "ipv4",
      "binary",
      "hex",
      "integer",
      "converter",
      "security",
      "cryptography",
      "networking"
    ],
    "isOnline": false,
    "engineType": "crypto",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "batch-unix-epoch-iso-8601-rfc-2822-converter",
    "slug": "batch-unix-epoch-iso-8601-rfc-2822-converter",
    "status": "ready",
    "title": "Unix Epoch ↔ ISO-8601 Date Converter",
    "name": "Unix Epoch ↔ ISO-8601 Date Converter",
    "description": "Convert a Unix timestamp (seconds or milliseconds) to ISO-8601 and UTC.",
    "part": 3,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "batch",
      "unix",
      "epoch",
      "iso",
      "8601",
      "rfc",
      "2822",
      "converter",
      "language",
      "linguistics",
      "travel",
      "cultural",
      "utilities"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "1795150853",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "1795150853",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "1795150853",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "curl-to-code-converter",
    "slug": "curl-to-code-converter",
    "status": "ready",
    "title": "cURL-to-Code (Fetch / Python / Go) Converter",
    "name": "cURL-to-Code (Fetch / Python / Go) Converter",
    "description": "Translate pasted cURL commands into ready-to-run client code snippets.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "curl",
      "code",
      "fetch",
      "python",
      "converter",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"cURL-to-Code (Fetch / Python / Go) Converter\", \"active\": true, \"timestamp\": 1795150853480}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"cURL-to-Code (Fetch / Python / Go) Converter\", \"active\": true, \"timestamp\": 1795150853480}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"cURL-to-Code (Fetch / Python / Go) Converter\", \"active\": true, \"timestamp\": 1795150853480}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "docker-run-to-docker-composeyml-converter",
    "slug": "docker-run-to-docker-composeyml-converter",
    "status": "ready",
    "title": "Docker run to docker-compose.yml Converter",
    "name": "Docker run to docker-compose.yml Converter",
    "description": "Convert long docker run CLI commands into clean Compose YAML files.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "docker",
      "run",
      "compose",
      "yml",
      "converter",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "devops-builder",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "FROM node:22-alpine\nWORKDIR /app\nCOPY . .\nCMD [\"node\", \"server.js\"]",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "FROM node:22-alpine\nWORKDIR /app\nCOPY . .\nCMD [\"node\", \"server.js\"]",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "FROM node:22-alpine\nWORKDIR /app\nCOPY . .\nCMD [\"node\", \"server.js\"]",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "multi-stack-gitignore-generator",
    "slug": "multi-stack-gitignore-generator",
    "status": "ready",
    "title": "Multi-Stack .gitignore Generator",
    "name": "Multi-Stack .gitignore Generator",
    "description": "Generate a .gitignore for Node.js, Python, Rust or a combined set, with macOS and editor patterns.",
    "part": 3,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "multi",
      "stack",
      "gitignore",
      "generator",
      "devops",
      "cloud",
      "architecture",
      "kubernetes",
      "git",
      "workflows"
    ],
    "isOnline": false,
    "engineType": "devops-builder",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "node_modules\n.next\n.env.local\ndist",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "node_modules\n.next\n.env.local\ndist",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "node_modules\n.next\n.env.local\ndist",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "conventional-commits-message-builder",
    "slug": "conventional-commits-message-builder",
    "status": "ready",
    "title": "Conventional Commits Message Builder",
    "name": "Conventional Commits Message Builder",
    "description": "Guided feat(scope): / BREAKING CHANGE: builder with character-limit checks.",
    "part": 3,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "conventional",
      "commits",
      "message",
      "builder",
      "devops",
      "cloud",
      "architecture",
      "kubernetes",
      "git",
      "workflows"
    ],
    "isOnline": false,
    "engineType": "devops-builder",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "version: \"3.8\"\nservices:\n  app:\n    image: nginx:alpine",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "version: \"3.8\"\nservices:\n  app:\n    image: nginx:alpine",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "version: \"3.8\"\nservices:\n  app:\n    image: nginx:alpine",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "semver-range-precedence-tester",
    "slug": "semver-range-precedence-tester",
    "status": "ready",
    "title": "SemVer (^ / ~) Range & Precedence Tester",
    "name": "SemVer (^ / ~) Range & Precedence Tester",
    "description": "Test which package versions match complex npm/Cargo SemVer ranges.",
    "part": 3,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "semver",
      "range",
      "precedence",
      "tester",
      "devops",
      "cloud",
      "architecture",
      "kubernetes",
      "git",
      "workflows"
    ],
    "isOnline": false,
    "engineType": "devops-builder",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "^1.2.3",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "^1.2.3",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "^1.2.3",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "svg-to-react-vue-component-converter",
    "slug": "svg-to-react-vue-component-converter",
    "status": "ready",
    "title": "SVG-to-React (JSX) / Vue Component Converter",
    "name": "SVG-to-React (JSX) / Vue Component Converter",
    "description": "Convert raw <svg> markup into clean, typed camelCase components.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "svg",
      "react",
      "jsx",
      "vue",
      "component",
      "converter",
      "web",
      "design",
      "css",
      "accessibility"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#0F62FE\"/></svg>",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "px-rem-em-pt-converter",
    "slug": "px-rem-em-pt-converter",
    "status": "ready",
    "title": "PX ↔ REM ↔ EM ↔ PT Converter",
    "name": "PX ↔ REM ↔ EM ↔ PT Converter",
    "description": "Convert typography units with customizable root html font size.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "rem",
      "converter",
      "web",
      "design",
      "css",
      "svg",
      "accessibility"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "wcag-aa-aaa-color-contrast-checker",
    "slug": "wcag-aa-aaa-color-contrast-checker",
    "status": "ready",
    "title": "WCAG AA / AAA Color Contrast Checker",
    "name": "WCAG AA / AAA Color Contrast Checker",
    "description": "Check the contrast ratio of a text and background colour against WCAG AA and AAA.",
    "part": 2,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "wcag",
      "aaa",
      "color",
      "contrast",
      "checker",
      "web",
      "design",
      "css",
      "svg",
      "accessibility"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "{\"foreground\": \"#111827\", \"background\": \"#FFFFFF\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"foreground\": \"#111827\", \"background\": \"#FFFFFF\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"foreground\": \"#111827\", \"background\": \"#FFFFFF\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "color-code-converter",
    "slug": "color-code-converter",
    "status": "ready",
    "title": "Color Code Converter (HEX / RGB / HSL / CMYK)",
    "name": "Color Code Converter (HEX / RGB / HSL / CMYK)",
    "description": "Convert color values across HEX, RGB, RGBA, HSL, and CMYK formats.",
    "part": 1,
    "category": "Developer Tools",
    "categoryId": "developer",
    "tags": [
      "color",
      "code",
      "converter",
      "hex",
      "rgb",
      "hsl",
      "cmyk",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "mortgage-amortization-calculator",
    "slug": "mortgage-amortization-calculator",
    "status": "ready",
    "title": "Mortgage & Amortization Calculator",
    "name": "Mortgage & Amortization Calculator",
    "description": "Calculate monthly payments, total interest, and full year-by-year amortization schedules.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "mortgage",
      "amortization",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"principal\": 300000, \"rate\": 6.5, \"years\": 30}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"principal\": 300000, \"rate\": 6.5, \"years\": 30}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"principal\": 300000, \"rate\": 6.5, \"years\": 30}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "loan-payment-calculator",
    "slug": "loan-payment-calculator",
    "status": "ready",
    "title": "Loan Payment Calculator",
    "name": "Loan Payment Calculator",
    "description": "Compute fixed monthly installments and total borrowing cost for personal or auto loans.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "loan",
      "payment",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"principal\": 25000, \"rate\": 7.5, \"years\": 5}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"principal\": 25000, \"rate\": 7.5, \"years\": 5}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"principal\": 25000, \"rate\": 7.5, \"years\": 5}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "investment-compound-growth-calculator",
    "slug": "investment-compound-growth-calculator",
    "status": "ready",
    "title": "Investment & Compound Growth Calculator",
    "name": "Investment & Compound Growth Calculator",
    "description": "Project portfolio value over time with recurring contributions and compounding frequency.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "investment",
      "compound",
      "growth",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"value\": 75, \"from\": \"kg\", \"to\": \"lb\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"value\": 75, \"from\": \"kg\", \"to\": \"lb\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"value\": 75, \"from\": \"kg\", \"to\": \"lb\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "retirement-savings-projector",
    "slug": "retirement-savings-projector",
    "status": "ready",
    "title": "Retirement (4% Rule) Savings Projector",
    "name": "Retirement (4% Rule) Savings Projector",
    "description": "Estimate safe annual retirement withdrawals and savings runway by target age.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "retirement",
      "rule",
      "savings",
      "projector",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"annualExpenses\": 45000, \"currentSavings\": 120000}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"annualExpenses\": 45000, \"currentSavings\": 120000}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"annualExpenses\": 45000, \"currentSavings\": 120000}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "salary-converter",
    "slug": "salary-converter",
    "status": "ready",
    "title": "Salary Converter (Hourly / Weekly / Monthly / Annual)",
    "name": "Salary Converter (Hourly / Weekly / Monthly / Annual)",
    "description": "Convert pay rates across all pay periods based on weekly hours worked.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "salary",
      "converter",
      "hourly",
      "weekly",
      "monthly",
      "annual",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"hourly\": 45, \"hoursPerWeek\": 40}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"hourly\": 45, \"hoursPerWeek\": 40}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"hourly\": 45, \"hoursPerWeek\": 40}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "paycheck-tax-deduction-estimator",
    "slug": "paycheck-tax-deduction-estimator",
    "status": "ready",
    "title": "Paycheck & Tax Deduction Estimator",
    "name": "Paycheck & Tax Deduction Estimator",
    "description": "Estimate net take-home pay after income tax and payroll deductions.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "paycheck",
      "tax",
      "deduction",
      "estimator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"amount\": 1000, \"rate\": 18}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 1000, \"rate\": 18}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 1000, \"rate\": 18}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "sales-tax-reverse-tax-calculator",
    "slug": "sales-tax-reverse-tax-calculator",
    "status": "ready",
    "title": "Sales Tax & Reverse-Tax Calculator",
    "name": "Sales Tax & Reverse-Tax Calculator",
    "description": "Add sales/GST tax to a subtotal or extract pre-tax price from a gross total.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "sales",
      "tax",
      "reverse",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"amount\": 1000, \"rate\": 18}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"amount\": 1000, \"rate\": 18}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"amount\": 1000, \"rate\": 18}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "profit-margin-markup-calculator",
    "slug": "profit-margin-markup-calculator",
    "status": "ready",
    "title": "Profit Margin & Markup Calculator",
    "name": "Profit Margin & Markup Calculator",
    "description": "Compute gross profit, margin percentage, and markup percentage from cost and revenue.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "profit",
      "margin",
      "markup",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"cost\": 60, \"revenue\": 100}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"cost\": 60, \"revenue\": 100}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"cost\": 60, \"revenue\": 100}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "roi-calculator",
    "slug": "roi-calculator",
    "status": "ready",
    "title": "ROI (Total & Annualized) Calculator",
    "name": "ROI (Total & Annualized) Calculator",
    "description": "Measure total return on investment and annualized CAGR between dates.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "roi",
      "total",
      "annualized",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "commission-calculator",
    "slug": "commission-calculator",
    "status": "ready",
    "title": "Sales Commission Calculator",
    "name": "Sales Commission Calculator",
    "description": "Calculate a flat-rate sales commission, plus base salary and total earnings.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "commission",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "tip-bill-splitter-calculator",
    "slug": "tip-bill-splitter-calculator",
    "status": "ready",
    "title": "Tip & Bill Splitter Calculator",
    "name": "Tip & Bill Splitter Calculator",
    "description": "Calculate tip percentages and split the total bill evenly across any group size.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "tip",
      "bill",
      "splitter",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"amount\": 120, \"discount\": 15, \"tip\": 18, \"split\": 2}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 120, \"discount\": 15, \"tip\": 18, \"split\": 2}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 120, \"discount\": 15, \"tip\": 18, \"split\": 2}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "discount-sale-price-calculator",
    "slug": "discount-sale-price-calculator",
    "status": "ready",
    "title": "Discount & Sale Price Calculator",
    "name": "Discount & Sale Price Calculator",
    "description": "Find the discounted price, the amount saved and the final total with optional sales tax.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "discount",
      "sale",
      "price",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"amount\": 120, \"discount\": 15, \"tip\": 18, \"split\": 2}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 120, \"discount\": 15, \"tip\": 18, \"split\": 2}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 120, \"discount\": 15, \"tip\": 18, \"split\": 2}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "percentage-calculator",
    "slug": "percentage-calculator",
    "status": "ready",
    "title": "Percentage Calculator",
    "name": "Percentage Calculator",
    "description": "Solve X% of Y, percentage increase/decrease, and part-to-whole ratios.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "percentage",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"calcType\": \"of\", \"val1\": 20, \"val2\": 150}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"calcType\": \"of\", \"val1\": 20, \"val2\": 150}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"calcType\": \"of\", \"val1\": 20, \"val2\": 150}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "fraction-simplifier-arithmetic-calculator",
    "slug": "fraction-simplifier-arithmetic-calculator",
    "status": "ready",
    "title": "Fraction Simplifier & Arithmetic Calculator",
    "name": "Fraction Simplifier & Arithmetic Calculator",
    "description": "Simplify a fraction, or add, subtract, multiply and divide two fractions.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "fraction",
      "simplifier",
      "arithmetic",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "bmi-calculator",
    "slug": "bmi-calculator",
    "status": "ready",
    "title": "BMI Calculator",
    "name": "BMI Calculator",
    "description": "Compute Body Mass Index and standard weight category in metric or imperial units.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "bmi",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "legal-template",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"weightKg\": 70, \"heightCm\": 175, \"age\": 28, \"gender\": \"male\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"weightKg\": 70, \"heightCm\": 175, \"age\": 28, \"gender\": \"male\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"weightKg\": 70, \"heightCm\": 175, \"age\": 28, \"gender\": \"male\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "daily-calorie-bmr-tdee-calculator",
    "slug": "daily-calorie-bmr-tdee-calculator",
    "status": "ready",
    "title": "Daily Calorie, BMR & TDEE Calculator",
    "name": "Daily Calorie, BMR & TDEE Calculator",
    "description": "Estimate basal metabolic rate and daily maintenance/deficit calories by activity level.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "daily",
      "calorie",
      "bmr",
      "tdee",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"weightKg\": 70, \"heightCm\": 175, \"age\": 28, \"gender\": \"male\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"weightKg\": 70, \"heightCm\": 175, \"age\": 28, \"gender\": \"male\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"weightKg\": 70, \"heightCm\": 175, \"age\": 28, \"gender\": \"male\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pregnancy-due-date-milestone-calculator",
    "slug": "pregnancy-due-date-milestone-calculator",
    "status": "ready",
    "title": "Pregnancy Due Date & Milestone Calculator",
    "name": "Pregnancy Due Date & Milestone Calculator",
    "description": "Estimate your due date from the first day of your last period, adjusted for your cycle length.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "pregnancy",
      "due",
      "date",
      "milestone",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "audio-synth",
    "outputType": "audio",
    "inputType": "textarea",
    "defaultSampleInput": "{\"bpm\": 120, \"key\": \"C\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"bpm\": 120, \"key\": \"C\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"bpm\": 120, \"key\": \"C\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "gpa-calculator",
    "slug": "gpa-calculator",
    "status": "ready",
    "title": "GPA Calculator",
    "name": "GPA Calculator",
    "description": "Calculate semester and cumulative GPA from course credits and letter grades.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "gpa",
      "calculator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "textarea",
    "defaultSampleInput": "{\"courses\": \"Calculus, 4, A; Physics, 4, A-; English, 3, B+\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "date-to-age-calculator",
    "slug": "date-to-age-calculator",
    "status": "ready",
    "title": "Date to Age Calculator",
    "name": "Date to Age Calculator",
    "description": "Calculate exact age in years, months, and days from any birth date.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "date",
      "age",
      "calculator",
      "developer",
      "security"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Date to Age Calculator\", \"active\": true, \"timestamp\": 1795150853480}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Date to Age Calculator\", \"active\": true, \"timestamp\": 1795150853480}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Date to Age Calculator\", \"active\": true, \"timestamp\": 1795150853480}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "days-until-date-counter",
    "slug": "days-until-date-counter",
    "status": "ready",
    "title": "Days-Until Date Counter",
    "name": "Days-Until Date Counter",
    "description": "Count exact days, weeks, and hours remaining until any deadline or event.",
    "part": 1,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "days",
      "until",
      "date",
      "counter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "break-even-point-unit-economics-calculator",
    "slug": "break-even-point-unit-economics-calculator",
    "status": "ready",
    "title": "Break-Even Point & Unit Economics Calculator",
    "name": "Break-Even Point & Unit Economics Calculator",
    "description": "Calculate fixed vs. variable costs, contribution margin, and break-even units.",
    "part": 2,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "break",
      "even",
      "point",
      "unit",
      "economics",
      "calculator",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "freelance-hourly-rate-calculator",
    "slug": "freelance-hourly-rate-calculator",
    "status": "ready",
    "title": "Freelance Hourly Rate Calculator",
    "name": "Freelance Hourly Rate Calculator",
    "description": "Reverse-engineer target annual income, non-billable hours, taxes, and PTO into an hourly rate.",
    "part": 2,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "freelance",
      "hourly",
      "rate",
      "calculator",
      "business",
      "finance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"hourly\": 45, \"hoursPerWeek\": 40}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"hourly\": 45, \"hoursPerWeek\": 40}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"hourly\": 45, \"hoursPerWeek\": 40}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "emergency-fund-runway-calculator",
    "slug": "emergency-fund-runway-calculator",
    "status": "ready",
    "title": "Emergency Fund & Runway Calculator",
    "name": "Emergency Fund & Runway Calculator",
    "description": "Calculate months of personal or startup runway from cash reserves and monthly burn.",
    "part": 2,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "emergency",
      "fund",
      "runway",
      "calculator",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "splitwise-style-group-expense-splitter",
    "slug": "splitwise-style-group-expense-splitter",
    "status": "ready",
    "title": "Splitwise-Style Group Expense Splitter",
    "name": "Splitwise-Style Group Expense Splitter",
    "description": "Add shared trip/roommate expenses and compute minimum settlement transfers offline.",
    "part": 2,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "splitwise",
      "style",
      "group",
      "expense",
      "splitter",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "[{\"payer\": \"Alice\", \"amount\": 60, \"participants\": [\"Alice\", \"Bob\", \"Charlie\"]}]",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "[{\"payer\": \"Alice\", \"amount\": 60, \"participants\": [\"Alice\", \"Bob\", \"Charlie\"]}]",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "[{\"payer\": \"Alice\", \"amount\": 60, \"participants\": [\"Alice\", \"Bob\", \"Charlie\"]}]",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "subscription-recurring-cost-auditor",
    "slug": "subscription-recurring-cost-auditor",
    "status": "ready",
    "title": "Subscription & Recurring Cost Auditor",
    "name": "Subscription & Recurring Cost Auditor",
    "description": "Log monthly/annual tools to visualize true annual burn rate locally.",
    "part": 2,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "subscription",
      "recurring",
      "cost",
      "auditor",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Subscription & Recurring Cost Auditor\", \"active\": true, \"timestamp\": 1795150853486}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Subscription & Recurring Cost Auditor\", \"active\": true, \"timestamp\": 1795150853486}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Subscription & Recurring Cost Auditor\", \"active\": true, \"timestamp\": 1795150853486}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "gst-vat-inclusive-exclusive-bulk-calculator",
    "slug": "gst-vat-inclusive-exclusive-bulk-calculator",
    "status": "ready",
    "title": "GST / VAT Inclusive & Exclusive Calculator",
    "name": "GST / VAT Inclusive & Exclusive Calculator",
    "description": "Add GST/VAT to an amount or work it back out, with the CGST + SGST or IGST split.",
    "part": 2,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "gst",
      "vat",
      "inclusive",
      "exclusive",
      "bulk",
      "calculator",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"amount\": 1000, \"rate\": 18}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 1000, \"rate\": 18}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 1000, \"rate\": 18}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "1-rep-max-training-percentage-table",
    "slug": "1-rep-max-training-percentage-table",
    "status": "ready",
    "title": "1-Rep Max (1RM) & Training Percentage Table",
    "name": "1-Rep Max (1RM) & Training Percentage Table",
    "description": "Compute Epley/Brzycki 1RM and 60%–95% working-set weights.",
    "part": 3,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "rep",
      "max",
      "1rm",
      "training",
      "percentage",
      "table",
      "genetics",
      "bioinformatics",
      "health",
      "fitness",
      "lab"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\"calcType\": \"of\", \"val1\": 20, \"val2\": 150}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"calcType\": \"of\", \"val1\": 20, \"val2\": 150}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"calcType\": \"of\", \"val1\": 20, \"val2\": 150}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "heart-rate-zone-calculator",
    "slug": "heart-rate-zone-calculator",
    "status": "ready",
    "title": "Heart-Rate Zone (Karvonen) Calculator",
    "name": "Heart-Rate Zone (Karvonen) Calculator",
    "description": "Compute Zone 1–5 BPM ranges from resting and max heart rate.",
    "part": 3,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "heart",
      "rate",
      "zone",
      "karvonen",
      "calculator",
      "genetics",
      "bioinformatics",
      "health",
      "fitness",
      "lab"
    ],
    "isOnline": false,
    "engineType": "audio-synth",
    "outputType": "audio",
    "inputType": "textarea",
    "defaultSampleInput": "{\"bpm\": 120, \"key\": \"C\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"bpm\": 120, \"key\": \"C\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"bpm\": 120, \"key\": \"C\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "running-cycling-pace-split-vo2max-estimator",
    "slug": "running-cycling-pace-split-vo2max-estimator",
    "status": "ready",
    "title": "Running Pace, Split & Race Time Calculator",
    "name": "Running Pace, Split & Race Time Calculator",
    "description": "Convert pace between min/km and min/mile, with kilometre splits and finish times for 5K, 10K, half and full marathons.",
    "part": 3,
    "category": "Calculators & Finance",
    "categoryId": "calculator",
    "tags": [
      "running",
      "cycling",
      "pace",
      "split",
      "vo2max",
      "estimator",
      "genetics",
      "bioinformatics",
      "health",
      "fitness",
      "lab"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"tool\": \"Running/Cycling Pace, Split & VO2max Estimator\",\n  \"status\": \"ready\"\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Running/Cycling Pace, Split & VO2max Estimator\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Running/Cycling Pace, Split & VO2max Estimator\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "celsius-fahrenheit-converter",
    "slug": "celsius-fahrenheit-converter",
    "status": "ready",
    "title": "Celsius ↔ Fahrenheit Converter",
    "name": "Celsius ↔ Fahrenheit Converter",
    "description": "Convert temperatures between Celsius, Fahrenheit, and Kelvin instantly.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "celsius",
      "fahrenheit",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"value\": 25, \"from\": \"C\", \"to\": \"F\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 25, \"from\": \"C\", \"to\": \"F\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 25, \"from\": \"C\", \"to\": \"F\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "miles-kilometers-converter",
    "slug": "miles-kilometers-converter",
    "status": "ready",
    "title": "Miles ↔ Kilometers Converter",
    "name": "Miles ↔ Kilometers Converter",
    "description": "Convert road and running distances between miles and kilometers.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "miles",
      "kilometers",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"value\": 100, \"from\": \"m\", \"to\": \"ft\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 100, \"from\": \"m\", \"to\": \"ft\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 100, \"from\": \"m\", \"to\": \"ft\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "lbs-kg-converter",
    "slug": "lbs-kg-converter",
    "status": "ready",
    "title": "Lbs ↔ KG Converter",
    "name": "Lbs ↔ KG Converter",
    "description": "Convert body weight and shipping weights between pounds and kilograms.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "lbs",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"value\": 75, \"from\": \"kg\", \"to\": \"lb\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 75, \"from\": \"kg\", \"to\": \"lb\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 75, \"from\": \"kg\", \"to\": \"lb\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "inches-feet-converter",
    "slug": "inches-feet-converter",
    "status": "ready",
    "title": "Inches ↔ Feet Converter",
    "name": "Inches ↔ Feet Converter",
    "description": "Convert total inches into decimal feet and feet-plus-inches notation.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "inches",
      "feet",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"value\": 100, \"from\": \"m\", \"to\": \"ft\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 100, \"from\": \"m\", \"to\": \"ft\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 100, \"from\": \"m\", \"to\": \"ft\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "inch-cm-mm-converter",
    "slug": "inch-cm-mm-converter",
    "status": "ready",
    "title": "Inch ↔ CM / MM Converter",
    "name": "Inch ↔ CM / MM Converter",
    "description": "Convert inches to centimeters and millimeters for hardware and print specs.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "inch",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "hardware-probe",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Inch ↔ CM / MM Converter\", \"active\": true, \"timestamp\": 1795150853477}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Inch ↔ CM / MM Converter\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Inch ↔ CM / MM Converter\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "liters-gallons-converter",
    "slug": "liters-gallons-converter",
    "status": "ready",
    "title": "Liters ↔ Gallons Converter",
    "name": "Liters ↔ Gallons Converter",
    "description": "Convert liquid volumes between liters, US gallons, and UK imperial gallons.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "liters",
      "gallons",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Liters ↔ Gallons Converter\", \"active\": true, \"timestamp\": 1795150853477}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Liters ↔ Gallons Converter\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Liters ↔ Gallons Converter\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "ounces-grams-kg-lbs-converter",
    "slug": "ounces-grams-kg-lbs-converter",
    "status": "ready",
    "title": "Ounces ↔ Grams / Kg / Lbs Converter",
    "name": "Ounces ↔ Grams / Kg / Lbs Converter",
    "description": "Convert weights across ounces, grams, kilograms, milligrams, and pounds.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "ounces",
      "grams",
      "lbs",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"value\": 75, \"from\": \"kg\", \"to\": \"lb\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 75, \"from\": \"kg\", \"to\": \"lb\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 75, \"from\": \"kg\", \"to\": \"lb\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "hours-minutes-seconds-days-converter",
    "slug": "hours-minutes-seconds-days-converter",
    "status": "ready",
    "title": "Hours ↔ Minutes / Seconds / Days Converter",
    "name": "Hours ↔ Minutes / Seconds / Days Converter",
    "description": "Convert durations across seconds, minutes, hours, days, and weeks.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "hours",
      "minutes",
      "seconds",
      "days",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Hours ↔ Minutes / Seconds / Days Converter\", \"active\": true, \"timestamp\": 1795150853477}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Hours ↔ Minutes / Seconds / Days Converter\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Hours ↔ Minutes / Seconds / Days Converter\", \"active\": true, \"timestamp\": 1795150853477}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "time-zone-converter",
    "slug": "time-zone-converter",
    "status": "ready",
    "title": "Time Zone Converter",
    "name": "Time Zone Converter",
    "description": "Convert dates and meeting times across global IANA time zones with DST awareness.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "time",
      "zone",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Time Zone Converter\", \"active\": true, \"timestamp\": 1795150853476}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Time Zone Converter\", \"active\": true, \"timestamp\": 1795150853476}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Time Zone Converter\", \"active\": true, \"timestamp\": 1795150853476}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "live-170-currency-converter",
    "slug": "live-170-currency-converter",
    "status": "ready",
    "title": "Currency Converter (Reference Rates)",
    "name": "Currency Converter (Reference Rates)",
    "description": "Convert between 8 major world currencies using static reference rates. Not live market quotes.",
    "part": 1,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "reference",
      "currency",
      "converter",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Live 170+ Currency Converter\", \"active\": true, \"timestamp\": 1795150853476}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Live 170+ Currency Converter\", \"active\": true, \"timestamp\": 1795150853476}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "oven-temperature-gas-mark-converter",
    "slug": "oven-temperature-gas-mark-converter",
    "status": "ready",
    "title": "Oven Temperature & Gas-Mark Converter (°C ↔ °F ↔ Gas Mark)",
    "name": "Oven Temperature & Gas-Mark Converter (°C ↔ °F ↔ Gas Mark)",
    "description": "Essential international baking conversion table.",
    "part": 3,
    "category": "Converters & Units",
    "categoryId": "converter",
    "tags": [
      "oven",
      "temperature",
      "gas",
      "mark",
      "converter",
      "language",
      "linguistics",
      "travel",
      "cultural",
      "utilities"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"value\": 25, \"from\": \"C\", \"to\": \"F\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 25, \"from\": \"C\", \"to\": \"F\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"value\": 25, \"from\": \"C\", \"to\": \"F\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "gst-vat-invoice-generator",
    "slug": "gst-vat-invoice-generator",
    "status": "ready",
    "title": "GST / VAT Invoice Generator (PDF)",
    "name": "GST / VAT Invoice Generator (PDF)",
    "description": "Build itemized invoices with tax rates, logos, and instant A4 PDF export.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "gst",
      "vat",
      "invoice",
      "generator",
      "pdf",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"amount\": 1000, \"rate\": 18}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 1000, \"rate\": 18}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"amount\": 1000, \"rate\": 18}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pay-stub-generator",
    "slug": "pay-stub-generator",
    "status": "ready",
    "title": "Pay Stub Generator",
    "name": "Pay Stub Generator",
    "description": "Create formatted employee pay stubs with earnings and deduction breakdowns.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "pay",
      "stub",
      "generator",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"tool\": \"Pay Stub Generator\",\n  \"status\": \"ready\"\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Pay Stub Generator\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Pay Stub Generator\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "payment-receipt-generator-with-paid-stamp",
    "slug": "payment-receipt-generator-with-paid-stamp",
    "status": "ready",
    "title": "Payment Receipt Generator with PAID Stamp",
    "name": "Payment Receipt Generator with PAID Stamp",
    "description": "Generate clean customer payment receipts with customizable PAID stamps.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "payment",
      "receipt",
      "generator",
      "paid",
      "stamp",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"sellerName\": \"Acme Global Technologies Inc.\", \"buyerName\": \"Apex Strategic Solutions LLC\", \"currency\": \"USD\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"sellerName\": \"Acme Global Technologies Inc.\", \"buyerName\": \"Apex Strategic Solutions LLC\", \"currency\": \"USD\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"sellerName\": \"Acme Global Technologies Inc.\", \"buyerName\": \"Apex Strategic Solutions LLC\", \"currency\": \"USD\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "ats-friendly-resume-builder",
    "slug": "ats-friendly-resume-builder",
    "status": "ready",
    "title": "ATS-Friendly Resume Builder (A4 PDF)",
    "name": "ATS-Friendly Resume Builder (A4 PDF)",
    "description": "Build clean, single-column ATS-compliant resumes with live A4 PDF export.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "ats",
      "friendly",
      "resume",
      "builder",
      "pdf",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "Senior Full Stack Engineer with 8 years experience in TypeScript, React, Next.js, Node.js, and Cloud Architecture.",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "Senior Full Stack Engineer with 8 years experience in TypeScript, React, Next.js, Node.js, and Cloud Architecture.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "Senior Full Stack Engineer with 8 years experience in TypeScript, React, Next.js, Node.js, and Cloud Architecture.",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "html-email-signature-generator",
    "slug": "html-email-signature-generator",
    "status": "ready",
    "title": "HTML Email Signature Generator",
    "name": "HTML Email Signature Generator",
    "description": "Design responsive Gmail/Outlook email signatures and copy clean HTML.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "html",
      "email",
      "signature",
      "generator",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "{\"fullName\": \"Alex Morgan\", \"jobTitle\": \"Principal Systems Architect\", \"companyName\": \"Enterprise Cloud Solutions\", \"email\": \"alex.morgan@enterprise.io\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"fullName\": \"Alex Morgan\", \"jobTitle\": \"Principal Systems Architect\", \"companyName\": \"Enterprise Cloud Solutions\", \"email\": \"alex.morgan@enterprise.io\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "{\"fullName\": \"Alex Morgan\", \"jobTitle\": \"Principal Systems Architect\", \"companyName\": \"Enterprise Cloud Solutions\", \"email\": \"alex.morgan@enterprise.io\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "email-subject-line-inbox-previewer",
    "slug": "email-subject-line-inbox-previewer",
    "status": "ready",
    "title": "Email Subject Line Inbox Previewer",
    "name": "Email Subject Line Inbox Previewer",
    "description": "Preview how email subject lines and sender names truncate on mobile and desktop.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "email",
      "subject",
      "line",
      "inbox",
      "previewer",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "qr-code-generator",
    "slug": "qr-code-generator",
    "status": "ready",
    "title": "QR Code Generator",
    "name": "QR Code Generator",
    "description": "Generate custom PNG/SVG QR codes for URLs, text, or contact details.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "code",
      "generator",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "https://banao-buzz.com",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://banao-buzz.com",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://banao-buzz.com",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "barcode-generator",
    "slug": "barcode-generator",
    "status": "ready",
    "title": "Barcode Generator (Code 128 / EAN-13 / UPC)",
    "name": "Barcode Generator (Code 128 / EAN-13 / UPC)",
    "description": "Generate scannable retail and inventory barcodes in SVG/PNG.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "barcode",
      "generator",
      "code",
      "128",
      "ean",
      "upc",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "https://banao-buzz.com",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://banao-buzz.com",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://banao-buzz.com",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "open-graph-meta-tag-checker",
    "slug": "open-graph-meta-tag-checker",
    "status": "ready",
    "title": "Open Graph & Social Meta Tag Generator",
    "name": "Open Graph & Social Meta Tag Generator",
    "description": "Generate ready-to-paste Open Graph and Twitter Card meta tags from your own page details.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "open",
      "graph",
      "meta",
      "tag",
      "generator",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "tweet-x-post-previewer",
    "slug": "tweet-x-post-previewer",
    "status": "ready",
    "title": "Tweet / X Post Previewer",
    "name": "Tweet / X Post Previewer",
    "description": "Preview post formatting, line breaks, and character limits before publishing.",
    "part": 1,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "tweet",
      "post",
      "previewer",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"tool\": \"Tweet / X Post Previewer\",\n  \"status\": \"ready\"\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Tweet / X Post Previewer\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Tweet / X Post Previewer\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "purchase-order-proforma-invoice-generator",
    "slug": "purchase-order-proforma-invoice-generator",
    "status": "ready",
    "title": "Purchase Order Summary Generator",
    "name": "Purchase Order Summary Generator",
    "description": "Create a purchase order summary from a PO number, vendor and amount.",
    "part": 2,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "purchase",
      "order",
      "proforma",
      "invoice",
      "generator",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\"sellerName\": \"Acme Global Technologies Inc.\", \"buyerName\": \"Apex Strategic Solutions LLC\", \"currency\": \"USD\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"sellerName\": \"Acme Global Technologies Inc.\", \"buyerName\": \"Apex Strategic Solutions LLC\", \"currency\": \"USD\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"sellerName\": \"Acme Global Technologies Inc.\", \"buyerName\": \"Apex Strategic Solutions LLC\", \"currency\": \"USD\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "freelance-project-quote-proposal-pdf-builder",
    "slug": "freelance-project-quote-proposal-pdf-builder",
    "status": "ready",
    "title": "Freelance Project Quote Builder",
    "name": "Freelance Project Quote Builder",
    "description": "Build an itemised project quote with a line-item table and a total.",
    "part": 2,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "freelance",
      "project",
      "quote",
      "proposal",
      "pdf",
      "builder",
      "business",
      "finance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "business-card-vcard-qr-studio",
    "slug": "business-card-vcard-qr-studio",
    "status": "ready",
    "title": "vCard Contact Generator",
    "name": "vCard Contact Generator",
    "description": "Generate a vCard 3.0 contact that you can turn into a scannable QR code or save as a .vcf file.",
    "part": 2,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "business",
      "card",
      "vcard",
      "studio",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "https://banao-buzz.com",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://banao-buzz.com",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://banao-buzz.com",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "utm-campaign-url-builder-batch-tagger",
    "slug": "utm-campaign-url-builder-batch-tagger",
    "status": "ready",
    "title": "UTM Campaign URL Builder",
    "name": "UTM Campaign URL Builder",
    "description": "Add utm_source, utm_medium and utm_campaign to a URL for campaign tracking.",
    "part": 2,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "utm",
      "campaign",
      "url",
      "builder",
      "batch",
      "tagger",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "wi-fi-qr-code-poster-generator",
    "slug": "wi-fi-qr-code-poster-generator",
    "status": "ready",
    "title": "Wi-Fi QR Code Poster Generator",
    "name": "Wi-Fi QR Code Poster Generator",
    "description": "Create printable guest Wi-Fi cards (WIFI:T:WPA;S:...) that phones scan to join instantly.",
    "part": 2,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "code",
      "poster",
      "generator",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "https://banao-buzz.com",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://banao-buzz.com",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "https://banao-buzz.com",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "billable-time-tracker-timesheet-csv-pdf-exporter",
    "slug": "billable-time-tracker-timesheet-csv-pdf-exporter",
    "status": "ready",
    "title": "Billable Timesheet & Hours Calculator",
    "name": "Billable Timesheet & Hours Calculator",
    "description": "Work out gross pay from the hours you worked and your hourly rate.",
    "part": 2,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "billable",
      "time",
      "tracker",
      "timesheet",
      "csv",
      "pdf",
      "exporter",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "data-query",
    "outputType": "table",
    "inputType": "textarea",
    "defaultSampleInput": "name,category,rating\nJSON Formatter,Developer,5\nMortgage Calc,Finance,5\nImage Compressor,Design,5",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "name,category,rating\nJSON Formatter,Developer,5\nMortgage Calc,Finance,5\nImage Compressor,Design,5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "name,category,rating\nJSON Formatter,Developer,5\nMortgage Calc,Finance,5\nImage Compressor,Design,5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "static-privacy-policy-cookie-notice-generator",
    "slug": "static-privacy-policy-cookie-notice-generator",
    "status": "ready",
    "title": "Static Privacy Policy & Cookie Notice Generator",
    "name": "Static Privacy Policy & Cookie Notice Generator",
    "description": "Tailor GDPR/CCPA disclosures for static, zero-tracking, or analytics sites.",
    "part": 3,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "static",
      "privacy",
      "policy",
      "cookie",
      "notice",
      "generator",
      "legal",
      "compliance",
      "open",
      "source",
      "governance"
    ],
    "isOnline": false,
    "engineType": "legal-template",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Static Privacy Policy & Cookie Notice Generator\", \"active\": true, \"timestamp\": 1795150853492}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Static Privacy Policy & Cookie Notice Generator\", \"active\": true, \"timestamp\": 1795150853492}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Static Privacy Policy & Cookie Notice Generator\", \"active\": true, \"timestamp\": 1795150853492}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "terms-of-service-eula-template-builder",
    "slug": "terms-of-service-eula-template-builder",
    "status": "ready",
    "title": "Terms of Service & EULA Template Builder",
    "name": "Terms of Service & EULA Template Builder",
    "description": "Generate customizable SaaS/open-source terms locally.",
    "part": 3,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "terms",
      "service",
      "eula",
      "template",
      "builder",
      "legal",
      "compliance",
      "privacy",
      "open",
      "source",
      "governance"
    ],
    "isOnline": false,
    "engineType": "legal-template",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Terms of Service & EULA Template Builder\", \"active\": true, \"timestamp\": 1795150853492}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Terms of Service & EULA Template Builder\", \"active\": true, \"timestamp\": 1795150853492}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Terms of Service & EULA Template Builder\", \"active\": true, \"timestamp\": 1795150853492}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "mutual-one-way-nda-pdf-generator",
    "slug": "mutual-one-way-nda-pdf-generator",
    "status": "ready",
    "title": "Mutual & One-Way NDA PDF Generator",
    "name": "Mutual & One-Way NDA PDF Generator",
    "description": "Fill party names, term, and jurisdiction to export a clean printable NDA.",
    "part": 3,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "mutual",
      "one",
      "way",
      "nda",
      "pdf",
      "generator",
      "legal",
      "compliance",
      "privacy",
      "open",
      "source",
      "governance"
    ],
    "isOnline": false,
    "engineType": "legal-template",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"partyA\": \"Banao Systems Inc\", \"partyB\": \"Enterprise Client Corp\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"partyA\": \"Banao Systems Inc\", \"partyB\": \"Enterprise Client Corp\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"partyA\": \"Banao Systems Inc\", \"partyB\": \"Enterprise Client Corp\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "open-source-license-picker-license-generator",
    "slug": "open-source-license-picker-license-generator",
    "status": "ready",
    "title": "Open-Source LICENSE Generator",
    "name": "Open-Source LICENSE Generator",
    "description": "Generate a LICENSE file (MIT, Apache 2.0, ISC, BSD 3-Clause or AGPL-3.0) with your name and year.",
    "part": 3,
    "category": "Business & Marketing",
    "categoryId": "business",
    "tags": [
      "open",
      "source",
      "license",
      "picker",
      "generator",
      "legal",
      "compliance",
      "privacy",
      "governance"
    ],
    "isOnline": false,
    "engineType": "legal-template",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"author\": \"Banao Buzz Open Source Contributors\", \"year\": 2026, \"type\": \"MIT\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"author\": \"Banao Buzz Open Source Contributors\", \"year\": 2026, \"type\": \"MIT\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"author\": \"Banao Buzz Open Source Contributors\", \"year\": 2026, \"type\": \"MIT\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "pomodoro-focus-timer",
    "slug": "pomodoro-focus-timer",
    "status": "ready",
    "title": "Pomodoro Focus Timer",
    "name": "Pomodoro Focus Timer",
    "description": "Classic 25/5 minute work-and-break interval timer with audio notifications.",
    "part": 1,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "pomodoro",
      "focus",
      "timer",
      "business",
      "creators"
    ],
    "isOnline": false,
    "engineType": "audio-synth",
    "outputType": "audio",
    "inputType": "textarea",
    "defaultSampleInput": "5",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "countdown-timer-with-alarm-presets",
    "slug": "countdown-timer-with-alarm-presets",
    "status": "ready",
    "title": "Countdown Timer with Alarm Presets",
    "name": "Countdown Timer with Alarm Presets",
    "description": "Run browser countdown timers with preset durations and Web Audio alerts.",
    "part": 1,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "countdown",
      "timer",
      "alarm",
      "presets",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "audio-synth",
    "outputType": "audio",
    "inputType": "textarea",
    "defaultSampleInput": "5",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "random-number-generator",
    "slug": "random-number-generator",
    "status": "ready",
    "title": "Random Number Generator",
    "name": "Random Number Generator",
    "description": "Generate cryptographically fair random integers or decimals within any min/max range.",
    "part": 1,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "random",
      "number",
      "generator",
      "calculators",
      "units"
    ],
    "isOnline": false,
    "engineType": "crypto",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Random Number Generator\", \"active\": true, \"timestamp\": 1795150853476}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Random Number Generator\", \"active\": true, \"timestamp\": 1795150853476}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Random Number Generator\", \"active\": true, \"timestamp\": 1795150853476}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "spin-the-wheel-raffle-picker",
    "slug": "spin-the-wheel-raffle-picker",
    "status": "ready",
    "title": "Random Name & Raffle Picker",
    "name": "Random Name & Raffle Picker",
    "description": "Pick random winners from a list of names, with the odds of winning shown.",
    "part": 2,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "spin",
      "wheel",
      "raffle",
      "picker",
      "camera",
      "p2p",
      "interactive",
      "micro",
      "apps"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "dice-roller-tabletop-rpg-probability-visualizer",
    "slug": "dice-roller-tabletop-rpg-probability-visualizer",
    "status": "ready",
    "title": "Dice Roller (RPG Dice Notation)",
    "name": "Dice Roller (RPG Dice Notation)",
    "description": "Roll dice from an expression such as 3d6+2 or 1d20 and see the total and the expected average.",
    "part": 2,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "dice",
      "roller",
      "tabletop",
      "rpg",
      "probability",
      "visualizer",
      "camera",
      "p2p",
      "interactive",
      "micro",
      "apps"
    ],
    "isOnline": false,
    "engineType": "3d-spatial",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "2d20 + 5",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "2d20 + 5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "2d20 + 5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "meeting-agenda-action-item-minutes-builder",
    "slug": "meeting-agenda-action-item-minutes-builder",
    "status": "ready",
    "title": "Meeting Agenda & Action-Item Builder",
    "name": "Meeting Agenda & Action-Item Builder",
    "description": "Turn meeting notes into an agenda and an action-item list with owners.",
    "part": 2,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "meeting",
      "agenda",
      "action",
      "item",
      "minutes",
      "builder",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "legal-template",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"partyA\": \"Banao Systems Inc\", \"partyB\": \"Enterprise Client Corp\"}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"partyA\": \"Banao Systems Inc\", \"partyB\": \"Enterprise Client Corp\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"partyA\": \"Banao Systems Inc\", \"partyB\": \"Enterprise Client Corp\"}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "sleep-cycle-bedtime-wake-time-planner",
    "slug": "sleep-cycle-bedtime-wake-time-planner",
    "status": "ready",
    "title": "Sleep-Cycle Bedtime & Wake-Time Planner",
    "name": "Sleep-Cycle Bedtime & Wake-Time Planner",
    "description": "Calculate 90-minute REM/deep-sleep cycle windows with wind-down buffers.",
    "part": 3,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "sleep",
      "cycle",
      "bedtime",
      "wake",
      "time",
      "planner",
      "genetics",
      "bioinformatics",
      "health",
      "fitness",
      "lab"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"tool\": \"Sleep-Cycle Bedtime & Wake-Time Planner\",\n  \"status\": \"ready\"\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Sleep-Cycle Bedtime & Wake-Time Planner\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Sleep-Cycle Bedtime & Wake-Time Planner\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "daily-hydration-sweat-loss-estimator",
    "slug": "daily-hydration-sweat-loss-estimator",
    "status": "ready",
    "title": "Daily Hydration & Sweat-Loss Estimator",
    "name": "Daily Hydration & Sweat-Loss Estimator",
    "description": "Estimate fluid and electrolyte targets by body weight and workout duration.",
    "part": 3,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "daily",
      "hydration",
      "sweat",
      "loss",
      "estimator",
      "genetics",
      "bioinformatics",
      "health",
      "fitness",
      "lab"
    ],
    "isOnline": false,
    "engineType": "formatter",
    "outputType": "code",
    "inputType": "textarea",
    "defaultSampleInput": "{\n  \"tool\": \"Daily Hydration & Sweat-Loss Estimator\",\n  \"status\": \"ready\"\n}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Daily Hydration & Sweat-Loss Estimator\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\n  \"tool\": \"Daily Hydration & Sweat-Loss Estimator\",\n  \"status\": \"ready\"\n}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "recipe-scaler-bakers-percentage-calculator",
    "slug": "recipe-scaler-bakers-percentage-calculator",
    "status": "ready",
    "title": "Recipe Scaler & Baker's Percentage Calculator",
    "name": "Recipe Scaler & Baker's Percentage Calculator",
    "description": "Scale recipes from 0.25× to 10× or compute hydration/salt/yeast %.",
    "part": 3,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "recipe",
      "scaler",
      "baker",
      "percentage",
      "calculator",
      "home",
      "diy",
      "woodwork",
      "sewing",
      "everyday",
      "life"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"calcType\": \"of\", \"val1\": 20, \"val2\": 150}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"calcType\": \"of\", \"val1\": 20, \"val2\": 150}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"calcType\": \"of\", \"val1\": 20, \"val2\": 150}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "fuel-economy-road-trip-cost-splitter",
    "slug": "fuel-economy-road-trip-cost-splitter",
    "status": "ready",
    "title": "Fuel Economy (MPG ↔ L/100km) & Road-Trip Cost Splitter",
    "name": "Fuel Economy (MPG ↔ L/100km) & Road-Trip Cost Splitter",
    "description": "Calculate fuel cost per passenger from distance and mileage.",
    "part": 3,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "fuel",
      "economy",
      "mpg",
      "100km",
      "road",
      "trip",
      "cost",
      "splitter",
      "home",
      "diy",
      "woodwork",
      "sewing",
      "everyday",
      "life"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"Fuel Economy (MPG ↔ L/100km) & Road-Trip Cost Splitter\", \"active\": true, \"timestamp\": 1795150853496}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Fuel Economy (MPG ↔ L/100km) & Road-Trip Cost Splitter\", \"active\": true, \"timestamp\": 1795150853496}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"Fuel Economy (MPG ↔ L/100km) & Road-Trip Cost Splitter\", \"active\": true, \"timestamp\": 1795150853496}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "world-clock-overlapping-working-hours-finder",
    "slug": "world-clock-overlapping-working-hours-finder",
    "status": "ready",
    "title": "Working-Hours Overlap Finder",
    "name": "Working-Hours Overlap Finder",
    "description": "Find how many 9-to-5 working hours two time zones share.",
    "part": 2,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "world",
      "clock",
      "overlapping",
      "working",
      "hours",
      "finder",
      "business",
      "finance",
      "freelance",
      "productivity"
    ],
    "isOnline": false,
    "engineType": "converter",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "{\"tool\": \"World Clock & Overlapping Working-Hours Finder\", \"active\": true, \"timestamp\": 1795150853487}",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"World Clock & Overlapping Working-Hours Finder\", \"active\": true, \"timestamp\": 1795150853487}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "{\"tool\": \"World Clock & Overlapping Working-Hours Finder\", \"active\": true, \"timestamp\": 1795150853487}",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "chess-clock-multi-player-turn-timer",
    "slug": "chess-clock-multi-player-turn-timer",
    "status": "ready",
    "title": "Chess Clock (Two-Player Game Timer)",
    "name": "Chess Clock (Two-Player Game Timer)",
    "description": "A two-player game clock with Fischer increment: set the time control, then tap your side after each move.",
    "part": 2,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "chess",
      "clock",
      "multi",
      "player",
      "turn",
      "timer",
      "camera",
      "p2p",
      "interactive",
      "micro",
      "apps"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "5",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "5",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "tournament-bracket-generator",
    "slug": "tournament-bracket-generator",
    "status": "ready",
    "title": "Tournament Bracket Generator (Single/Double Elimination)",
    "name": "Tournament Bracket Generator (Single/Double Elimination)",
    "description": "Generate a seeded single-elimination bracket from a list of teams.",
    "part": 2,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "tournament",
      "bracket",
      "generator",
      "single",
      "double",
      "elimination",
      "camera",
      "p2p",
      "interactive",
      "micro",
      "apps"
    ],
    "isOnline": false,
    "engineType": "canvas-graphics",
    "outputType": "canvas",
    "inputType": "textarea",
    "defaultSampleInput": "#0F62FE",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "#0F62FE",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "smart-trip-packing-list-builder",
    "slug": "smart-trip-packing-list-builder",
    "status": "ready",
    "title": "Trip Packing-List Builder",
    "name": "Trip Packing-List Builder",
    "description": "Generate a packing checklist from the length of your trip and the climate.",
    "part": 3,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "smart",
      "trip",
      "packing",
      "list",
      "builder",
      "language",
      "linguistics",
      "travel",
      "cultural",
      "utilities"
    ],
    "isOnline": false,
    "engineType": "calculator",
    "outputType": "stats",
    "inputType": "number",
    "defaultSampleInput": "100",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "number",
        "defaultValue": "100",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  },
  {
    "id": "2048-offline-puzzle-game",
    "slug": "2048-offline-puzzle-game",
    "status": "ready",
    "title": "2048 Offline Puzzle Game",
    "name": "2048 Offline Puzzle Game",
    "description": "Play the classic sliding-tile number puzzle offline with saved high scores.",
    "part": 1,
    "category": "Productivity & Everyday",
    "categoryId": "everyday",
    "tags": [
      "2048",
      "offline",
      "puzzle",
      "game",
      "p2p",
      "interactive"
    ],
    "isOnline": false,
    "engineType": "interactive-sandbox",
    "outputType": "text",
    "inputType": "textarea",
    "defaultSampleInput": "start",
    "parameters": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "start",
        "placeholder": "Enter values, text, or parameters..."
      }
    ],
    "inputs": [
      {
        "id": "input",
        "label": "Primary Input / Data",
        "type": "textarea",
        "defaultValue": "start",
        "placeholder": "Enter values, text, or parameters..."
      }
    ]
  }
];
