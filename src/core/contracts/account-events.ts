import type { AccessibilityPreferences } from '../domain/identity/accessibility-preferences.ts';

/** Window event with what each session read says about the account of this tab. `since`: when that read started. */
export const accountSeenEvent = 'foxmind:account-seen';
/** `accessibility`: null when the account never chose; undefined when the answer did not carry it. */
export type SeenAccount = { readonly id: string; readonly emailVerified: boolean; readonly accessibility?: AccessibilityPreferences | null };
export type AccountSeen = { readonly user: SeenAccount | null; readonly since: number };
