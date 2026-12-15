export type { ClassroomRuntimeAccess } from './application/runtime-access.ts';
export type { ClassroomPorts } from './application/runtime-ports.ts';
export { registerTransactionMode, isVerifiedRead } from './application/transaction-mode.ts';
export type { Actor, Transaction, ClassroomRow } from './application/contracts.ts';
export type { ClassroomAccess, PreviewTokenPort, EnrollmentPort, AcademicFeaturePorts, AcademicFeatureContext, RevisionPort, AcademicAgendaPort } from './application/ports.ts';
export { taughtBy, taughtClassroomExists, taughtClassroomRow, teacherOf, currentPeriodJoin, currentEnrollment, studiedClassroomExists } from './application/access-sql.ts';
export type { ClassroomState, ClassroomLock } from './application/access-sql.ts';
