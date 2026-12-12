import surface from '../src/application/academic-classrooms-surface.module.css';
import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { ClassroomView } from '../src/application/academic-ClassroomView.tsx';
import { classroomClient, id } from '../fixtures/classroom-data';
import { literatureClient } from '../fixtures/literature-data';
import { redesignClient } from '../fixtures/redesign-client';

export default function ClassroomFixture() {
  const router = useRouter(), mode = String(router.query.mode ?? 'teacher');
  const api = useMemo(() => mode === 'interactive' ? redesignClient() : mode === 'literature' ? literatureClient() : classroomClient(mode), [mode]);
  return <div className={`fmr-h-app fm3-classrooms classroom-interior-reference ${surface.scope}`} data-qa-fixture="true">
    <main id="classroom-main" className="fmr-h-main"><ClassroomView key={mode} id={id} api={api} initialCode={mode === 'literature' ? 'LIT-DM26' : '012345'} onExit={() => void router.push('/mis-aulas')} onMembershipEnded={() => void router.push('/mis-aulas')} /></main>
  </div>;
}
