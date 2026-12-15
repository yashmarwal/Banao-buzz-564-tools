/**
 * Tools where the person types their OWN details (an invoice, a pay stub, an NDA): the form opens empty instead of
 * filled with somebody else's sample, so a stranger's name can never end up on a real document. "Try an example" still
 * fills the sample on request.
 */
export const START_BLANK = new Set([
  'gst-vat-invoice-generator', 'pay-stub-generator', 'payment-receipt-generator-with-paid-stamp', 'ats-friendly-resume-builder',
  'html-email-signature-generator', 'purchase-order-proforma-invoice-generator', 'freelance-project-quote-proposal-pdf-builder',
  'business-card-vcard-qr-studio', 'billable-time-tracker-timesheet-csv-pdf-exporter', 'meeting-agenda-action-item-minutes-builder',
  'mutual-one-way-nda-pdf-generator', 'terms-of-service-eula-template-builder', 'static-privacy-policy-cookie-notice-generator',
  'wi-fi-qr-code-poster-generator', 'open-source-license-picker-license-generator', 'markdown-to-pdf-converter', 'email-to-pdf-converter'
]);
