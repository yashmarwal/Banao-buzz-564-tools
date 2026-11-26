'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * "Install as an app" for the places that offer it. `installed` is true when the site is already running as an
 * installed app (or has just been installed); `install` opens the browser's own install prompt, or tells people
 * where to find it when the browser does not offer one (Safari, for example).
 */
export function useInstallApp() {
  const [prompt, setPrompt] = useState<any>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setInstalled(window.matchMedia('(display-mode: standalone)').matches);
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
    if (!prompt) {
      alert('To install Banao Buzz as an offline app, open your browser menu and choose "Install app" or "Add to Home Screen".');
      return;
    }
    prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  }, [prompt]);

  return { installed, install };
}
