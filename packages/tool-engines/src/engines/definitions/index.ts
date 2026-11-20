/**
 * Unified Core Tool Definitions Registry Map (Section 3.1 & Phase 2)
 * Explicit map from tool ID / slug to ToolDefinition.
 * Zero substring guessing. All registered tools are 100% real.
 */

import { registerTools, ToolDefinition } from '../../core/runner-framework';

// Pure Financial & Arithmetic Calculators
import {
  mortgageCalculatorTool,
  loanPaymentTool,
  roiCalculatorTool,
  discountCalculatorTool,
  tipCalculatorTool,
  fractionSimplifierTool,
  collegeGpaTool,
  commissionCalculatorTool,
  salesTaxTool,
  bmrTdeeTool
} from './calculators';

// Date, Time & Calendar
import {
  pregnancyDueDateTool,
  daysUntilDateTool,
  timeZoneConverterTool
} from './datetime';

// Standard Unit Converters
import {
  milesKmConverterTool,
  litersGallonsConverterTool,
  lbsKgConverterTool,
  inchCmMmConverterTool,
  inchesFeetConverterTool,
  feetCmMetersMilesConverterTool,
  footInchConverterTool,
  ouncesGramsKgLbsConverterTool,
  millilitersOuncesConverterTool,
  cmMetersConverterTool,
  metersInchesMilesConverterTool,
  hoursMinutesSecondsDaysConverterTool,
  celsiusFahrenheitConverterTool,
  ovenGasMarkConverterTool
} from './converters';

// Cryptography & Encoding
import {
  hashGeneratorTool,
  base64Tool,
  pbkdf2HashTool
} from './crypto-hash';

// Geographic & Science
import {
  greatCircleDistanceTool
} from './geo-science';

// Barcode & QR Code
import {
  qrCodeGeneratorTool,
  barcodeGeneratorTool
} from './barcode-qr';

// PDF Document Manipulation (pdf-lib)
import {
  pdfSplitterTool,
  pdfRotatePagesTool,
  pdfDeletePagesTool,
  pdfAddWatermarkTool
} from './pdf-tools';

// Canvas Image Processing
import {
  imageCompressorTool,
  imageResizerTool
} from './media-image';

// Hardware & Sensor Diagnostics
import {
  mousePollingRateTool,
  refreshRateTool,
  keyboardRolloverTool,
  browserStorageTool
} from './hardware-diagnostics';

// Word Unscrambler, RNG & Currency
import {
  wordUnscramblerTool,
  secureRngTool,
  currencyConverterTool
} from './games-words';

// Document & Text Case
import {
  pdfMergerTool,
  caseConverterTool
} from './documents-text';

// Security & Design
import {
  contrastCheckerTool,
  aspectRatioTool
} from './security-design';

// Phase 3 Wave 1: Financial & Arithmetic Calculators
import {
  percentageCalculatorTool,
  investmentCompoundCalculatorTool,
  retirementSavingsProjectorTool,
  salaryConverterTool,
  paycheckTaxEstimatorTool,
  profitMarginMarkupCalculatorTool,
  bmiCalculatorTool,
  wordCharacterCounterTool
} from './finance-calculators';

// Phase 3 Wave 1: Text, Code & Data Converters
import {
  csvToJsonConverterTool,
  jsonFormatterValidatorTool,
  regexTesterTool,
  urlEncoderDecoderTool,
  uuidGeneratorTool,
  strongPasswordGeneratorTool,
  jwtDecoderTool,
  sqlQueryFormatterTool,
  colorCodeConverterTool,
  romanNumeralsTool,
  dateToAgeCalculatorTool
} from './text-converters';

// Phase 3 Wave 1: Professional Documents & Timers
import {
  gstVatInvoiceGeneratorTool,
  paymentReceiptGeneratorTool,
  payStubGeneratorTool,
  htmlEmailSignatureGeneratorTool,
  countdownTimerTool,
  pomodoroFocusTimerTool
} from './professional-docs';

// Phase 3 Wave 1: Design, Text & Interactive Games
import {
  colorPaletteGeneratorTool,
  cssGradientGeneratorTool,
  loremIpsumGeneratorTool,
  game2048Tool
} from './design-games';

// Phase 3 Wave 2: PDF File Primitives
import {
  pdfCompressorTool,
  pdfPageReorderTool,
  pdfImageWatermarkTool,
  pdfSignTool,
  pdfHighlightTool,
  pdfRedactorTool,
  imagesToPdfConverterTool,
  markdownToPdfConverterTool,
  emailToPdfConverterTool,
  pdfToPlainTextTool,
  pdfToMarkdownTool,
  pdfImageExtractorTool,
  pdfToPowerPointTool,
  pdfToJpgConverterTool,
  pdfToPngConverterTool,
  searchableOcrPdfTool
} from './pdf-file-tools';

// Phase 3 Wave 2: Image Canvas Tools
import {
  imageCropperTool,
  imageFlipperRotatorTool,
  imageColorPickerTool,
  jpgPngConverterTool,
  webpToJpgPngSvgTool,
  pngSvgConverterTool,
  bulkImageConverterTool,
  gifMakerTool,
  imageWatermarkEraserTool,
  gpsPhotoStamperTool,
  linkedinFrameTool,
  avifToJpgPngConverterTool,
  heicToJpgPngConverterTool,
  tesseractOcrTool
} from './image-canvas-tools';

// Phase 3 Wave 1/2: Text Converters Extra
import {
  exoticTranslatorsTool,
  binaryTextTranslatorTool,
  quickTextFormatterTool,
  textReplacementTool,
  glitchTextGeneratorTool,
  youtubeThumbnailTool
} from './text-converters-extra';

// Phase 3 Wave 1/2: Professional Documents & Mockups Extra
import {
  resumeBuilderTool,
  emailSubjectPreviewTool,
  tweetPreviewerTool,
  tweetMockupGeneratorTool,
  openGraphCheckerTool,
  cssMeshGradientTool,
  vintageTypewriterTool,
  tabAudioRecorderTool,
  zipExtractorTool
} from './professional-extra';

export const CORE_TOOL_DEFINITIONS: ToolDefinition[] = [
  // Calculators
  mortgageCalculatorTool,
  loanPaymentTool,
  roiCalculatorTool,
  discountCalculatorTool,
  tipCalculatorTool,
  fractionSimplifierTool,
  collegeGpaTool,
  commissionCalculatorTool,
  salesTaxTool,
  bmrTdeeTool,
  percentageCalculatorTool,
  investmentCompoundCalculatorTool,
  retirementSavingsProjectorTool,
  salaryConverterTool,
  paycheckTaxEstimatorTool,
  profitMarginMarkupCalculatorTool,
  bmiCalculatorTool,
  wordCharacterCounterTool,

  // Date & Time
  pregnancyDueDateTool,
  daysUntilDateTool,
  timeZoneConverterTool,
  dateToAgeCalculatorTool,

  // Converters
  milesKmConverterTool,
  litersGallonsConverterTool,
  lbsKgConverterTool,
  inchCmMmConverterTool,
  inchesFeetConverterTool,
  feetCmMetersMilesConverterTool,
  footInchConverterTool,
  ouncesGramsKgLbsConverterTool,
  millilitersOuncesConverterTool,
  cmMetersConverterTool,
  metersInchesMilesConverterTool,
  hoursMinutesSecondsDaysConverterTool,
  celsiusFahrenheitConverterTool,
  ovenGasMarkConverterTool,
  colorCodeConverterTool,
  romanNumeralsTool,

  // Text, Data & Dev
  csvToJsonConverterTool,
  jsonFormatterValidatorTool,
  regexTesterTool,
  urlEncoderDecoderTool,
  uuidGeneratorTool,
  strongPasswordGeneratorTool,
  jwtDecoderTool,
  sqlQueryFormatterTool,

  // Professional Docs & Timers
  gstVatInvoiceGeneratorTool,
  paymentReceiptGeneratorTool,
  payStubGeneratorTool,
  htmlEmailSignatureGeneratorTool,
  countdownTimerTool,
  pomodoroFocusTimerTool,

  // Design & Games
  colorPaletteGeneratorTool,
  cssGradientGeneratorTool,
  loremIpsumGeneratorTool,
  game2048Tool,

  // Crypto & Encoding
  hashGeneratorTool,
  base64Tool,
  pbkdf2HashTool,

  // Geographic
  greatCircleDistanceTool,

  // Barcode & QR
  qrCodeGeneratorTool,
  barcodeGeneratorTool,

  // PDF
  pdfMergerTool,
  pdfSplitterTool,
  pdfRotatePagesTool,
  pdfDeletePagesTool,
  pdfAddWatermarkTool,

  // Image
  imageCompressorTool,
  imageResizerTool,

  // Hardware Diagnostics
  mousePollingRateTool,
  refreshRateTool,
  keyboardRolloverTool,
  browserStorageTool,

  // Words, RNG & Currency
  wordUnscramblerTool,
  secureRngTool,
  currencyConverterTool,

  // Documents & Design
  caseConverterTool,
  contrastCheckerTool,
  aspectRatioTool,

  // Phase 3 Wave 2: PDF File Primitives
  pdfCompressorTool,
  pdfPageReorderTool,
  pdfImageWatermarkTool,
  pdfSignTool,
  pdfHighlightTool,
  pdfRedactorTool,
  imagesToPdfConverterTool,
  markdownToPdfConverterTool,
  emailToPdfConverterTool,
  pdfToPlainTextTool,
  pdfToMarkdownTool,
  pdfImageExtractorTool,
  pdfToPowerPointTool,
  pdfToJpgConverterTool,
  pdfToPngConverterTool,
  searchableOcrPdfTool,

  // Phase 3 Wave 2: Image Canvas Tools
  imageCropperTool,
  imageFlipperRotatorTool,
  imageColorPickerTool,
  jpgPngConverterTool,
  webpToJpgPngSvgTool,
  pngSvgConverterTool,
  bulkImageConverterTool,
  gifMakerTool,
  imageWatermarkEraserTool,
  gpsPhotoStamperTool,
  linkedinFrameTool,
  avifToJpgPngConverterTool,
  heicToJpgPngConverterTool,
  tesseractOcrTool,

  // Phase 3 Wave 1/2: Text Converters Extra
  exoticTranslatorsTool,
  binaryTextTranslatorTool,
  quickTextFormatterTool,
  textReplacementTool,
  glitchTextGeneratorTool,
  youtubeThumbnailTool,

  // Phase 3 Wave 1/2: Professional Documents & Mockups Extra
  resumeBuilderTool,
  emailSubjectPreviewTool,
  tweetPreviewerTool,
  tweetMockupGeneratorTool,
  openGraphCheckerTool,
  cssMeshGradientTool,
  vintageTypewriterTool,
  tabAudioRecorderTool,
  zipExtractorTool
];

// Automatically register all core tools on import
registerTools(CORE_TOOL_DEFINITIONS);

// Register bidirectional aliases to ensure exact match regardless of historical slug
import { registerTool } from '../../core/runner-framework';
registerTool(contrastCheckerTool, ['wcag-aa-aaa-color-contrast-checker', 'contrast-ratio-wcag-accessibility-checker']);
registerTool(aspectRatioTool, ['aspect-ratio-letterbox-pillarbox-calculator', 'aspect-ratio-calculator-social-video-presets']);
registerTool(caseConverterTool, ['slug-camelcase-snakecase-pascalcase-batch-converter', 'case-converter-camel-snake-kebab']);
registerTool(roiCalculatorTool, ['roi-total-annualized-calculator']);
registerTool(collegeGpaTool, ['college-gpa-calculator-weighted-unweighted']);
registerTool(fractionSimplifierTool, ['fraction-simplifier-mixed-numbers']);
registerTool(daysUntilDateTool, ['date-distance-day-counter']);
registerTool(timeZoneConverterTool, ['time-zone-converter-world-clock']);
registerTool(secureRngTool, ['secure-random-number-generator-crypto']);
registerTool(qrCodeGeneratorTool, ['qr-code-barcode-studio']);
registerTool(base64Tool, ['base64-encoder-decoder']);
registerTool(hashGeneratorTool, ['hash-generator']);
registerTool(inchCmMmConverterTool, ['inches-cm-converter']);
registerTool(feetCmMetersMilesConverterTool, ['feet-cm-miles']);
registerTool(percentageCalculatorTool, ['percentage-calculator', 'percentage-increase-decrease-calculator']);
registerTool(investmentCompoundCalculatorTool, ['investment-compound-growth-calculator', 'compound-interest-calculator']);
registerTool(retirementSavingsProjectorTool, ['retirement-savings-projector', 'retirement-calculator', '4-rule-retirement-calculator']);
registerTool(salaryConverterTool, ['salary-converter', 'hourly-to-annual-salary-calculator']);
registerTool(paycheckTaxEstimatorTool, ['paycheck-tax-deduction-estimator', 'take-home-pay-calculator']);
registerTool(profitMarginMarkupCalculatorTool, ['profit-margin-markup-calculator', 'margin-markup-calculator']);
registerTool(bmiCalculatorTool, ['bmi-calculator', 'body-mass-index-calculator']);
registerTool(wordCharacterCounterTool, ['word-character-counter', 'word-counter']);
registerTool(csvToJsonConverterTool, ['csv-to-json-converter', 'csv-json-converter']);
registerTool(jsonFormatterValidatorTool, ['json-formatter-validator-tree-viewer', 'json-validator', 'json-formatter']);
registerTool(regexTesterTool, ['javascript-regex-tester-match-highlighter', 'regex-tester']);
registerTool(urlEncoderDecoderTool, ['url-percent-encoder-decoder', 'url-encoder-decoder']);
registerTool(uuidGeneratorTool, ['uuid-generator', 'uuid-v4-generator']);
registerTool(strongPasswordGeneratorTool, ['strong-password-generator', 'password-generator']);
registerTool(jwtDecoderTool, ['jwt-decoder', 'jwt-debugger']);
registerTool(sqlQueryFormatterTool, ['sql-query-formatter', 'sql-formatter']);
registerTool(colorCodeConverterTool, ['color-code-converter', 'hex-rgb-hsl-converter']);
registerTool(romanNumeralsTool, ['roman-numerals-numbers-to-words-converters', 'roman-numerals-converter']);
registerTool(dateToAgeCalculatorTool, ['date-to-age-calculator', 'age-calculator']);
registerTool(gstVatInvoiceGeneratorTool, ['gst-vat-invoice-generator', 'invoice-generator']);
registerTool(paymentReceiptGeneratorTool, ['payment-receipt-generator-with-paid-stamp', 'receipt-generator']);
registerTool(payStubGeneratorTool, ['pay-stub-generator', 'pay-stub-creator']);
registerTool(htmlEmailSignatureGeneratorTool, ['html-email-signature-generator', 'email-signature-generator']);
registerTool(countdownTimerTool, ['countdown-timer-with-alarm-presets', 'countdown-timer']);
registerTool(pomodoroFocusTimerTool, ['pomodoro-focus-timer', 'pomodoro-timer']);
registerTool(colorPaletteGeneratorTool, ['color-palette-generator', 'palette-generator']);
registerTool(cssGradientGeneratorTool, ['css-linear-radial-conic-gradient-generator', 'css-gradient-generator']);
registerTool(loremIpsumGeneratorTool, ['lorem-ipsum-generator', 'lorem-ipsum']);
registerTool(game2048Tool, ['2048-offline-puzzle-game', '2048-game']);

// Phase 3 Wave 2 Aliases: PDF File Primitives
registerTool(pdfCompressorTool, ['pdf-compressor', 'compress-pdf']);
registerTool(pdfPageReorderTool, ['pdf-page-reorder-duplicate', 'reorder-pdf-pages']);
registerTool(pdfImageWatermarkTool, ['pdf-add-image-logo-watermark', 'pdf-image-watermark']);
registerTool(pdfSignTool, ['pdf-e-signature-pad', 'sign-pdf']);
registerTool(pdfHighlightTool, ['pdf-highlighter-underline-strikethrough', 'highlight-pdf']);
registerTool(pdfRedactorTool, ['pdf-true-text-redactor', 'redact-pdf']);
registerTool(imagesToPdfConverterTool, ['images-png-heic-to-pdf-converter', 'images-to-pdf']);
registerTool(markdownToPdfConverterTool, ['markdown-to-pdf-converter', 'markdown-to-pdf']);
registerTool(emailToPdfConverterTool, ['email-to-pdf-converter', 'eml-to-pdf']);
registerTool(pdfToPlainTextTool, ['pdf-to-plain-text-converter', 'pdf-to-text']);
registerTool(pdfToMarkdownTool, ['pdf-to-markdown-converter']);
registerTool(pdfImageExtractorTool, ['pdf-image-extractor']);
registerTool(pdfToPowerPointTool, ['pdf-to-powerpoint-converter', 'pdf-to-pptx']);
registerTool(pdfToJpgConverterTool, ['pdf-to-jpg-converter', 'pdf-to-jpeg']);
registerTool(pdfToPngConverterTool, ['pdf-to-png-converter']);
registerTool(searchableOcrPdfTool, ['searchable-ocr-pdf-generator', 'pdf-ocr']);

// Phase 3 Wave 2 Aliases: Image Canvas Tools
registerTool(imageCropperTool, ['image-cropper', 'crop-image']);
registerTool(imageFlipperRotatorTool, ['image-flipper-rotator', 'rotate-image', 'flip-image']);
registerTool(imageColorPickerTool, ['image-color-picker', 'eyedropper-color-picker']);
registerTool(jpgPngConverterTool, ['jpg-png-converter', 'png-jpg-converter']);
registerTool(webpToJpgPngSvgTool, ['webp-to-jpg-png-svg-converter', 'webp-converter']);
registerTool(pngSvgConverterTool, ['png-svg-converter', 'png-to-svg']);
registerTool(bulkImageConverterTool, ['bulk-image-format-converter', 'batch-image-converter']);
registerTool(gifMakerTool, ['gif-maker-from-images', 'gif-maker']);
registerTool(imageWatermarkEraserTool, ['image-watermark-eraser', 'erase-watermark']);
registerTool(gpsPhotoStamperTool, ['gps-photo-stamper', 'geotag-photo']);
registerTool(linkedinFrameTool, ['linkedin-profile-frame-editor', 'linkedin-photo-frame']);
registerTool(avifToJpgPngConverterTool, ['avif-to-jpg-png-converter', 'avif-converter']);
registerTool(heicToJpgPngConverterTool, ['heic-to-jpg-png-converter', 'heic-converter']);
registerTool(tesseractOcrTool, ['tesseract-image-to-text-ocr', 'image-ocr', 'image-to-text']);

// Phase 3 Wave 1/2 Aliases: Text Converters Extra
registerTool(exoticTranslatorsTool, ['braille-morse-leetspeak-wingdings-translators', 'morse-code-translator']);
registerTool(binaryTextTranslatorTool, ['binary-text-translator', 'binary-to-text']);
registerTool(quickTextFormatterTool, ['quick-text-formatter', 'text-cleaner']);
registerTool(textReplacementTool, ['text-replacement-tool', 'find-and-replace']);
registerTool(glitchTextGeneratorTool, ['ascii-art-glitch-vaporwave-text-generator', 'vaporwave-text-generator']);
registerTool(youtubeThumbnailTool, ['youtube-thumbnail-downloader', 'youtube-cover-extractor']);

// Phase 3 Wave 1/2 Aliases: Professional & Mockups Extra
registerTool(resumeBuilderTool, ['ats-friendly-resume-builder', 'resume-builder']);
registerTool(emailSubjectPreviewTool, ['email-subject-line-inbox-previewer', 'email-subject-preview']);
registerTool(tweetPreviewerTool, ['tweet-x-post-previewer', 'tweet-previewer']);
registerTool(tweetMockupGeneratorTool, ['tweet-x-post-mockup-png-generator', 'tweet-mockup-generator']);
registerTool(openGraphCheckerTool, ['open-graph-meta-tag-checker', 'og-meta-checker']);
registerTool(cssMeshGradientTool, ['css-mesh-gradient-generator-png-exporter', 'mesh-gradient-generator']);
registerTool(vintageTypewriterTool, ['vintage-typewriter-simulator-with-sound', 'typewriter-simulator']);
registerTool(tabAudioRecorderTool, ['browser-tab-audio-recorder', 'tab-audio-recorder']);
registerTool(zipExtractorTool, ['zip-archive-extractor', 'zip-extractor']);

export {
  mortgageCalculatorTool,
  loanPaymentTool,
  roiCalculatorTool,
  discountCalculatorTool,
  tipCalculatorTool,
  fractionSimplifierTool,
  collegeGpaTool,
  commissionCalculatorTool,
  salesTaxTool,
  bmrTdeeTool,
  pregnancyDueDateTool,
  daysUntilDateTool,
  timeZoneConverterTool,
  milesKmConverterTool,
  litersGallonsConverterTool,
  lbsKgConverterTool,
  inchCmMmConverterTool,
  inchesFeetConverterTool,
  feetCmMetersMilesConverterTool,
  footInchConverterTool,
  ouncesGramsKgLbsConverterTool,
  millilitersOuncesConverterTool,
  cmMetersConverterTool,
  metersInchesMilesConverterTool,
  hoursMinutesSecondsDaysConverterTool,
  celsiusFahrenheitConverterTool,
  ovenGasMarkConverterTool,
  hashGeneratorTool,
  base64Tool,
  pbkdf2HashTool,
  greatCircleDistanceTool,
  qrCodeGeneratorTool,
  barcodeGeneratorTool,
  pdfMergerTool,
  pdfSplitterTool,
  pdfRotatePagesTool,
  pdfDeletePagesTool,
  pdfAddWatermarkTool,
  imageCompressorTool,
  imageResizerTool,
  mousePollingRateTool,
  refreshRateTool,
  keyboardRolloverTool,
  browserStorageTool,
  wordUnscramblerTool,
  secureRngTool,
  currencyConverterTool,
  caseConverterTool,
  contrastCheckerTool,
  aspectRatioTool,
  percentageCalculatorTool,
  investmentCompoundCalculatorTool,
  retirementSavingsProjectorTool,
  salaryConverterTool,
  paycheckTaxEstimatorTool,
  profitMarginMarkupCalculatorTool,
  bmiCalculatorTool,
  wordCharacterCounterTool,
  csvToJsonConverterTool,
  jsonFormatterValidatorTool,
  regexTesterTool,
  urlEncoderDecoderTool,
  uuidGeneratorTool,
  strongPasswordGeneratorTool,
  jwtDecoderTool,
  sqlQueryFormatterTool,
  colorCodeConverterTool,
  romanNumeralsTool,
  dateToAgeCalculatorTool,
  gstVatInvoiceGeneratorTool,
  paymentReceiptGeneratorTool,
  payStubGeneratorTool,
  htmlEmailSignatureGeneratorTool,
  countdownTimerTool,
  pomodoroFocusTimerTool,
  colorPaletteGeneratorTool,
  cssGradientGeneratorTool,
  loremIpsumGeneratorTool,
  game2048Tool,
  pdfCompressorTool,
  pdfPageReorderTool,
  pdfImageWatermarkTool,
  pdfSignTool,
  pdfHighlightTool,
  pdfRedactorTool,
  imagesToPdfConverterTool,
  markdownToPdfConverterTool,
  emailToPdfConverterTool,
  pdfToPlainTextTool,
  pdfToMarkdownTool,
  pdfImageExtractorTool,
  pdfToPowerPointTool,
  pdfToJpgConverterTool,
  pdfToPngConverterTool,
  searchableOcrPdfTool,
  imageCropperTool,
  imageFlipperRotatorTool,
  imageColorPickerTool,
  jpgPngConverterTool,
  webpToJpgPngSvgTool,
  pngSvgConverterTool,
  bulkImageConverterTool,
  gifMakerTool,
  imageWatermarkEraserTool,
  gpsPhotoStamperTool,
  linkedinFrameTool,
  avifToJpgPngConverterTool,
  heicToJpgPngConverterTool,
  tesseractOcrTool,
  exoticTranslatorsTool,
  binaryTextTranslatorTool,
  quickTextFormatterTool,
  textReplacementTool,
  glitchTextGeneratorTool,
  youtubeThumbnailTool,
  resumeBuilderTool,
  emailSubjectPreviewTool,
  tweetPreviewerTool,
  tweetMockupGeneratorTool,
  openGraphCheckerTool,
  cssMeshGradientTool,
  vintageTypewriterTool,
  tabAudioRecorderTool,
  zipExtractorTool
};
