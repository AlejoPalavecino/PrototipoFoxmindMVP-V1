import test from 'node:test';
import assert from 'node:assert/strict';
import {createClassroomClient} from '../apps/web/src/application/transport/classroom-client.ts';
import {createFileClient} from '../apps/web/src/features/files/api/client.ts';
import {studyUploadRequest} from '../apps/web/src/features/study/api/study-upload-client.ts';
test('plan y biblioteca aceptan Office aprobado y bloquean documentos mayores a 20 MB antes de subir', async () => {
 const calls=[];
 const api=createClassroomClient({csrfToken:async()=> 'csrf', fetch:async(path, options)=>{calls.push({path,options});return Response.json(path.endsWith('/files')?{id:'f'}:{id:'f',ready:true});}});
 for(const extension of ['pdf','doc','docx','ppt','pptx']) {
  await api.upload('draft',new File(['x'],`plan.${extension}`));
  await api.uploadClassroom('room',new File(['x'],`material.${extension}`),'material');
  const before=calls.length;
  await assert.rejects(api.uploadClassroom('room',{name:`material.${extension}`,size:20_000_001},'material'),{code:'MATERIAL_FILE_TOO_LARGE'});
  assert.equal(calls.length,before);
 }
 await assert.rejects(api.upload('draft',new File(['x'],'plan.docm')),{code:'FILE_TYPE_NOT_ALLOWED'});
});

test('una revisión que no termina invita a reintentar, y un archivo rechazado sigue pidiendo otro', async () => {
 const client=code=>createClassroomClient({csrfToken:async()=> 'csrf', fetch:async path=>path.endsWith('/files')
  ?Response.json({id:'f'}):Response.json({error:{code}},{status:code==='FILE_REJECTED'?422:503,headers:{'retry-after':'5'}})});
 const file=new File(['x'],'apunte.pdf'), editor={token:'a'.repeat(43),epoch:'1'};
 const uploads=api=>[api.upload('draft',file),api.uploadClassroom('room',file,'material'),api.uploadInstruction('room','activity',file),api.uploadAttachment('room','attempt',file,editor)];
 for(const pending of uploads(client('SERVICE_UNAVAILABLE')))
  await assert.rejects(pending,{code:'FILE_REVIEW_UNAVAILABLE',status:503,message:/No pudimos terminar de revisar el archivo\. Volvé a intentar/});
 for(const pending of uploads(client('FILE_REJECTED'))) await assert.rejects(pending,{code:/^(MATERIAL_)?FILE_REJECTED$/,status:422});

 const files=createFileClient(async path=>path.endsWith('/auth/csrf')?Response.json({csrfToken:'csrf'}):Response.json({error:{code:'SERVICE_UNAVAILABLE'}},{status:503}));
 const id='11111111-1111-4111-8111-111111111111';
 await assert.rejects(files.send(id,file),{code:'FILE_REVIEW_UNAVAILABLE'});
 await assert.rejects(files.begin({kind:'classroom',id,purpose:'material'},file),{code:'SERVICE_UNAVAILABLE'});
});

test('Mi estudio y los adjuntos del chat explican que la revisión no terminó', async t => {
 t.mock.method(globalThis,'fetch',async path=>String(path).includes('csrf')?Response.json({csrfToken:'csrf'}):Response.json({error:{code:'SERVICE_UNAVAILABLE'}},{status:503}));
 const file=new File(['x'],'apunte.pdf'), message=/No pudimos terminar de revisar el archivo/;
 // The chat client keeps the fetch it finds when it loads, so it is loaded after the replacement.
 const {requestChatAttachment}=await import('../apps/web/src/shared/chat-attachments.ts');
 await assert.rejects(studyUploadRequest('/folder/uploads/file','PUT',file),message);
 await assert.rejects(studyUploadRequest('/folder/uploads/file'),/No pudimos validar el archivo/);
 await assert.rejects(requestChatAttachment('/chat','PUT',AbortSignal.timeout(5000),file),message);
 await assert.rejects(requestChatAttachment('/chat','DELETE',AbortSignal.timeout(5000)),/No pudimos completar el cambio/);
});
