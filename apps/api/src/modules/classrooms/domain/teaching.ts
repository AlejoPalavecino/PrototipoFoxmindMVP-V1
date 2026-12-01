/** Whether a user is the classroom's teacher (D1): the one place outside SQL that reads the classroom's owner. */
export function isClassroomTeacher(room: { readonly teacher_id: string }, userId: string): boolean {
  return room.teacher_id === userId;
}
