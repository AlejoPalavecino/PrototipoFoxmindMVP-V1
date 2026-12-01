import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize, relative, resolve } from 'node:path';

/**
 * D10 of the 2026-11-26 audit: what a module's tests may load. A test under apps/api/src/modules/<module>/ imports
 * source, not the compiled build, and reaches other modules only through their public.ts. Specifiers are read from
 * static and dynamic imports and from `new URL(...)` module paths.
 */
const SPECIFIER = /(?:from\s*|import\s*\(\s*|new URL\(\s*)(['"`])([^'"`]+)\1/gu;
function tests(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? tests(path) : /\.test\.(?:mjs|ts)$/u.test(entry.name) ? [path] : [];
  });
}
const moduleOf = path => /^apps\/api\/src\/modules\/([^/]+)\//u.exec(path)?.[1] ?? null;

export function testBoundaryFindings(root = process.cwd()) {
  const findings = [];
  for (const absolute of tests(resolve(root, 'apps/api/src/modules'))) {
    const file = relative(root, absolute).replaceAll('\\', '/'), own = moduleOf(file);
    for (const [, , specifier] of readFileSync(absolute, 'utf8').matchAll(SPECIFIER)) {
      if (!specifier.startsWith('.')) continue;
      const target = normalize(relative(root, resolve(dirname(absolute), specifier.split('?')[0]))).replaceAll('\\', '/');
      if (target.startsWith('.build/')) { findings.push(`${file} -> compiled build ${target}`); continue; }
      const other = moduleOf(target);
      if (other && other !== own && !/^apps\/api\/src\/modules\/[^/]+\/public\.ts$/u.test(target))
        findings.push(`${file} -> private ${target}`);
    }
  }
  return findings.sort();
}
