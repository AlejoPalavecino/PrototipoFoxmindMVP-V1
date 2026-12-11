import { useEffect, useState } from 'react';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import type { LibraryProps } from '../model/library-props.ts';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { LectorMaterial } from './LectorMaterial.tsx';
export function MaterialReaderWorkspace({ api, room, targetMaterialId, materials, material, active = true, onReaderClose }: LibraryProps) {
    const [reading, setReading] = useState<Material>();
    const [loaded, setLoaded] = useState(false);
    const [dismissed, setDismissed] = useState(false);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        if (!active)
            return;
        const controller = new AbortController();
        setDismissed(false);
        setLoaded(false);
        setError('');
        setReading(undefined);
        const resolve = material ? Promise.resolve(material) : targetMaterialId
            ? api.findMaterial(room.id, targetMaterialId, { materials, signal: controller.signal })
            : Promise.resolve(undefined);
        void resolve.then(next => {
            if (controller.signal.aborted)
                return;
            setReading(next?.ready && !next.deleted ? next : undefined);
            setLoaded(true);
        }).catch(error => { if (!controller.signal.aborted)
            setError(error.message); });
        return () => controller.abort();
    }, [api, room.id, targetMaterialId, materials, material, active, retry]);
    if (!active || dismissed)
        return null;
    const close = () => { setDismissed(true); onReaderClose?.(); };
    if (reading)
        return <LectorMaterial api={api} room={room} material={reading} onClose={close}/>;
    // Lector del plan con el rediseño (7e): el mismo de la Biblioteca, sin la isla del tema anterior.
    return <Dialogo titulo={loaded ? 'Material no disponible' : 'Abriendo material'} onClose={close}
      pie={<button type="button" className={claseBoton({ variante: 'plano' })} onClick={close}>Cerrar</button>}>
    {error ? <p className="fmr-aula-aviso" data-tipo="error" role="alert">{error} <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })}
      onClick={() => setRetry(value => value + 1)}>Reintentar</button></p>
            : loaded ? <p>El material ya no está disponible para tu cuenta.</p> : <p role="status">Cargando material…</p>}
  </Dialogo>;
}
