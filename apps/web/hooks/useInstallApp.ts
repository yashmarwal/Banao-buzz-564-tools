'use client';

import { useCallback, useEffect, useState } from 'react';
import { IOS_STEPS_EVENT } from '@/components/IosInstallSteps';
import { isInstalled, platformOf, type InstallPlatform } from '@/lib/install';

/**
 * "Install as an app" for the places that offer it. `installed` is true when the site is already running as an
 * installed app (or has just been installed). `install` does what the phone allows: on Android (and computers) it
 * opens the browser's own install prompt, or tells people where to find it; on an iPhone or iPad it shows the steps
 * for adding the app to the Home Screen, since Safari has no install prompt.
 */
export function useInstallApp() {
  const [prompt, setPrompt] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>('other');

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    const navStandalone = (navigator as Navigator & { standalone?: boolean }).standalone;
    setInstalled(isInstalled(standalone, navStandalone));
    setPlatform(platformOf(navigator.userAgent, navigator.maxTouchPoints));
    const onPrompt = (e: any) => { e.preventDefault(); setPrompt(e); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (platform === 'ios') {
      window.dispatchEvent(new Event(IOS_STEPS_EVENT));
      return;
    }
    if (!prompt) {
      alert('To install Banao Buzz as an offline app, open your browser menu and choose "Install app" or "Add to Home Screen".');
      return;
    }
    prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  }, [prompt, platform]);

  return { installed, install, platform };
}
