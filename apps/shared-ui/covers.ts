/** Cover art. One illustration per catalog cover; legacy keys keep a stable visual equivalent. */
const catalogCovers = new Set(['literature', 'math', 'biology', 'society', 'science', 'creative', 'general']);
const legacyCovers: Record<string, string> = { create: 'creative', explore: 'general', discover: 'science' };
/** La portada del catálogo que corresponde a una clave, incluidas las viejas; sin clave conocida, `general`. */
export function learningCoverKey(key?: string) {
  return key && catalogCovers.has(key) ? key : (key && legacyCovers[key]) ?? 'general';
}
export function learningCover(key?: string) {
  return `/foxmind-3d/covers/${learningCoverKey(key)}-640.webp`;
}

/** Subject art for the known cover identities. Other subjects keep their own cover. */
export const subjectCoverArt: Partial<Record<string, string>> = {
  biology: '/brujula/portada-biologia.webp', math: '/brujula/portada-matematica.webp', literature: '/brujula/portada-literatura.webp', society: '/brujula/portada-geografia.webp',
};
