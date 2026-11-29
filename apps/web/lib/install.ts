/**
 * Which phone (or computer) this is, and whether the app is already installed. Pure, so it can be tested with the
 * user-agent strings directly.
 */
export type InstallPlatform = 'ios' | 'android' | 'other';

/**
 * iPhone and iPad. iPadOS 13+ says it is a Mac in its user agent, so a "Mac" that has a touch screen is an iPad.
 */
export function platformOf(userAgent: string, maxTouchPoints = 0): InstallPlatform {
  if (/iPhone|iPod/.test(userAgent)) return 'ios';
  if (/iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(userAgent)) return 'android';
  return 'other';
}

/** Installed to the Home Screen (iPhone sets navigator.standalone; other browsers use the display mode). */
export function isInstalled(displayStandalone: boolean, navigatorStandalone: boolean | undefined): boolean {
  return displayStandalone || navigatorStandalone === true;
}

/**
 * On iPhone only Safari can add a site to the Home Screen. Chrome, Firefox and Edge on iPhone are Safari underneath,
 * and their own menus do not offer it.
 */
export function isIosSafari(userAgent: string): boolean {
  return /Safari/.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/.test(userAgent);
}
