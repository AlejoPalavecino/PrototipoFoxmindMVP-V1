import { useEffect, useState } from 'react';
import { ChatByline } from '../../../../../shared-ui/FoxyChatLayout';
import { tiempoEspera } from '../../../../../shared-ui/rediseno/texto.ts';
import styles from '../workspace/foxy-workspace.module.css';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';


/**
 * Waiting card. For generated creations it lists only stages the server state proves: sent, queued, preparing.
 * It never shows a percentage because the provider does not report one.
 */
export function FoxyWait({ title, generating=false, queued=false, sending=false, since, onStop, disabled, partialText }: {title:string;generating?:boolean;queued?:boolean;sending?:boolean;since?:string;onStop?:()=>void;disabled?:boolean;partialText?:string}){
  const [delayed,setDelayed]=useState(false);
  const [mountedAt]=useState(()=>Date.now());
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{const timer=setTimeout(()=>setDelayed(true),12000);return()=>clearTimeout(timer);},[]);
  useEffect(()=>{if(!generating||partialText)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[generating,partialText]);
  const sentAt=since?Date.parse(since):NaN;
  const startedAt=Number.isFinite(sentAt)&&sentAt<=now&&now-sentAt<3600000?sentAt:mountedAt;
  const elapsed=generating&&!partialText?tiempoEspera(startedAt,now):'';
  const step=sending?0:queued?1:2;
  const stages=[{label:sending?'Enviando tu pedido':'Pedido recibido'},{label:'En cola'},{label:'Preparando la propuesta'}];
  return <div className={partialText ? styles.answer + ' fmr-foxy-espera-parcial' : `fmr-foxy-espera ${generating?'fmr-foxy-espera-genera':''}`}>
    {partialText ? <><ChatByline/><p role="status" aria-live="polite">Foxy está escribiendo…</p>
      <p className={styles.partialText}>{partialText}</p></> : <>
    <img src="/brujula/foxy-logotipo-redondo.webp" alt="" width={36} height={36}/>
    {!generating&&<span className="fmr-foxy-espera-giro" aria-hidden="true"/>}
    <div role="status" aria-live="polite">{generating&&<span className="fmr-foxy-espera-autor">Foxy está preparando tu propuesta</span>}<strong>{title}</strong>
      {generating&&<ol className="fmr-foxy-espera-pasos" aria-label="Etapas de la propuesta">
        {stages.map((stage,index)=><li key={index} data-state={index<step?'done':index===step?'current':'pending'} aria-current={index===step?'step':undefined}>{stage.label}</li>)}
      </ol>}
      <small>{delayed?'Está tardando más de lo habitual. Seguimos esperando la respuesta.':generating?'Podés seguir en este chat. La propuesta queda acá para revisarla.':'Un momento para preparar una respuesta.'}</small>
    </div>
    {elapsed&&<span className="fmr-foxy-espera-tiempo">{elapsed}</span>}</>}{onStop&&<button className={claseBoton({ tamano: 'ch' })} type="button" disabled={disabled} onClick={onStop}>Detener</button>}
  </div>;
}
