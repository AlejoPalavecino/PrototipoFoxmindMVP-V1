/**
 * SQL text the guard accepts inside a query template (B7 of the 2026-11-26 audit). Values always travel as
 * parameters; what is interpolated must be code, never input. `scripts/check-sql-interpolation.mjs` (part of
 * `npm run lint:boundaries`) rejects any `${}` in a query whose type is not a string literal, a union of them, a
 * number or this brand, unless it is a constant written in the same file.
 */
declare const sqlFragmentBrand: unique symbol;
export type SqlFragment = string & { readonly __sqlFragment: typeof sqlFragmentBrand };

/** A fragment written in code. The guard requires its argument to be static: literals and other fragments only. */
export function sqlFragment(text: string): SqlFragment {
  return text as SqlFragment;
}

const identifier = /^[a-z_][a-z0-9_]{0,62}$/u;
/** A table or column name chosen at run time from code constants; anything but a plain identifier is rejected. */
export function sqlIdentifier(name: string): SqlFragment {
  if (!identifier.test(name)) throw new TypeError(`Invalid SQL identifier: ${name}`);
  return name as SqlFragment;
}

/** Joins fragments with a fixed separator. */
export function sqlJoin(parts: readonly SqlFragment[], separator: ',' | ' AND ' | ' OR ' | ' ' | ' UNION ALL '): SqlFragment {
  return parts.join(separator) as SqlFragment;
}

/** Tagged fragment: the literal text is code and TypeScript requires every interpolated part to be a fragment too. */
export function sql(strings: TemplateStringsArray, ...parts: readonly SqlFragment[]): SqlFragment {
  return strings.reduce((text, piece, index) => text + piece + (index < parts.length ? parts[index] : ''), '') as SqlFragment;
}
