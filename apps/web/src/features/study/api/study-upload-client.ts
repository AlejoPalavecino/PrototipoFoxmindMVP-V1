import type { CsrfTokenSource } from '../../../../../../src/core/contracts/csrf.ts';
import {
  fetchCsrfToken,
  fetchJson,
  tokenFromSource,
  withTimeout,
  type HttpFailure,
} from '../../../../../../src/core/http/request.ts';
export type StudyUploadStatus={id:string;name:string;ready:boolean;validation:string;scan:string;rejectionCode:string|null};

const sessionChanged='Tu sesión cambió. Volvé a iniciar sesión.';
const sessionFailure:HttpFailure<Error>=()=>new Error(sessionChanged);

export async function studyUploadRequest(path:string,method='GET',body?:BodyInit,signal?:AbortSignal,csrf?:CsrfTokenSource):Promise<StudyUploadStatus>{
  const headers:Record<string,string>={};
  const requestSignal=withTimeout(signal,65000);
  if(method!=='GET'){
    headers['X-CSRF-Token']=csrf?await tokenFromSource(csrf,requestSignal,sessionFailure)
      :await fetchCsrfToken(fetch,{signal:requestSignal,failure:sessionFailure});
    headers['Content-Type']=method==='PUT'?'application/octet-stream':'application/json';
  }
  return fetchJson<StudyUploadStatus,Error>(fetch,'/api/v1/study-folders'+path,{method,body,headers},{signal:requestSignal,
    failure:(_status,code)=>{
      if(code==='CSRF_INVALID')csrf?.invalidate();
      return new Error(code==='QUOTA_EXCEEDED'
        ?'No hay espacio disponible para este archivo.'
        :method==='PUT'&&code==='SERVICE_UNAVAILABLE'
          ?'No pudimos terminar de revisar el archivo. Volvé a intentar en unos minutos.':'No pudimos validar el archivo. Revisá su formato y volvé a intentar.');
    }});
}
