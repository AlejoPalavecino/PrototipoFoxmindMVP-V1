import type { EditFoxyPrivateAsset, FoxyPrivateAssetEditReceipt, DiscardFoxyPrivateAsset, FoxyPrivateAssetDiscardReceipt, FoxyPrivateAssetInspection, FoxyPrivateAssetReadDescriptor } from '../../../../../../../src/core/domain/foxy/asset.ts';
import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
export interface FoxyPrivateAssetEditorialRepositoryPort {
    edit(tx: SqlTransaction, ownerId: string, assetId: string, command: EditFoxyPrivateAsset): Promise<FoxyPrivateAssetEditReceipt>;
}
export interface FoxyPrivateAssetDiscardRepositoryPort {
    discard(tx: SqlTransaction, ownerId: string, assetId: string, command: DiscardFoxyPrivateAsset): Promise<FoxyPrivateAssetDiscardReceipt>;
}
export interface FoxyPrivateAssetReadRepositoryPort {
    inspect(tx: SqlTransaction, ownerId: string, assetId: string): Promise<FoxyPrivateAssetInspection>;
    describe(tx: SqlTransaction, ownerId: string, assetId: string): Promise<FoxyPrivateAssetReadDescriptor>;
}
