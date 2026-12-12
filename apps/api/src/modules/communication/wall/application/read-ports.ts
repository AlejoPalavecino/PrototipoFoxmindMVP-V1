import type { WallPageQuery } from '../../../../../../../src/core/domain/communication/wall.ts';
import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import type { Actor } from '../../../classrooms/public.ts';
type Room = {
    revision: bigint;
    teacher_id: string;
    archived_at: Date | null;
};
type ContentView = {
    id: string;
    authorName: string;
    initials: string;
    body: string | null;
    createdAt: Date;
    editedAt: Date | null;
    removedAt: Date | null;
    canEdit: boolean;
    canRemove: boolean;
    authorRole: 'teacher' | 'student';
    replyToId: string | null;
    replyToName: string | null;
};
type PostView = ContentView & {
    title: string | null;
    type: "NOTICE" | "QUERY" | undefined;
    replies: ContentView[];
    replyCount: number;
    repliesNextCursor: string | null;
    repliesPreviousCursor: string | null;
    pinnedAt: Date | null;
    canPin: boolean;
};
export interface WallReadPort {
    repliesPage: (tx: SqlTransaction, actor: Actor, room: Room, classroomId: string, postId: string, query?: WallPageQuery, anchor?: string | undefined) => Promise<{
        revision: string;
        postId: string;
        replies: ContentView[];
        previousCursor: string | null;
        nextCursor: string | null;
    }>;
    feed: (tx: SqlTransaction, actor: Actor, room: Room, classroomId: string, query?: WallPageQuery) => Promise<{
        revision: string;
        posts: PostView[];
        pinned: PostView | null;
        nextCursor: string | null;
    }>;
    thread: (tx: SqlTransaction, actor: Actor, room: Room, classroomId: string, postId: string, anchor?: string | undefined) => Promise<{
        revision: string;
        post: PostView;
    }>;
}
