import { ACCESSIBILITY_PREFERENCES } from '../../../../../src/core/domain/identity/accessibility-preferences.ts';

/** What the system says when its owner asked for more contrast. */
export const MORE_CONTRAST_QUERY = '(prefers-contrast: more)';
/** Browser copy of the preferences of the open session; the page is drawn before the account is known. */
export const ACCESSIBILITY_STORAGE_KEY = 'foxmind.accessibility';

// A factory default sets no attribute, so only the other values of each preference are accepted. The reading speed is not visual.
const { readingSpeed, ...visual } = ACCESSIBILITY_PREFERENCES;
const choices = Object.fromEntries(Object.entries(visual).map(([key, values]) => [key, values.slice(1)]));

/**
 * Synchronous, before first paint: copies each stored and still valid choice to <html> as data-fm-<preference>.
 * Automatic contrast has no attribute of its own: it becomes `high` when the system asks for more contrast.
 */
export const accessibilityScript = [
  `(()=>{const choices=${JSON.stringify(choices)},data=document.documentElement.dataset;let saved;`,
  `try{saved=JSON.parse(localStorage.getItem(${JSON.stringify(ACCESSIBILITY_STORAGE_KEY)}))}catch{}`,
  `if(saved&&typeof saved==='object')for(const key in choices)if(choices[key].includes(saved[key]))data['fm'+key[0].toUpperCase()+key.slice(1)]=saved[key];`,
  `try{if(!data.fmContrast&&matchMedia(${JSON.stringify(MORE_CONTRAST_QUERY)}).matches)data.fmContrast='high'}catch{}})();`,
].join('');
