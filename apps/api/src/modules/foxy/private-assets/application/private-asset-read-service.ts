import type { FoxyUnitOfWork } from '../../application/ports.ts';
import type { FoxyPrivateAssetReadRepositoryPort } from './ports.ts';
import { assetUuid } from '../../../../../../../src/core/domain/foxy/asset-validation.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export function createFoxyPrivateAssetReadService(options: { uow: FoxyUnitOfWork; assets: FoxyPrivateAssetReadRepositoryPort }) {
  return { inspect(request: RequestContext, assetId: string) { const id = assetUuid(assetId); return options.uow.run(request, false, (tx, actor) => options.assets.inspect(tx, actor.id, id)); } };
}
