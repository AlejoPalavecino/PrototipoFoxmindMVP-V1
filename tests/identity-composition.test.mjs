import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

test('application shell preserves theme and owns route-heading focus with cleanup', () => {
  const listeners=new Map(), cleanups=[]; let callada=0;
  const heading={tabIndex:undefined,focus(options){assert.deepEqual(options,{preventScroll:true});this.focused=true;}};
  const previous={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame};
  globalThis.document={querySelector:selector=>{assert.equal(selector,'main h1');return heading;}};
  globalThis.requestAnimationFrame=callback=>callback();
  try {
    const events={on(name,handler){listeners.set(name,handler);},off(name,handler){assert.equal(listeners.get(name),handler);listeners.delete(name);}};
    const PanelDeAccesibilidad=()=>null, ProveedorLectura=()=>null, elegidas=[];
    const {ApplicationShell}=loadTsModule('apps/web/src/application/shell/ApplicationShell.tsx',{stubs:{
      react:{useEffect(callback){cleanups.push(callback());},useCallback:callback=>callback},'next/router':{useRouter:()=>({events})},
      '../accesibilidad/panel.tsx':{PanelDeAccesibilidad},'../accesibilidad/usar-preferencias.ts':{useSincronizarPreferencias(){},
        usePreferencias:()=>({preferencias:{readingSpeed:'1.25'}}),preferencias:{elegir:(...elegida)=>elegidas.push(elegida)}},
      '../../../../shared-ui/lectura/escuchar':{ProveedorLectura,lector:{detener(){callada++;}}},
    }});
    const child={synthetic:true};const tree=ApplicationShell({children:child});
    assert.equal(tree.props.className,'fmr');const lectura=tree.props.children;
    assert.equal(lectura.type,ProveedorLectura);assert.equal(lectura.props.velocidad,'1.25');
    lectura.props.onVelocidad('1.5');assert.deepEqual(elegidas,[['readingSpeed','1.5']]);
    const [pagina,panel]=lectura.props.children;assert.equal(pagina,child);assert.equal(panel.type,PanelDeAccesibilidad);
    listeners.get('routeChangeComplete')();assert.equal(heading.tabIndex,-1);assert.equal(heading.focused,true);
    assert.equal(callada,0);listeners.get('routeChangeStart')();assert.equal(callada,1,'la lectura se corta al cambiar de pantalla');
    for(const cleanup of cleanups)cleanup();assert.equal(listeners.size,0);
  } finally {Object.assign(globalThis,previous);}
});


test('application adapters expose their owning contracts and retired paths stay absent', () => {
  for(const [file,legacy,name,type,extra=[]] of [
    ['apps/web/src/application/server/identity-proxy.ts','lib/account-proxy.ts','proxyAccountRequest','function'],
    ['apps/web/src/application/server/account-page.ts','lib/page-server.ts','accountPageProps','function',['forgotPasswordRedirect','misAulasProps','aulaPageProps','foxyPageProps']],
    ['apps/web/src/application/server/token-capture.ts','lib/token-capture.ts','tokenCaptureScript','string'],
  ]) {
    const result=loadTsModule(file);
    assert.equal(typeof result[name],type);assert.deepEqual(Object.keys(result),[name,...extra]);
    assert.equal(existsSync(`apps/web/src/${legacy}`),false,legacy);
  }
});
