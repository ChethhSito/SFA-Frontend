import React, { useMemo, useState } from "react";
import { CreditCard, CheckCircle2, AlertTriangle, Clock, Eye, FileText, ShieldCheck } from "lucide-react";
import { Enrollment, Applicant, StudentPersonalData } from "../../../types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import PageTransition from "../../ui/PageTransition";
import { fetchEnrollmentByDni } from "../../../services/api";
import { Pagination, usePagination } from "../../ui/Pagination";

interface CajaRegularTabProps {
  enrollments: Enrollment[];
  applicants: Applicant[];
  studentsList: { [dni: string]: StudentPersonalData };
  selectedPeriodId: string;
  triggerAdminPreview: (title: string, fileName: string, fileType: "image" | "receipt", customMeta?: any) => void;
}

export const CajaRegularTab: React.FC<CajaRegularTabProps> = ({
  enrollments,
  applicants,
  studentsList,
  selectedPeriodId,
  triggerAdminPreview,
}) => {
  const [search, setSearch] = useState("");
  const filteredEnrollments = useMemo(() => {
    const admittedApplicants = applicants.filter((app) => app.admitted === "ADMITIDO" || app.admitted === true);
    const combined: Enrollment[] = [...enrollments];
    admittedApplicants.forEach((app) => {
      if (!combined.some((enrollment) => enrollment.studentDni === app.dni)) {
        combined.push({
          studentDni: app.dni,
          programId: app.programId,
          academicStatus: "ADMITIDO",
          paymentStatus: "No Pagado",
          docs: {
            dniFile: { status: "No Enviado" }, certificadoFile: { status: "No Enviado" },
            partidaFile: { status: "No Enviado" }, fotoFile: { status: "No Enviado" }
          }
        });
      }
    });
    const term = search.trim().toLowerCase();
    return combined.filter((enrollment) => {
      const applicant = applicants.find((row) => row.dni === enrollment.studentDni);
      const student = studentsList[enrollment.studentDni];
      const matchesPeriod = !selectedPeriodId || selectedPeriodId === "all" || applicant?.periodId === selectedPeriodId;
      const isEligible = enrollment.academicStatus === "ADMITIDO" || enrollment.academicStatus === "MATRICULADO" || applicant?.admitted === "ADMITIDO" || applicant?.admitted === true;
      const matchesSearch = !term || `${enrollment.studentDni} ${student?.name || applicant?.name || ""} ${student?.lastName || applicant?.lastName || ""} ${enrollment.paymentOperation || ""}`.toLowerCase().includes(term);
      return matchesPeriod && (Boolean(enrollment.paymentOperation) || isEligible) && matchesSearch;
    });
  }, [applicants, enrollments, search, selectedPeriodId, studentsList]);
  const pagination = usePagination<Enrollment>(filteredEnrollments, 10, `${selectedPeriodId}|${search}`, "sfa_admin_regular_payments_page_size");

  return (
    <PageTransition id="caja_regular" className="space-y-6">
      <PageHeader
        title="Seguimiento de Pagos de Matrícula"
        subtitle="Consulte el resultado de la tasa S/ 250.00 conciliada exclusivamente por MAF antes de formalizar la matrícula."
        icon={<CreditCard className="w-6 h-6" />}
      />

      <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900 flex items-start gap-2">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
        <p><strong>Vista de consulta MAMC:</strong> MAF valida u observa el pago MAT01. MAMC solo formaliza la matrícula cuando el estado recibido es Validado.</p>
      </div>

      <input aria-label="Buscar pago de matrícula" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por DNI, nombre u operación..." className="w-full md:max-w-md rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold" />

      {/* Students matricula regular semester paid vouchers lists */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Estados financieros de matrícula regular</CardTitle>
            <CardDescription>
              Resultados sincronizados desde Tesorería MAF para ingresantes y estudiantes admitidos (tasa S/ 250.00).
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto text-xs font-semibold animate-fade-in">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase border-b border-slate-100">
                  <th className="p-4 text-left">Alumno</th>
                  <th className="p-4 text-left">DNI</th>
                  <th className="p-4 text-left">Inscripción N°</th>
                  <th className="p-4 text-left">Derecho Regular</th>
                  <th className="p-4 text-left">Estado Pago</th>
                  <th className="p-4 text-left">Ficha Matrícula</th>
                  <th className="p-4 text-center">Resultado MAF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                {filteredEnrollments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400 font-bold italic">
                          No hay ingresantes ni estudiantes registrados en este periodo para validación de matrícula.
                        </td>
                      </tr>
                    ) : pagination.items.map((enr) => {
                    const student = studentsList[enr.studentDni];
                    const fallbackApplicant = applicants.find((a) => a.dni === enr.studentDni);
                    const displayName = (
                      `${student?.name || fallbackApplicant?.name || ""} ${student?.lastName || fallbackApplicant?.lastName || ""}`.trim() ||
                      "Estudiante Admitido"
                    );
                    const storedMatVoucher =
                      typeof window !== "undefined"
                        ? localStorage.getItem(`sfa_matricula_voucher_data_${enr.studentDni}`)
                        : null;
                    const effectiveVoucherUrl = enr.paymentVoucherUrl || storedMatVoucher || undefined;
                    const hasVoucherFile = Boolean(
                      effectiveVoucherUrl ||
                      enr.paymentVoucherFileName ||
                      (enr.paymentOperation && /\.(png|jpe?g|webp|pdf)$/i.test(enr.paymentOperation))
                    );
                    const hasRealPaymentEvidence = Boolean(
                      hasVoucherFile || enr.paymentOperation
                    );
                    const effectivePaymentStatus =
                      enr.academicStatus !== "MATRICULADO" &&
                      enr.paymentStatus === "Validado" &&
                      !hasRealPaymentEvidence
                        ? "No Pagado"
                        : enr.paymentStatus || "No Pagado";
                    const hasPaymentSubmitted = Boolean(
                      hasRealPaymentEvidence || effectivePaymentStatus === "Validado"
                    );

                    return (
                      <tr key={enr.studentDni} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 font-black text-slate-900">{displayName}</td>
                        <td className="p-4 font-mono text-slate-600 font-bold">{enr.studentDni}</td>
                        <td className="p-4 text-left">
                          {(() => {
                            const voucherFileName = enr.paymentVoucherFileName || (
                              enr.paymentOperation && /\.(png|jpe?g|webp|pdf)$/i.test(enr.paymentOperation)
                                ? enr.paymentOperation
                                : `voucher_matricula_${enr.studentDni}.jpg`
                            );

                            return (
                              <div className="flex flex-col items-start gap-1.5">
                                {hasVoucherFile ? (
                                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200/80 text-[11px] font-semibold max-w-[190px]">
                                    <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                    <span className="truncate font-mono" title={voucherFileName}>
                                      {voucherFileName}
                                    </span>
                                  </div>
                                ) : enr.paymentOperation ? (
                                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 font-mono text-[11px] font-bold shadow-3xs">
                                    <span className="text-sky-500 font-normal">N°</span> {enr.paymentOperation}
                                  </div>
                                ) : (
                                  <span className="text-[9.5px] text-amber-700 bg-amber-50 border border-amber-200/80 font-black uppercase px-2 py-0.5 rounded">
                                    Pendiente de Voucher
                                  </span>
                                )}

                                {hasPaymentSubmitted && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      let resolvedUrl = effectiveVoucherUrl;
                                      if (!resolvedUrl && hasVoucherFile) {
                                        const full = await fetchEnrollmentByDni(enr.studentDni).catch(() => null);
                                        resolvedUrl = full?.paymentVoucherUrl || undefined;
                                      }
                                      triggerAdminPreview(
                                        "Voucher Matrícula - " + displayName,
                                        voucherFileName,
                                        hasVoucherFile ? "image" : "receipt",
                                        {
                                          dni: enr.studentDni,
                                          studentName: student?.name || fallbackApplicant?.name || "",
                                          studentLastName: student?.lastName || fallbackApplicant?.lastName || "",
                                          fullName: displayName,
                                          programName: enr.programId === "electronica" ? "Electricidad Industrial" : "Contabilidad",
                                          transactionId: enr.paymentOperation || `REG-${enr.studentDni}`,
                                          amount: "S/. 250.00",
                                          date: (enr as any).enrollmentDate || new Date().toISOString().split("T")[0],
                                          concept: "Derecho de Matrícula Regular e Inscripción",
                                          fileDataUrl: resolvedUrl,
                                          fileName: voucherFileName,
                                          docLabel: "Comprobante de Pago de Matrícula Regular",
                                          paymentStatus: effectivePaymentStatus,
                                          isVoucher: true,
                                        }
                                      );
                                    }}
                                    className="group inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-[#9F062A] via-[#B31238] to-[#9F062A] hover:from-[#800521] hover:to-[#9F062A] text-white text-[10px] font-black uppercase tracking-wider rounded-lg shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer border border-[#800521]/30 shrink-0 select-none"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-rose-200 group-hover:text-white transition-colors" />
                                    <span>{hasVoucherFile ? "Ver Voucher Adjunto" : "Ver Recibo Digital"}</span>
                                  </button>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="p-4 font-bold">S/. 250.00</td>
                        <td className="p-4">
                          {effectivePaymentStatus === "Validado" ? (
                            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Validado
                            </span>
                          ) : effectivePaymentStatus === "Observado" ? (
                            <span className="text-xs font-bold text-red-700 flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 text-red-600" /> Rechazado / Obs.
                            </span>
                          ) : effectivePaymentStatus === "Pendiente" ? (
                            <span className="text-xs font-bold text-amber-700 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-amber-500" /> Por Revisar
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                              No Pagado
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          {enr.academicStatus === "MATRICULADO" ? (
                            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Matriculado
                            </span>
                          ) : effectivePaymentStatus === "Validado" ? (
                            <span className="text-xs font-bold text-sky-700 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-sky-500" /> Pendiente a matricular
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-slate-600">Admitido</span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          {!hasPaymentSubmitted ? (
                            <span className="text-[10px] font-semibold text-slate-500">
                              Esperando registro del estudiante
                            </span>
                          ) : effectivePaymentStatus === "Validado" ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Confirmado por MAF
                            </span>
                          ) : effectivePaymentStatus === "Observado" ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> Observado por MAF
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                              <Clock className="w-3.5 h-3.5 text-amber-600" /> Pendiente de conciliación MAF
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            <Pagination total={filteredEnrollments.length} page={pagination.page} pageSize={pagination.pageSize} pageCount={pagination.pageCount} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} label="pagos" />
          </div>
        </CardContent>
      </Card>
    </PageTransition>
  );
};
