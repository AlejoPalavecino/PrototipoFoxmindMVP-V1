'use client';

export const coverCatalog = [
  { key: 'literature', label: 'Literatura' },
  { key: 'math', label: 'Matemática' },
  { key: 'biology', label: 'Biología' },
  { key: 'society', label: 'Sociedad' },
  { key: 'science', label: 'Ciencia y tecnología' },
  { key: 'creative', label: 'Arte y creatividad' },
  { key: 'general', label: 'General' },
];
export function coverOptions(current?: string) {
  return current && ['explore', 'create', 'discover'].includes(current)
    ? [{ key: current, label: 'Portada actual' }, ...coverCatalog] : coverCatalog;
}
