/** One illustration per catalog cover. Legacy keys keep a stable visual equivalent. */
const catalogCovers = new Set(['literature', 'math', 'biology', 'society', 'science', 'creative', 'general']);
const legacyCovers: Record<string, string> = { create: 'creative', explore: 'general', discover: 'science' };
/** La portada del catálogo que corresponde a una clave, incluidas las viejas; sin clave conocida, `general`. */
export function learningCoverKey(key?: string) {
  return key && catalogCovers.has(key) ? key : (key && legacyCovers[key]) ?? 'general';
}
export function learningCover(key?: string) {
  return `/foxmind-3d/covers/${learningCoverKey(key)}-640.webp`;
}
