import { PDFName, PDFNumber, PDFOperator, PDFOperatorNames, beginMarkedContent, endMarkedContent,
  type PDFArray, type PDFDict, type PDFDocument, type PDFPage, type PDFRef } from 'pdf-lib';

/**
 * PDF etiquetado para la hoja FoxMind (foxy-pdf-v3): el mismo esquema que el PDF v2 del servidor. StructTreeRoot con un
 * `Document`, marcado de contenido (MCID) por página, `MarkInfo` y orden de lectura; lo decorativo va como `Artifact`.
 */
export type TagElement = { ref: PDFRef; kids: PDFArray; role: PDFName };
export type TagTarget = TagElement | 'Artifact';

export function createTagger(pdf: PDFDocument) {
  const { context } = pdf;
  const rootKids = context.obj([]) as PDFArray, parentTree = context.obj([]) as PDFArray;
  const structure = context.obj({ Type: 'StructTreeRoot', K: rootKids, RoleMap: { Title: 'H' }, ParentTree: { Nums: parentTree } }) as PDFDict;
  const structureRef = context.register(structure);
  pdf.catalog.set(PDFName.of('StructTreeRoot'), structureRef);
  pdf.catalog.set(PDFName.of('MarkInfo'), context.obj({ Marked: true }));
  pdf.catalog.getOrCreateViewerPreferences().setDisplayDocTitle(true);
  const parents = new Map<PDFPage, PDFArray>();

  function element(role: string, parent: Pick<TagElement, 'ref' | 'kids'>): TagElement {
    const kids = context.obj([]) as PDFArray;
    const ref = context.register(context.obj({ Type: 'StructElem', S: role, P: parent.ref, K: kids }));
    parent.kids.push(ref);
    return { ref, kids, role: PDFName.of(role) };
  }
  const root = element('Document', { ref: structureRef, kids: rootKids });
  return {
    root,
    element: (role: string, parent: Pick<TagElement, 'ref' | 'kids'> = root) => element(role, parent),
    addPage(page: PDFPage, index: number) {
      const list = context.obj([]) as PDFArray;
      page.node.set(PDFName.of('StructParents'), PDFNumber.of(index));
      page.node.set(PDFName.of('Tabs'), PDFName.of('S'));
      parentTree.push(PDFNumber.of(index));
      parentTree.push(list);
      parents.set(page, list);
    },
    mark(page: PDFPage, target: TagTarget, draw: () => void) {
      if (target === 'Artifact') {
        page.pushOperators(beginMarkedContent('Artifact'));
        draw();
        page.pushOperators(endMarkedContent());
        return;
      }
      const list = parents.get(page)!, mcid = list.size();
      list.push(target.ref);
      target.kids.push(context.obj({ Type: 'MCR', Pg: page.ref, MCID: mcid }));
      page.pushOperators(PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence, [target.role, context.obj({ MCID: mcid }).toString()]));
      draw();
      page.pushOperators(endMarkedContent());
    },
    finish(pageCount: number) { structure.set(PDFName.of('ParentTreeNextKey'), PDFNumber.of(pageCount)); },
  };
}
