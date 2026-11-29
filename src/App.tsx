/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { useAppData } from "./hooks/useAppData";
import { PortalHome, LoginPortal } from "./components/portal";
import { NotFoundPage } from "./components/ui";
const AdminRouter = lazy(() => import("./components/routers/AdminRouter"));
const SuperAdminRouter = lazy(() => import("./components/routers/SuperAdminRouter"));
const MpaRouter = lazy(() => import("./components/routers/MpaRouter"));
const MgeRouter = lazy(() => import("./components/routers/MgeRouter"));
const MafRouter = lazy(() => import("./components/routers/MafRouter"));
const SecretariaRouter = lazy(() => import("./components/routers/SecretariaRouter"));
const PostulanteRouter = lazy(() => import("./components/routers/PostulanteRouter"));
const AlumnoRouter = lazy(() => import("./components/routers/AlumnoRouter"));
const DocenteRouter = lazy(() => import("./components/routers/DocenteRouter"));
const SFABot = lazy(() => import("./components/bot/SFABot"));

const RouteLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-100">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-4 border-[#9F062A]/20 border-t-[#9F062A] rounded-full animate-spin" />
      <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Cargando módulo...</span>
    </div>
  </div>
);

export default function App() {
  const {
    currentUser,
    setCurrentUser,
    customAlert,
    setCustomAlert,
    applicants,
    enrollments,
    studentsData,
    classrooms,
    teachers,
    courses,
    materials,
    assignments,
    evaluations,
    attendance,
    attendanceLoading,
    attendanceError,
    reloadAttendance,
    cycleStatuses,
    setCycleStatuses,
    graduations,
    admissionPeriods,
    setAdmissionPeriods,
    reloadAdmissionPeriods,
    reloadApplicants,
    reloadEnrollments,
    reloadStudents,
    handleUpdateApplicantsFromAdmin,
    handleUpdateEnrollments,
    handleCreateEnrollment,
    handleUpdateEnrollmentByDni,
    handleUpdateStudentsData,
    handleSetStudentActive,
    studentsLoading, studentsError, enrollmentsLoading, enrollmentsError, coursesLoading, coursesError, assignmentsLoading, assignmentsError,
    graduationsLoading, graduationsError,
    reloadGraduations,
    handleUpdateClassrooms,
    handleUpdateTeachers,
    handleUpdateCourses,
    handleUpdateMaterials,
    handleUpdateAssignments,
    refreshAssignments,
    handleUpdateAttendance,
    handleUpdateGraduations,
    handleLogout,
    handleLoginSuccess
  } = useAppData();

  useEffect(() => {
    void reloadApplicants?.();
    void reloadAdmissionPeriods?.();
    void reloadEnrollments?.();
    void reloadStudents?.();
    void reloadGraduations?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.role]);

  const handleEnterIntranet = () => {
    const roles = ["superadmin", "administrador", "postulante", "alumno", "docente", "mpa", "mge", "maf", "secretaria"];
    for (const r of roles) {
      const s = localStorage.getItem(`sfa_session_${r}`);
      if (s) {
        setCurrentUser({ role: r as any, identifier: s });
        return;
      }
    }
    setCurrentUser({ role: "login", identifier: "" });
  };

  const handleGoPortal = () => {
    setCurrentUser({ role: "portal", identifier: "" });
  };

  const handleUpdateApplicant = (updated: any) => {

    const exists = applicants.some((a) => a.dni === updated.dni);
    const nextList = exists
      ? applicants.map((a) => (a.dni === updated.dni ? updated : a))
      : [...applicants, updated];

    if (updated.admitted === true || updated.admitted === "ADMITIDO") {
      const existsEnroll = enrollments.some((e) => e.studentDni === updated.dni);
      if (!existsEnroll) {
        const appDocs = updated.docs || {};
        const isApproved = updated.folderStatus === "Approved" || updated.folderStatus === "Enrolled" || updated.admitted === "ADMITIDO" || updated.admitted === true;
        const defaultStatus = isApproved ? ("Validado" as const) : ("Pendiente" as const);
        const newEnrollmentRow = {
          studentDni: updated.dni,
          programId: updated.programId,
          academicStatus: "ADMITIDO" as const,
          docs: {
            dniFile: appDocs.dniFile || { status: "No Enviado" as const },
            certificadoFile: appDocs.certificadoFile || { status: "No Enviado" as const },
            partidaFile: appDocs.partidaFile || { status: "No Enviado" as const },
            fotoFile: appDocs.fotoFile || { status: "No Enviado" as const }
          },
          paymentStatus: "No Pagado" as const
        };
        handleUpdateEnrollments([...enrollments, newEnrollmentRow]);

        const newStudentPersonal = {
          dni: updated.dni,
          birthDate: "",
          name: updated.name,
          lastName: updated.lastName,
          gender: "Masculino",
          email: updated.email,
          phone: updated.phone,
          address: "",
          district: "",
          province: "",
          emergencyName: "",
          emergencyPhone: "",
          emergencyRelation: ""
        };
        handleUpdateStudentsData({ ...studentsData, [updated.dni]: newStudentPersonal });

        const newCycleStatus = [
          {
            cycleNumber: 1,
            year: 2026,
            status: "Pendiente" as const,
            average: 0,
            credits: 24,
            courses: updated.programId === "electronica" ? [
              { name: "Introducción a la Electricidad", grade: 0, approved: false },
              { name: "Matemática Aplicada I", grade: 0, approved: false }
            ] : [
              { name: "Introducción a la Contabilidad", grade: 0, approved: false },
              { name: "Matemática Financiera", grade: 0, approved: false }
            ]
          }
        ];
        setCycleStatuses({ ...cycleStatuses, [updated.dni]: newCycleStatus });
      }
    }

    handleUpdateApplicantsFromAdmin(nextList);
  };

  const handleUpdateEnrollment = (enr: any) => {
    const exists = enrollments.some((item) => item.studentDni === enr.studentDni);
    const nextList = exists
      ? enrollments.map((item) => (item.studentDni === enr.studentDni ? enr : item))
      : [...enrollments, enr];
    handleUpdateEnrollments(nextList);
  };

  const handleUpdatePersonalData = (studentDni: string, details: any) => {
    handleUpdateStudentsData({ ...studentsData, [studentDni]: details });
  };

  return (
    <div id="root-viewport" className="min-h-screen bg-slate-100 selection:bg-[#9F062A] selection:text-white">
      {/* 1. Portal Public view */}
      {currentUser.role === "portal" && (
        <PortalHome
          onEnterIntranet={handleEnterIntranet}
          onLogout={handleLogout}
          admissionPeriods={admissionPeriods}
          onApplicantCreated={() => void reloadApplicants?.()}
        />
      )}

      {/* 2. Login Gateway */}
      {currentUser.role === "login" && (
        <LoginPortal
          onBack={() => setCurrentUser({ role: "portal", identifier: "" })}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {/* 3. Applicant workspace */}
      <Suspense fallback={<RouteLoader />}>
      {currentUser.role === "postulante" && (
        <PostulanteRouter
          applicants={applicants}
          enrollments={enrollments}
          onUpdateApplicant={handleUpdateApplicant}
          onUpdateEnrollment={handleUpdateEnrollment}
          onLogout={handleLogout}
          onGoToPortal={handleGoPortal}
          onSwitchRole={handleLoginSuccess}
        />
      )}


      {/* 4. Student regular dashboard */}
      {currentUser.role === "alumno" && (
        <AlumnoRouter
          attendanceLoading={attendanceLoading}
          attendanceError={attendanceError}
          onReloadAttendance={reloadAttendance}
          enrollments={enrollments}
          studentsData={studentsData}
          courses={courses}
          materials={materials}
          assignments={assignments}
          assignmentsLoading={assignmentsLoading}
          evaluations={evaluations}
          attendance={attendance}
          cycleStatuses={cycleStatuses}
          graduations={graduations}
          onUpdatePersonal={handleUpdatePersonalData}
          onUpdateEnrollment={handleUpdateEnrollment}
          onUpdateAssignments={handleUpdateAssignments}
          onLogout={handleLogout}
            onGoToPortal={handleGoPortal}
        />
      )}

      {/* 5. Teacher registry panel */}
      {currentUser.role === "docente" && (
        <DocenteRouter
          attendanceLoading={attendanceLoading}
          attendanceError={attendanceError}
          onReloadAttendance={reloadAttendance}
          teachers={teachers}
          courses={courses}
          materials={materials}
          assignments={assignments}
          assignmentsLoading={assignmentsLoading}
          evaluations={evaluations}
          attendance={attendance}
          studentsList={studentsData}
          enrollments={enrollments}
          onUpdateMaterials={handleUpdateMaterials}
          onUpdateAssignments={handleUpdateAssignments}
          onRefreshAssignments={refreshAssignments}
          onUpdateAttendance={handleUpdateAttendance}
          onLogout={handleLogout}
          onGoToPortal={handleGoPortal}
        />
      )}

      {/* 5.5 SuperAdmin System Administration panel */}
      {currentUser.role === "superadmin" && (
        <SuperAdminRouter
          onLogout={handleLogout}
          onSwitchRole={handleLoginSuccess}
          onGoToPortal={handleGoPortal}
        />
      )}

      {/* 6. Administrator backoffice panel */}
      {currentUser.role === "administrador" && (
        <AdminRouter
          applicants={applicants}
          enrollments={enrollments}
          studentsList={studentsData}
          classrooms={classrooms}
          teachers={teachers}
          graduations={graduations}
          admissionPeriods={admissionPeriods}
          courses={courses}
          assignments={assignments}
          attendance={attendance}
          onUpdateApplicants={handleUpdateApplicantsFromAdmin}
          onUpdateEnrollments={handleUpdateEnrollments}
          onUpdateClassrooms={handleUpdateClassrooms}
          onUpdateTeachers={handleUpdateTeachers}
          onUpdateGraduations={handleUpdateGraduations}
          onUpdateAdmissionPeriods={setAdmissionPeriods}
          onUpdateStudentsList={handleUpdateStudentsData}
          onUpdateCourses={handleUpdateCourses}
          onUpdateAssignments={handleUpdateAssignments}
          onUpdateAttendance={handleUpdateAttendance}
          onLogout={handleLogout}
          onGoToPortal={handleGoPortal}
        />
      )}

      {/* 7. MPA Academic Planning backoffice panel */}
      {currentUser.role === "mpa" && (
        <MpaRouter
          onLogout={handleLogout}
          onGoToPortal={handleGoPortal}
        />
      )}

      {/* 7.5 MGE Student Management backoffice panel */}
      {currentUser.role === "mge" && (
        <MgeRouter
          sourceLoading={studentsLoading || enrollmentsLoading || coursesLoading}
          sourceError={studentsError || enrollmentsError || coursesError}
          assignmentsLoading={assignmentsLoading}
          assignmentsError={assignmentsError}
          graduationsLoading={graduationsLoading}
          graduationsError={graduationsError}
          onReloadGraduations={reloadGraduations}
          onSetStudentActive={handleSetStudentActive}
          attendanceLoading={attendanceLoading}
          attendanceError={attendanceError}
          onReloadAttendance={reloadAttendance}
          onCreateEnrollment={handleCreateEnrollment}
          onSaveEnrollment={handleUpdateEnrollmentByDni}
          applicants={applicants}
          enrollments={enrollments}
          studentsList={studentsData}
          courses={courses}
          assignments={assignments}
          attendance={attendance}
          graduations={graduations}
          admissionPeriods={admissionPeriods}
          onUpdateEnrollments={handleUpdateEnrollments}
          onUpdateStudentsList={handleUpdateStudentsData}
          onUpdateCourses={handleUpdateCourses}
          onUpdateAssignments={handleUpdateAssignments}
          onUpdateAttendance={handleUpdateAttendance}
          onUpdateGraduations={handleUpdateGraduations}
          onLogout={handleLogout}
          onGoToPortal={handleGoPortal}
        />
      )}

      {/* 7.6 MAF Administration and Finance panel */}
      {currentUser.role === "maf" && (
        <MafRouter
          onLogout={handleLogout}
          onGoToPortal={handleGoPortal}
        />
      )}

      {currentUser.role === "secretaria" && (
        <SecretariaRouter onLogout={handleLogout} onGoToPortal={handleGoPortal} />
      )}

      {/* 8. Fallback 404 NOT FOUND Screen */}
      {!["portal", "login", "postulante", "alumno", "docente", "superadmin", "administrador", "mpa", "mge", "maf", "secretaria"].includes(currentUser.role) && (
        <NotFoundPage onGoToPortal={() => setCurrentUser({ role: "portal", identifier: "" })} />
      )}
      </Suspense>

      {/* Custom Global Alert Dialog */}
      {customAlert.show && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-105 max-w-sm w-full overflow-hidden transform scale-100 transition-all">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-full bg-[#9F062A]/10 flex items-center justify-center text-[#9F062A] shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">
                  Notificación Institucional
                </h3>
              </div>
              <p className="text-xs font-semibold text-slate-600 leading-relaxed whitespace-pre-line">
                {customAlert.message}
              </p>
            </div>
            <div className="bg-slate-50 px-6 py-4 flex justify-end border-t border-slate-100">
              <button
                onClick={() => setCustomAlert({ message: "", show: false })}
                className="px-5 py-2 rounded-xl bg-[#9F062A] hover:bg-[#820522] text-white text-[10px] font-bold uppercase tracking-widest transition-all active:scale-95 shadow-md shadow-[#9F062A]/20 cursor-pointer"
              >
                Aceptar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Virtual Assistant SFABot - Solo activo en el landing */}
      {currentUser.role === "portal" && (
        <Suspense fallback={null}>
          <SFABot />
        </Suspense>
      )}
    </div>
  );
}
