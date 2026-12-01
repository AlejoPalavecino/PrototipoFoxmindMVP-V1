import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
/** Minimal structural operations consumed by the materials/library transport. */
export interface LibraryHttpOperations {
    listMaterials(request: RequestContext, classroomId: string): Promise<unknown>;
    changeLibrary(request: RequestContext, classroomId: string, input: unknown): Promise<unknown>;
}
