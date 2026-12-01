/**
 * The request as the application layer receives it (D7 of the 2026-11-26 audit). It is the transport's own message:
 * the unit of work authenticates it inside its transaction, so the application layer only passes it on. What the
 * transport learns about a request travels on it as a typed field, never in a side table keyed by the request.
 */
export const SUBMISSION_RECEIVED_AT: unique symbol = Symbol('foxmind.submissionReceivedAt');
export const ADMITTED_ACCOUNT: unique symbol = Symbol('foxmind.admittedAccount');
export interface RequestContext {
  readonly headers: Readonly<Record<string, string | string[] | undefined>>;
  /** Server time when the complete body arrived; set once, by the transport or at a direct call's entry. */
  [SUBMISSION_RECEIVED_AT]?: number;
  /** The account the host admitted for this request. */
  [ADMITTED_ACCOUNT]?: string;
}
