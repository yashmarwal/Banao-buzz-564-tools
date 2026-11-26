/**
 * The phone's quick row (Share & Play, Install) sits under the header. It helps where someone is looking at tools; it
 * is left off the home page (which has the floating dock), the Studio (its own phone navigation), and pages people read
 * or manage (legal, account, offline, Share & Play itself).
 */
export function showQuickRow(pathname: string): boolean {
  return /^\/(tool|categories)(\/|$)/.test(pathname);
}
