import { assetUuid, parseEditFoxyPrivateAsset } from '../../../../../../../src/core/domain/foxy/asset-validation.ts';
import type { FoxyUnitOfWork } from '../../application/ports.ts';
import type { FoxyPrivateAssetEditorialRepositoryPort, FoxyPrivateAssetReadRepositoryPort } from './ports.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export function createFoxyPrivateAssetEditorialService(options: { uow: FoxyUnitOfWork; assets: FoxyPrivateAssetEditorialRepositoryPort; reads: FoxyPrivateAssetReadRepositoryPort }) {
  return { async edit(request: RequestContext, assetId: string, input: unknown) {
    const id = assetUuid(assetId), command = parseEditFoxyPrivateAsset(input);
    return options.uow.run(request,true,async(tx,actor)=>{
      const receipt = await options.assets.edit(tx,actor.id,id,command);
      return { ...await options.reads.inspect(tx,actor.id,id), receipt };
    });
  } };
}
