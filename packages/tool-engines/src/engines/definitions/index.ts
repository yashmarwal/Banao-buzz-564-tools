/**
 * Unified Core Tool Definitions Registry Map (Phase 1, 2, 3)
 * Maps every tool ID and slug to its genuine client-side ToolDefinition.
 * Zero substring guessing. All registered tools are 100% computed from real input.
 */

import { registerTools, registerTool, ToolDefinition } from '../../core/runner-framework';

import {
  qrCodeGeneratorTool,
  barcodeGeneratorTool
} from './barcode-qr';

import {
  freelanceHourlyRateTool,
  breakEvenPointTool,
  saasMetricsSimulatorTool,
  gstVatBulkCalculatorTool,
  emergencyFundRunwayTool,
  groupExpenseSplitterTool,
  unitPriceComparatorTool,
  upiPaymentQrTool
} from './business-freelance';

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

import {
  youtubeChapterValidatorTool,
  essayToThreadSplitterTool,
  licenseKeyGeneratorTool,
  giveawayPickerTool
} from './creator-social';

import {
  hashGeneratorTool,
  base64Tool,
  pbkdf2HashTool
} from './crypto-hash';

import {
  csvDeduplicatorTool,
  csvColumnSplitterMergerTool,
  jsonToSqlInsertTool,
  dataProfilerTool,
  mockDatasetGeneratorTool,
  tsvPipeConverterTool,
  jsonSchemaValidatorTool,
  multiFormatDataConverterTool,
  envFileCheckerTool,
  markdownTableGeneratorTool,
  asciiUnicodeBoxTableTool,
  logFileFilterTool,
  geoJsonValidatorTool,
  gpxTrackAnalyzerTool,
  vcardContactSplitterTool
} from './data-analytics';

import {
  pregnancyDueDateTool,
  daysUntilDateTool,
  dateDistanceTool,
  timeZoneConverterTool
} from './datetime';

import {
  colorPaletteGeneratorTool,
  cssGradientGeneratorTool,
  loremIpsumGeneratorTool,
  game2048Tool
} from './design-games';

import {
  htmlCssJsMinifierTool,
  curlToCodeTool,
  erdDatabaseStudioTool,
  dockerRunToComposeTool,
  urlResponsiveBreakpointTool,
  xmlHtmlEntityEscaperTool,
  listConverterDuplicateRemoverTool,
  urlSlugGeneratorTool
} from './developer-tools';

import {
  conventionalCommitsTool,
  multiStackGitignoreTool,
  semverTesterTool,
  slaUptimeCalculatorTool,
  loadTestingCalculatorTool
} from './devops-git';

import {
  pdfMergerTool,
  caseConverterTool
} from './documents-text';

import {
  timer555CalculatorTool,
  pcbTraceWidthTool,
  voltageDividerTool,
  filterCutoffCalculatorTool,
  componentCodeDecoderTool,
  batteryPackBuilderTool,
  awgWireGaugeTool
} from './electronics';

import {
  fullPwaManifestTool,
  svgPathOptimizerTool,
  svgWaveBlobTool,
  cssGridVisualBuilderTool,
  cssFlexboxPlaygroundTool,
  cssClipPathTool,
  cssCubicBezierTool,
  robotsSitemapGeneratorTool,
  passphraseGeneratorTool,
  cspHeaderBuilderTool,
  corsHeaderDebuggerTool,
  httpStatusCodeExplorerTool,
  macAddressLookupTool,
  sriHashGeneratorTool,
  freelanceQuoteBuilderTool,
  purchaseOrderGeneratorTool,
  billableTimesheetTool,
  meetingAgendaMinutesTool,
  subscriptionCostAuditorTool,
  businessCardQrStudioTool,
  utmCampaignUrlBuilderTool,
  worldClockOverlappingHoursTool,
  dnaToProteinCodonTool,
  fastaAnalyzerTool,
  pcrPrimerMeltingTempTool,
  punnettSquareTool,
  macroProteinMealPlannerTool,
  dailyHydrationSweatLossTool,
  bodySurfaceAreaTool,
  raceTimePredictorTool,
  cashDrawerCounterTool,
  travelPackingListTool,
  jetLagPlannerTool,
  flightConnectionCountdownTool,
  plugTypeVoltageGuideTool,
  tippingEtiquetteReferenceTool
} from './expanded-suite-a';

import {
  oklchColorConverterTool,
  printBleedMarginCheckerTool,
  bookSpineWidthCalculatorTool,
  paperGsmReferenceTool,
  podcastRssValidatorTool,
  thumbnailSafeZoneTool,
  altTextCheckerTool,
  hashtagDeduplicatorTool,
  sponsorReadTimerTool,
  singleFileBioHtmlTool,
  gitBranchPrBuilderTool,
  githubActionsWorkflowTool,
  nginxReverseProxyTool,
  systemdServiceGeneratorTool
} from './expanded-suite-b';

import {
  contributingGuideTool,
  termsOfServiceTool,
  dmcaNoticeTool,
  accessibilityStatementTool,
  securityMdBuilderTool,
  textDiffComparerTool,
  findReplaceRegexTool,
  lineSorterShufflerTool,
  zeroWidthDetectorTool,
  stepperMotorStepsTool,
  modbusChecksumTool,
  aquariumVolumeTool,
  petAgeCalorieTrackerTool,
  solarPanelTiltTool
} from './expanded-suite-c';

import {
  EXPANDED_SUITE_D
} from './expanded-suite-d';

import {
  exifGpsMetadataRemoverTool,
  halftoneImageFilterTool,
  cssBoxShadowVisualTool,
  cssGlassmorphismTool
} from './extra-image-tools';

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

import {
  wordUnscramblerTool,
  secureRngTool,
  currencyConverterTool
} from './games-words';

import {
  fantasyNameLootGeneratorTool,
  combatInitiativeTool,
  chessFenValidatorTool
} from './gaming-rpg';

import {
  greatCircleDistanceTool
} from './geo-science';

import {
  coordinateConverterTool,
  sunriseSunsetCalculatorTool,
  moonPhaseCalculatorTool
} from './gis-geo';

import {
  filamentCostTool,
  wifiQrCodeTool,
  goldenRatioOverlayTool
} from './hardware-cad';

import {
  mousePollingRateTool,
  refreshRateTool,
  keyboardRolloverTool,
  browserStorageTool
} from './hardware-diagnostics';

import {
  oneRepMaxTool,
  heartRateZoneTool,
  runningPaceSplitTool,
  dnaReverseComplementTool,
  sleepCyclePlannerTool
} from './health-fitness';

import {
  woodworkingBoardFootTool,
  wallPaintCalculatorTool,
  flooringTileCalculatorTool,
  concreteBagCalculatorTool,
  staircaseCalculatorTool,
  roofPitchCalculatorTool,
  gardenBedSoilPlannerTool,
  recipeScalerTool,
  sourdoughHydrationPlannerTool,
  coffeeBrewRatioTool,
  fuelEconomyTripCostTool,
  tireSizeComparatorTool,
  shoeClothingSizeConverterTool
} from './home-diy';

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

import {
  pinyinToneConverterTool,
  syllableCounterTool,
  anagramSolverTool,
  palindromePangramCheckerTool,
  isoCountryLookupTool,
  unixEpochConverterTool
} from './language-cultural';

import {
  openSourceLicensePickerTool,
  privacyPolicyGeneratorTool,
  ndaTemplateGeneratorTool,
  changelogFormatterTool
} from './legal-governance';

import {
  matrixOperationsCalculatorTool,
  truthTableGeneratorTool,
  baseNProgrammerCalcTool,
  ieee754InspectorTool,
  descriptiveStatisticsTool,
  linearRegressionTool,
  probabilityDistributionTool,
  ohmsLawCircuitsTool,
  molarMassCalculatorTool,
  periodicTableExplorerTool,
  primeFactorizationGcdLcmTool,
  romanArabicBinaryExplorerTool,
  flashcardStudioTool,
  typingSpeedTrainerTool,
  morseCodeTrainerTool,
  readingSpeedEstimatorTool
} from './math-science';

import {
  imageCompressorTool,
  imageResizerTool
} from './media-image';

import {
  bpmDelayCalculatorTool,
  circleOfFifthsTool,
  metronomeTool
} from './music-audio';

import {
  subnetCalculatorTool,
  ipv4ConverterTool,
  unixChmodTool,
  cronExpressionTool,
  passwordEntropyTool,
  luhnValidatorTool,
  ibanValidatorTool
} from './network-security';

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

import {
  pdfSplitterTool,
  pdfRotatePagesTool,
  pdfDeletePagesTool,
  pdfAddWatermarkTool
} from './pdf-tools';

import {
  cropFactorTool,
  depthOfFieldTool,
  ndFilterShutterTool,
  timelapseCalculatorTool,
  videoBitrateEstimatorTool
} from './photo-cinema';

import {
  gstVatInvoiceGeneratorTool,
  paymentReceiptGeneratorTool,
  payStubGeneratorTool,
  htmlEmailSignatureGeneratorTool,
  countdownTimerTool,
  pomodoroFocusTimerTool
} from './professional-docs';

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

import {
  readabilityGraderTool,
  subtitleTimeShifterTool,
  subtitleTranscriptExtractorTool,
  citationFormatterTool
} from './reading-writing';

import {
  cryptoRandomGeneratorTool,
  contrastCheckerTool,
  aspectRatioTool
} from './security-design';

import {
  exoticTranslatorsTool,
  binaryTextTranslatorTool,
  quickTextFormatterTool,
  textReplacementTool,
  glitchTextGeneratorTool,
  youtubeThumbnailTool
} from './text-converters-extra';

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

import {
  pxRemEmConverterTool,
  fluidTypographyClampTool,
  colorBlindnessSimulatorTool,
  svgToCssDataUriTool,
  svgToReactVueTool,
  schemaOrgJsonLdTool
} from './web-design';

export const CORE_TOOL_DEFINITIONS: ToolDefinition[] = [
  qrCodeGeneratorTool,
  barcodeGeneratorTool,
  freelanceHourlyRateTool,
  breakEvenPointTool,
  saasMetricsSimulatorTool,
  gstVatBulkCalculatorTool,
  emergencyFundRunwayTool,
  groupExpenseSplitterTool,
  unitPriceComparatorTool,
  upiPaymentQrTool,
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
  youtubeChapterValidatorTool,
  essayToThreadSplitterTool,
  licenseKeyGeneratorTool,
  giveawayPickerTool,
  hashGeneratorTool,
  base64Tool,
  pbkdf2HashTool,
  csvDeduplicatorTool,
  csvColumnSplitterMergerTool,
  jsonToSqlInsertTool,
  dataProfilerTool,
  mockDatasetGeneratorTool,
  tsvPipeConverterTool,
  jsonSchemaValidatorTool,
  multiFormatDataConverterTool,
  envFileCheckerTool,
  markdownTableGeneratorTool,
  asciiUnicodeBoxTableTool,
  logFileFilterTool,
  geoJsonValidatorTool,
  gpxTrackAnalyzerTool,
  vcardContactSplitterTool,
  pregnancyDueDateTool,
  daysUntilDateTool,
  dateDistanceTool,
  timeZoneConverterTool,
  colorPaletteGeneratorTool,
  cssGradientGeneratorTool,
  loremIpsumGeneratorTool,
  game2048Tool,
  htmlCssJsMinifierTool,
  curlToCodeTool,
  erdDatabaseStudioTool,
  dockerRunToComposeTool,
  urlResponsiveBreakpointTool,
  xmlHtmlEntityEscaperTool,
  listConverterDuplicateRemoverTool,
  urlSlugGeneratorTool,
  conventionalCommitsTool,
  multiStackGitignoreTool,
  semverTesterTool,
  slaUptimeCalculatorTool,
  loadTestingCalculatorTool,
  pdfMergerTool,
  caseConverterTool,
  timer555CalculatorTool,
  pcbTraceWidthTool,
  voltageDividerTool,
  filterCutoffCalculatorTool,
  componentCodeDecoderTool,
  batteryPackBuilderTool,
  awgWireGaugeTool,
  fullPwaManifestTool,
  svgPathOptimizerTool,
  svgWaveBlobTool,
  cssGridVisualBuilderTool,
  cssFlexboxPlaygroundTool,
  cssClipPathTool,
  cssCubicBezierTool,
  robotsSitemapGeneratorTool,
  passphraseGeneratorTool,
  cspHeaderBuilderTool,
  corsHeaderDebuggerTool,
  httpStatusCodeExplorerTool,
  macAddressLookupTool,
  sriHashGeneratorTool,
  freelanceQuoteBuilderTool,
  purchaseOrderGeneratorTool,
  billableTimesheetTool,
  meetingAgendaMinutesTool,
  subscriptionCostAuditorTool,
  businessCardQrStudioTool,
  utmCampaignUrlBuilderTool,
  worldClockOverlappingHoursTool,
  dnaToProteinCodonTool,
  fastaAnalyzerTool,
  pcrPrimerMeltingTempTool,
  punnettSquareTool,
  macroProteinMealPlannerTool,
  dailyHydrationSweatLossTool,
  bodySurfaceAreaTool,
  raceTimePredictorTool,
  cashDrawerCounterTool,
  travelPackingListTool,
  jetLagPlannerTool,
  flightConnectionCountdownTool,
  plugTypeVoltageGuideTool,
  tippingEtiquetteReferenceTool,
  oklchColorConverterTool,
  printBleedMarginCheckerTool,
  bookSpineWidthCalculatorTool,
  paperGsmReferenceTool,
  podcastRssValidatorTool,
  thumbnailSafeZoneTool,
  altTextCheckerTool,
  hashtagDeduplicatorTool,
  sponsorReadTimerTool,
  singleFileBioHtmlTool,
  gitBranchPrBuilderTool,
  githubActionsWorkflowTool,
  nginxReverseProxyTool,
  systemdServiceGeneratorTool,
  contributingGuideTool,
  termsOfServiceTool,
  dmcaNoticeTool,
  accessibilityStatementTool,
  securityMdBuilderTool,
  textDiffComparerTool,
  findReplaceRegexTool,
  lineSorterShufflerTool,
  zeroWidthDetectorTool,
  stepperMotorStepsTool,
  modbusChecksumTool,
  aquariumVolumeTool,
  petAgeCalorieTrackerTool,
  solarPanelTiltTool,
  ...EXPANDED_SUITE_D,
  exifGpsMetadataRemoverTool,
  halftoneImageFilterTool,
  cssBoxShadowVisualTool,
  cssGlassmorphismTool,
  percentageCalculatorTool,
  investmentCompoundCalculatorTool,
  retirementSavingsProjectorTool,
  salaryConverterTool,
  paycheckTaxEstimatorTool,
  profitMarginMarkupCalculatorTool,
  bmiCalculatorTool,
  wordCharacterCounterTool,
  wordUnscramblerTool,
  secureRngTool,
  currencyConverterTool,
  fantasyNameLootGeneratorTool,
  combatInitiativeTool,
  chessFenValidatorTool,
  greatCircleDistanceTool,
  coordinateConverterTool,
  sunriseSunsetCalculatorTool,
  moonPhaseCalculatorTool,
  filamentCostTool,
  wifiQrCodeTool,
  goldenRatioOverlayTool,
  mousePollingRateTool,
  refreshRateTool,
  keyboardRolloverTool,
  browserStorageTool,
  oneRepMaxTool,
  heartRateZoneTool,
  runningPaceSplitTool,
  dnaReverseComplementTool,
  sleepCyclePlannerTool,
  woodworkingBoardFootTool,
  wallPaintCalculatorTool,
  flooringTileCalculatorTool,
  concreteBagCalculatorTool,
  staircaseCalculatorTool,
  roofPitchCalculatorTool,
  gardenBedSoilPlannerTool,
  recipeScalerTool,
  sourdoughHydrationPlannerTool,
  coffeeBrewRatioTool,
  fuelEconomyTripCostTool,
  tireSizeComparatorTool,
  shoeClothingSizeConverterTool,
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
  pinyinToneConverterTool,
  syllableCounterTool,
  anagramSolverTool,
  palindromePangramCheckerTool,
  isoCountryLookupTool,
  unixEpochConverterTool,
  openSourceLicensePickerTool,
  privacyPolicyGeneratorTool,
  ndaTemplateGeneratorTool,
  changelogFormatterTool,
  matrixOperationsCalculatorTool,
  truthTableGeneratorTool,
  baseNProgrammerCalcTool,
  ieee754InspectorTool,
  descriptiveStatisticsTool,
  linearRegressionTool,
  probabilityDistributionTool,
  ohmsLawCircuitsTool,
  molarMassCalculatorTool,
  periodicTableExplorerTool,
  primeFactorizationGcdLcmTool,
  romanArabicBinaryExplorerTool,
  flashcardStudioTool,
  typingSpeedTrainerTool,
  morseCodeTrainerTool,
  readingSpeedEstimatorTool,
  imageCompressorTool,
  imageResizerTool,
  bpmDelayCalculatorTool,
  circleOfFifthsTool,
  metronomeTool,
  subnetCalculatorTool,
  ipv4ConverterTool,
  unixChmodTool,
  cronExpressionTool,
  passwordEntropyTool,
  luhnValidatorTool,
  ibanValidatorTool,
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
  pdfSplitterTool,
  pdfRotatePagesTool,
  pdfDeletePagesTool,
  pdfAddWatermarkTool,
  cropFactorTool,
  depthOfFieldTool,
  ndFilterShutterTool,
  timelapseCalculatorTool,
  videoBitrateEstimatorTool,
  gstVatInvoiceGeneratorTool,
  paymentReceiptGeneratorTool,
  payStubGeneratorTool,
  htmlEmailSignatureGeneratorTool,
  countdownTimerTool,
  pomodoroFocusTimerTool,
  resumeBuilderTool,
  emailSubjectPreviewTool,
  tweetPreviewerTool,
  tweetMockupGeneratorTool,
  openGraphCheckerTool,
  cssMeshGradientTool,
  vintageTypewriterTool,
  tabAudioRecorderTool,
  zipExtractorTool,
  readabilityGraderTool,
  subtitleTimeShifterTool,
  subtitleTranscriptExtractorTool,
  citationFormatterTool,
  cryptoRandomGeneratorTool,
  contrastCheckerTool,
  aspectRatioTool,
  exoticTranslatorsTool,
  binaryTextTranslatorTool,
  quickTextFormatterTool,
  textReplacementTool,
  glitchTextGeneratorTool,
  youtubeThumbnailTool,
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
  pxRemEmConverterTool,
  fluidTypographyClampTool,
  colorBlindnessSimulatorTool,
  svgToCssDataUriTool,
  svgToReactVueTool,
  schemaOrgJsonLdTool
];

// Automatically register all core tools on import
registerTools(CORE_TOOL_DEFINITIONS);

// Register bidirectional aliases to ensure exact match regardless of historical slug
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
registerTool(exoticTranslatorsTool, ['braille-morse-leetspeak-wingdings-translators', 'morse-code-translator']);
registerTool(binaryTextTranslatorTool, ['binary-text-translator', 'binary-to-text']);
registerTool(quickTextFormatterTool, ['quick-text-formatter', 'text-cleaner']);
registerTool(textReplacementTool, ['text-replacement-tool', 'find-and-replace']);
registerTool(glitchTextGeneratorTool, ['ascii-art-glitch-vaporwave-text-generator', 'vaporwave-text-generator']);
registerTool(youtubeThumbnailTool, ['youtube-thumbnail-downloader', 'youtube-cover-extractor']);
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
qrCodeGeneratorTool,
barcodeGeneratorTool,
freelanceHourlyRateTool,
breakEvenPointTool,
saasMetricsSimulatorTool,
gstVatBulkCalculatorTool,
emergencyFundRunwayTool,
groupExpenseSplitterTool,
unitPriceComparatorTool,
upiPaymentQrTool,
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
youtubeChapterValidatorTool,
essayToThreadSplitterTool,
licenseKeyGeneratorTool,
giveawayPickerTool,
hashGeneratorTool,
base64Tool,
pbkdf2HashTool,
csvDeduplicatorTool,
csvColumnSplitterMergerTool,
jsonToSqlInsertTool,
dataProfilerTool,
mockDatasetGeneratorTool,
tsvPipeConverterTool,
jsonSchemaValidatorTool,
multiFormatDataConverterTool,
envFileCheckerTool,
markdownTableGeneratorTool,
asciiUnicodeBoxTableTool,
logFileFilterTool,
geoJsonValidatorTool,
gpxTrackAnalyzerTool,
vcardContactSplitterTool,
pregnancyDueDateTool,
daysUntilDateTool,
dateDistanceTool,
timeZoneConverterTool,
colorPaletteGeneratorTool,
cssGradientGeneratorTool,
loremIpsumGeneratorTool,
game2048Tool,
htmlCssJsMinifierTool,
curlToCodeTool,
erdDatabaseStudioTool,
dockerRunToComposeTool,
urlResponsiveBreakpointTool,
xmlHtmlEntityEscaperTool,
listConverterDuplicateRemoverTool,
urlSlugGeneratorTool,
conventionalCommitsTool,
multiStackGitignoreTool,
semverTesterTool,
slaUptimeCalculatorTool,
loadTestingCalculatorTool,
pdfMergerTool,
caseConverterTool,
timer555CalculatorTool,
pcbTraceWidthTool,
voltageDividerTool,
filterCutoffCalculatorTool,
componentCodeDecoderTool,
batteryPackBuilderTool,
awgWireGaugeTool,
fullPwaManifestTool,
svgPathOptimizerTool,
svgWaveBlobTool,
cssGridVisualBuilderTool,
cssFlexboxPlaygroundTool,
cssClipPathTool,
cssCubicBezierTool,
robotsSitemapGeneratorTool,
passphraseGeneratorTool,
cspHeaderBuilderTool,
corsHeaderDebuggerTool,
httpStatusCodeExplorerTool,
macAddressLookupTool,
sriHashGeneratorTool,
freelanceQuoteBuilderTool,
purchaseOrderGeneratorTool,
billableTimesheetTool,
meetingAgendaMinutesTool,
subscriptionCostAuditorTool,
businessCardQrStudioTool,
utmCampaignUrlBuilderTool,
worldClockOverlappingHoursTool,
dnaToProteinCodonTool,
fastaAnalyzerTool,
pcrPrimerMeltingTempTool,
punnettSquareTool,
macroProteinMealPlannerTool,
dailyHydrationSweatLossTool,
bodySurfaceAreaTool,
raceTimePredictorTool,
cashDrawerCounterTool,
travelPackingListTool,
jetLagPlannerTool,
flightConnectionCountdownTool,
plugTypeVoltageGuideTool,
tippingEtiquetteReferenceTool,
oklchColorConverterTool,
printBleedMarginCheckerTool,
bookSpineWidthCalculatorTool,
paperGsmReferenceTool,
podcastRssValidatorTool,
thumbnailSafeZoneTool,
altTextCheckerTool,
hashtagDeduplicatorTool,
sponsorReadTimerTool,
singleFileBioHtmlTool,
gitBranchPrBuilderTool,
githubActionsWorkflowTool,
nginxReverseProxyTool,
systemdServiceGeneratorTool,
contributingGuideTool,
termsOfServiceTool,
dmcaNoticeTool,
accessibilityStatementTool,
securityMdBuilderTool,
textDiffComparerTool,
findReplaceRegexTool,
lineSorterShufflerTool,
zeroWidthDetectorTool,
stepperMotorStepsTool,
modbusChecksumTool,
aquariumVolumeTool,
petAgeCalorieTrackerTool,
solarPanelTiltTool,
exifGpsMetadataRemoverTool,
halftoneImageFilterTool,
cssBoxShadowVisualTool,
cssGlassmorphismTool,
percentageCalculatorTool,
investmentCompoundCalculatorTool,
retirementSavingsProjectorTool,
salaryConverterTool,
paycheckTaxEstimatorTool,
profitMarginMarkupCalculatorTool,
bmiCalculatorTool,
wordCharacterCounterTool,
wordUnscramblerTool,
secureRngTool,
currencyConverterTool,
fantasyNameLootGeneratorTool,
combatInitiativeTool,
chessFenValidatorTool,
greatCircleDistanceTool,
coordinateConverterTool,
sunriseSunsetCalculatorTool,
moonPhaseCalculatorTool,
filamentCostTool,
wifiQrCodeTool,
goldenRatioOverlayTool,
mousePollingRateTool,
refreshRateTool,
keyboardRolloverTool,
browserStorageTool,
oneRepMaxTool,
heartRateZoneTool,
runningPaceSplitTool,
dnaReverseComplementTool,
sleepCyclePlannerTool,
woodworkingBoardFootTool,
wallPaintCalculatorTool,
flooringTileCalculatorTool,
concreteBagCalculatorTool,
staircaseCalculatorTool,
roofPitchCalculatorTool,
gardenBedSoilPlannerTool,
recipeScalerTool,
sourdoughHydrationPlannerTool,
coffeeBrewRatioTool,
fuelEconomyTripCostTool,
tireSizeComparatorTool,
shoeClothingSizeConverterTool,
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
pinyinToneConverterTool,
syllableCounterTool,
anagramSolverTool,
palindromePangramCheckerTool,
isoCountryLookupTool,
unixEpochConverterTool,
openSourceLicensePickerTool,
privacyPolicyGeneratorTool,
ndaTemplateGeneratorTool,
changelogFormatterTool,
matrixOperationsCalculatorTool,
truthTableGeneratorTool,
baseNProgrammerCalcTool,
ieee754InspectorTool,
descriptiveStatisticsTool,
linearRegressionTool,
probabilityDistributionTool,
ohmsLawCircuitsTool,
molarMassCalculatorTool,
periodicTableExplorerTool,
primeFactorizationGcdLcmTool,
romanArabicBinaryExplorerTool,
flashcardStudioTool,
typingSpeedTrainerTool,
morseCodeTrainerTool,
readingSpeedEstimatorTool,
imageCompressorTool,
imageResizerTool,
bpmDelayCalculatorTool,
circleOfFifthsTool,
metronomeTool,
subnetCalculatorTool,
ipv4ConverterTool,
unixChmodTool,
cronExpressionTool,
passwordEntropyTool,
luhnValidatorTool,
ibanValidatorTool,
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
pdfSplitterTool,
pdfRotatePagesTool,
pdfDeletePagesTool,
pdfAddWatermarkTool,
cropFactorTool,
depthOfFieldTool,
ndFilterShutterTool,
timelapseCalculatorTool,
videoBitrateEstimatorTool,
gstVatInvoiceGeneratorTool,
paymentReceiptGeneratorTool,
payStubGeneratorTool,
htmlEmailSignatureGeneratorTool,
countdownTimerTool,
pomodoroFocusTimerTool,
resumeBuilderTool,
emailSubjectPreviewTool,
tweetPreviewerTool,
tweetMockupGeneratorTool,
openGraphCheckerTool,
cssMeshGradientTool,
vintageTypewriterTool,
tabAudioRecorderTool,
zipExtractorTool,
readabilityGraderTool,
subtitleTimeShifterTool,
subtitleTranscriptExtractorTool,
citationFormatterTool,
cryptoRandomGeneratorTool,
contrastCheckerTool,
aspectRatioTool,
exoticTranslatorsTool,
binaryTextTranslatorTool,
quickTextFormatterTool,
textReplacementTool,
glitchTextGeneratorTool,
youtubeThumbnailTool,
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
pxRemEmConverterTool,
fluidTypographyClampTool,
colorBlindnessSimulatorTool,
svgToCssDataUriTool,
svgToReactVueTool,
schemaOrgJsonLdTool
};
