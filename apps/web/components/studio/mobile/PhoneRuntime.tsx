'use client';

import { createContext, useContext } from 'react';

/**
 * What a running app tells the phone around it. An app reports a one-line status for its Recents card, and can
 * claim the Back button first (a tool showing its Result goes back to its Inputs before the phone goes Home).
 */
export interface PhoneRuntime {
  setStatus: (tabId: string, text: string | null) => void;
  /** Handler returns true when it used the Back press. Pass null to let go. */
  registerBack: (tabId: string, handler: (() => boolean) | null) => void;
}

const NO_RUNTIME: PhoneRuntime = { setStatus: () => {}, registerBack: () => {} };

export const PhoneRuntimeContext = createContext<PhoneRuntime>(NO_RUNTIME);
export const usePhoneRuntime = () => useContext(PhoneRuntimeContext);
