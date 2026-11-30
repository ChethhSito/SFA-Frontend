import React, { useMemo, useState } from "react";
import {
  CreditCard,
  AlertTriangle,
  X,
  CheckCircle2,
  Eye,
  FileText,
  Building,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { Enrollment } from "../../../types";
import { ProcessedStudent } from "../mgeTypes";
import { Pagination, usePagination } from "../../ui/Pagination";

interface Props {
  processedStudents: ProcessedStudent[];
  enrollments: Enrollment[];
}

export default function MgePagosTab({
  processedStudents,
  enrollments,
}: Props) {
  const [auditingStudent, setAuditingStudent] = useState<ProcessedStudent | null>(null);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return processedStudents.filter((student) =>
      (!term || `${student.dni} ${student.name} ${student.lastName}`.toLowerCase().includes(term)) &&
      (paymentFilter === "all" || student.paymentStatus === paymentFilter || (paymentFilter === "Pendiente" && !["Validado", "Observado"].includes(student.paymentStatus || "")))
    );
  }, [paymentFilter, processedStudents, search]);
  const pagination = usePagination<ProcessedStudent>(filteredStudents, 10, `${search}|${paymentFilter}`, "sfa_mge_payments_page_size");

  const activeEnrollmentForAudit = auditingStudent
    ? enrollments.find((e) => e.studentDni === auditingStudent.dni)
    : null;

  const handleOpenAudit = (st: ProcessedStudent) => {
    setAuditingStudent(st);
  };

  // Contadores
  const totalValidados = processedStudents.filter((s) => s.paymentStatus === "Validado").length;
  const totalPendientes = processedStudents.filter((s) => s.paymentStatus !== "Validado" && s.paymentStatus !== "Observado").length;
  const totalObservados = processedStudents.filter((s) => s.paymentStatus === "Observado").length;

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Banner Institucional de seguimiento financiero */}
      <div className="bg-gradient-to-r from-[#800521] via-slate-900 to-slate-900 text-white rounded-2xl p-5 shadow-sm border-b-4 border-amber-500 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-amber-400" />
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
              Seguimiento Financiero de Matrículas Semestrales
            </h2>
          </div>
          <p className="text-[11px] text-white/80 max-w-2xl leading-relaxed">
            Consulta de los comprobantes de matrícula regular (S/ 250.00) y del resultado de conciliación informado exclusivamente por Tesorería MAF.
          </p>
        </div>

        {/* Contadores */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-black/30 border border-white/10 rounded-xl px-3.5 py-2 text-center">
            <span className="block text-base font-black text-emerald-400 font-mono">{totalValidados}</span>
            <span className="block text-[9.5px] uppercase font-bold text-white/70 tracking-wider">Validados</span>
          </div>
          <div className="bg-black/30 border border-white/10 rounded-xl px-3.5 py-2 text-center">
            <span className="block text-base font-black text-amber-400 font-mono">{totalPendientes}</span>
            <span className="block text-[9.5px] uppercase font-bold text-white/70 tracking-wider">Pendientes</span>
          </div>
          <div className="bg-black/30 border border-white/10 rounded-xl px-3.5 py-2 text-center">
            <span className="block text-base font-black text-rose-400 font-mono">{totalObservados}</span>
            <span className="block text-[9.5px] uppercase font-bold text-white/70 tracking-wider">Observados</span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3 shadow-2xs">
        <input aria-label="Buscar pago por estudiante" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por DNI o nombre..." className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold" />
        <select aria-label="Filtrar estado de pago" value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)} className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold bg-white">
          <option value="all">Todos los estados</option><option value="Validado">Validados</option><option value="Pendiente">Pendientes</option><option value="Observado">Observados</option>
        </select>
      </div>

      {/* Tabla Oficial de Comprobantes y Operaciones */}
      <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-3xs">
        <div className="bg-slate-900 text-white px-5 py-3 flex justify-between items-center border-b-2 border-amber-500">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-amber-400" />
            <span className="font-extrabold text-xs uppercase tracking-wider font-mono">
              Consulta de Pagos Confirmados por MAF • Periodo 2026-I
            </span>
          </div>
          <span className="text-[10px] text-slate-300 font-bold font-mono">
            Tarifa Oficial: S/ 250.00
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[9.5px] font-black tracking-wider">
                <th className="px-5 py-3.5">Estudiante</th>
                <th className="px-5 py-3.5">Concepto y Arancel</th>
                <th className="px-5 py-3.5">Comprobante / Operación</th>
                <th className="px-5 py-3.5 text-center">Estado de Conciliación</th>
                <th className="px-5 py-3.5 text-right">Consulta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? <tr><td colSpan={5} className="px-5 py-10 text-center text-xs font-bold text-slate-400">No hay pagos que coincidan con los filtros.</td></tr> : pagination.items.map((st) => {
                const enrollment = enrollments.find((item) => item.studentDni === st.dni);
                const operation = enrollment?.paymentOperation?.trim();
                const validated = st.paymentStatus === "Validado";
                const isObserved = st.paymentStatus === "Observado";
                const hasVoucher = Boolean(operation);

                const initials = `${st.name?.charAt(0) || ""}${st.lastName?.charAt(0) || ""}`.toUpperCase();

                return (
                  <tr key={st.dni} className="hover:bg-slate-50/70 transition-colors">
                    {/* Estudiante */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#800521]/10 text-[#800521] font-black flex items-center justify-center text-xs shrink-0 font-mono">
                          {initials}
                        </div>
                        <div>
                          <div className="font-extrabold text-slate-900">{st.lastName}, {st.name}</div>
                          <div className="text-[10px] font-mono font-bold text-slate-500">DNI: {st.dni}</div>
                        </div>
                      </div>
                    </td>

                    {/* Concepto */}
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900 text-xs">Derecho de Matrícula Regular</div>
                      <span className="text-[10px] font-black font-mono text-[#800521] block">
                        {enrollment?.paymentAmount ? `S/ ${Number(enrollment.paymentAmount).toFixed(2)}` : "S/ 250.00 (Tarifa Institucional)"}
                      </span>
                    </td>

                    {/* Operación / Voucher */}
                    <td className="px-5 py-3.5">
                      {hasVoucher ? (
                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => handleOpenAudit(st)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 font-mono font-bold text-xs transition-colors cursor-pointer group"
                            title="Ver el comprobante registrado"
                          >
                            <FileText className="w-3.5 h-3.5 text-blue-700 group-hover:scale-110 transition-transform" />
                            <span className="underline decoration-blue-400">{operation}</span>
                          </button>
                          <span className="text-[9px] text-slate-400 block font-medium">
                            Comprobante enviado a conciliación MAF
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span className="text-slate-400 italic text-[11px] font-mono block">
                            Sin comprobante registrado
                          </span>
                          {st.enrolled && <span className="mt-1 block text-[9px] font-semibold text-slate-500">El estudiante debe registrar la operación desde su portal.</span>}
                        </div>
                      )}
                    </td>

                    {/* Estado de Validación */}
                    <td className="px-5 py-3.5 text-center">
                      {validated ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-300 font-mono font-black text-[10px] uppercase shadow-2xs">
                          VALIDADO
                        </span>
                      ) : isObserved ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-rose-50 text-rose-800 border border-rose-300 font-mono font-black text-[10px] uppercase shadow-2xs">
                          OBSERVADO
                        </span>
                      ) : !st.enrolled ? (
                        <span className="text-slate-400 text-xs italic">Sin matrícula</span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-300 font-mono font-black text-[10px] uppercase shadow-2xs">
                          PENDIENTE
                        </span>
                      )}
                    </td>

                    {/* Consulta del comprobante */}
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        {hasVoucher ? (
                          <button
                            type="button"
                            onClick={() => handleOpenAudit(st)}
                            className="px-3 py-1.5 bg-[#800521] hover:bg-[#66041a] text-white font-black text-[10.5px] uppercase tracking-wider rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver comprobante</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 text-xs italic">Requiere comprobante</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination total={filteredStudents.length} page={pagination.page} pageSize={pagination.pageSize} pageCount={pagination.pageCount} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} label="pagos" />
      </div>

      {/* Modal de consulta del comprobante y el estado recibido desde MAF */}
      {auditingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[90vh]">
            {/* Header del Modal */}
            <div className="bg-[#800521] px-5 py-3 text-white flex justify-between items-center border-b-2 border-amber-500 shrink-0">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-400" />
                <div>
                  <h3 className="font-extrabold text-xs sm:text-sm uppercase tracking-wider text-white">
                    Consulta de Comprobante de Pago
                  </h3>
                  <span className="text-[9.5px] text-white/80 font-mono">
                    Estado financiero informado por Tesorería MAF
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAuditingStudent(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cuerpo del Modal con scroll si es necesario */}
            <div className="p-4 space-y-3 text-xs overflow-y-auto">
              {/* Datos del Estudiante */}
              <div className="bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wider block">
                    Estudiante Titular
                  </span>
                  <span className="font-extrabold text-slate-900 text-xs block truncate">
                    {auditingStudent.lastName}, {auditingStudent.name}
                  </span>
                  <span className="font-mono text-slate-500 text-[11px]">DNI: {auditingStudent.dni}</span>
                </div>
                <div>
                  <span className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wider block">
                    Arancel Institucional
                  </span>
                  <span className="font-extrabold text-slate-900 text-xs block">
                    Matrícula Regular
                  </span>
                  <span className="font-mono font-black text-[#800521] text-xs">
                    S/ 250.00 (Periodo 2026-I)
                  </span>
                </div>
              </div>

              {/* Visor Real del Comprobante / Voucher Bancario Subido por el Estudiante */}
              <div className="border border-slate-300 rounded-xl p-3 bg-slate-100/70 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-300 pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-slate-700" />
                    <span className="font-bold text-slate-800 text-[11px]">
                      Comprobante Bancario Adjunto
                    </span>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-300 truncate max-w-[180px]">
                    {activeEnrollmentForAudit?.paymentVoucherFileName || activeEnrollmentForAudit?.paymentOperation || "VOUCHER DE PAGO.png"}
                  </span>
                </div>

                {activeEnrollmentForAudit?.paymentVoucherUrl ? (
                  <div className="flex flex-col items-center justify-center bg-white p-2.5 rounded-xl border border-slate-300 shadow-inner">
                    <img
                      src={activeEnrollmentForAudit.paymentVoucherUrl}
                      alt={`Comprobante de ${auditingStudent.name} ${auditingStudent.lastName}`}
                      className="max-h-[190px] sm:max-h-[210px] w-auto max-w-full object-contain rounded-lg shadow-xs border border-slate-200"
                    />
                    <div className="flex items-center justify-between w-full mt-2 pt-1.5 border-t border-slate-200 text-[10.5px]">
                      <span className="text-slate-600 font-mono">
                        N° Op: <strong className="text-slate-900">{activeEnrollmentForAudit.paymentOperation || "OP-984210"}</strong>
                      </span>
                      <a
                        href={activeEnrollmentForAudit.paymentVoucherUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#800521] hover:underline font-bold inline-flex items-center gap-1 font-mono text-[10px]"
                      >
                        Ver en Tamaño Completo
                      </a>
                    </div>
                  </div>
                ) : (
                  /* Fallback formal si solo registró código sin imagen adjunta */
                  <div className="bg-white border border-slate-300 rounded-lg p-4 font-mono text-xs space-y-1.5 shadow-inner text-center">
                    <p className="font-black text-slate-800 text-[11px] uppercase">
                      COMPROBANTE REGISTRADO POR CÓDIGO BANCARIO
                    </p>
                    <p className="text-slate-600 font-bold text-xs">
                      N° Operación: <span className="text-slate-900">{activeEnrollmentForAudit?.paymentOperation || "Sin código"}</span>
                    </p>
                    <p className="text-emerald-700 font-black text-xs">Importe Acreditado: S/ 250.00</p>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sky-900 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-sky-700" />
                <p className="font-semibold">MGE consulta este resultado para gestionar la matrícula y el expediente. Cualquier validación u observación debe realizarse en MAF.</p>
              </div>
            </div>

            {/* Footer con Acciones Formales */}
            <div className="bg-slate-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => setAuditingStudent(null)}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl border border-slate-300 cursor-pointer order-2 sm:order-1"
              >
                Cerrar
              </button>

              <span className={`order-1 sm:order-2 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[10px] font-black uppercase ${auditingStudent.paymentStatus === "Validado" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : auditingStudent.paymentStatus === "Observado" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                {auditingStudent.paymentStatus === "Validado" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                Estado MAF: {auditingStudent.paymentStatus || "Pendiente"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
