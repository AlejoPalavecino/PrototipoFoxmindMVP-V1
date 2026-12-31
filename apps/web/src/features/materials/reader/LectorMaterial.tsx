'use client';
import { useEffect, useState } from 'react';
import type { ActivitySummary } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { Boton, ConEscuchar, HojaTipo, Panel, VistaArchivo, claseBoton, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { canPreviewMaterial } from '../api/material-preview.ts';
import { materialSize } from '../model/material-presentation.ts';
import type { MaterialsOperations } from '../model/materials-operations.ts';
import { temasRelacionados, textoLugar, tipoMaterial, usoMaterial } from '../catalog/biblioteca.ts';

/**
 * El material abierto desde la biblioteca con el rediseño (parte 5d.2): su ficha, dónde está («También en»), en qué actividades
 * se usa y cómo leerlo. Las reglas de lectura: abrir el archivo sólo si se puede
 * previsualizar, descargar si está listo y sin borrar, y las actividades vinculadas autorizadas. El docente de un aula activa,
 * además, lo relaciona con otros temas y lo retira (con «Deshacer», en la biblioteca).
 */
export function LectorMaterial({ api, room, material, onClose, onRelate, onRetirar }: {
  api: MaterialsOperations; room: Detail; material: Material; onClose: () => void; onRelate?: () => void; onRetirar?: () => void;
}) {
  const [reintento, setReintento] = useState(0);
  // Lo leído vale sólo para el material y el intento actuales; el estado cambia sólo cuando responde la red.
  const clave = `${material.id}|${(material.activityIds ?? []).join(',')}|${reintento}`;
  const [lectura, setLectura] = useState<{ clave: string; actividades: ActivitySummary[]; error: string } | null>(null);
  const actividades = lectura?.clave === clave ? lectura.actividades : [];
  const errorActividades = lectura?.clave === clave ? lectura.error : '';
  useEffect(() => {
    if (!material.activityIds?.length) return;
    const controller = new AbortController();
    void api.listActivities(room.id, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setLectura({ clave, actividades: result.filter(item => material.activityIds?.includes(item.id)), error: '' });
      })
      .catch(() => { if (!controller.signal.aborted) setLectura({ clave, actividades: [], error: 'No pudimos cargar las actividades vinculadas.' }); });
    return () => controller.abort();
  }, [api, room.id, clave, material.activityIds]);
  const textual = material.contentKind === 'TEXT';
  const descripcion = material.description ?? (textual ? null : material.body);
  const relacionados = temasRelacionados(material, room);
  const disponible = material.ready && !material.deleted;
  const visible = !textual && disponible && Boolean(material.previewable) && canPreviewMaterial(material);
  const lugar = textoLugar(material, room), unidad = room.units.findIndex(item => item.id === material.unitId);
  const archivo = [material.fileName || material.title, materialSize(material.sizeBytes)].filter(Boolean).join(' · ');
  return <Panel titulo={material.title} sub={unidad < 0 ? room.name : `${room.name} · Unidad ${unidad + 1}`} onClose={onClose} pie={disponible ? <>
    <a className={`${claseBoton({ variante: 'primario' })} fmr-bib-bajar`} href={api.fileUrl(material.fileId)} aria-label="Descargar material" target="_blank" rel="noreferrer">
      <FoxmindIcon name="download" />Descargar</a>
    {visible ? <a className={claseBoton()} href={api.fileUrl(material.fileId, true)} target="_blank" rel="noreferrer"><FoxmindIcon name="eye" />Ver completo</a> : null}
    {onRetirar ? <Boton variante="plano" onClick={onRetirar}><FoxmindIcon name="trash" />Retirar</Boton> : null}
  </> : undefined}>
    <section className="fmr-bib-lector" aria-label={`Lectura de ${material.title}`}>
      {visible ? <VistaArchivo clase="fmr-bib-hojas" titulo={material.title} extension={material.extension} href={api.fileUrl(material.fileId, true)} />
        : textual && material.body ? <ConEscuchar que="el material">
          <article className="fmr-bib-vista"><h3 className="fmr-solo-lector">Vista previa</h3><p>{material.body}</p></article></ConEscuchar>
          : <div className="fmr-bib-archivo"><HojaTipo extension={tipoMaterial(material)} />
            <span className="fmr-mini-txt"><strong>{material.fileName || material.title}</strong><small>Este formato se lee después de descargarlo.</small></span></div>}
      {descripcion ? <p>{descripcion}</p> : null}
      <dl className="fmr-datos">
        <div><dt>Archivo</dt><dd>{archivo}</dd></div>
        <div><dt>Ubicación</dt><dd>{lugar}</dd></div>
        {material.resourceUse ? <div><dt>Uso</dt><dd>{usoMaterial[material.resourceUse]}</dd></div> : null}
        {relacionados.length ? <div><dt>También en</dt><dd><ul>{relacionados.map(tema => <li key={tema.id}>{tema.nombre} <small>{tema.unidad}</small></li>)}</ul></dd></div> : null}
      </dl>
      {onRelate && disponible ? <Boton tamano="ch" className="fmr-bib-relacionar" onClick={onRelate}><FoxmindIcon name="link" />Relacionar con otros temas</Boton> : null}
      {actividades.length ? <section className="fmr-bib-usos"><h3>Se usa en</h3><ul>{actividades.map(item => <li key={item.id}>
        <span className="fmr-opcion-ic" aria-hidden="true"><FoxmindIcon name={item.type === 'ASSIGNMENT' ? 'attach' : 'list-checks'} /></span>
        <span className="fmr-mini-txt"><strong>{item.title || 'Borrador sin título'}</strong><small>{tipoActividad[item.type]}</small></span></li>)}</ul></section> : null}
      {errorActividades ? <Nota tono="error">{errorActividades}
        <Boton tamano="ch" onClick={() => setReintento(value => value + 1)}>Reintentar</Boton></Nota> : null}
    </section>
  </Panel>;
}

const tipoActividad: Record<ActivitySummary['type'], string> = { ASSIGNMENT: 'Trabajo práctico', QUESTIONNAIRE: 'Cuestionario', EVALUATION: 'Evaluación' };
