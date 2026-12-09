

export interface FileState {
  id: string;
  name: string;
  ready: boolean;
  upload: string;
  validation: string;
  scan: string;
  rejectionCode: string | null;
}

export interface Material {
  description?: string | null;
  activityIds?: string[];
  /** Otros temas del plan con los que el docente relacionó el material (AU-5); el de origen es topicId. */
  relatedTopicIds?: string[];
  supersededBy?:string|null;
  body?: string | null;
  resourceUse?: 'STUDY' | 'RECOMMENDED' | 'COMPLEMENTARY';
  contentKind?: 'TEXT' | 'FILE';
  id: string;
  title: string;
  fileId: string;
  fileName: string;
  extension: string;
  sizeBytes: string;
  unitId: string | null;
  topicId: string | null;
  ready: boolean;
  previewable: boolean;
  linked: boolean;
  deleted: boolean;
  deletionPending: boolean;
}
