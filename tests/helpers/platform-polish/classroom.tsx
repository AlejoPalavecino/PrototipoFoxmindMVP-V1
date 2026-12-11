import surface from '../src/application/academic-classrooms-surface.module.css';
import {useMemo} from 'react';
import {useRouter} from 'next/router';
import {ClassroomView} from '../src/application/academic-ClassroomView.tsx';
import {classroomClient,id} from './classroom-data';
export default function Fixture() {
  const router=useRouter(),mode=String(router.query.mode??'teacher');
  const api=useMemo(()=>classroomClient(mode),[mode]);
  return <div className={`fmr-h-app fm3-classrooms ${surface.scope}`}>    <main className="fmr-h-main"><ClassroomView key={mode} id={id} api={api} initialCode={null} onExit={()=>void router.push('/mis-aulas')}/></main></div>;
}
