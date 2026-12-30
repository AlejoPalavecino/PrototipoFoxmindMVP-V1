import { ACCESSIBILITY_PREFERENCES } from '../../../../../src/core/domain/identity/accessibility-preferences.ts';

/** Browser copy of the preferences of the open session; the page is drawn before the account is known. */
export const ACCESSIBILITY_STORAGE_KEY = 'foxmind.accessibility';

// A factory default sets no attribute, so only the other values of each preference are accepted. The reading speed is not visual.
const { readingSpeed, ...visual } = ACCESSIBILITY_PREFERENCES;
const choices = Object.fromEntries(Object.entries(visual).map(([key, values]) => [key, values.slice(1)]));

/** Synchronous, before first paint: copies each stored and still valid choice to <html> as data-fm-<preference>. */
export const accessibilityScript = [
  `(()=>{try{const saved=JSON.parse(localStorage.getItem(${JSON.stringify(ACCESSIBILITY_STORAGE_KEY)})),choices=${JSON.stringify(choices)},`,
  `data=document.documentElement.dataset;if(!saved||typeof saved!=='object')return;`,
  `for(const key in choices)if(choices[key].includes(saved[key]))data['fm'+key[0].toUpperCase()+key.slice(1)]=saved[key];}catch{}})();`,
].join('');
