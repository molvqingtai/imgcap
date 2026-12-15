import { createContext } from '@lit/context'
import type { Queue } from '../core/queue'
import type { Settings } from '../core/settings'

/* The two stores live on <imgcap-app> and reach the elements that need them
   through the context protocol instead of being handed down element by
   element. The keys are symbols, so nothing outside this module can answer. */
export const queueContext = createContext<Queue>(Symbol('imgcap-queue'))
export const settingsContext = createContext<Settings>(Symbol('imgcap-settings'))
