'use client';
import { useEffect, useRef, useState } from 'react';
import type { ClassroomItem, HomeResponse } from '../../../../../../src/core/domain/home/home.ts';
import type { HomeClient } from '../api/home-api.ts';
import { Boton, Dialogo, TarjetasOpcion } from '../../../../../shared-ui/rediseno/index.ts';
import { learningCover } from '../../../../../shared-ui/parity-assets.ts';
export function HomeRoomPicker({data,client,title,onSelect,onClose,onUnauthorized,onClassrooms}:{
  data:HomeResponse;client?:HomeClient;title:string;onSelect:(room:ClassroomItem)=>void;onClose:()=>void;
  onUnauthorized:()=>void;onClassrooms?:()=>void;
}) {
  const source=data.modules.classrooms;
  const [items,setItems]=useState<ClassroomItem[]>(source.status==='ready'?source.items:[]);
  const [cursor,setCursor]=useState(source.status==='ready'?source.nextCursor:null);
  const [failed,setFailed]=useState(source.status==='error'),[loading,setLoading]=useState(false);
  const rooms=items.filter(item=>item.classroom.role==='teacher'&&!item.classroom.archived);
  const [selected,setSelected]=useState(rooms.length===1&&(!cursor||data.memberships?.teach===1)?rooms[0].id:'');
  const controller=useRef<AbortController|null>(null),pending=useRef(false);
  useEffect(()=>()=>controller.current?.abort(),[]);
  useEffect(()=>{
    const eligible=items.filter(item=>item.classroom.role==='teacher'&&!item.classroom.archived);
    if(!selected&&(!cursor||data.memberships?.teach===1)&&eligible.length===1)setSelected(eligible[0].id);
  },[items,cursor,selected,data.memberships?.teach]);
  async function more() {
    if(!client||pending.current)return;
    pending.current=true;setLoading(true);setFailed(false);
    const request=new AbortController();controller.current=request;
    try{
      const result=await client.page({module:'classrooms',timeZone:data.timeZone,cursor},request.signal);
      if(request.signal.aborted)return;
      if(result.subjectId!==data.subjectId){onUnauthorized();return;}
      if(result.module!=='classrooms'||result.page.status!=='ready')throw new Error();
      const page=result.page as Extract<HomeResponse['modules']['classrooms'],{status:'ready'}>;
      if(cursor&&page.nextCursor===cursor)throw new Error();
      setItems(old=>[...old,...page.items.filter(item=>!old.some(previous=>previous.id===item.id))]);
      setCursor(page.nextCursor);
    }catch(error){
      if(request.signal.aborted)return;
      if(['AUTH_REQUIRED','EMAIL_VERIFICATION_REQUIRED','FORBIDDEN'].includes((error as {code?:string}).code??'')){onUnauthorized();return;}
      if((error as {code?:string}).code==='INVALID_INPUT'){setItems([]);setSelected('');setCursor(null);}
      setFailed(true);
    }finally{pending.current=false;if(!request.signal.aborted)setLoading(false);}
  }
  const chosen=rooms.find(item=>item.id===selected);
  const pie = <>
    <Boton variante="plano" onClick={onClose}>Cancelar</Boton>
    <Boton variante="primario" disabled={!chosen||loading||failed} onClick={()=>{if(chosen)onSelect(chosen);}}>Continuar</Boton>
  </>;
  return <Dialogo titulo={title} sub="Elegí un aula para continuar." onClose={onClose} pie={pie}>
    <div className="fmr-inicio-selector" aria-busy={loading}>
      {rooms.length?<TarjetasOpcion name="home-classroom" label="Aulas activas" value={selected} onChange={setSelected}
        options={rooms.map(item=>({value:item.id,titulo:item.classroom.name,desc:`${item.classroom.division} · ${item.classroom.subject}`,
          icono:<img className="fmr-inicio-portada" src={learningCover(item.classroom.coverKey)} alt="" width="40" height="40"/>}))}/>:null}
      {!rooms.length&&!failed?<p role="status">{cursor?'Buscá más aulas disponibles.':'No tenés aulas activas disponibles.'}</p>:null}
      {failed?<p role="alert">No pudimos cargar tus aulas. <button type="button" className="fmr-enlace" disabled={loading} onClick={()=>void more()}>Reintentar</button></p>:null}
      {cursor&&!failed&&client?<Boton tamano="ch" disabled={loading} onClick={()=>void more()}>{loading?'Cargando aulas…':'Cargar más aulas'}</Boton>:null}
      {onClassrooms&&(!rooms.length||cursor&&!client)?<Boton tamano="ch" onClick={onClassrooms}>Ir a Mis aulas</Boton>:null}
    </div>
  </Dialogo>;
}
