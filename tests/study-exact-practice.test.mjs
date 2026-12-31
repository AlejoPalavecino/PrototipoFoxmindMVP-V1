import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {componentWithPorts} from './foxmind-3d-flows-loader.test.mjs';
import {descendants,hookView} from './agenda-ui-helpers.test.mjs';
import {loadTsModule} from './helpers/load-ts-module.mjs';

const label=node=>Array.isArray(node.props.children)?node.props.children.filter(x=>typeof x==='string').join(''):node.props.children;
const button=(tree,text)=>descendants(tree,node=>node.type==='button'&&label(node)===text)[0];
const practice={id:'p',title:'Práctica real',status:'ACTIVE',questions:[{id:'q1',prompt:'Primera pregunta',type:'SINGLE',options:[{id:'a',text:'Primera opción'}]},{id:'q2',prompt:'Segunda pregunta',type:'DEVELOPMENT'}],answers:{q1:['a']}};
const previousWindow=globalThis.window;
test.before(()=>{globalThis.window={addEventListener(){},removeEventListener(){}};});
test.after(()=>{globalThis.window=previousWindow;});

const abrir=(props)=>{const {StudyPracticeView}=componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx',{});
 return hookView(StudyPracticeView,{busy:false,onDirtyChange(){},onNewAttempt:async()=>{},onClose(){},...props});};
const tocar=async(view,texto)=>{const uno=button(view.tree,texto);assert.ok(uno,`está «${texto}»`);const hecho=uno.props.onClick();await view.flush();await hecho;await new Promise(resolve=>setTimeout(resolve,5));await view.flush();};
const titulo=(tree,texto)=>descendants(tree,node=>node.type==='h3'&&node.props.children===texto).length;
const lectura=(practice,props={})=>{const {InformePractica}=loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-informe.tsx');
 return renderToStaticMarkup(createElement(InformePractica,{practice,practices:[practice],topics:[],...props})).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');};

test('la práctica muestra una pregunta por vez y revisar conserva las respuestas',async()=>{
 const calls=[],view=abrir({practice,run:async(...args)=>calls.push(args)});
 try{await view.flush();
  assert.equal(descendants(view.tree,node=>node.type==='fieldset').length,1);
  assert.equal(descendants(view.tree,node=>node.type==='textarea').length,1,'sigue en la primera sin responder');
  await tocar(view,'Atrás');
  assert.equal(descendants(view.tree,node=>node.type==='input'&&node.props.type==='radio')[0].props.checked,true,'lo respondido se conserva');
  await tocar(view,'Siguiente pregunta');await tocar(view,'Revisar todo');
  assert.equal(titulo(view.tree,'Te falta una'),1);
  await tocar(view,'Ver cómo me fue');
  assert.equal(descendants(view.tree,node=>node.type==='textarea').length,1,'terminar lleva a la que falta');
  assert.ok(descendants(view.tree,node=>node.props.role==='alert'&&node.props.children==='Te falta responder esta pregunta para terminar.').length);
  assert.deepEqual(calls,[]);
 }finally{view.close();}
});

test('un quiz anterior muestra su explicación general cuando ya se confirmó una respuesta', () => {
  const { renderStudyPracticeQuestion } = loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-question.tsx');
  const html = renderToStaticMarkup(renderStudyPracticeQuestion({ question: { ...practice.questions[0], correctOptionIds: ['a'], explanation: 'Explicación guardada de la consigna.' },
    index: 0, total: 2, busy: false, checked: true, heading: { current: null }, answers: { q1: ['a'] }, change() {} }));
  assert.match(html, /<strong>Bien\.<\/strong>.*Explicación guardada de la consigna\./s);
});

test('terminar guarda antes de cerrar el intento, pide la devolución y avisa que ya está el informe',async()=>{
 const calls=[],terminadas=[],view=abrir({practice:{...practice,answers:{q1:['a'],q2:'Respuesta guardada'}},run:async(...args)=>calls.push(args),onTerminada:id=>terminadas.push(id)});
 try{await view.flush();await tocar(view,'Siguiente pregunta');await tocar(view,'Revisar todo');
  assert.equal(titulo(view.tree,'Respondiste todo'),1);assert.deepEqual(calls,[]);
  assert.ok(descendants(view.tree,node=>node.type==='p'&&node.props.role==='status'&&node.props.children==='Foxy lee lo que escribiste. Usa saldo de IA.').length,'avisa antes de usar saldo');
  await tocar(view,'Ver cómo me fue');
  assert.deepEqual(calls.map(call=>call[0]),['SAVE_ANSWERS','FINALIZE_PRACTICE','RETRY_FEEDBACK']);
  assert.deepEqual(calls[1][1],{practiceId:'p',confirmedEmpty:false});assert.deepEqual(terminadas,['p']);
 }finally{view.close();}
});

test('la práctica objetiva finalizada muestra corrección sin una devolución orientativa pendiente',()=>{
 const objective={...practice,status:'FINALIZED',questions:[practice.questions[0]],result:{questions:[{id:'q1',score:1,explanation:'Respuesta correcta'}]},feedback:{status:'PENDING'}};
 const texto=lectura(objective,{onDevolucion(){}});
 assert.match(texto,/1 de 1/);assert.match(texto,/Primera pregunta Correcta/);assert.doesNotMatch(texto,/devolución/iu,'sin texto propio no hay nada para que lea Foxy');
});

test('la devolución de desarrollo sólo permite pedirla mientras no esté completa',()=>{
 for(const status of ['PENDING','COMPLETE']){
  const mixed={...practice,status:'FINALIZED',answers:{q1:['a'],q2:'Mi explicación'},result:{questions:[{id:'q1',score:1},{id:'q2',score:null}]},feedback:{status,...(status==='COMPLETE'?{markdown:'Orientación real guardada'}:{})}};
  const texto=lectura(mixed,{onDevolucion(){}});
  if(status==='PENDING'){assert.match(texto,/Falta la devolución de lo que escribiste\. Pedir la devolución/);assert.match(lectura(mixed,{leyendo:true}),/Foxy está leyendo lo que escribiste\./);}
  else{assert.doesNotMatch(texto,/Pedir la devolución/);assert.match(texto,/Orientación real guardada/);}
 }
});

test('la devolución informa ocupación, plazo o cuota sin sugerir guardar de nuevo la práctica finalizada', async () => {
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
      const view = abrir({ practice: mixed, run: async action => { calls.push(action); if (action === 'RETRY_FEEDBACK') throw failure; } });
      try {
        await view.flush();
        if (automatic) {
          await tocar(view, 'Siguiente pregunta'); await tocar(view, 'Revisar todo'); await tocar(view, 'Ver cómo me fue');
        } else {
          await descendants(view.tree, node => node.type?.name === 'InformePractica')[0].props.onDevolucion();
          await new Promise(resolve => setTimeout(resolve, 5));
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
 const calls=[],view=abrir({practice:tfPractice,run:async(...args)=>calls.push(args)});
 try{await view.flush();
  const radios=descendants(view.tree,node=>node.type==='input'&&node.props.type==='radio');
  assert.equal(radios.length,2);radios[1].props.onChange({target:{checked:true}});await view.flush();
  assert.equal(button(view.tree,'Confirmar respuesta'),undefined,'la corrección al final no confirma pregunta por pregunta');
  const justification=descendants(view.tree,node=>node.type==='textarea'&&node.props.maxLength===5000)[0];
  justification.props.onChange({target:{value:'No la rodea.'}});await view.flush();
  descendants(view.tree,node=>node.type==='input'&&node.props.type==='checkbox')[0].props.onChange({target:{checked:true}});await view.flush();
  await tocar(view,'Siguiente ejercicio');
  const extenso=descendants(view.tree,node=>node.type==='textarea'&&node.props.maxLength===20000)[0];
  assert.equal(extenso.props.rows,12,'el desarrollo extenso ofrece más espacio');
  extenso.props.onChange({target:{value:'Se relacionan.'}});await view.flush();
  await tocar(view,'Revisar todo');await tocar(view,'Ver cómo me fue');
  const saved=calls.find(call=>call[0]==='SAVE_ANSWERS')[1];
  assert.deepEqual(saved,{practiceId:'f1',answers:{tf:['false'],dl:'Se relacionan.'},justifications:{tf:'No la rodea.'},unsureQuestionIds:['tf']});
  assert.deepEqual(calls.map(call=>call[0]).slice(-2),['FINALIZE_PRACTICE','RETRY_FEEDBACK']);
 }finally{view.close();}
});
test('F1: la devolución por niveles muestra nivel, tipo de error, cita y criterios, sin nota',()=>{
 const finished={...tfPractice,status:'FINALIZED',answers:{tf:['false'],dl:'La membrana deja pasar sustancias.'},justifications:{tf:'No la rodea.'},unsureQuestionIds:['tf'],
  questions:[{...tfPractice.questions[0],correctOptionIds:['true'],explanation:'La fuente lo afirma.'},{...tfPractice.questions[1],criteria:['Nombra la membrana.','Explica el transporte.']}],
  result:{questions:[{id:'tf',topicId:'t1',score:0},{id:'dl',topicId:'t1',score:null}]},
  feedback:{status:'COMPLETE',orientative:true,markdown:'Resumen.',evaluations:[
   {questionId:'tf',level:'REVIEW',errorType:'CONCEPT',strengths:'',missing:'La fuente dice que la rodea.',nextTime:'Releé la definición.',sourceRef:{id:'s1',version:'v1'},sourceQuote:'Las células poseen membrana.'},
   {questionId:'dl',level:'PARTIAL',errorType:'INCOMPLETE',strengths:'Nombra la membrana.',missing:'Falta el transporte.',nextTime:'Explicá cómo pasan las sustancias.',sourceRef:{id:'s1',version:'v1'},sourceQuote:'El transporte atraviesa la membrana.'}]}};
 const texto=lectura(finished,{onDevolucion(){}});
 for(const expected of ['Para repasar','Tipo de error: Concepto','Parcial','Tipo de error: Respuesta incompleta','Lo que faltó: La fuente dice que la rodea.','«Las células poseen membrana.»','Tu explicación: No la rodea.','Explica el transporte.','No estabas seguro','La correcta: Verdadero'])
  assert.ok(texto.includes(expected),`muestra ${expected}`);
 assert.doesNotMatch(texto,/\/10|\bnota\b/iu);
 assert.doesNotMatch(texto,/Pedir la devolución/);
 assert.doesNotMatch(texto,/Resumen\./,'con evaluaciones no repite el resumen en texto');
});
