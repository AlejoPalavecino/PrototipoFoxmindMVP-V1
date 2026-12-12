import surface from "../src/application/academic-classrooms-surface.module.css";
import {useMemo} from 'react';
import {useRouter} from 'next/router';
import { Wizard } from '../src/application/academic-Wizard.tsx';
import {classroomClient,draft,id} from './classroom-data';
export default function Fixture() {
  const router=useRouter(),api=useMemo(()=>classroomClient('populated'),[]);
  const prepared=router.query.mode==='prepared';
  const initial=prepared?{...draft,payload:{...draft.payload,planFileId:id}}:draft;
  return <div className={`fmr-h-app fm3-classrooms ${surface.scope}`}><main className="fmr-h-main"><Wizard key={String(prepared)} api={api} draft={initial} onExit={()=>void router.push('/')} onPublished={()=>{}}/></main></div>;
}
