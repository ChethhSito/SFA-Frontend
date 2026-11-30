import React, { useState } from "react";
import {
  Users,
  MapPin,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Award,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
  Check,
} from "lucide-react";
import { Applicant } from "../../../types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import PageTransition from "../../ui/PageTransition";
import { AdminAdmissionPinModal } from "../modals/AdminAdmissionPinModal";
import { Pagination, usePagination } from "../../ui/Pagination";

interface PostulantesTabProps {
  applicants: Applicant[];
  selectedPeriodId: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  postulantesCareerFilter: string;
  setPostulantesCareerFilter: (c: string) => void;
  postulantesClassroomFilter: string;
  setPostulantesClassroomFilter: (c: string) => void;
  onUpdateApplicants: (apps: Applicant[]) => void;
  renderPeriodSelector: () => React.ReactNode;
  notify?: (message: string, kind?: "success" | "error" | "warning" | "info") => void;
}

export const PostulantesTab: React.FC<PostulantesTabProps> = ({
  applicants,
  selectedPeriodId,
  searchQuery,
  setSearchQuery,
  postulantesCareerFilter,
  setPostulantesCareerFilter,
  postulantesClassroomFilter,
  setPostulantesClassroomFilter,
  onUpdateApplicants,
  renderPeriodSelector,
  notify,
}) => {
  // Modal de PIN institucional para admitir formalmente al postulante
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [selectedAppForPin, setSelectedAppForPin] = useState<Applicant | null>(null);

  const activeApps = applicants.filter((app) => 
    !selectedPeriodId || 
    selectedPeriodId === "all" || app.periodId === selectedPeriodId
  );

  // Un candidato califica como "Postulante Apto" cuando sus 4 documentos y su pago de tasa están validados
  const readyPostulantes = activeApps.filter((app) => {
    let localDocStatus: any = null;
    try {
      const raw = localStorage.getItem(`sfa_doc_status_${app.dni}`);
      if (raw) localDocStatus = JSON.parse(raw);
    } catch (e) {}

    let localPayStatus: string | null = null;
    try {
      localPayStatus = localStorage.getItem(`sfa_payment_status_${app.dni}`);
    } catch (e) {}

    const appDocs = { ...(app.docs || {}), ...(localDocStatus || {}) };
    const isDni = appDocs?.dniFile?.status === "Validado";
    const isCert = appDocs?.certificadoFile?.status === "Validado";
    const isPartida = appDocs?.partidaFile ? (appDocs.partidaFile.status === "Validado" || appDocs.partidaFile.status === "No Enviado") : true;
    const isFoto = appDocs?.fotoFile?.status === "Validado";
    const isPayment = localPayStatus === "Validado" || app.paymentStatus === "Validado";
    return isDni && isCert && isPartida && isFoto && isPayment;
  });

  // Filtrado por texto, carrera y aula
  const filteredList = readyPostulantes.filter((app) => {
    const fullName = `${app.name} ${app.lastName}`.toLowerCase();
    const matchesQuery =
      fullName.includes(searchQuery.toLowerCase()) ||
      app.dni.includes(searchQuery) ||
      (app.applicantCode && app.applicantCode.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesQuery) return false;

    if (postulantesCareerFilter !== "all" && app.programId !== postulantesCareerFilter) {
      return false;
    }

    if (postulantesClassroomFilter !== "all") {
      if (postulantesClassroomFilter === "none") {
        return !app.examClassroom;
      }
      return app.examClassroom === postulantesClassroomFilter;
    }

    return true;
  });
  const pagination = usePagination<Applicant>(filteredList, 10, `${selectedPeriodId}|${searchQuery}|${postulantesCareerFilter}|${postulantesClassroomFilter}`, "sfa_admin_applicants_page_size");

  const admittedCount = readyPostulantes.filter((a) => a.admitted === "ADMITIDO" || a.admitted === true).length;
  const notAdmittedCount = readyPostulantes.filter((a) => a.admitted === "NO ADMITIDO").length;
  const pendingCount = readyPostulantes.filter(
    (a) => a.admitted !== "ADMITIDO" && a.admitted !== true && a.admitted !== "NO ADMITIDO"
  ).length;
  const hasClassroomCount = readyPostulantes.filter((a) => !!a.examClassroom).length;

  const classroomOptions = [
    "Aula 101 - Pabellón A (Teoría)",
    "Aula 102 - Pabellón A (Teoría)",
    "Aula 201 - Pabellón B (Teoría)",
    "Aula 202 - Pabellón B (Teoría)",
    "Laboratorio L-101 (Cómputo)",
    "Taller Electricidad 1",
    "Auditorio Principal San Francisco",
  ];

  const handleAssignClassroom = (dni: string, classroom: string) => {
    const updatedList = applicants.map((a) => {
      if (a.dni === dni) {
        return {
          ...a,
          examClassroom: classroom || undefined,
          examStatus: classroom ? ("Programado" as const) : ("No Programado" as const),
        };
      }
      return a;
    });
    onUpdateApplicants(updatedList);
    if (classroom) {
      notify?.(`Aula asignada con éxito: ${classroom}`, "success");
    } else {
      notify?.("Asignación de aula removida.", "info");
    }
  };

  const handleOpenPinModal = (app: Applicant) => {
    setSelectedAppForPin(app);
    setPinModalOpen(true);
  };

  const handleConfirmAdmissionWithPin = (dni: string) => {
    const target = applicants.find((a) => a.dni === dni);
    const updatedList = applicants.map((a) => {
      if (a.dni === dni) {
        return {
          ...a,
          admitted: "ADMITIDO" as const,
          folderStatus: "Approved" as const,
          folderApprovedAt: new Date().toISOString().split("T")[0],
          examStatus: "Evaluado" as const,
        };
      }
      return a;
    });
    onUpdateApplicants(updatedList);
    notify?.(
      `¡Firma digital validada! ${target?.name || "El postulante"} ${target?.lastName || ""} ha sido OFICIALMENTE ADMITIDO y habilitado para el proceso de matrícula.`,
      "success"
    );
  };

  const handleRevertAdmission = (dni: string) => {
    const updatedList = applicants.map((a) => {
      if (a.dni === dni) {
        return {
          ...a,
          admitted: "PENDIENTE" as any,
        };
      }
      return a;
    });
    onUpdateApplicants(updatedList);
    notify?.("Estado de admisión revertido a Pendiente de Evaluación.", "info");
  };

  const handleMarkNotAdmitted = (dni: string) => {
    const target = applicants.find((a) => a.dni === dni);
    const updatedList = applicants.map((a) => {
      if (a.dni === dni) {
        return {
          ...a,
          admitted: "NO ADMITIDO" as const,
        };
      }
      return a;
    });
    onUpdateApplicants(updatedList);
    notify?.(`El postulante ${target?.name || ""} ha sido calificado como NO ADMITIDO.`, "warning");
  };

  return (
    <PageTransition id="postulantes" className="space-y-6 text-left">
      <PageHeader
        title="Postulantes Aptos (Examen de Admisión)"
        subtitle="Gestione los postulantes que ya tienen sus 5 requisitos completamente validados (4 documentos y pago S/.120 de Tasa confirmados). Asigne aulas físicas de evaluación y registre los resultados para admisión mediante firma digital."
        icon={<Users className="w-6 h-6 text-[#9F062A]" />}
      />

      <div className="space-y-6">
        {/* Stats Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-3xs text-left">
            <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block">
              Total Postulantes Aptos
            </span>
            <span className="text-xl font-black text-slate-800 mt-1 block font-mono">
              {readyPostulantes.length}
            </span>
            <span className="text-[9px] text-emerald-600 font-bold block mt-0.5">Expedientes 100% aprobados</span>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-3xs text-left">
            <span className="text-[9px] text-indigo-600 font-extrabold uppercase tracking-wider block">
              Con Aula Asignada
            </span>
            <span className="text-xl font-black text-indigo-700 mt-1 block font-mono">
              {hasClassroomCount} de {readyPostulantes.length}
            </span>
            <span className="text-[9px] text-slate-500 font-bold block mt-0.5">Aulas distribuidas</span>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-3xs text-left">
            <span className="text-[9px] text-amber-600 font-extrabold uppercase tracking-wider block">
              Evaluación Pendiente
            </span>
            <span className="text-xl font-black text-amber-700 mt-1 block font-mono">{pendingCount}</span>
            <span className="text-[9px] text-slate-500 font-bold block mt-0.5">Esperando examen</span>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-3xs text-left">
            <span className="text-[9px] text-[#9F062A] font-extrabold uppercase tracking-wider block">
              Admitidos (Ingresantes)
            </span>
            <span className="text-xl font-black text-[#9F062A] mt-1 block font-mono">{admittedCount}</span>
            <span className="text-[9px] text-slate-500 font-bold block mt-0.5">
              Historial rechazados: {notAdmittedCount}
            </span>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-3xs flex flex-wrap gap-4 items-center justify-between text-xs font-bold text-slate-700">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input inline */}
            <div className="relative">
              <input
                type="text"
                placeholder="Buscar por DNI, Nombre o Código..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-[#9F062A]"
              />
            </div>

            {/* Career Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-extrabold uppercase text-[9px]">Especialidad:</span>
              <select
                value={postulantesCareerFilter}
                onChange={(e) => setPostulantesCareerFilter(e.target.value)}
                className="border border-slate-200 bg-white rounded-lg px-2.5 py-1 text-xs text-slate-700 font-bold focus:outline-[#9F062A] cursor-pointer"
              >
                <option value="all">TODAS</option>
                <option value="electronica">ELECTRICIDAD INDUSTRIAL</option>
                <option value="contabilidad">CONTABILIDAD</option>
              </select>
            </div>

            {/* Classroom Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-extrabold uppercase text-[9px]">Aula Examen:</span>
              <select
                value={postulantesClassroomFilter}
                onChange={(e) => setPostulantesClassroomFilter(e.target.value)}
                className="border border-slate-200 bg-white rounded-lg px-2.5 py-1 text-xs text-slate-700 font-bold focus:outline-[#9F062A] cursor-pointer"
              >
                <option value="all">TODAS LAS AULAS</option>
                <option value="none">SIN AULA ASIGNADA</option>
                {classroomOptions.map((cl) => (
                  <option key={cl} value={cl}>
                    {cl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 font-extrabold uppercase">
            Resultados Filtrados: {filteredList.length} de {readyPostulantes.length}
          </div>
        </div>

        {/* Listings Table */}
        <Card className="overflow-hidden border border-slate-200/90 shadow-sm mt-4">
          <CardHeader className="bg-slate-50/70 border-b border-slate-100 py-3.5 px-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="text-left">
                <CardTitle className="text-sm font-black text-slate-800 tracking-tight">Control de Aulas y Resultados Oficiales de Admisión</CardTitle>
                <CardDescription className="text-xs text-slate-500 font-medium">
                  Gestione la asignación de aulas físicas para el examen presencial y registre la resolución oficial de ingreso mediante firma digital con PIN.
                </CardDescription>
              </div>
              <span className="self-start sm:self-auto px-2.5 py-1 rounded-full text-[10.5px] font-mono font-bold bg-slate-200 text-slate-700">
                {filteredList.length} {filteredList.length === 1 ? "postulante" : "postulantes"}
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {readyPostulantes.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs font-bold space-y-2">
                <p>No se encontraron expedientes aptos en este período.</p>
                <p className="text-[10px] text-slate-500 font-medium max-w-md mx-auto">
                  Recuerde que para pasar a esta lista, cada prepostulante debe tener sus 4 documentos (DNI, Certificado, Partida/Foto) evaluados como "Validado" en la carpeta, y el pago de tasa de admisión cobrado y "Validado" por Caja.
                </p>
              </div>
            ) : filteredList.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs font-bold leading-normal">
                Ningún postulante coincide con los criterios de búsqueda o filtros seleccionados.
              </div>
            ) : (
              <div className="overflow-x-auto text-[11.5px] font-semibold animate-scale-up">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 border-b border-slate-800 text-white font-extrabold uppercase tracking-wide text-[10px]">
                      <th className="p-3.5">Postulante / Identificación</th>
                      <th className="p-3.5">Carrera Postulada</th>
                      <th className="p-3.5">Aula de Examen Presencial</th>
                      <th className="p-3.5 text-center">Decisión Oficial de Admisión</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                    {pagination.items.map((app) => {
                      const isAdmitted = app.admitted === "ADMITIDO" || app.admitted === true;
                      const isNotAdmitted = app.admitted === "NO ADMITIDO";
                      const initial1 = (app.name || "P").charAt(0).toUpperCase();
                      const initial2 = (app.lastName || "R").charAt(0).toUpperCase();

                      return (
                        <tr key={app.dni} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-slate-100 text-[#9F062A] font-extrabold flex items-center justify-center border border-slate-200 select-none shrink-0 shadow-3xs">
                                {initial1}{initial2}
                              </div>
                              <div>
                                <h4 className="font-bold text-[#9F062A] uppercase leading-none block text-[11.5px] whitespace-nowrap">
                                  {app.name} {app.lastName}
                                </h4>
                                <span className="text-[10px] text-slate-500 font-bold block mt-1 tracking-tight whitespace-nowrap">
                                  DNI: {app.dni} | Código:{" "}
                                  <span className="font-mono text-slate-800">
                                    {app.applicantCode || "PE-2027-" + app.dni.slice(-4)}
                                  </span>
                                  {app.phone ? ` | Tel: ${app.phone}` : ""}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5 uppercase text-xs text-slate-800 font-bold tracking-tight whitespace-nowrap">
                            {app.programId === "electronica" ? "Electricidad Industrial" : "Contabilidad"}
                          </td>

                          {/* Control de Aula de Examen */}
                          <td className="p-3.5">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <div className="relative">
                                <select
                                  value={app.examClassroom || ""}
                                  onChange={(e) => handleAssignClassroom(app.dni, e.target.value)}
                                  className={`text-xs font-bold rounded-lg pl-3 pr-8 py-1.5 border shadow-3xs cursor-pointer focus:outline-none transition-all appearance-none ${
                                    app.examClassroom
                                      ? "bg-indigo-50/90 text-indigo-900 border-indigo-200 focus:border-indigo-400"
                                      : "bg-slate-50 text-slate-700 border-slate-200 focus:border-[#9F062A]"
                                  }`}
                                >
                                  <option value="">-- Sin Asignar Aula --</option>
                                  {classroomOptions.map((option) => (
                                    <option key={option} value={option}>
                                      {option}
                                    </option>
                                  ))}
                                </select>
                                <MapPin
                                  className={`w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                                    app.examClassroom ? "text-indigo-600" : "text-slate-400"
                                  }`}
                                />
                              </div>

                              {app.examClassroom ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-3xs">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  Aula Asignada
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shadow-3xs">
                                  Por Asignar
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Estado de Admisión con Componente de PIN */}
                          <td className="p-3.5 text-center whitespace-nowrap">
                            {isAdmitted ? (
                              <div className="flex items-center justify-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-3xs">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  ADMITIDO (INGRESO APROBADO)
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRevertAdmission(app.dni)}
                                  className="text-[10px] font-extrabold text-slate-400 hover:text-rose-600 hover:underline uppercase tracking-wider cursor-pointer ml-1"
                                  title="Revertir ingreso a Pendiente"
                                >
                                  Revertir
                                </button>
                              </div>
                            ) : isNotAdmitted ? (
                              <div className="flex items-center justify-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-rose-100 text-rose-800 border border-rose-300 shadow-3xs">
                                  <XCircle className="w-4 h-4 text-rose-600" />
                                  NO ADMITIDO
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRevertAdmission(app.dni)}
                                  className="text-[10px] font-extrabold text-slate-400 hover:text-indigo-600 hover:underline uppercase tracking-wider cursor-pointer ml-1"
                                  title="Revertir a Pendiente"
                                >
                                  Revertir
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenPinModal(app)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white shadow-3xs transition-all hover:scale-105 active:scale-95 cursor-pointer"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-100" />
                                  <span>Admitir</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMarkNotAdmitted(app.dni)}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold uppercase text-slate-500 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer"
                                  title="Calificar como No Admitido"
                                >
                                  No Admitir
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <Pagination total={filteredList.length} page={pagination.page} pageSize={pagination.pageSize} pageCount={pagination.pageCount} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} label="postulantes" />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* MODAL INSTITUCIONAL DE FIRMA DIGITAL CON PIN */}
      <AdminAdmissionPinModal
        isOpen={pinModalOpen}
        applicant={selectedAppForPin}
        onConfirmAdmission={handleConfirmAdmissionWithPin}
        onClose={() => {
          setPinModalOpen(false);
          setSelectedAppForPin(null);
        }}
      />
    </PageTransition>
  );
};
