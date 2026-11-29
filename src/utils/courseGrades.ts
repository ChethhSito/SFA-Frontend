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

const normalized = (value?: string) => (value || "").trim().toUpperCase();

const studentGrade = (assignment: GradeAssignmentRef | undefined, studentDni: string): number | null => {
  const grade = assignment?.submissions?.find((submission) => submission.studentDni === studentDni)?.grade;
  return typeof grade === "number" ? grade : null;
};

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
