import { Boton, claseBoton, FoxyTrabajando, iniciales, Nota, PaginaSesion } from '../../../shared-ui/rediseno/index.ts';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useEffectEvent, useState, type ComponentProps } from 'react';
import { ArmazonRediseno } from '../application/navigation/armazon-rediseno.tsx';
import { useSaldoCompartido } from '../application/navigation/saldo-compartido.ts';
import { createAccountClient, type AccountSession } from '../features/identity/index.ts';
import { authHref } from '../application/navigation/destinations';
import { StudyError } from '../features/study/api.ts';
import { coverSubjectColor } from '../../../shared-ui/subject-color.ts';
import { SubjectColorProvider } from '../../../shared-ui/subject-color-context';
import { useStudyFolders, StudyCollectionView, StudyWizard, alTerminarAnalisis } from '../features/study/index.ts';
import { StudyWorkspace } from '../features/study/index.ts';
export function StudyScreen() {
  const router = useRouter();
  const [session, setSession] = useState<AccountSession>();
  const [wizard, setWizard] = useState(false);
  const [entryClassroomId, setEntryClassroomId] = useState<string>();
  const [entryPreview, setEntryPreview] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [retry, setRetry] = useState(0);
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;
  function onAccessError(error: unknown) {
    if (
      error instanceof StudyError &&
      (error.status === 401 || error.code === 'EMAIL_VERIFICATION_REQUIRED')
    )
      void router.replace(
        authHref(
          error.code === 'EMAIL_VERIFICATION_REQUIRED' ? 'verify-email' : 'sign-in',
          router.asPath,
        ),
      );
  }
  const folders = useStudyFolders({ folderId: id, onAccessError });
  // 11e.2: cuando termina un análisis que siguió en segundo plano, se recarga la colección para ver el borrador al día.
  useEffect(() => alTerminarAnalisis(() => setRetry(value => value + 1)), []);
  const { collection, detail, error, busy, setError, run } = folders;
  useEffect(() => {
    if (!router.isReady || id || !collection || router.query.crear !== '1') return;
    // Sin aula («Crear una carpeta de estudio») el asistente empieza en blanco; con un aula que ya no está, queda la colección.
    const classroom = collection.classrooms.find(room => room.id === router.query.aula);
    if (classroom || router.query.aula === undefined) {
      setEntryClassroomId(classroom?.id);
      setEntryPreview(false);
      setWizard(true);
    }
    void router.replace('/carpetas-de-estudio', undefined, { shallow: true });
  }, [router, id, collection]);
  const openFolders = useEffectEvent((isActive: () => boolean) => {
    setError('');
    void (async () => {
      try {
        const current = await createAccountClient().session();
        if (!isActive()) return;
        if (!current.authenticated) {
          void router.replace(authHref('sign-in', router.asPath));
          return;
        }
        if (!current.user.emailVerified) {
          void router.replace(authHref('verify-email', router.asPath));
          return;
        }
        if (current.user.accountRole !== 'student') {
          setError('Las carpetas de estudio son exclusivas de estudiantes.');
          return;
        }
        setSession(current);
        // La colección cierra el asistente antes de cargar, no después: así no cierra uno que se abrió mientras cargaba.
        if (!id) setWizard(false);
        const value = await folders.load(id, isActive);
        if (id && isActive()) setWizard(value?.folder.status === 'DRAFT');
      } catch (e) {
        if (isActive()) {
          if (
            e instanceof StudyError &&
            (e.status === 401 || e.code === 'EMAIL_VERIFICATION_REQUIRED')
          ) {
            void router.replace(
              authHref(
                e.code === 'EMAIL_VERIFICATION_REQUIRED' ? 'verify-email' : 'sign-in',
                router.asPath,
              ),
            );
            return;
          }
          setError(e instanceof Error ? e.message : 'No pudimos abrir tus carpetas.');
        }
      }
    })();
  });
  useEffect(() => {
    if (!router.isReady) return;
    let active = true;
    openFolders(() => active);
    return () => {
      active = false;
    };
  }, [router.isReady, id, retry]);
  async function cerrarSesion() {
    if (saliendo) return;
    setSaliendo(true);
    try {
      await createAccountClient().mutate('/auth/logout');
      setSession(undefined);
      void router.replace(authHref('sign-in', '/carpetas-de-estudio'));
    } catch {
      setError('No pudimos cerrar tu sesión. Intentá nuevamente.');
    } finally {
      setSaliendo(false);
    }
  }
  // 11d: la colección vive en el menú del rediseño; la carpeta, desde 11g.
  // El asistente lleva el rediseño (11e) en las dos rutas: sobre la colección y al retomar un borrador.
  const asistente = wizard && session?.authenticated && collection ? (
    <div className="fmr">
      <StudyWizard
        key={id ?? 'new-folder'}
        catalog={collection}
        initialClassroomId={id ? undefined : entryClassroomId}
        fromPreview={!id && entryPreview}
        folder={
          id && detail?.folder.id === id && detail.folder.status === 'DRAFT'
            ? detail.folder
            : undefined
        }
        onSaved={() => {
          setWizard(false);
          if (id) void router.push('/carpetas-de-estudio');
          setRetry((value) => value + 1);
        }}
        onClose={() => {
          setWizard(false);
          if (id) void router.push('/carpetas-de-estudio');
          else setRetry((value) => value + 1);
        }}
        onCreated={() => {
          setWizard(false);
          if (id) void router.push('/carpetas-de-estudio');
          setRetry((v) => v + 1);
        }}
      />
    </div>
  ) : null;
  if (session?.authenticated && collection && !id && !error)
    return (
      <>
        <Head>
          <title>Mi estudio · FoxMind</title>
        </Head>
        <ArmazonRediseno user={session.user} actual="/carpetas-de-estudio" principalId="study-main"
          onCerrarSesion={() => void cerrarSesion()} cerrando={saliendo}>
          <main id="study-main" className="fmr-coleccion-principal" tabIndex={-1}>
            <StudyCollectionView
              catalog={collection}
              onCreate={() => {
                setEntryClassroomId(undefined);
                setEntryPreview(false);
                setWizard(true);
              }}
              onStudyClassroom={(classroomId) => {
                setEntryClassroomId(classroomId);
                setEntryPreview(true);
                setWizard(true);
              }}
              onEnter={(folderId) => void router.push(`/carpetas-de-estudio/${folderId}`)}
            />
            {asistente}
          </main>
        </ArmazonRediseno>
      </>
    );
  // 11g: la carpeta también vive en el menú del rediseño. Sin sesión, la espera y los errores usan la página
  // común de sesión.
  const carpeta = !error && session?.authenticated && collection && id && !wizard && detail?.folder.id === id;
  const contenido = (
    <div className="fmr-estudio-isla">
      <main id="study-main" className={carpeta ? 'fmr-estudio-principal' : 'fmr-estudio-coleccion-pantalla'} tabIndex={-1}>
        {error && (
          <Nota tono="error" como="div">
            <p>{error}</p>
            <Boton tamano="ch" onClick={() => setRetry((v) => v + 1)}>{id ? 'Actualizar carpeta' : 'Volver a intentar'}</Boton>
          </Nota>
        )}
        {!collection ? (
          error ? null : <FoxyTrabajando titulo="Abriendo tus carpetas…" />
        ) : (
          <>
            {asistente}
            {!id || wizard ? null : carpeta ? (
              <SubjectColorProvider color={coverSubjectColor(detail.folder.bannerKey)}>
                <CarpetaConSaldo
                  selectedConversationId={typeof router.query.chat === 'string' ? router.query.chat : undefined}
                  onConversationSelect={(chat) => {
                    void router.replace({ pathname: router.pathname, query: { ...router.query, chat } }, undefined, { shallow: true, scroll: false });
                  }}
                  examId={router.query.tab === 'repaso' && typeof router.query.exam === 'string' ? router.query.exam : undefined}
                  cancelGeneration={folders.cancelGeneration}
                  identity={{
                    avatarKey: session.user.avatarKey,
                    initials: iniciales(session.user.firstName, session.user.lastName),
                    nombre: session.user.firstName,
                  }}
                  key={detail.folder.id}
                  detail={detail}
                  catalog={collection}
                  compartida={collection.items.find(item => item.id === id)?.progressShared === true}
                  busy={busy}
                  run={run}
                  onReload={folders.reload}
                />
              </SubjectColorProvider>
            ) : (
              <FoxyTrabajando titulo="Cargando carpeta…" />
            )}
          </>
        )}
      </main>
    </div>
  );
  return (
    <>
      <Head>
        <title>{carpeta ? `${detail.folder.name} · Mi estudio · FoxMind` : 'Mi estudio · FoxMind'}</title>
      </Head>
      {session?.authenticated ? (
        <ArmazonRediseno user={session.user} actual="/carpetas-de-estudio" principalId="study-main"
          onCerrarSesion={() => void cerrarSesion()} cerrando={saliendo}>{contenido}</ArmazonRediseno>
      ) : <PaginaSesion principalId="study-main" error={error}
          onReintentar={<Boton variante="primario" onClick={() => setRetry(value => value + 1)}>Volver a intentar</Boton>}
          ingresar={<Link className={claseBoton({ variante: 'plano' })} href={authHref('sign-in', '/carpetas-de-estudio')}>Iniciar sesión</Link>} />}
    </>
  );
}

/** El saldo de IA lo escucha el menú del rediseño: la carpeta lo lee de su contexto para mostrarlo en el redactor. */
function CarpetaConSaldo(props: Omit<ComponentProps<typeof StudyWorkspace>, 'saldo'>) {
  const saldo = useSaldoCompartido();
  return <StudyWorkspace {...props} saldo={saldo} />;
}
