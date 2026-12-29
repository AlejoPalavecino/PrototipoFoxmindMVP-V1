/**
 * Closed catalog of the accessibility preferences, shared by identity and presentation; never accept free values.
 * The first value of each preference is its factory default. `auto` follows the system setting.
 */
export const ACCESSIBILITY_PREFERENCES = {
  textSize: ['100', '115', '130', '150'],
  contrast: ['auto', 'normal', 'high'],
  font: ['default', 'legible', 'dyslexia'],
  spacing: ['normal', 'wide'],
  motion: ['auto', 'reduced'],
} as const;
