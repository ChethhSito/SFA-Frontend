export interface CourseRegistrationRef {
  courseId: string;
  groupId: string;
}

export interface ProgrammingTaskRef {
  courseId: string;
  groupId: string;
  [key: string]: unknown;
}

interface SelectStudentTasksOptions<T extends ProgrammingTaskRef> {
  tasks: T[];
  studentGroupId?: string;
  registeredCourses?: CourseRegistrationRef[];
  courseGroupAssignments?: CourseRegistrationRef[];
}

/**
 * Uses the student's explicit course registration when it exists. Otherwise the
 * main academic group supplies the schedule, with per-course group overrides.
 */
export function selectStudentProgrammingTasks<T extends ProgrammingTaskRef>({
  tasks,
  studentGroupId,
  registeredCourses,
  courseGroupAssignments,
}: SelectStudentTasksOptions<T>): T[] {
  const explicitCourses = registeredCourses?.filter((item) => item.courseId && item.groupId) || [];
  if (explicitCourses.length > 0) {
    return tasks.filter((task) => explicitCourses.some(
      (item) => item.courseId === task.courseId && item.groupId === task.groupId,
    ));
  }

  if (!studentGroupId) return [];

  const overrides = courseGroupAssignments?.filter((item) => item.courseId && item.groupId) || [];
  return tasks.filter((task) =>
    overrides.some((item) => item.courseId === task.courseId && item.groupId === task.groupId)
    || (task.groupId === studentGroupId && !overrides.some((item) => item.courseId === task.courseId)),
  );
}

/**
 * A registered course must remain visible even when its timetable has not yet
 * been programmed. Timetable tasks are only the fallback source of course IDs.
 */
export function selectStudentCourseIds(
  tasks: ProgrammingTaskRef[],
  registeredCourses?: CourseRegistrationRef[],
): string[] {
  const explicitIds = registeredCourses
    ?.map((item) => item.courseId)
    .filter((courseId): courseId is string => Boolean(courseId)) || [];
  const source = explicitIds.length > 0 ? explicitIds : tasks.map((task) => task.courseId);
  return Array.from(new Set(source));
}

/**
 * Builds the identifiers accepted by the current virtual classroom. Historical
 * MongoDB course aliases are intentionally excluded: accepting them would mix
 * resources from an obsolete course record with the active MPA course.
 */
export function buildStudentResourceCourseIds(
  courseId: string,
  courseCode?: string,
  catalogCourseId?: string,
  catalogCourseCode?: string,
): string[] {
  return Array.from(new Set([
    `cur-${courseId}`,
    courseId,
    courseCode,
    catalogCourseId,
    catalogCourseCode,
  ].filter((value): value is string => Boolean(value))));
}
