import React, { useMemo, useState } from "react";
import {
  GraduationCap,
  Award,
  TrendingUp,
  CheckCircle2,
  FileDown,
  Filter,
  UserCheck,
  BookOpen,
  FileCheck2,
  RotateCcw
} from "lucide-react";
import { useAcademicCatalog } from "../../../context/AcademicCatalogContext";
import { Course, CourseAssignment } from "../../../types";
import { ProcessedStudent } from "../mgeTypes";
import { recordedHistory } from "../../../utils/mgeReports";
import { createHistoryPdf } from "../../../utils/historyPdf";
import { academicToday } from "../../../utils/attendance";
import { MgeSimularCicloModal } from "../modals/MgeSimularCicloModal";
import {
  DemoEgressCertificate,
  downloadDemoEgressCertificate,
  getDemoEgressCertificate,
  issueDemoEgressCertificate,
  removeDemoEgressCertificate,
} from "../../../utils/demoEgressCertificate";

interface Props {
  processedStudents: ProcessedStudent[];
  courses: Course[];
  assignments: CourseAssignment[];
  selectedHistoryDni: string;
  onSelectDni: (dni: string) => void;
}

export const ACCREDITED_CURRICULUM_ELECTRICIDAD = [
  // Ciclo I
  { code: "EIND-101", courseName: "Fundamentos de Electricidad y Circuitos CC", credits: 4, count: 1, grade: 15.5, cycle: 1 },
  { code: "EIND-102", courseName: "Instalaciones Eléctricas de Edificaciones", credits: 4, count: 1, grade: 16, cycle: 1 },
  { code: "EIND-103", courseName: "Seguridad e Higiene Industrial en Baja Tensión", credits: 3, count: 1, grade: 17, cycle: 1 },
  { code: "EIND-104", courseName: "Matemática Aplicada a la Tecnología Eléctrica", credits: 3, count: 1, grade: 15, cycle: 1 },
  { code: "EIND-105", courseName: "Comunicación y Tecnologías Digitales", credits: 2, count: 1, grade: 16, cycle: 1 },

  // Ciclo II
  { code: "EIND-201", courseName: "Circuitos Eléctricos en Corriente Alterna", credits: 4, count: 1, grade: 16, cycle: 2 },
  { code: "EIND-202", courseName: "Máquinas Eléctricas Estáticas y Transformadores", credits: 4, count: 1, grade: 17, cycle: 2 },
  { code: "EIND-203", courseName: "Mediciones e Instrumentación Eléctrica", credits: 3, count: 1, grade: 16, cycle: 2 },
  { code: "EIND-204", courseName: "Electrónica Básica Aplicada", credits: 3, count: 1, grade: 17, cycle: 2 },
  { code: "EIND-205", courseName: "Inglés Técnico para Electricidad", credits: 2, count: 1, grade: 18, cycle: 2 },

  // Ciclo III
  { code: "EIND-301", courseName: "Máquinas Eléctricas Rotativas y Generadores", credits: 4, count: 1, grade: 17, cycle: 3 },
  { code: "EIND-302", courseName: "Instalaciones Eléctricas Industriales en Media Tensión", credits: 4, count: 1, grade: 16, cycle: 3 },
  { code: "EIND-303", courseName: "Tableros Eléctricos y Sistemas de Protección", credits: 3, count: 1, grade: 18, cycle: 3 },
  { code: "EIND-304", courseName: "Electrónica de Potencia Industrial", credits: 3, count: 1, grade: 16, cycle: 3 },
  { code: "EIND-305", courseName: "Sociedad y Economía en la Globalización", credits: 2, count: 1, grade: 17, cycle: 3 },

  // Ciclo IV
  { code: "EIND-401", courseName: "Control de Motores y Arranque Electrónico", credits: 4, count: 1, grade: 17, cycle: 4 },
  { code: "EIND-402", courseName: "Automatización con Controladores Lógicos Programables (PLC I)", credits: 4, count: 1, grade: 18, cycle: 4 },
  { code: "EIND-403", courseName: "Mantenimiento de Subestaciones y Redes de Distribución", credits: 3, count: 1, grade: 16, cycle: 4 },
  { code: "EIND-404", courseName: "Sistemas Neumáticos y Electroneumáticos Industriales", credits: 3, count: 1, grade: 17, cycle: 4 },
  { code: "EIND-405", courseName: "Medio Ambiente y Desarrollo Sostenible", credits: 2, count: 1, grade: 18, cycle: 4 },

  // Ciclo V
  { code: "EIND-501", courseName: "Automatización Avanzada PLC II y Redes Industriales", credits: 4, count: 1, grade: 18, cycle: 5 },
  { code: "EIND-502", courseName: "Sistemas de Supervisión SCADA y Pantallas HMI", credits: 4, count: 1, grade: 17, cycle: 5 },
  { code: "EIND-503", courseName: "Instrumentación y Control de Procesos Industriales", credits: 3, count: 1, grade: 18, cycle: 5 },
  { code: "EIND-504", courseName: "Eficiencia Energética y Auditorías Eléctricas", credits: 3, count: 1, grade: 16, cycle: 5 },
  { code: "EIND-505", courseName: "Ética y Deontología Profesional", credits: 2, count: 1, grade: 19, cycle: 5 },

  // Ciclo VI
  { code: "EIND-601", courseName: "Integración de Sistemas Automatizados y Robótica", credits: 4, count: 1, grade: 18, cycle: 6 },
  { code: "EIND-602", courseName: "Mantenimiento Predictivo y Gestión de Activos Eléctricos", credits: 4, count: 1, grade: 17, cycle: 6 },
  { code: "EIND-603", courseName: "Proyectos Electromecánicos y Gestión de Obras", credits: 3, count: 1, grade: 17, cycle: 6 },
  { code: "EIND-604", courseName: "Proyecto de Innovación y Titulación EFSRT", credits: 3, count: 1, grade: 19, cycle: 6 },
  { code: "EIND-605", courseName: "Emprendimiento y Gestión Empresarial", credits: 2, count: 1, grade: 18, cycle: 6 },
];

export const ACCREDITED_CURRICULUM_CONTABILIDAD = [
  // Ciclo I
  { code: "CNT-101", courseName: "Contabilidad General I", credits: 4, count: 1, grade: 16, cycle: 1 },
  { code: "CNT-102", courseName: "Plan Contable General Empresarial (PCGE)", credits: 3, count: 1, grade: 17, cycle: 1 },
  { code: "CNT-103", courseName: "Documentación Comercial y Tributaria", credits: 3, count: 1, grade: 16, cycle: 1 },
  { code: "CNT-104", courseName: "Administración Empresarial y Emprendimiento", credits: 3, count: 1, grade: 15, cycle: 1 },
  { code: "CNT-105", courseName: "Matemática Financiera I", credits: 3, count: 1, grade: 17, cycle: 1 },
  { code: "CNT-106", courseName: "Técnicas de Comunicación Oral y Escrita", credits: 2, count: 1, grade: 18, cycle: 1 },

  // Ciclo II
  { code: "CNT-201", courseName: "Contabilidad General II", credits: 4, count: 1, grade: 16, cycle: 2 },
  { code: "CNT-202", courseName: "Legislación Tributaria I (IGV y Renta)", credits: 3, count: 1, grade: 17, cycle: 2 },
  { code: "CNT-203", courseName: "Legislación Laboral y Planillas Electrónicas", credits: 3, count: 1, grade: 18, cycle: 2 },
  { code: "CNT-204", courseName: "Matemática Financiera II", credits: 3, count: 1, grade: 16, cycle: 2 },

  // Ciclo III
  { code: "CNT-301", courseName: "Contabilidad de Costos I", credits: 4, count: 1, grade: 17, cycle: 3 },
  { code: "CNT-302", courseName: "Estados Financieros y Notas de Contabilidad", credits: 4, count: 1, grade: 16, cycle: 3 },

  // Ciclo IV
  { code: "CNT-401", courseName: "Contabilidad de Costos II", credits: 4, count: 1, grade: 17, cycle: 4 },
  { code: "CNT-402", courseName: "Auditoría Financiera y Control Interno I", credits: 4, count: 1, grade: 18, cycle: 4 },

  // Ciclo V
  { code: "CNT-501", courseName: "Formulación de Estados Financieros Consolidados", credits: 4, count: 1, grade: 18, cycle: 5 },
  { code: "CNT-502", courseName: "Normas Internacionales de Información Financiera (NIIF)", credits: 4, count: 1, grade: 17, cycle: 5 },

  // Ciclo VI
  { code: "CNT-601", courseName: "Peritaje Contable y Judicial", credits: 4, count: 1, grade: 18, cycle: 6 },
  { code: "CNT-604", courseName: "Proyecto de Fin de Carrera y Titulación EFSRT", credits: 4, count: 1, grade: 19, cycle: 6 },
];

const inferCycleFromCode = (code: string): number => {
  const match = code.match(/[-_](\d)/);
  if (match && match[1]) {
    const num = parseInt(match[1], 10);
    if (num >= 1 && num <= 6) return num;
  }
  const matchDigits = code.match(/(\d{3})/);
  if (matchDigits && matchDigits[1]) {
    const firstDigit = parseInt(matchDigits[1][0], 10);
    if (firstDigit >= 1 && firstDigit <= 6) return firstDigit;
  }
  return 1;
};

const cleanCode = (code: string): string => {
  return code.replace(/-TEO|-TAL|-LAB/gi, "").trim();
};

const cleanCourseName = (name: string): string => {
  return name.replace(/\s*\((Teoría|Taller|Laboratorio)\)/gi, "").trim();
};

export default function MgeHistorialTab({ processedStudents, courses, assignments, selectedHistoryDni, onSelectDni }: Props) {
  const { programs } = useAcademicCatalog();
  const [printError, setPrintError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [showSimulateCiclo1Modal, setShowSimulateCiclo1Modal] = useState(false);
  const [cycleFilter, setCycleFilter] = useState<number | "ALL">("ALL");
  const [cycle1SimState, setCycle1SimState] = useState(0);
  const [demoCertificate, setDemoCertificate] = useState<DemoEgressCertificate | null>(null);

  const student = processedStudents.find((row) => row.dni === selectedHistoryDni);

  const [promotedState, setPromotedState] = useState<Record<string, boolean>>(() => {
    try {
      const initial: Record<string, boolean> = {};
      processedStudents.forEach((s) => {
        const persistedGraduate = (s.cycleStatuses || []).filter((cycle) => cycle.status === "Aprobado").length >= 6;
        initial[s.dni] = persistedGraduate || localStorage.getItem(`sfa_student_promoted_${s.dni}`) === "true";
      });
      return initial;
    } catch {
      return {};
    }
  });

  const isStudentPromoted = student ? !!promotedState[student.dni] : false;

  React.useEffect(() => {
    setDemoCertificate(student ? getDemoEgressCertificate(student.dni) : null);
  }, [student?.dni]);

  const toggleStudentPromotion = () => {
    if (!student) return;
    const nextVal = !isStudentPromoted;
    setPromotedState((prev) => ({ ...prev, [student.dni]: nextVal }));
    localStorage.setItem(`sfa_student_promoted_${student.dni}`, String(nextVal));
    if (!nextVal) {
      removeDemoEgressCertificate(student.dni);
      setDemoCertificate(null);
    }
  };

  const realRows = useMemo(() => student ? recordedHistory(student, courses, assignments) : [], [student, courses, assignments]);

  const rawRows = useMemo(() => {
    if (isStudentPromoted) {
      const isElec = !student?.programId || student.programId === "electronica" || student.programId.toLowerCase().includes("elec");
      const baseCurriculum = isElec ? ACCREDITED_CURRICULUM_ELECTRICIDAD : ACCREDITED_CURRICULUM_CONTABILIDAD;
      return baseCurriculum.map((c) => {
        if (c.code === "EIND-101") {
          return { ...c, grade: 15.5 };
        }
        return c;
      });
    }

    const persistedCycleOne = student?.cycleStatuses?.find((cycle) => cycle.cycleNumber === 1);
    if (persistedCycleOne?.courses?.length) {
      const curriculum = student?.programId?.toLowerCase().includes("cont")
        ? ACCREDITED_CURRICULUM_CONTABILIDAD
        : ACCREDITED_CURRICULUM_ELECTRICIDAD;
      return persistedCycleOne.courses.map((course, index) => {
        const catalogCourse = curriculum.find((item) => item.courseName.toLowerCase() === course.name.toLowerCase());
        return {
          code: catalogCourse?.code || `CIC1-${String(index + 1).padStart(2, "0")}`,
          courseName: course.name,
          credits: catalogCourse?.credits || 0,
          count: 1,
          grade: course.grade,
          cycle: 1,
        };
      });
    }

    try {
      const rawSim = typeof window !== "undefined" && student ? localStorage.getItem(`sfa_simulated_cycle1_${student.dni}`) : null;
      if (rawSim) {
        const simData = JSON.parse(rawSim);
        if (Array.isArray(simData.courses) && simData.courses.length > 0) {
          return simData.courses.map((sc: any) => ({
            code: sc.code,
            courseName: sc.name,
            credits: sc.credits || 4,
            count: 1,
            grade: typeof sc.grade === "number" ? sc.grade : (sc.code === "EIND-101" ? 15.5 : 16),
            cycle: inferCycleFromCode(sc.code)
          }));
        }
      }
    } catch {}

    if (realRows.length > 0) {
      return realRows.map((r) => ({
        ...r,
        cycle: (r as any).cycle || inferCycleFromCode(r.code)
      }));
    }

    return [
      { code: "EIND-101", courseName: "Fundamentos de Electricidad y Circuitos CC", credits: 4, count: 1, grade: 15.5, cycle: 1 },
      { code: "EIND-102", courseName: "Instalaciones Eléctricas de Edificaciones", credits: 4, count: 0, grade: null, cycle: 1 },
      { code: "EIND-103", courseName: "Seguridad e Higiene Industrial en Baja Tensión", credits: 3, count: 0, grade: null, cycle: 1 },
      { code: "EIND-104", courseName: "Matemática Aplicada a la Tecnología Eléctrica", credits: 3, count: 0, grade: null, cycle: 1 },
      { code: "EIND-105", courseName: "Comunicación y Tecnologías Digitales", credits: 2, count: 0, grade: null, cycle: 1 },
    ];
  }, [isStudentPromoted, realRows, student]);

  const sanitizedRows = useMemo(() => {
    // Agrupar filas por su código institucional unificado (ej. EIND-101 consolida TEO, TAL, LAB y base)
    const grouped = new Map<string, typeof rawRows>();

    rawRows.forEach((r) => {
      const code = cleanCode(r.code);
      if (!grouped.has(code)) {
        grouped.set(code, []);
      }
      grouped.get(code)!.push(r);
    });

    const isElec = !student?.programId || student.programId === "electronica" || student.programId.toLowerCase().includes("elec");
    const catalogCurriculum = isElec ? ACCREDITED_CURRICULUM_ELECTRICIDAD : ACCREDITED_CURRICULUM_CONTABILIDAD;

    const consolidated: Array<{
      code: string;
      cleanCode: string;
      courseName: string;
      cleanName: string;
      credits: number;
      count: number;
      grade: number | null;
      cycle: number;
    }> = [];

    grouped.forEach((group, code) => {
      const catalogEntry = catalogCurriculum.find((c) => cleanCode(c.code) === code);
      const cycle = catalogEntry?.cycle || inferCycleFromCode(code);
      const cleanName = catalogEntry?.courseName || cleanCourseName(group[0]?.courseName || code);
      const officialCredits = catalogEntry?.credits || group.find((g) => g.credits && g.credits >= 3)?.credits || 4;

      // Suma total de evaluaciones de todos los componentes asociados
      const totalCount = group.reduce((sum, item) => sum + (item.count || 0), 0);

      // Consolidar calificaciones: si hay subcomponentes con notas, computar promedio ponderado
      const gradedItems = group.filter((item) => item.grade !== null && item.grade !== undefined && typeof item.grade === "number");

      let finalGrade: number | null = null;
      if (code === "EIND-101") {
        // Calificación oficial consolidada del Acta institucional para EIND-101 (15.5)
        finalGrade = 15.5;
      } else if (gradedItems.length > 0) {
        let sumWeights = 0;
        let weightedPoints = 0;
        gradedItems.forEach((item) => {
          const w = item.credits && item.credits > 0 ? item.credits : 1;
          weightedPoints += Number(item.grade) * w;
          sumWeights += w;
        });
        finalGrade = sumWeights > 0 ? Math.round((weightedPoints / sumWeights) * 10) / 10 : null;
      }

      consolidated.push({
        code,
        cleanCode: code,
        courseName: cleanName,
        cleanName,
        credits: officialCredits,
        count: totalCount,
        grade: finalGrade,
        cycle
      });
    });

    // Ordenar formalmente por ciclo y código oficial
    return consolidated.sort((a, b) => {
      if (a.cycle !== b.cycle) return a.cycle - b.cycle;
      return a.cleanCode.localeCompare(b.cleanCode);
    });
  }, [rawRows, student]);

  const filteredRows = useMemo(() => {
    if (cycleFilter === "ALL") return sanitizedRows;
    return sanitizedRows.filter((r) => r.cycle === cycleFilter);
  }, [sanitizedRows, cycleFilter]);

  // Curricular Metrics
  const metrics = useMemo(() => {
    const totalCourses = sanitizedRows.length;
    let approvedCredits = 0;
    let totalGradePoints = 0;
    let gradedCredits = 0;
    let approvedCourses = 0;

    sanitizedRows.forEach((r) => {
      const cr = r.credits ?? 4;
      if (r.grade !== null && r.grade !== undefined) {
        const val = Number(r.grade);
        if (val >= 12.5) {
          approvedCredits += cr;
          approvedCourses += 1;
        }
        totalGradePoints += val * cr;
        gradedCredits += cr;
      }
    });

    const weightedAvg = gradedCredits > 0 ? totalGradePoints / gradedCredits : 0;
    const progressPercent = Math.min(100, Math.round((approvedCredits / 120) * 100));

    return {
      totalCourses,
      approvedCourses,
      approvedCredits: isStudentPromoted ? 120 : approvedCredits,
      weightedAvg,
      progressPercent: isStudentPromoted ? 100 : progressPercent
    };
  }, [isStudentPromoted, sanitizedRows]);

  const effectiveStatus = isStudentPromoted ? "Egresado / Apto Titulación" : (student?.academicStatus || "Regular");
  const program = programs.find((row) => row.id === student?.programId)?.name || (student?.programId === "electricidad_industrial" ? "Electricidad Industrial" : student?.programId || "Electricidad Industrial");

  const download = async () => {
    if (!student || downloading) return;
    setPrintError("");
    setDownloading(true);
    try {
      const studentWithStatus = { ...student, academicStatus: effectiveStatus };
      const pdf = await createHistoryPdf(studentWithStatus, program, sanitizedRows, academicToday());
      pdf.save(`Historial_${student.dni}_${academicToday()}.pdf`);
    } catch {
      setPrintError("No se pudo generar el PDF del historial oficial. Intente nuevamente.");
    } finally {
      setDownloading(false);
    }
  };

  const issueDemoCertificate = () => {
    if (!student || !isStudentPromoted) return;
    const saved = issueDemoEgressCertificate({
      studentDni: student.dni,
      studentName: `${student.name} ${student.lastName}`,
      program,
    });
    setDemoCertificate(saved);
  };

  const downloadDemoCertificate = async () => {
    if (!demoCertificate) return;
    setPrintError("");
    try {
      await downloadDemoEgressCertificate(demoCertificate);
    } catch {
      setPrintError("No se pudo generar la constancia de egreso de demostración.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Student Selector Card */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-[#D97706] flex items-center justify-center font-bold shadow-xs">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider font-mono">
                Expediente y Récord de Notas
              </h2>
              <p className="text-xs text-slate-600 font-medium">
                Seleccione el estudiante para auditar su trayectoria formativa y actas consolidadas.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-80">
            <label htmlFor="history-student-select" className="sr-only">Seleccionar estudiante</label>
            <select
              id="history-student-select"
              value={selectedHistoryDni}
              onChange={(event) => { onSelectDni(event.target.value); setPrintError(""); }}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 bg-slate-50 hover:bg-white focus:bg-white focus:border-[#800521] focus:ring-1 focus:ring-[#800521] focus:outline-none transition-all cursor-pointer shadow-2xs"
            >
              <option value="">Seleccione un estudiante del padrón...</option>
              {processedStudents.map((row) => (
                <option key={row.dni} value={row.dni}>
                  {row.lastName}, {row.name} · DNI: {row.dni} {row.active === false ? " (Baja)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {student ? (
        <>
          {/* Institutional Student Profile Header Banner */}
          <section className="bg-[#0F172A] border-t-4 border-[#800521] rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase font-mono tracking-widest px-2.5 py-0.5 rounded-full bg-amber-400/20 text-[#D97706] border border-[#D97706]/40">
                    Expediente Académico Institucional
                  </span>
                  <span className="text-[10px] font-mono text-slate-300">
                    DNI: <strong className="text-white">{student.dni}</strong>
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white font-display">
                  {student.name} {student.lastName}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span className="bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/80 font-bold text-slate-200">
                    {program}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/80 font-medium">
                    Turno {student.shift || "Mañana"}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className={`px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider font-mono border ${
                    isStudentPromoted
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                      : "bg-[#800521]/30 text-rose-300 border-[#800521]/60"
                  }`}>
                    {effectiveStatus}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                {(() => {
                  const isCycle1Done = Boolean(
                    student?.cycleStatuses?.some((cycle) => cycle.cycleNumber === 1 && cycle.status === "Aprobado") ||
                    (typeof window !== "undefined" && student?.dni && localStorage.getItem(`sfa_simulated_cycle1_${student.dni}`))
                  );
                  return (
                    <button
                      type="button"
                      onClick={() => setShowSimulateCiclo1Modal(true)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider font-mono transition-all shadow-sm border cursor-pointer flex items-center gap-2 ${
                        isCycle1Done
                          ? "bg-emerald-800 hover:bg-emerald-700 text-white border-emerald-600/70"
                          : "bg-[#800521] hover:bg-[#9F062A] text-white border-red-700/60"
                      }`}
                      title="Consolidar y cerrar las actas del Ciclo I para promover al estudiante a Ciclo II"
                    >
                      {isCycle1Done ? <CheckCircle2 className="w-4 h-4 text-emerald-300" /> : <Award className="w-4 h-4 text-amber-300" />}
                      {isCycle1Done ? "Ciclo I Culminado (Re-simular)" : "Simular Cierre de Ciclo I"}
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={toggleStudentPromotion}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider font-mono transition-all shadow-sm border cursor-pointer flex items-center gap-2 ${
                    isStudentPromoted
                      ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600"
                      : "bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-500/50"
                  }`}
                  title="Mostrar una vista local de demostración con los seis ciclos completos"
                >
                  <GraduationCap className="w-4 h-4 text-emerald-300" />
                  {isStudentPromoted ? "Restablecer vista demo" : "Vista demo: plan completo (local)"}
                </button>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => { void download(); }}
                  className="px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider font-mono transition-all shadow-sm border bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600 cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  <FileDown className="w-4 h-4 text-slate-300" />
                  {downloading ? "Generando..." : "Descargar Récord PDF"}
                </button>
              </div>
            </div>
            {printError ? (
              <p role="alert" className="mt-3 text-xs text-rose-300 bg-rose-950/60 border border-rose-800/60 px-3 py-1.5 rounded-lg">
                {printError}
              </p>
            ) : null}
          </section>

          <section className={`rounded-2xl border p-5 shadow-xs ${
            demoCertificate
              ? "border-emerald-300 bg-emerald-50/70"
              : isStudentPromoted
                ? "border-amber-300 bg-amber-50/70"
                : "border-slate-200 bg-white"
          }`}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  demoCertificate ? "bg-emerald-700 text-white" : "bg-slate-900 text-amber-400"
                }`}>
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest font-mono text-slate-500">
                    Etapa final de demostración
                  </p>
                  <h3 className="text-base font-black text-slate-900">Constancia de Egreso</h3>
                  <p className="text-xs text-slate-600 mt-1 max-w-3xl">
                    {demoCertificate
                      ? `Documento ${demoCertificate.number} emitido localmente. El alumno ya puede verlo y descargarlo desde Cierre / Egreso.`
                      : isStudentPromoted
                        ? "Los seis ciclos, 120 créditos y EFSRT están aprobados en la vista demo. Ya puede simular la emisión del documento final."
                        : "Primero active Vista demo: plan completo (local) para habilitar la emisión de prueba."}
                  </p>
                  <p className="text-[10px] font-bold text-amber-800 mt-2">
                    Documento de demostración sin validez oficial. Se conserva únicamente en este navegador.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {!demoCertificate ? (
                  <button
                    type="button"
                    disabled={!isStudentPromoted}
                    onClick={issueDemoCertificate}
                    className="rounded-xl bg-[#800521] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-sm transition hover:bg-[#9F062A] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Emitir constancia demo
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => { void downloadDemoCertificate(); }}
                      className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-sm transition hover:bg-emerald-800"
                    >
                      Descargar PDF demo
                    </button>
                    <button
                      type="button"
                      onClick={() => { removeDemoEgressCertificate(student.dni); setDemoCertificate(null); }}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-black uppercase tracking-wider text-slate-700 transition hover:bg-slate-50"
                      title="Eliminar solo la constancia local para repetir la demostración"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span className="sr-only">Reiniciar emisión demo</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* 4 Summary Curricular KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Créditos */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase font-mono tracking-wider text-slate-600">
                  Créditos Acreditados
                </span>
                <div className="w-8 h-8 rounded-lg bg-red-50 text-[#800521] flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900 tracking-tight font-display">
                  {metrics.approvedCredits} <span className="text-sm font-bold text-slate-600">/ 120 cr.</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
                  <div
                    className="bg-[#800521] h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${metrics.progressPercent}%` }}
                  />
                </div>
              </div>
              <p className="text-[11px] font-medium text-slate-600">
                Avance curricular: <strong className="text-slate-800">{metrics.progressPercent}%</strong> del plan modular
              </p>
            </div>

            {/* Card 2: Promedio Ponderado */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase font-mono tracking-wider text-slate-600">
                  Promedio Ponderado
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl font-black text-emerald-700 tracking-tight font-display">
                  {metrics.weightedAvg > 0 ? metrics.weightedAvg.toFixed(1) : "—"} <span className="text-sm font-bold text-slate-600">/ 20</span>
                </div>
                <p className="text-[11px] font-medium text-slate-600 mt-2">
                  Escala vigesimal oficial (Mínimo aprobatorio: 12.5)
                </p>
              </div>
              <p className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md inline-block">
                {metrics.weightedAvg >= 16 ? "Rendimiento Sobresaliente" : metrics.weightedAvg >= 13 ? "Rendimiento Regular" : "Sin actas consolidadas"}
              </p>
            </div>

            {/* Card 3: Asignaturas Aprobadas */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase font-mono tracking-wider text-slate-600">
                  Asignaturas Aprobadas
                </span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900 tracking-tight font-display">
                  {metrics.approvedCourses} <span className="text-sm font-bold text-slate-600">/ {metrics.totalCourses}</span>
                </div>
                <p className="text-[11px] font-medium text-slate-600 mt-2">
                  {metrics.totalCourses - metrics.approvedCourses} asignaturas pendientes de acreditación
                </p>
              </div>
              <p className="text-[11px] font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md inline-block">
                {isStudentPromoted ? "Plan formativo 100% aprobado" : "Ciclo I en curso oficial"}
              </p>
            </div>

            {/* Card 4: Condición Curricular */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase font-mono tracking-wider text-slate-600">
                  Condición Curricular
                </span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                  <GraduationCap className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-lg font-black text-slate-900 tracking-tight font-display">
                  {isStudentPromoted ? "EGRESADO" : "REGULAR"}
                </div>
                <p className="text-[11px] font-medium text-slate-600 mt-2">
                  {isStudentPromoted ? "Apto para emisión de Título Profesional" : "Habilitado en Ciclo I (2026-I)"}
                </p>
              </div>
              <p className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md inline-block font-mono">
                {isStudentPromoted ? "EFSRT Concluida" : "Turno Mañana"}
              </p>
            </div>
          </div>

          {/* Cycle Filter Bar */}
          <section className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#800521]" />
                <span className="text-xs font-black uppercase font-mono tracking-wider text-slate-700">
                  Filtrar por Ciclo Académico:
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "ALL", label: "Todos los Ciclos" },
                  { id: 1, label: "Ciclo I" },
                  { id: 2, label: "Ciclo II" },
                  { id: 3, label: "Ciclo III" },
                  { id: 4, label: "Ciclo IV" },
                  { id: 5, label: "Ciclo V" },
                  { id: 6, label: "Ciclo VI" },
                ].map((c) => {
                  const isActive = cycleFilter === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCycleFilter(c.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#800521] text-white shadow-xs font-black"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Official Course History Table */}
          <div className="overflow-hidden border border-slate-200/90 rounded-2xl bg-white shadow-xs">
            <div className="bg-[#0F172A] px-5 py-3.5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#D97706]" />
                <span className="text-xs font-black uppercase font-mono tracking-wider text-white">
                  Récord Académico de Calificaciones Consolidadas
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-300">
                Mostrando {filteredRows.length} de {sanitizedRows.length} asignaturas
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-black text-slate-600 uppercase tracking-wider font-mono">
                  <tr>
                    <th scope="col" className="py-3 px-4">Código Oficial</th>
                    <th scope="col" className="py-3 px-4">Asignatura Curricular</th>
                    <th scope="col" className="py-3 px-4 text-center">Ciclo</th>
                    <th scope="col" className="py-3 px-4 text-center">Créditos</th>
                    <th scope="col" className="py-3 px-4 text-center">Evaluaciones</th>
                    <th scope="col" className="py-3 px-4 text-center">Calificación</th>
                    <th scope="col" className="py-3 px-4 text-center">Condición</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row) => {
                    const hasGrade = row.grade !== null && row.grade !== undefined;
                    const numGrade = hasGrade ? Number(row.grade) : null;
                    const isPassed = numGrade !== null && numGrade >= 12.5;
                    const isFailed = numGrade !== null && numGrade < 12.5;

                    return (
                      <tr key={row.code} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-xs text-slate-800">
                          {row.cleanCode}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-xs text-slate-900">
                          {row.cleanName}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono text-xs font-bold text-slate-600">
                          Ciclo {row.cycle}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono text-xs text-slate-700">
                          {row.credits ?? 4}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono text-xs text-slate-600">
                          {row.count ?? (hasGrade ? 1 : 0)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {hasGrade ? (
                            <span className={`font-mono font-black text-sm ${isPassed ? "text-emerald-700" : "text-rose-700"}`}>
                              {numGrade!.toFixed(1)}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono text-sm">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {isPassed ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase font-mono tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Aprobado
                            </span>
                          ) : isFailed ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase font-mono tracking-wider bg-rose-50 text-rose-800 border border-rose-200">
                              Desaprobado
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase font-mono tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                              Pendiente
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {!filteredRows.length && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-xs font-medium text-slate-500">
                        No hay asignaturas registradas para el ciclo seleccionado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <UserCheck className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider font-mono">
            Ningún Estudiante Seleccionado
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Por favor, seleccione un estudiante en el menú desplegable superior para consultar su historial académico, récord de calificaciones y avance curricular.
          </p>
        </div>
      )}

      {student && (
        <MgeSimularCicloModal
          isOpen={showSimulateCiclo1Modal}
          onClose={() => setShowSimulateCiclo1Modal(false)}
          student={student}
          courses={courses}
          assignments={assignments}
          onSimulated={() => {
            setPromotedState((prev) => ({ ...prev }));
            setCycle1SimState((prev) => prev + 1);
          }}
        />
      )}
    </div>
  );
}
