import type { RefObject } from 'react';

export type { EditorUnit } from './rediseno/editor-recorrido';
export interface PlanSourceProps {
  file: { id: string; name: string; ready: boolean } | null;
  uploading: boolean;
  disabled: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  fileUrl: (id: string) => string;
  onFile: (file: File | undefined) => Promise<void>;
  onError: (message: string) => void;
  onRefresh: () => void;
  onRemoveFile: () => void;
}
