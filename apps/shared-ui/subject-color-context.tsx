'use client';
import { createContext, useContext, type ReactNode } from 'react';

const SubjectColor = createContext<string | undefined>(undefined);
/** Lo pone la pantalla que sabe de qué aula o carpeta es el documento; lo leen las descargas en PDF. */
export function SubjectColorProvider({ color, children }: { color?: string; children: ReactNode }) {
  return <SubjectColor.Provider value={color}>{children}</SubjectColor.Provider>;
}
export const useSubjectColor = () => useContext(SubjectColor);
