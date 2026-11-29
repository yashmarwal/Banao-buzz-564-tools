/**
 * Phase 49: installing on a phone. The install button tells iPhone and iPad apart from Android and computers, shows the
 * Home Screen steps on iPhone (only in Safari, which is the only browser that can add a site), and leaves Android as it was.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const { platformOf, isInstalled, isIosSafari } = jiti(path.resolve(rootDir, 'apps/web/lib/install.ts'));

const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
const IPAD_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const MAC_SAFARI = IPAD_SAFARI;
const ANDROID_CHROME = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const WINDOWS_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

describe('Phase 49 — which phone this is', () => {
  it('an iPhone is ios, in Safari or any other iPhone browser', () => {
    assert.equal(platformOf(IPHONE_SAFARI, 5), 'ios');
    assert.equal(platformOf(IPHONE_CHROME, 5), 'ios');
  });

  it('an iPad is ios, including the iPadOS desktop mode that says it is a Mac', () => {
    assert.equal(platformOf(IPAD_SAFARI, 5), 'ios');
  });

  it('a Mac with no touch screen is not ios', () => {
    assert.equal(platformOf(MAC_SAFARI, 0), 'other');
  });

  it('Android is android, and keeps its own install path', () => {
    assert.equal(platformOf(ANDROID_CHROME, 5), 'android');
  });

  it('a Windows computer is neither', () => {
    assert.equal(platformOf(WINDOWS_CHROME, 0), 'other');
  });
});

describe('Phase 49 — already installed?', () => {
  it('counts as installed when running standalone, or when iPhone reports it is a Home Screen app', () => {
    assert.equal(isInstalled(true, undefined), true);
    assert.equal(isInstalled(false, true), true);
    assert.equal(isInstalled(false, undefined), false);
    assert.equal(isInstalled(false, false), false);
  });
});

describe('Phase 49 — the steps are only for Safari', () => {
  it('Safari on iPhone can add the site; the other iPhone browsers cannot', () => {
    assert.equal(isIosSafari(IPHONE_SAFARI), true);
    assert.equal(isIosSafari(IPHONE_CHROME), false);
  });
});
