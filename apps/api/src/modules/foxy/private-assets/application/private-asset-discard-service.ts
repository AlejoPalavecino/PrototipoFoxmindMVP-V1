import type { FoxyUnitOfWork } from '../../application/ports.ts';
import type { FoxyPrivateAssetDiscardRepositoryPort } from './ports.ts';
import { assetUuid, parseDiscardFoxyPrivateAsset } from '../../../../../../../src/core/domain/foxy/asset-validation.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export function createFoxyPrivateAssetDiscardService(options: { uow: FoxyUnitOfWork; assets: FoxyPrivateAssetDiscardRepositoryPort }) {
  return { async discard(request: RequestContext, assetId: string, input: unknown) {
    const id = assetUuid(assetId), command = parseDiscardFoxyPrivateAsset(input);
    return options.uow.run(request, true, (tx, actor) => options.assets.discard(tx, actor.id, id, command));
  } };
}
