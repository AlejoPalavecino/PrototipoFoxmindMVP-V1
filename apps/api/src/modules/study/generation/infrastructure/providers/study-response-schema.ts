import type { StudySchemaContext } from '../../../../../../../../src/core/domain/study/engine.ts';
import { diagramSchemaV3 } from '../../../../../../../../src/core/domain/foxy/diagram-catalog.ts';
import { studyCitedActions, studyLocatorMax, studyQuoteMax } from '../../application/study-citations.ts';
import { foxMindDocumentSchemaV1 } from '../../../../../../../../src/core/domain/documents/foxmind-document.ts';
const reference={type:'object',properties:{id:{type:'string'},version:{type:'string'}},required:['id','version'],additionalProperties:false};
export const studyResponseSchema={type:'object',properties:{
 status:{type:'string',enum:['COMPLETE','INSUFFICIENT']},title:{type:'string'},markdown:{type:'string'},
 sourceRefs:{type:'array',items:reference},missingInformation:{type:'array',items:{type:'string'}},
 practice:{type:'object',properties:{title:{type:'string'},questions:{type:'array',items:{type:'object',properties:{
  id:{type:'string'},topicId:{type:'string'},type:{type:'string',enum:['SINGLE','MULTIPLE','TRUE_FALSE','DEVELOPMENT']},prompt:{type:'string'},
  options:{type:'array',items:{type:'object',properties:{id:{type:'string'},text:{type:'string'}},required:['id','text'],additionalProperties:false}},
  correctOptionIds:{type:'array',items:{type:'string'}},scoringRule:{type:'string',enum:['EXACT','PARTIAL']},explanation:{type:'string'},sourceRefs:{type:'array',items:reference},
  length:{anyOf:[{type:'string',enum:['SHORT','LONG']},{type:'null'}]},criteria:{type:'array',maxItems:6,items:{type:'string',maxLength:400}}
 },required:['id','topicId','type','prompt','options','correctOptionIds','scoringRule','explanation','sourceRefs','length','criteria'],additionalProperties:false}}},required:['title','questions'],additionalProperties:false},
 units:{type:'array',items:{type:'object',properties:{title:{type:'string'},topics:{type:'array',items:{type:'string'}}},required:['title','topics'],additionalProperties:false}}
},required:['status','title','markdown','sourceRefs','missingInformation'],additionalProperties:false};

/** Bind output identifiers to the authorized snapshot; never ask the model to invent IDs. */
export function studySchemaFor(context: Partial<StudySchemaContext> = {}) {
 const schema=structuredClone(studyResponseSchema);

  if(context.topics?.length){Object.assign(schema.properties.practice.properties.questions.items.properties.topicId,{enum:context.topics.map(t=>t.id)});}
  if(context.sources?.length){
   const refs={anyOf:context.sources.map(s=>({type:'object',properties:{id:{type:'string',enum:[s.id]},version:{type:'string',enum:[s.version]}},required:['id','version'],additionalProperties:false}))};
   Object.assign(schema.properties.sourceRefs,{items:refs});Object.assign(schema.properties.practice.properties.questions.items.properties.sourceRefs,{items:refs});
  }
  // 11k: en las respuestas del chat, cada fuente suma la página o sección y el pasaje exacto (vacíos si no se conocen).
  if (context.action && studyCitedActions.includes(context.action)) {
   const cited=(item:Record<string,unknown>)=>({...item,properties:{...(item.properties as object),locator:{type:'string',maxLength:studyLocatorMax},quote:{type:'string',maxLength:studyQuoteMax}},
    required:[...(item.required as string[]),'locator','quote']});
   const items=schema.properties.sourceRefs.items as Record<string,unknown>;
   Object.assign(schema.properties,{sourceRefs:{type:'array',items:Array.isArray(items.anyOf)?{anyOf:(items.anyOf as Record<string,unknown>[]).map(cited)}:cited(items)}});
  }
  if(Number.isInteger(context.questionCount)&&context.questionCount!>=1&&context.questionCount!<=30)
   // La cantidad va en la descripción y la exige el validador: Gemini rechaza un tope alto con listas adentro.
   Object.assign(schema.properties.practice.properties.questions,{description:`Exactamente ${context.questionCount} ${context.questionCount===1?'pregunta':'preguntas'}.`});
  if (context.action === 'QUIZ') {
    const item = schema.properties.practice.properties.questions.items;
    item.required.push('optionFeedback');
    Object.assign(item.properties, { optionFeedback: { type: 'array', maxItems: 8, items: { type: 'object',
      properties: { optionId: { type: 'string' }, text: { type: 'string', minLength: 1, maxLength: 500 } },
      required: ['optionId', 'text'], additionalProperties: false,
    } } });
  }
  if (context.feedbackQuestionIds?.length) {
    // Devolución de desarrollo por niveles (F1, D4): una evaluación por pregunta enviada, sin nota.
    const { status, title, markdown, sourceRefs, missingInformation } = schema.properties;
    const evaluation = { type: 'object', properties: {
      questionId: { type: 'string', enum: [...context.feedbackQuestionIds] },
      level: { type: 'string', enum: ['ACHIEVED', 'PARTIAL', 'REVIEW'] },
      errorType: { anyOf: [{ type: 'string', enum: ['CONCEPT', 'PROCEDURE', 'PROMPT_READING', 'VOCABULARY', 'INCOMPLETE'] }, { type: 'null' }] },
      strengths: { type: 'string', maxLength: 600 }, missing: { type: 'string', maxLength: 600 }, nextTime: { type: 'string', maxLength: 600 },
      sourceRef: sourceRefs.items, sourceQuote: { type: 'string', maxLength: 400 },
    }, required: ['questionId', 'level', 'errorType', 'strengths', 'missing', 'nextTime', 'sourceRef', 'sourceQuote'], additionalProperties: false };
    return { ...schema, required: [...schema.required, 'evaluations'], properties: { status, title, markdown, sourceRefs, missingInformation,
      evaluations: { type: 'array', minItems: context.feedbackQuestionIds.length, maxItems: context.feedbackQuestionIds.length, items: evaluation } } };
  }
  if (context.action === 'NOTE') {
    // Formato FoxMind (F0): la IA devuelve bloques tipados y FoxMind compone el documento.
    const { status, title, sourceRefs, missingInformation } = schema.properties;
    return { ...schema, required: ['status', 'title', 'document', 'sourceRefs', 'missingInformation'],
      properties: { status, title: { ...title, maxLength: 200 }, document: { anyOf: [foxMindDocumentSchemaV1, { type: 'null' }] }, sourceRefs, missingInformation } };
  }
  if (context.action === 'EXPLANATION') {
    const { status, title, markdown, sourceRefs, missingInformation } = schema.properties;
    return { ...schema, properties: { status, title: { ...title, maxLength: 200 }, markdown, sourceRefs, missingInformation } };
  }
  if (context.action === 'OUTLINE') {
    const { status, title, markdown, sourceRefs, missingInformation } = schema.properties;
    return { ...schema, properties: { status, title, markdown, sourceRefs, missingInformation, diagram: diagramSchemaV3 } };
  }
  if (context.action === 'REVIEW_PLAN') {
    return { ...schema, properties: { status: schema.properties.status, title: schema.properties.title,
      markdown: schema.properties.markdown, sourceRefs: schema.properties.sourceRefs, missingInformation: schema.properties.missingInformation,
      reviewSessions: { type: 'array', minItems: context.reviewCount, maxItems: context.reviewCount, items: {
        type: 'object', properties: { title: { type: 'string' }, activity: { type: 'string' },
          topicIds: { type: 'array', minItems: 1, items: { type: 'string', enum: context.topics?.map(topic => topic.id) } } },
        required: ['title', 'topicIds', 'activity'], additionalProperties: false,
      } },
    } };
  }

 return schema;
}
