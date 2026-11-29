// Check reachability separately for each kind of dependency path.
export function cycleEdges(edges) {
  const classes = [
    ['eager', edge => edge.mode === 'eager'],
    ['deferred', edge => edge.mode !== 'type'],
    ['type-only', edge => edge.mode === 'type'],
    ['mixed', () => true],
  ];
  const classified = new Map();
  for (const [kind, includes] of classes) {
    const eligible = edges.filter(includes);
    const graph = new Map();
    for (const { file, target } of eligible) {
      if (!graph.has(file)) graph.set(file, new Set());
      graph.get(file).add(target);
    }
    const reachability = new Map();
    function reachable(start) {
      if (reachability.has(start)) return reachability.get(start);
      const seen = new Set();
      const pending = [...(graph.get(start) ?? [])];
      while (pending.length) {
        const next = pending.pop();
        if (seen.has(next)) continue;
        seen.add(next);
        pending.push(...(graph.get(next) ?? []));
      }
      reachability.set(start, seen);
      return seen;
    }
    for (const edge of eligible) {
      if (!classified.has(edge) && reachable(edge.target).has(edge.file)) classified.set(edge, kind);
    }
  }
  return [...classified].map(([edge, kind]) => [edge, `${kind} cycle`]);
}

// D11: two backend modules that import each other through their public contracts form no file cycle, so the
// file-level check misses them. Report every cross-module edge whose target module reaches the source module.
const moduleName = path => /^apps\/api\/src\/modules\/([^/]+)\//.exec(path)?.[1];
export function moduleCycleEdges(edges) {
  const graph = new Map(), crossing = [];
  for (const edge of edges) {
    if (/\.test\.[cm]?tsx?$/.test(edge.file)) continue;
    const from = moduleName(edge.file), to = moduleName(edge.target ?? '');
    if (!from || !to || from === to) continue;
    if (!graph.has(from)) graph.set(from, new Set());
    graph.get(from).add(to);
    crossing.push([edge, from, to]);
  }
  const reaches = (start, goal) => {
    const seen = new Set(), pending = [start];
    while (pending.length) {
      const next = pending.pop();
      if (next === goal) return true;
      if (seen.has(next)) continue;
      seen.add(next);
      pending.push(...(graph.get(next) ?? []));
    }
    return false;
  };
  return crossing.filter(([, from, to]) => reaches(to, from)).map(([edge]) => [edge, 'module cycle']);
}
