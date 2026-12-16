'use client';

import {createContext} from 'react';

/** True only during a full document's startup animation, not in-app navigation. */
export const StartupVisibilityContext=createContext(false);
