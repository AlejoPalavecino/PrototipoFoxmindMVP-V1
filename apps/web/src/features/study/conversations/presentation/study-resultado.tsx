import { useState, type ReactNode } from 'react';
import { creationExcerpt, creationPresentation } from '../../../../../../shared-ui/creation-presentation';
import { DocumentDownloads } from '../../../../../../shared-ui/document-downloads';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { InteractiveDiagram } from '../../../../../../shared-ui/interactive-diagram';
import { Boton, CuerpoApunte, Nota, TarjetaResultado, claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';
import type { StudyCreation, StudyDetail, StudyExam } from '../../model/study-contracts.ts';
import { fichaEstudio } from '../../tools/study-tool-catalog.ts';
import { SesionesRepaso } from '../../practice/exam-planning/study-sesiones.tsx';

type Carpeta = Pick<StudyDetail['folder'], 'id' | 'name' | 'subject'>;

/** Las creaciones que se leen enteras en el chat; el resto se dibuja o muestra un extracto. */
const SE_LEEN = new Set(['EXPLANATION', 'NOTE', 'STUDY_MATERIAL', 'SUMMARY', 'REVIEW']);
export const seLeeEntera = (creation?: StudyCreation): boolean =>
  !!creation && !creation.sourceUnavailable && SE_LEEN.has(creation.kind) && !!creation.markdown.trim();

export const rutaImagen = (folderId: string, id: string) => `/api/v1/study-folders/${encodeURIComponent(folderId)}/images/${encodeURIComponent(id)}`;

/** La ilustración guardada, centrada y con su nombre al pie, sin otra caja. */
export function ImagenEstudio({ folderId, creation }: { folderId: string; creation: Pick<StudyCreation, 'id' | 'title'> }) {
  const [fallo, setFallo] = useState(false);
  if (fallo) return <Nota tono="error" rol="alert">No pudimos cargar la imagen. Volvé a abrirla para intentar de nuevo.</Nota>;
  return <figure className="fmr-res-img"><img src={rutaImagen(folderId, creation.id)} alt={creation.title} onError={() => setFallo(true)} /><figcaption>{creation.title}</figcaption></figure>;
}

/**
 * Lo que preparó una herramienta, a la vista dentro de su tarjeta y con su color: el apunte en bloques, el esquema, la imagen o los
 * momentos del repaso. Debajo van las fuentes y las acciones (`children`) y los ajustes de un toque.
 */
export function ResultadoEstudio({ id, titulo, creation, exam, carpeta, temas, onAbrir, onPracticar, onCambiar, ajustes = [], deshabilitado, frenado, children }: {
  id: string; titulo: string; creation?: StudyCreation; exam?: StudyExam; carpeta?: Carpeta; temas: ReadonlyMap<string, string>; onAbrir: () => void;
  /** «Practicar este tema», al pie de una explicación. */ onPracticar?: () => void;
  /** «Cambiar el pedido»: la herramienta como quedó. */ onCambiar?: () => void;
  /** El mismo pedido con un cambio: cada uno usa saldo. */ ajustes?: readonly { texto: string; onPedir: () => void }[];
  deshabilitado?: boolean; /** Hay otro pedido en curso: no se puede pedir otro. */ frenado?: boolean; children?: ReactNode;
}) {
  const kind = creation?.kind ?? (exam ? 'REVIEW_PLAN' : 'QUIZ'), ficha = fichaEstudio(kind);
  const card = creationPresentation(kind), entera = seLeeEntera(creation), chico = claseBoton({ tamano: 'ch' });
  const imagen = creation?.kind === 'IMAGE' && carpeta && !creation.sourceUnavailable;
  const dibujado = entera ? <CuerpoApunte markdown={creation!.markdown} />
    : creation?.kind === 'OUTLINE' && creation.diagram ? <InteractiveDiagram diagram={creation.diagram} />
      : imagen ? <ImagenEstudio folderId={carpeta.id} creation={creation} />
        : exam ? <><SesionesRepaso exam={exam} temas={temas} />
          <Nota tono="info">Vos elegís cuáles de estos momentos van a tu agenda. Podés moverlos si algún día no llegás.</Nota></>
          : undefined;
  const extracto = !dibujado && creation && !creation.sourceUnavailable ? creationExcerpt(creation.markdown) : '';
  const ruta = [carpeta?.subject, carpeta?.name].filter((paso): paso is string => Boolean(paso?.trim()));
  return <div className="fmr-foxy-creacion" data-tono={ficha?.tono ?? 'cielo'}><TarjetaResultado icono={ficha?.icono ?? card.icon} tipo={ficha?.corto ?? card.label} titulo={titulo}
    meta={exam ? [`${exam.sessions.length} ${exam.sessions.length === 1 ? 'momento' : 'momentos'}`, `${exam.sessions.reduce((total, item) => total + item.minutes, 0)} min en total`] : []}
    pie={<>
      {onPracticar && <Boton tamano="ch" variante="primario" disabled={deshabilitado} onClick={onPracticar}><FoxmindIcon name="pencil" />Practicar este tema</Boton>}
      <Boton tamano="ch" variante={onPracticar ? undefined : 'primario'} data-resultado={id} onClick={onAbrir}>
        <FoxmindIcon name={entera ? 'edit' : ficha?.icono ?? card.icon} />{entera ? 'Abrir y editar' : card.action}
      </Boton>
      {entera && <DocumentDownloads title={creation!.title} markdown={creation!.markdown} kind={card.label} meta={{ trail: ruta }} botonClase={chico} />}
      {imagen && <a className={chico} href={`${rutaImagen(carpeta.id, creation.id)}?mode=download`} download><FoxmindIcon name="download" />Descargar imagen</a>}
      {onCambiar && <Boton tamano="ch" disabled={deshabilitado} onClick={onCambiar}><FoxmindIcon name="sliders-horizontal" />Cambiar el pedido</Boton>}
    </>}>
    {dibujado ?? (extracto ? <p>{extracto}</p> : null)}
  </TarjetaResultado>
    {children}
    {ajustes.length > 0 && <div className="fmr-foxy-ajustes" role="group" aria-label="Pedile un ajuste">
      <span>Pedile un ajuste. Cada uno usa saldo de IA.</span>
      {ajustes.map(({ texto, onPedir }) => <Boton key={texto} tamano="ch" disabled={frenado} onClick={onPedir}>{texto}</Boton>)}
    </div>}
  </div>;
}
