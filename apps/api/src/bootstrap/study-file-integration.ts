import { isDocumentExtension } from '../../../../src/core/domain/documents/document-formats.ts';
import {createHash} from 'node:crypto';
import { inspectContent } from '../modules/files/custody/infrastructure/document-text/content.ts';
import { parseActivityDocument } from '../modules/files/custody/infrastructure/document-text/activity-document.ts';
import type { FileService } from '../modules/files/custody/infrastructure/service.ts';
import { createStudyFiles } from '../modules/study/sources/infrastructure/uploads/service.ts';
import { studyFileError, studyFileReady } from '../modules/study/sources/domain/upload-policy.ts';
import type { StudyUploadRow, StudyFilePorts } from '../modules/study/sources/application/upload-ports.ts';
import type { StudyDocumentRead, StudyOptions, StudyQuery, StudySource } from '../modules/study/application/contracts.ts';
import { attachmentSources, readAttachment } from '../modules/files/custody/infrastructure/chat-attachments/chat-attachment-repository.ts';
import { readyFolderAttachments, readyMaterialFileForStudent } from '../modules/files/custody/infrastructure/readers/study-source-reads.ts';
import { folderReadState, folderUpload, ownUpload } from '../modules/study/sources/infrastructure/source-reads.ts';

export function createStudyFileIntegration(files:FileService,options:Pick<StudyFilePorts,'database'|'authenticate'|'quotaBytes'>) {
  const uploads=createStudyFiles({...options,storage:files.storage,inspect:inspectContent,scan:bytes=>files.scanner.scan(bytes)});
  const port:NonNullable<StudyOptions['files']>={
    async chatSources(tx, ownerId, folderId, conversationId) {
      const rows = await readyFolderAttachments(tx, ownerId, folderId, conversationId ?? null);
      return rows.map(row => ({ id: row.id, version: row.id, fileId: row.id, title: row.name, extension: row.extension, kind: 'MATERIAL',
        origin: 'OWN', available: true, readable: true, text: '', conversationId: row.conversation_id }));
    },
    async assertOwn(tx,ownerId,folderId,fileId,purpose) {
      const row=await folderUpload(tx,fileId,folderId,ownerId,purpose);
      if(!row||!studyFileReady(row))return studyFileError('FILE_NOT_READY');
    },
    async readText(tx,source) {return (await read(tx,source)).text;},
    async readSource(tx,source) {return read(tx,source);},
    async previewDocx(tx,source) {return (await read(tx,source,true)).text;},
    prepareRead,
  };
  async function read(tx:StudyQuery,source:StudySource,docxPreview=false) {
    return (await prepareRead(tx,source,docxPreview)).load();
  }
  async function prepareRead(tx:StudyQuery,source:StudySource,docxPreview=false):Promise<StudyDocumentRead> {
    const textOnly = {version:source.version,load:async()=>({text:source.text})};
    if(!source.available||!source.fileId)return textOnly;
    if(!source.ownerId||!source.folderId)return studyFileError('FORBIDDEN');
    if (source.conversationId) {
      const current = await attachmentSources(tx, { ownerId: source.ownerId, folderId: source.folderId, conversationId: source.conversationId });
      const attachment = current.find(item => item.fileId === source.fileId);
      if (!attachment) return studyFileError('FILE_NOT_READY');
      return { version: attachment.digest, async load() {
        const parsed = await readAttachment(files.storage, attachment, AbortSignal.timeout(5000));
        return { text: parsed.document.kind === 'text' ? parsed.document.text : '', document: parsed.document };
      }};
    }
    const folder=await folderReadState(tx,source.folderId,source.ownerId);
    if(!folder||folder.status==='DELETED')return studyFileError('FORBIDDEN');
    let row:{storage_key:string;extension:string;size_bytes:bigint;digest:string|null;phase?:string;validated_digest:string|null;scanned_digest:string|null}|undefined;
    if(source.origin==='OWN') {
      row=await ownUpload(tx,source.fileId,source.ownerId,source.folderId);
      if(!row||!studyFileReady(row as StudyUploadRow))return studyFileError('FILE_NOT_READY');
    }else{
      if(!source.classroomId||folder.classroom_id!==source.classroomId)return studyFileError('FORBIDDEN');
      row=await readyMaterialFileForStudent(tx,source.fileId,source.id,source.classroomId,source.ownerId);
      if(!row||row.digest!==row.validated_digest||row.digest!==row.scanned_digest)return studyFileError('FILE_NOT_READY');
    }
    if(docxPreview && row.extension!=='docx')return studyFileError('PREVIEW_UNAVAILABLE');
    if(!isDocumentExtension(row.extension))return textOnly;
    const {digest,extension,storage_key,size_bytes}=row;
    if(!digest)return studyFileError('FILE_NOT_READY');
    return {version:digest, async load() {
      const bytes=await files.storage.get(storage_key,Number(size_bytes));
      if(bytes.length!==Number(size_bytes)||createHash('sha256').update(bytes).digest('hex')!==digest)return studyFileError('FILE_NOT_READY');
      try {
        const parsed=await parseActivityDocument(bytes,docxPreview?'docx-preview':extension,AbortSignal.timeout(5000));
        return {text:parsed.document.kind==='text'?parsed.document.text:source.text,document:parsed.document};
      } catch (error) {
        if (docxPreview) return studyFileError('PREVIEW_UNAVAILABLE');
        throw error;
      }
    }};
  }
  // The folder service authorizes the exact source/version both before and after generation.
  return {uploads,port,readSource:read};
}
