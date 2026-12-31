import { isRecord } from '../shared/record.ts';

/**
 * Closed catalog of the accessibility preferences, shared by identity and presentation; never accept free values.
 * The first value of each preference is its factory default. `auto` follows the system setting.
 * `readingSpeed` belongs to the account too, but only reading aloud uses it: it never reaches <html>.
 */
export const ACCESSIBILITY_PREFERENCES = {
  textSize: ['100', '115', '130', '150'],
  contrast: ['auto', 'normal', 'high'],
  font: ['default', 'legible', 'dyslexia'],
  spacing: ['normal', 'wide'],
  motion: ['auto', 'reduced'],
  readingSpeed: ['1', '0.75', '1.25', '1.5'],
} as const;
export type AccessibilityPreference = keyof typeof ACCESSIBILITY_PREFERENCES;
export type AccessibilityPreferences = { [Key in AccessibilityPreference]: typeof ACCESSIBILITY_PREFERENCES[Key][number] };

const entries = Object.entries(ACCESSIBILITY_PREFERENCES) as [AccessibilityPreference, readonly string[]][];
export const FACTORY_ACCESSIBILITY = Object.freeze(Object.fromEntries(entries.map(([key, values]) => [key, values[0]]))) as AccessibilityPreferences;

/** The whole set or nothing: a missing, unknown or free value is rejected instead of silently going back to its default. */
export function isAccessibilityPreferences(value: unknown): value is AccessibilityPreferences {
  return isRecord(value) && Object.keys(value).length === entries.length
    && entries.every(([key, values]) => Object.hasOwn(value, key) && values.includes(value[key] as string));
}
