/**
 * Facts the legal pages state, in one place. Change them here and every page follows.
 * Indian rules for online services expect the grievance officer's name and a postal address to be published:
 * fill `grievanceOfficerName` and `postalAddress` before launch (an empty address is simply not shown).
 */
export const LEGAL = {
  brand: 'Banao Buzz',
  /** Whoever runs the service. Put the legal name of the person or company here. */
  operator: 'Banao Buzz',
  email: 'connect@phaseline.in',
  grievanceOfficerTitle: 'Grievance Officer',
  grievanceOfficerName: '',
  postalAddress: '',
  updated: 'November 26, 2026',
  /** How long things we keep for a short time are kept (see the privacy policy, section 7). */
  keep: { forms: 14, polls: 7, trips: 60, gameHours: 24, trayHours: 24 },
  /** The time we aim for when someone writes to us about their data. */
  acknowledgeHours: 24,
  resolveDays: 15
} as const;
