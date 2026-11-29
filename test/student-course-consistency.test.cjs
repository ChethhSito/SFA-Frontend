const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function loadTs(file) {
  const input = fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
  const compiled = ts.transpileModule(input, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const context = { exports: {}, require: () => ({}) };
  vm.runInNewContext(compiled, context);
  return context.exports;
}

const planning = loadTs('src/utils/studentCoursePlanning.ts');
const grades = loadTs('src/utils/courseGrades.ts');
const formulas = loadTs('src/constants/courseFormulas.ts');

test('student programming keeps a real partial timetable instead of replacing it with demo courses', () => {
  const tasks = [
    { id: 't1', courseId: 'ele_p1_4', groupId: 'gp_main' },
    { id: 't2', courseId: 'ele_p1_5', groupId: 'gp_main' },
    { id: 'other', courseId: 'ele_p1_4', groupId: 'gp_other' },
  ];
  const selected = planning.selectStudentProgrammingTasks({ tasks, studentGroupId: 'gp_main' });
  assert.deepEqual(selected.map((task) => task.id), ['t1', 't2']);
});

test('registered courses stay visible even when one has no timetable yet', () => {
  const ids = planning.selectStudentCourseIds(
    [{ courseId: 'ele_p1_4', groupId: 'gp_main' }],
    [
      { courseId: 'ele_p1_4', groupId: 'gp_main' },
      { courseId: 'ele_p1_5', groupId: 'gp_main' },
    ],
  );
  assert.deepEqual([...ids], ['ele_p1_4', 'ele_p1_5']);
});

test('explicit registered group wins over the main group for each course', () => {
  const tasks = [
    { id: 'morning', courseId: 'ele_p1_4', groupId: 'gp_main' },
    { id: 'evening', courseId: 'ele_p1_4', groupId: 'gp_night' },
  ];
  const selected = planning.selectStudentProgrammingTasks({
    tasks,
    studentGroupId: 'gp_main',
    registeredCourses: [{ courseId: 'ele_p1_4', groupId: 'gp_night' }],
  });
  assert.deepEqual(selected.map((task) => task.id), ['evening']);
});

test('course closure prioritizes the manually saved NPA from the grading sheet', () => {
  const assignments = [
    { title: 'Actividad semanal', submissions: [{ studentDni: '74859612', grade: 12 }] },
    { title: '[Planilla] NPA', kind: 'assessment', curricularComponent: 'NPA', submissions: [{ studentDni: '74859612', grade: 17 }] },
  ];
  assert.equal(grades.resolveCourseComponentGrade(assignments, 'NPA', '74859612'), 17);
});

test('course closure computes NPA from weekly work only when no manual NPA exists', () => {
  const assignments = [
    { title: 'Actividad semanal 1', submissions: [{ studentDni: '74859612', grade: 14 }] },
    { title: 'Actividad semanal 2', submissions: [{ studentDni: '74859612', grade: 18 }] },
  ];
  assert.equal(grades.resolveCourseComponentGrade(assignments, 'NPA', '74859612'), 16);
});

test('course closure averages NPA evaluations registered in different weeks', () => {
  const assignments = [
    { title: '[Semana 1] [NPA] Nota de Participación', kind: 'assessment', submissions: [{ studentDni: '74859612', grade: 20 }] },
    { title: '[Semana 4] [NPA] Nota de Participación', kind: 'assessment', submissions: [{ studentDni: '74859612', grade: 14 }] },
  ];
  assert.equal(grades.resolveCourseComponentGrade(assignments, 'NPA', '74859612'), 17);
});

test('EEI courses use the same official formulas as their EIND legacy aliases', () => {
  assert.equal(formulas.getCourseFormula('EEI-105').expression, '0.20*NPA + 0.20*TAREA + 0.20*PART + 0.40*EX_FINAL');
});
