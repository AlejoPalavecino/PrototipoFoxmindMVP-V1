import test from 'node:test';
import assert from 'node:assert/strict';
import {componentWithPorts} from './foxmind-3d-flows-loader.test.mjs';
import {descendants,hookView} from './agenda-ui-helpers.test.mjs';

const label=node=>Array.isArray(node.props.children)?node.props.children.filter(x=>typeof x==='string').join(''):node.props.children;
const button=(tree,text)=>descendants(tree,node=>node.type==='button'&&label(node)===text)[0];
const practice={id:'p',title:'Práctica real',status:'ACTIVE',questions:[{id:'q1',prompt:'Primera pregunta',type:'SINGLE',options:[{id:'a',text:'Primera opción'}]},{id:'q2',prompt:'Segunda pregunta',type:'DEVELOPMENT'}],answers:{q1:['a']}};
const previousWindow=globalThis.window;
test.before(()=>{globalThis.window={addEventListener(){},removeEventListener(){}};});
test.after(()=>{globalThis.window=previousWindow;});

test('la práctica muestra una pregunta por vez y revisar conserva las respuestas',async()=>{
 const {StudyPracticeView}=componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx',{});
 const calls=[];const view=hookView(StudyPracticeView,{practice,busy:false,run:async(...args)=>calls.push(args),onDirtyChange(){},onNewAttempt:async()=>{},onClose(){}});
 try{await view.flush();
  assert.equal(descendants(view.tree,node=>node.type==='fieldset').length,1);
  button(view.tree,'Siguiente pregunta').props.onClick();await view.flush();
  assert.equal(descendants(view.tree,node=>node.type==='textarea').length,1);
  button(view.tree,'Revisar').props.onClick();await view.flush();
  assert.equal(descendants(view.tree,node=>node.type==='h2'&&node.props.children==='Revisá tus respuestas').length,1);
  assert.equal(button(view.tree,'Finalizar').props.disabled,true);
  assert.deepEqual(calls,[]);
 }finally{view.close();}
});

test('un quiz anterior muestra su explicación general cuando ya se confirmó una respuesta', async () => {
  const { StudyPracticeView } = componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx', {});
  const legacy = { ...practice, kind: 'QUIZ', confirmedQuestionIds: ['q1'],
    questions: [{ ...practice.questions[0], correctOptionIds: ['a'], explanation: 'Explicación guardada de la consigna.' }] };
  const view = hookView(StudyPracticeView, { practice: legacy, busy: false, run: async () => assert.fail('reabrir no pide IA'),
    onDirtyChange() {}, onNewAttempt: async () => {} });
  try {
    await view.flush();
    assert.ok(descendants(view.tree, node => node.type?.name === 'FoxyMarkdown' && node.props.markdown === legacy.questions[0].explanation).length);
  } finally { view.close(); }
});

test('finalizar exige confirmación y guarda antes de cerrar el intento',async()=>{
 const {StudyPracticeView}=componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx',{});
 const calls=[];const view=hookView(StudyPracticeView,{practice:{...practice,answers:{q1:['a'],q2:'Respuesta guardada'}},busy:false,run:async(...args)=>calls.push(args),onDirtyChange(){},onNewAttempt:async()=>{},onClose(){}});
 try{await view.flush();button(view.tree,'Siguiente pregunta').props.onClick();await view.flush();button(view.tree,'Revisar').props.onClick();await view.flush();button(view.tree,'Finalizar').props.onClick();await view.flush();
  assert.deepEqual(calls,[]);
  const confirm=descendants(view.tree,node=>node.type?.name==='StudyConfirmation')[0];assert.ok(confirm);
  await confirm.props.onConfirm();
  assert.equal(calls[0][0],'SAVE_ANSWERS');assert.equal(calls[1][0],'FINALIZE_PRACTICE');assert.equal(calls[2][0],'RETRY_FEEDBACK');
 }finally{view.close();}
});

test('la práctica objetiva finalizada muestra corrección sin una devolución orientativa pendiente',async()=>{
 const {StudyPracticeView}=componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx',{});
 const objective={...practice,status:'FINALIZED',questions:[practice.questions[0]],result:{questions:[{id:'q1',score:1,explanation:'Respuesta correcta'}]},feedback:{status:'PENDING'}};
 const view=hookView(StudyPracticeView,{practice:objective,busy:false,run:async()=>assert.fail('leer no pide IA'),onDirtyChange(){},onNewAttempt:async()=>{}});
 try{await view.flush();const markdown=descendants(view.tree,node=>node.type?.name==='FoxyMarkdown').map(node=>node.props.markdown).join('\n');assert.match(markdown,/Pregunta 1: Correcta/);assert.doesNotMatch(markdown,/devolución.*pendiente|devolución.*no está disponible/iu);assert.equal(button(view.tree,'Reintentar devolución'),undefined);}finally{view.close();}
});

test('la devolución de desarrollo sólo permite reintentar mientras no esté completa',async()=>{
 const {StudyPracticeView}=componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx',{});
 for(const status of ['PENDING','COMPLETE']){
  const calls=[],mixed={...practice,status:'FINALIZED',answers:{q1:['a'],q2:'Mi explicación'},result:{questions:[{id:'q1',score:1},{id:'q2',score:null}]},feedback:{status,...(status==='COMPLETE'?{markdown:'Orientación real guardada'}:{})}};
  const view=hookView(StudyPracticeView,{practice:mixed,busy:false,run:async(...args)=>calls.push(args),onDirtyChange(){},onNewAttempt:async()=>{}});
  try{await view.flush();const retry=button(view.tree,'Reintentar devolución');if(status==='PENDING'){assert.ok(retry);await retry.props.onClick();assert.equal(calls[0][0],'RETRY_FEEDBACK');}else{assert.equal(retry,undefined);assert.ok(descendants(view.tree,node=>node.type?.name==='FoxyMarkdown'&&node.props.markdown==='Orientación real guardada').length);}}finally{view.close();}
 }
});

test('la devolución informa ocupación, plazo o cuota sin sugerir guardar de nuevo la práctica finalizada', async () => {
  const { StudyPracticeView } = componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx', {});
  const { StudyError } = componentWithPorts('apps/web/src/features/study/api/study-error.ts', {});
  for (const [code, status, explanation] of [
    ['AI_BUSY', 503, /ocupado/i],
    ['AI_TIMEOUT', 504, /tiempo/i],
    ['AI_RATE_LIMITED', 429, /cuota/i],
  ]) {
    const failure = new StudyError(code, status);
    assert.match(failure.message, explanation);
    for (const automatic of [true, false]) {
      const mixed = { ...practice, status: automatic ? 'ACTIVE' : 'FINALIZED',
        answers: { q1: ['a'], q2: 'Explicación' }, feedback: { status: 'PENDING' } };
      const calls = [];
      const view = hookView(StudyPracticeView, {
        practice: mixed, busy: false,
        run: async action => { calls.push(action); if (action === 'RETRY_FEEDBACK') throw failure; },
        onDirtyChange() {}, onNewAttempt: async () => {},
      });
      try {
        await view.flush();
        if (automatic) {
          button(view.tree, 'Siguiente pregunta').props.onClick(); await view.flush();
          button(view.tree, 'Revisar').props.onClick(); await view.flush();
          button(view.tree, 'Finalizar').props.onClick(); await view.flush();
          await descendants(view.tree, node => node.type?.name === 'StudyConfirmation')[0].props.onConfirm();
        } else {
          await button(view.tree, 'Reintentar devolución').props.onClick();
        }
        await view.flush();
        const alerts = descendants(view.tree, node => node.type?.name === 'Nota');
        assert.ok(alerts.some(node => typeof node.props.children === 'string' &&
          explanation.test(node.props.children) && /respuestas.*guardadas/i.test(node.props.children)));
        assert.equal(button(view.tree, 'Reintentar guardado'), undefined);
        assert.equal(calls.at(-1), 'RETRY_FEEDBACK');
      } finally {
        view.close();
      }
    }
  }
});

// F1: verdadero o falso justificado, «no estoy seguro», modo de corrección y devolución por niveles.
const tfPractice={id:'f1',title:'Práctica F1',status:'ACTIVE',kind:'EXERCISE',settings:{difficulty:'MEDIUM',correctionMode:'END',questionTypes:['TRUE_FALSE','DEVELOPMENT_LONG']},
 questions:[{id:'tf',topicId:'t1',prompt:'La membrana rodea la célula.',type:'TRUE_FALSE',options:[{id:'true',text:'Verdadero'},{id:'false',text:'Falso'}]},
  {id:'dl',topicId:'t1',prompt:'Relacioná membrana y transporte.',type:'DEVELOPMENT',length:'LONG'}]};
test('F1: verdadero o falso pide justificación, «no estoy seguro» se guarda y la corrección al final no confirma',async()=>{
 const {StudyPracticeView}=componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx',{});
 const calls=[];const view=hookView(StudyPracticeView,{practice:tfPractice,busy:false,run:async(...args)=>calls.push(args),onDirtyChange(){},onNewAttempt:async()=>{},onClose(){}});
 try{await view.flush();
  const radios=descendants(view.tree,node=>node.type==='input'&&node.props.type==='radio');
  assert.equal(radios.length,2);radios[1].props.onChange({target:{checked:true}});await view.flush();
  assert.equal(button(view.tree,'Confirmar respuesta'),undefined,'la corrección al final no confirma pregunta por pregunta');
  const justification=descendants(view.tree,node=>node.type==='textarea'&&node.props.maxLength===5000)[0];
  justification.props.onChange({target:{value:'No la rodea.'}});await view.flush();
  descendants(view.tree,node=>node.type==='input'&&node.props.type==='checkbox')[0].props.onChange({target:{checked:true}});await view.flush();
  button(view.tree,'Siguiente pregunta').props.onClick();await view.flush();
  assert.equal(descendants(view.tree,node=>node.type==='textarea'&&node.props.maxLength===20000)[0].props.rows,12,'el desarrollo extenso ofrece más espacio');
  button(view.tree,'Revisar').props.onClick();await view.flush();
  button(view.tree,'Finalizar').props.onClick();await view.flush();
  await descendants(view.tree,node=>node.type?.name==='StudyConfirmation')[0].props.onConfirm();
  const saved=calls.find(call=>call[0]==='SAVE_ANSWERS')[1];
  assert.deepEqual(saved,{practiceId:'f1',answers:{tf:['false']},justifications:{tf:'No la rodea.'},unsureQuestionIds:['tf']});
  assert.deepEqual(calls.map(call=>call[0]).slice(-2),['FINALIZE_PRACTICE','RETRY_FEEDBACK'],'la justificación pide devolución aunque no haya desarrollo respondido');
 }finally{view.close();}
});
test('F1: la devolución por niveles muestra nivel, tipo de error, cita y criterios, sin nota',async()=>{
 const {StudyPracticeView}=componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx',{});
 const finished={...tfPractice,status:'FINALIZED',answers:{tf:['false'],dl:'La membrana deja pasar sustancias.'},justifications:{tf:'No la rodea.'},unsureQuestionIds:['tf'],
  questions:[{...tfPractice.questions[0],correctOptionIds:['true'],explanation:'La fuente lo afirma.'},{...tfPractice.questions[1],criteria:['Nombra la membrana.','Explica el transporte.']}],
  result:{questions:[{id:'tf',topicId:'t1',score:0},{id:'dl',topicId:'t1',score:null}]},
  feedback:{status:'COMPLETE',orientative:true,markdown:'Resumen.',evaluations:[
   {questionId:'tf',level:'REVIEW',errorType:'CONCEPT',strengths:'',missing:'La fuente dice que la rodea.',nextTime:'Releé la definición.',sourceRef:{id:'s1',version:'v1'},sourceQuote:'Las células poseen membrana.'},
   {questionId:'dl',level:'PARTIAL',errorType:'INCOMPLETE',strengths:'Nombra la membrana.',missing:'Falta el transporte.',nextTime:'Explicá cómo pasan las sustancias.',sourceRef:{id:'s1',version:'v1'},sourceQuote:'El transporte atraviesa la membrana.'}]}};
 const view=hookView(StudyPracticeView,{practice:finished,busy:false,run:async()=>assert.fail('leer no pide IA'),onDirtyChange(){},onNewAttempt:async()=>{}});
 try{await view.flush();
  const evaluations=descendants(view.tree,node=>node.type?.name==='Evaluation');
  assert.deepEqual(evaluations.map(node=>node.props.evaluation.questionId),['tf','dl']);
  const text=JSON.stringify([view.tree,evaluations.map(node=>node.type(node.props))],(key,value)=>key==='_owner'||key==='ref'?undefined:value);
  for(const expected of ['Para revisar','Tipo de error: ','Concepto','Parcial','Respuesta incompleta','Lo que faltó: ','Las células poseen membrana.','Tu justificación: ','No la rodea.','Explica el transporte.','Marcaste «no estoy seguro»'])
   assert.ok(text.includes(expected),`muestra ${expected}`);
  assert.doesNotMatch(text,/\/10|nota:/iu);
  assert.equal(button(view.tree,'Reintentar devolución'),undefined);
  assert.equal(descendants(view.tree,node=>node.props?.className==='study-practice-orientation').length,0,'con evaluaciones no repite el resumen en texto');
 }finally{view.close();}
});
