'use client';

import { createContext, useContext } from 'react';

/**
 * Studio keeps every open tab mounted (so work survives switching) and hides the inactive ones.
 * Anything that listens on `window` or runs an animation loop must pause while its panel is hidden.
 * Outside the Studio there is no provider, so the default is "active".
 */
export const PanelActiveContext = createContext(true);

export const usePanelActive = () => useContext(PanelActiveContext);
