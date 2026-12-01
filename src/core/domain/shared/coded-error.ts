/**
 * An error that carries a public code as its message (D14 of the 2026-11-26 audit). Module errors extend it instead of
 * repeating the same constructor; each keeps its own class, so transports still tell them apart with `instanceof`.
 */
export class CodedError<Code extends string> extends Error {
  readonly code: Code;
  constructor(code: Code) {
    super(code);
    this.code = code;
  }
}
