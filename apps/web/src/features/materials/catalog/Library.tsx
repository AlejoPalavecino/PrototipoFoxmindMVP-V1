import type { LibraryProps } from '../model/library-props.ts';
import { MaterialReaderWorkspace } from '../reader/MaterialReaderWorkspace.tsx';
import { MaterialPublishing } from '../publishing/MaterialPublishing.tsx';

/** Las dos capas de la biblioteca que también abre el Plan; la lista es BibliotecaRediseno. */
export function Library(props: LibraryProps) {
  return props.presentation === 'reader' ? <MaterialReaderWorkspace {...props} /> : <MaterialPublishing {...props} />;
}
