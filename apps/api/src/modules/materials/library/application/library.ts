import type { RevisionPort } from '../../../classrooms/public.ts';
import type { LibraryRepository } from './library-repository.ts';
import type { MaterialPublisherPort } from '../../publication/public.ts';
import type { ClassroomFileOperations } from '../../publication/public.ts';
import type { ClassroomAccess } from '../../../classrooms/public.ts';
import { revision, isClassroomTeacher } from '../../../classrooms/public.ts';
import { fail, object, text, uuid } from '../../../classrooms/public.ts';
import type { Transaction } from '../../../classrooms/public.ts';
import {createTextDocument} from '../../../../../../../src/core/domain/documents/text-document.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
function materialText(value: unknown, max = 20000): string | null {
  if(value===null||value===undefined)return null;
  if(typeof value!=='string'||[...value].length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(value))return fail('INVALID_INPUT');
  return value||null;
}

/** Temas relacionados (AU-5): una lista sin repetidos, de hasta 50 temas. */
function relatedTopicIds(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 50 || !value.every(uuid)) return fail('INVALID_INPUT');
  const ids = value.map(id => id.toLowerCase());
  if (new Set(ids).size !== ids.length) return fail('INVALID_INPUT');
  return ids;
}

/** La entrada propia de un registro por su nombre, o undefined (sin heredar de Object). */
function ownEntry<T>(entries: Record<string, T>, name: unknown): T | undefined {
  return typeof name === 'string' && Object.hasOwn(entries, name) ? entries[name] : undefined;
}

/** Los materiales que se relacionan con un tema desde el plan (5d.3): hasta 200, uuid y sin repetidos. */
function topicMaterialIds(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 200 || !value.every(uuid)) return fail('INVALID_INPUT');
  const ids = value.map(id => id.toLowerCase());
  if (new Set(ids).size !== ids.length) return fail('INVALID_INPUT');
  return ids;
}

function materialActivityIds(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every(uuid)) return fail('INVALID_INPUT');
  const ids = value.map(id => id.toLowerCase());
  if (new Set(ids).size !== ids.length) return fail('INVALID_INPUT');
  return ids;
}

/** Material identity and file bytes are permanent. Metadata and eligible activity links change atomically. */
export class LibraryService {
  private readonly run: ClassroomAccess['run'];
  private readonly classroom: ClassroomAccess['classroom'];
  private readonly publisher: MaterialPublisherPort;
  private readonly advanceRevision: RevisionPort;
  private readonly readyFile: ClassroomFileOperations['readyClassroomFile'];
  constructor(context: Pick<ClassroomAccess, 'run' | 'classroom'>, dependencies: ClassroomFileOperations & { advanceRevision: RevisionPort } & { publisher: MaterialPublisherPort }, private readonly repository: LibraryRepository, private readonly digest: (content: string | Uint8Array) => string) {
    this.run = context.run.bind(context);
    this.classroom = context.classroom.bind(context);
    this.publisher = dependencies.publisher;
    this.advanceRevision = dependencies.advanceRevision;
    this.readyFile = dependencies.readyClassroomFile.bind(dependencies);
  }
  listMaterials(request: RequestContext, classroomId: string) {
    return this.run(request, false, async (tx, actor) => {
      const classroom = await this.classroom(tx, actor, classroomId);
      return this.repository.listMaterials(tx, { classroomId: classroomId, includeDeleted: isClassroomTeacher(classroom, actor.id) });
    });
  }

  changeLibrary(request: RequestContext, classroomId: string, input: unknown) {
    const body = object(input, ['revision', 'operation']), expected = revision(body.revision);
    const op = object(body.operation, ['action', 'id', 'title', 'fileId', 'unitId', 'topicId', 'confirm', 'body', 'resourceUse', 'contentKind', 'description', 'activityIds', 'topicIds', 'materialIds']);
    const metadataKeys = ['body','resourceUse','contentKind'].filter(key => Object.hasOwn(op,key));
    const publishMetadata = ['description', 'activityIds'].filter(key => Object.hasOwn(op, key));
    const description = publishMetadata.includes('description') ? materialText(op.description, 2000)?.trim() || null : undefined;
    const activityIds = publishMetadata.includes('activityIds') ? materialActivityIds(op.activityIds) : undefined;
    const content = materialText(op.body);
    const resourceUse = op.resourceUse ?? 'STUDY', contentKind = op.contentKind ?? 'FILE';
    if (!['STUDY','RECOMMENDED','COMPLEMENTARY'].includes(resourceUse) || !['TEXT','FILE'].includes(contentKind)
      || (contentKind === 'TEXT' && (op.action === 'publish' || Object.hasOwn(op,'body')) && !content?.trim())) return fail('INVALID_INPUT');
    return this.run(request, true, async (tx, actor) => {
      const classroom = await this.classroom(tx, actor, classroomId, true, true);
      if(op.action==='revise') {
        object(op,['action','id','title','fileId','unitId','topicId','body','resourceUse','contentKind',...publishMetadata]);
        if(contentKind!=='TEXT'||!content?.trim()||!uuid(op.id)||!uuid(op.fileId))return fail('INVALID_INPUT');
        const title=text(op.title,200),previous=await this.material(tx,classroomId,op.id);
        if(previous.content_kind!=='TEXT')return fail('CONFLICT');
        const hashParts: unknown[] = [expected,op.id.toLowerCase(),op.fileId.toLowerCase(),title,content,resourceUse,op.unitId,op.topicId];
        if (publishMetadata.length) hashParts.push({description,activityIds});
        const commandHash=this.digest(JSON.stringify(hashParts));
        const [existing]=await this.repository.findRevisionReplay(tx, { previousId: op.id, commandHash: commandHash });
        if(existing)return {revision:String(existing.classroom_revision),materialId:existing.current_id};
        if(classroom.revision.toString()!==expected)return fail('CONFLICT');
        if((await this.repository.findSuccessor(tx, { materialId: op.id })).length)return fail('CONFLICT');
        await this.verifyText(tx,request,classroomId,op.fileId,title,content);
        const result=await this.publisher.publish(tx,request,actor.id,{classroomId,revision:expected,title,fileId:op.fileId,unitId:op.unitId,topicId:op.topicId});
        await this.repository.saveRevisionContent(tx, { materialId: result.materialId, body: content, resourceUse: resourceUse, contentKind: 'TEXT' });
        if (description !== undefined || previous.description !== null) await this.repository.updateDescription(tx, result.materialId, description === undefined ? previous.description : description);
        if (activityIds !== undefined) {
          const links = await this.repository.activitiesForLinks(tx, classroomId, previous.id, activityIds);
          const desired = new Set(activityIds);
          if (links.filter(item => desired.has(item.id)).length !== desired.size) return fail('FORBIDDEN');
          if (links.some(item => item.first_started_at !== null && item.linked !== desired.has(item.id))) return fail('CONFLICT');
          if (links.some(item => item.status === 'WITHDRAWN' && !item.linked && desired.has(item.id))) return fail('CONFLICT');
          const eligible = links.filter(item => item.first_started_at === null && !(item.status === 'WITHDRAWN' && item.linked && desired.has(item.id)));
          const attach = eligible.filter(item => desired.has(item.id)).map(item => item.id);
          await this.updateActivityLinks(tx, classroomId, result.materialId, attach);
          const detach = eligible.filter(item => item.linked).map(item => item.id);
          if (detach.length) await this.repository.removeActivityLinks(tx, classroomId, previous.id, detach);
        }
        await this.repository.copyRelatedTopics(tx, { previousId: op.id, currentId: result.materialId });
        await this.repository.recordRevision(tx, { previousId: op.id, currentId: result.materialId, classroomId: classroomId, classroomRevision: result.classroomRevision, commandHash: commandHash });
        return {revision:result.classroomRevision,materialId:result.materialId};
      }
      if (classroom.revision.toString() !== expected) return fail('CONFLICT');
      const exact = (keys: string[]) => {
        object(op, ['action', ...keys]);
        if (keys.some(key => !Object.hasOwn(op, key))) return fail('INVALID_INPUT');
      };
      // Relacionar (AU-5) y borrar: sus claves exactas y su método.
      const simple: Record<string, [string[], () => Promise<void>]> = {
        relate: [['id', 'topicIds'], () => this.relate(tx, classroomId, op.id, op.topicIds)],
        relateTopic: [['topicId', 'materialIds'], () => this.relateTopic(tx, classroomId, op.topicId, op.materialIds)],
        delete: [['id', 'confirm'], () => this.deleteMaterial(tx, classroomId, op.id, op.confirm)],
      };
      const operation = ownEntry(simple, op.action);
      if (operation) {
        exact(operation[0]);
        await operation[1]();
      } else if (['publish', 'edit', 'organize'].includes(op.action)) {
        exact([...(op.action === 'publish' ? ['title', 'fileId', 'unitId', 'topicId'] : ['id', 'title', 'unitId', 'topicId']),...metadataKeys, ...publishMetadata]);
        const title = text(op.title, 200);
        if (op.action === 'publish') {
          if(contentKind==='TEXT')await this.verifyText(tx,request,classroomId,op.fileId,title,content!);
          const result = await this.publisher.publish(tx, request, actor.id, { classroomId, revision: expected, title,
            fileId: op.fileId, unitId: op.unitId, topicId: op.topicId });
          await this.repository.savePublishedContent(tx, { materialId: result.materialId, body: content, resourceUse: resourceUse, contentKind: contentKind });
          if (description !== undefined) await this.repository.updateDescription(tx, result.materialId, description);
          if (activityIds !== undefined) await this.updateActivityLinks(tx, classroomId, result.materialId, activityIds);
          return { revision: result.classroomRevision };
        } else {
          await this.materialAssociation(tx, classroomId, op.unitId, op.topicId);
          const previous = await this.material(tx, classroomId, op.id);
          const nextBody=Object.hasOwn(op,'body')?content:previous.body,nextKind=Object.hasOwn(op,'contentKind')?contentKind:previous.content_kind;
          if(nextKind!==previous.content_kind)return fail('CONFLICT');
          if (previous.content_kind === 'TEXT' && (nextKind !== 'TEXT' || nextBody !== previous.body || title!==previous.title)) return fail('CONFLICT');
          if((await this.repository.findSuccessorForEdit(tx, { materialId: op.id })).length)return fail('CONFLICT');
          const legacyDescription = nextKind === 'FILE' && Object.hasOwn(op, 'body') && description === undefined;
          if (metadataKeys.length) await this.repository.updateContentMetadata(tx, { materialId: op.id, body: nextBody, resourceUse: Object.hasOwn(op,'resourceUse') ? resourceUse : previous.resource_use, contentKind: nextKind, clearDescription: legacyDescription });
          await this.repository.updateOrganization(tx, { materialId: op.id, title: title, unitId: op.unitId, topicId: op.topicId });
          // Si el material pasa a tener de origen un tema que estaba relacionado, deja de figurar dos veces.
          if (op.topicId !== null) await this.repository.removeRelatedTopic(tx, { materialId: previous.id, topicId: op.topicId });
          if (description !== undefined) await this.repository.updateDescription(tx, previous.id, description);
          if (activityIds !== undefined) await this.updateActivityLinks(tx, classroomId, previous.id, activityIds,
            () => this.readyFile(tx, request, classroomId, previous.file_id, 'material'));
        }
      } else return fail('INVALID_INPUT');
      return this.advanceRevision(tx, classroomId, classroom.revision);
    });
  }

  // AU-5: el docente relaciona el material con otros temas del plan, de cualquier unidad. El de origen no se repite.
  private async relate(tx: Transaction, classroomId: string, id: unknown, value: unknown) {
    const topicIds = relatedTopicIds(value);
    const material = await this.material(tx, classroomId, id);
    if (material.topic_id && topicIds.includes(material.topic_id)) return fail('INVALID_INPUT');
    if ((await this.repository.findSuccessorForEdit(tx, { materialId: material.id })).length) return fail('CONFLICT');
    const topics = await this.repository.findClassroomTopics(tx, { classroomId, topicIds });
    if (topics.length !== topicIds.length) return fail('FORBIDDEN');
    await this.repository.replaceRelatedTopics(tx, { classroomId, materialId: material.id, topics });
  }

  // AU-5 desde el plan (5d.3): deja relacionados con el tema exactamente estos materiales. El que nace en el tema no se repite.
  private async relateTopic(tx: Transaction, classroomId: string, topicId: unknown, value: unknown) {
    if (!uuid(topicId)) return fail('INVALID_INPUT');
    const materialIds = topicMaterialIds(value), id = topicId.toLowerCase();
    const [topic] = await this.repository.findClassroomTopics(tx, { classroomId, topicIds: [id] });
    if (!topic) return fail('FORBIDDEN');
    const rows = await this.repository.lockTopicMaterials(tx, { classroomId, topicId: id, materialIds });
    const picked = rows.filter(row => materialIds.includes(row.id));
    if (picked.length !== materialIds.length) return fail('FORBIDDEN');
    if (picked.some(row => row.topic_id === id)) return fail('INVALID_INPUT');
    if (picked.some(row => row.deleted_at || row.superseded)) return fail('CONFLICT');
    await this.repository.replaceTopicMaterials(tx, { classroomId, topic, materialIds });
  }

  private async deleteMaterial(tx: Transaction, classroomId: string, id: unknown, confirm: unknown) {
    if (confirm !== true) return fail('INVALID_INPUT');
    const material = await this.material(tx, classroomId, id);
    if((await this.repository.findSuccessorForDeletion(tx, { materialId: material.id })).length)return fail('CONFLICT');
    const [linked] = await this.repository.findFileReferences(tx, { materialId: material.id, fileId: material.file_id });
    if (linked) return fail('CONFLICT');
    // Immediate durable denial, not abandoned-upload cleanup. Quota remains until confirmed object removal.
    await this.repository.markDeleted(tx, { materialId: material.id });
    await this.repository.removeRelatedTopic(tx, { materialId: material.id, topicId: null });
  }

  private async material(tx: Transaction, classroomId: string, id: unknown) {
    if (!uuid(id)) return fail('INVALID_INPUT');
    const [row] = await this.repository.lockMaterial(tx, { materialId: id, classroomId: classroomId });
    if (!row) return fail('FORBIDDEN');
    if (row.deleted_at) return fail('CONFLICT');
    return row;
  }
  private async updateActivityLinks(tx: Transaction, classroomId: string, materialId: string, desiredIds: string[],
    ensureFileReady?: () => Promise<unknown>) {
    const activities = await this.repository.activitiesForLinks(tx, classroomId, materialId, desiredIds);
    const desired = new Set(desiredIds);
    if (activities.filter(activity => desired.has(activity.id)).length !== desired.size) return fail('FORBIDDEN');
    const changed = activities.filter(activity => activity.linked !== desired.has(activity.id));
    if (changed.some(activity => activity.first_started_at !== null || (!activity.linked && activity.status === 'WITHDRAWN')))
      return fail('CONFLICT');
    const removed = changed.filter(activity => activity.linked).map(activity => activity.id);
    const added = changed.filter(activity => !activity.linked).map(activity => activity.id);
    if (added.length) await ensureFileReady?.();
    if (removed.length) await this.repository.removeActivityLinks(tx, classroomId, materialId, removed);
    if (added.length) await this.repository.addActivityLinks(tx, classroomId, materialId, added);
  }

  private async verifyText(tx:Transaction,request: RequestContext,classroomId:string,fileId:unknown,title:string,body:string){
    const file=await this.readyFile(tx,request,classroomId,fileId,'material');
    const digest=this.digest(createTextDocument(title,body));
    if(file.extension!=='docx'||file.digest!==digest)return fail('CONFLICT');
  }
  private async materialAssociation(tx: Transaction, classroomId: string, unitId: unknown, topicId: unknown) {
    if (unitId !== null && !uuid(unitId)) return fail('INVALID_INPUT');
    if (topicId !== null && (!uuid(topicId) || unitId === null)) return fail('INVALID_INPUT');
    if (unitId !== null) {
      const [unit] = await this.repository.findUnit(tx, { unitId: unitId, classroomId: classroomId });
      if (!unit) return fail('FORBIDDEN');
    }
    if (topicId !== null) {
      const [topic] = await this.repository.findTopic(tx, { topicId, unitId: unitId!, classroomId });
      if (!topic) return fail('FORBIDDEN');
    }
  }
}
