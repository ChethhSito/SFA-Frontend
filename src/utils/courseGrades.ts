interface GradeSubmissionRef {
  studentDni: string;
  grade?: number;
}

interface GradeAssignmentRef {
  title: string;
  kind?: string;
  curricularComponent?: string;
  submissions?: GradeSubmissionRef[];
}

interface GradeFormulaVariableRef {
  id: string;
  weight: number;
}

interface CourseResourceRef {
  id: string;
  code: string;
  resourceCourseIds?: string[];
}

const normalized = (value?: string) => (value || "").trim().toUpperCase();

const studentGrade = (assignment: GradeAssignmentRef | undefined, studentDni: string): number | null => {
  const grade = assignment?.submissions?.find((submission) => submission.studentDni === studentDni)?.grade;
  return typeof grade === "number" ? grade : null;
};

/** Selects only the active MPA resource sheet, excluding legacy grade books. */
export function selectOfficialCourseAssignments<T extends { courseId: string }>(
  assignments: T[],
  course: CourseResourceRef | undefined,
): T[] {
  if (!course) return [];
  const resourceRefs = (course.resourceCourseIds || []).filter(Boolean);
  const acceptedIds = new Set(resourceRefs.length > 0 ? resourceRefs : [course.id, course.code].filter(Boolean));

  if (resourceRefs.length > 0) {
    return assignments.filter((assignment) => acceptedIds.has(assignment.courseId));
  }

  const coursePrefix = course.code.split("-").slice(0, 2).join("-");
  return assignments.filter((assignment) => {
    if (acceptedIds.has(assignment.courseId)) return true;
    const assignmentPrefix = assignment.courseId.split("-").slice(0, 2).join("-");
    return Boolean(assignmentPrefix && coursePrefix && assignmentPrefix === coursePrefix);
  });
}

/**
 * Resolves a component exactly as the grading sheet does: an explicit
 * `[Planilla]` entry has priority; NPA otherwise comes from the average of
 * ordinary weekly activities; the remaining components use their linked
 * assessment.
 */
export function resolveCourseComponentGrade(
  assignments: GradeAssignmentRef[],
  variableId: string,
  studentDni: string,
): number | null {
  const variable = normalized(variableId);
  const explicitPlanilla = assignments.find((assignment) =>
    normalized(assignment.title) === `[PLANILLA] ${variable}`,
  );
  const explicitGrade = studentGrade(explicitPlanilla, studentDni);
  if (explicitGrade !== null) return explicitGrade;

  if (variable === "NPA") {
    const linkedNpaGrades = assignments
      .filter((assignment) => {
        if (normalized(assignment.title).startsWith("[PLANILLA] ")) return false;
        const title = normalized(assignment.title);
        return normalized(assignment.curricularComponent) === "NPA" || title.includes("[NPA]");
      })
      .map((assignment) => studentGrade(assignment, studentDni))
      .filter((grade): grade is number => grade !== null);

    if (linkedNpaGrades.length > 0) {
      return Number((linkedNpaGrades.reduce((sum, grade) => sum + grade, 0) / linkedNpaGrades.length).toFixed(1));
    }

    const regularGrades = assignments
      .filter((assignment) =>
        !normalized(assignment.title).startsWith("[PLANILLA] ")
        && assignment.kind !== "assessment"
        && !assignment.curricularComponent
        && !/\[PC\d+\]|PC\d+|EX_FINAL|EXAMEN|FINAL|TABLEROS|MONTAJE|SIMULACION|MEDICIONES|PRACT_FINAL/i.test(assignment.title),
      )
      .map((assignment) => studentGrade(assignment, studentDni))
      .filter((grade): grade is number => grade !== null);

    if (regularGrades.length === 0) return null;
    return Number((regularGrades.reduce((sum, grade) => sum + grade, 0) / regularGrades.length).toFixed(1));
  }

  const linkedAssessment = assignments.find((assignment) => {
    if (normalized(assignment.title).startsWith("[PLANILLA] ")) return false;
    const title = normalized(assignment.title);
    return normalized(assignment.curricularComponent) === variable
      || title.includes(`[${variable}]`)
      || title.includes(variable)
      || (variable === "EX_FINAL" && /EX_FINAL|EXAMEN FINAL/i.test(assignment.title));
  });

  return studentGrade(linkedAssessment, studentDni);
}

/**
 * Calculates the official weighted grade only when every component required
 * by the course formula has a persisted grade. Missing components remain
 * pending instead of being replaced with demonstration values.
 */
export function resolveCourseFinalGrade(
  assignments: GradeAssignmentRef[],
  variables: GradeFormulaVariableRef[],
  studentDni: string,
): number | null {
  const components = variables.map((variable) => ({
    ...variable,
    grade: resolveCourseComponentGrade(assignments, variable.id, studentDni),
  }));

  if (components.some((component) => component.grade === null)) return null;

  const finalGrade = components.reduce(
    (sum, component) => sum + (component.grade as number) * component.weight,
    0,
  );
  return Number(finalGrade.toFixed(1));
}
