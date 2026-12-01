import type { FoxyCreationRepositoryPort } from './ports.ts';
import type { FoxyUnitOfWork } from '../../application/ports.ts';
import { creationOptions } from '../../domain/catalog-input.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export function createFoxyCreationService(options: {uow: FoxyUnitOfWork; creations: FoxyCreationRepositoryPort}) {
  return {async list(request: RequestContext,input: unknown) {
    const page=creationOptions(input);
    return options.uow.run(request,false,(tx,actor)=>options.creations.listPage(tx,actor.id,page));
  }};
}
