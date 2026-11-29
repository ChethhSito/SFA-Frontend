import React, { useState, useEffect } from "react";
import Sidebar from "../ui/Sidebar";
import ConfirmModal from "../ui/ConfirmModal";
import { Card, CardContent } from "../ui/Card";
import {
  CreditCard,
  History,
  HelpCircle,
  Info,
  RefreshCw,
  Coins,
  ShieldCheck,
  Layers,
  Home
} from "lucide-react";
import { fetchAdmissionPeriods, fetchApplicants, fetchEnrollments, updateApplicant, updateEnrollment } from "../../services/api";
import { fetchServiceRequests, ServiceRequest, updateServiceRequestPayment } from "../../services/serviceRequests";
import { MafConcept, MafObligation, MafAuditLog, SupportTicket } from "./mafTypes";
import { defaultConcepts, syncObligationsToMamcAndMge } from "./mafUtils";
import { readMafState, saveMafState } from "../../services/mafState";
import { AddConceptModal } from "./modals/AddConceptModal";
import { ObserveObligationModal } from "./modals/ObserveObligationModal";
import { ValidacionPagosTab } from "./tabs/ValidacionPagosTab";
import { EstadosPagoTab } from "./tabs/EstadosPagoTab";
import { CatalogoTasasTab } from "./tabs/CatalogoTasasTab";
import { RegistroTransaccionesTab } from "./tabs/RegistroTransaccionesTab";
import { AuditoriaTab } from "./tabs/AuditoriaTab";
import { SoporteTab } from "./tabs/SoporteTab";

interface MafDashboardProps {
  onLogout: () => void;
  onGoToPortal?: () => void;
}

function obligationFromRequest(request: ServiceRequest): MafObligation {
  return {
    id: request.id,
    studentDni: request.studentDni || request.teacherDni || '',
    studentName: request.studentName,
    conceptCode: request.conceptCode,
    conceptName: request.conceptName,
    amount: request.amount,
    discount: 0,
    finalAmount: request.amount,
    period: request.period || "Sin período",
    status: request.status,
    dateCreated: request.createdAt?.slice(0, 10) || new Date().toISOString().slice(0, 10),
    createdAt: request.createdAt,
    voucherRegisteredAt: request.paymentOperation ? (request.voucherRegisteredAt || request.updatedAt) : undefined,
    source: request.source,
    requestReason: request.reason,
    requestedBy: request.requestedBy,
    contactPhone: request.contactPhone,
    deliveryStatus: request.deliveryStatus,
    resultFileName: request.resultFileName,
    voucherRegistered: !!request.paymentOperation,
    ...(request.paymentOperation ? { voucherDetails: {
      operationNumber: request.paymentOperation,
      bankName: request.bankName || "Banco de la Nación",
      paymentDate: request.paymentDate || "",
      amountPaid: request.amountPaid || request.amount,
    } } : {}),
  };
}

export default function MafDashboard({ onLogout, onGoToPortal }: MafDashboardProps) {
  // Navigation State
  const [activeTab, setActiveTab] = useState<
    "validacion_pagos" | "estados_pago" | "catalogo_tasas" | "registro_transacciones" | "auditoria" | "soporte"
  >("validacion_pagos");

  // Notifications State
  const [notification, setNotification] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);

  // Core Entity States
  const [concepts, setConcepts] = useState<MafConcept[]>([]);
  const [obligations, setObligations] = useState<MafObligation[]>([]);
  const [auditLogs, setAuditLogs] = useState<MafAuditLog[]>([]);

  // Search, Filter, and Modal States
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todos");

  // Modals visibility toggles
  const [showAddConceptModal, setShowAddConceptModal] = useState(false);
  const [showObserveModal, setShowObserveModal] = useState(false);

  // Reusable confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: "danger" | "warning" | "info" | "primary";
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void | Promise<void>;
  }>({
    isOpen: false,
    title: "",
    message: "",
    variant: "primary",
    onConfirm: () => {},
  });

  // Forms state variables
  const [conceptForm, setConceptForm] = useState<Omit<MafConcept, "id">>({
    code: "",
    name: "",
    amount: 0,
    description: "",
    category: "Servicios",
    active: true,
  });

  const [selectedObligationId, setSelectedObligationId] = useState<string | null>(null);

  const [observationText, setObservationText] = useState("");


  // Support Tickets State
  const [tickets, setTickets] = useState<SupportTicket[]>([
    { id: "T-8091", sender: "Rosa Elvira Huamán", dni: "44332211", topic: "Voucher de admisión rechazado", date: "2026-06-15", status: "Pendiente", detail: "El banco no emitió el código correcto pero adjunto mi captura de banca por celular." },
    { id: "T-8082", sender: "Jorge Luis Toledo", dni: "76543210", topic: "Error de cobro duplicado", date: "2026-06-14", status: "Atendido", detail: "Hice el pago dos veces por error, solicito la devolución de S/. 250." },
  ]);

  const [newTicket, setNewTicket] = useState({
    sender: "",
    dni: "",
    topic: "",
    detail: ""
  });

  // Trigger transient message banners
  const triggerNotification = (message: string, type: "success" | "info" | "warning" = "success") => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  // Log automated auditing trials
  const addAuditLog = (action: string, details: string, type: MafAuditLog["type"] = "info") => {
    const newLog: MafAuditLog = {
      id: "LOG-" + Math.floor(100000 + Math.random() * 900000),
      timestamp: new Date().toLocaleDateString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      user: "MAF_OFFICER",
      action,
      module: "MAF",
      details,
      type,
    };
    setAuditLogs((prev) => {
      const updated = [newLog, ...prev];
      localStorage.setItem("maf_audit_logs", JSON.stringify(updated));
      void saveMafState('auditLogs', updated).catch(error => console.error('No se pudo guardar auditoría MAF:', error));
      return updated;
    });
  };

  const refreshServiceRequests = async () => {
    const requests = await fetchServiceRequests();
    setObligations(current => {
      const byId = new Map(current.map(item => [item.id, item]));
      requests.forEach(request => byId.set(request.id, obligationFromRequest(request)));
      const next = Array.from(byId.values());
      localStorage.setItem("maf_obligations", JSON.stringify(next));
      void saveMafState('obligations', next).catch(error => console.error('No se pudieron guardar obligaciones MAF:', error));
      return next;
    });
    return requests.length;
  };

  // Initialization & LocalStorage Load
  useEffect(() => {
    const storedConcepts = localStorage.getItem("maf_concepts");
    if (storedConcepts) {
      const previous: MafConcept[] = JSON.parse(storedConcepts);
      setConcepts([...previous, ...defaultConcepts.filter(item => !previous.some(old => old.code === item.code))]);
    } else {
      setConcepts(defaultConcepts);
      localStorage.setItem("maf_concepts", JSON.stringify(defaultConcepts));
    }

    localStorage.removeItem("maf_exonerations");

    const storedObligations = localStorage.getItem("maf_obligations");
    if (storedObligations) {
      setObligations(JSON.parse(storedObligations));
    } else {
      setObligations([]);
      localStorage.setItem("maf_obligations", JSON.stringify([]));
    }

    const storedLogs = localStorage.getItem("maf_audit_logs");
    if (storedLogs) {
      setAuditLogs(JSON.parse(storedLogs));
    } else {
      setAuditLogs([]);
      localStorage.setItem("maf_audit_logs", JSON.stringify([]));
    }

    // Automatic Sync of MAMC & MGE Payments
    const syncMamcPayments = async () => {
      try {
        const [apiApps, apiEnrolls, periods, serverRates] = await Promise.all([
          fetchApplicants(), fetchEnrollments(), fetchAdmissionPeriods(), readMafState<MafConcept>('concepts'),
        ]);
        const catalogRates = serverRates.length ? serverRates : defaultConcepts;
        const admissionRate = catalogRates.find(item => item.code === 'ADM01' && item.active);
        const enrollmentRate = catalogRates.find(item => item.code === 'MAT01' && item.active);
        if (!apiApps || !apiEnrolls) throw new Error("No se pudieron consultar postulantes y matrículas en la API local");
        const apps: any[] = apiApps;
        const enrolls: any[] = apiEnrolls;
        const appDnis = new Set(apps.map(app => app.dni));
        const enrollmentDnis = new Set(enrolls.map(enrollment => enrollment.studentDni));

        setObligations((prevObls) => {
          const updatedObls = prevObls.filter(ob =>
            (!ob.id.startsWith("OBL-ADM-") || appDnis.has(ob.studentDni)) &&
            (!ob.id.startsWith("OBL-MAT-") || enrollmentDnis.has(ob.studentDni))
          );
          let changed = updatedObls.length !== prevObls.length;

          apps.forEach((app) => {
            const dni = app.dni;
            if (!dni) return;
            const fullName = `${app.name || ''} ${app.lastName || ''}`.trim() || `Postulante DNI ${dni}`;
            const existingAdm = updatedObls.find((o) => o.studentDni === dni && o.conceptCode === "ADM01");

            let status: MafObligation["status"] = "Pendiente";
            if (app.paymentStatus === "Validado" || app.paymentStatus === "VERIFICADO") {
              status = "Validado";
            } else if (app.paymentStatus === "Observado" || app.paymentStatus === "Rechazado") {
              status = "Observado";
            } else if (app.paymentStatus === "POR_VERIFICAR" || app.paymentStatus === "En Proceso" || app.paymentStatus === "Pagado" || app.paymentStatus === "Pendiente") {
              status = "En Proceso";
            }

            const admissionPaymentDate = app.paymentDate || app.updatedAt?.slice?.(0, 10) || new Date().toISOString().split("T")[0];
            const admissionOperation = app.paymentOperation || "";

            if (!existingAdm && admissionRate) {
              updatedObls.push({
                id: `OBL-ADM-${dni}`,
                studentDni: dni,
                studentName: fullName,
                conceptCode: "ADM01",
                conceptName: admissionRate.name,
                amount: admissionRate.amount,
                discount: 0,
                finalAmount: admissionRate.amount,
                period: periods?.find(period => period.id === app.periodId)?.name || app.periodId || "Sin período",
                status,
                dateCreated: app.createdAt || new Date().toISOString().split("T")[0],
                voucherRegistered: !!app.paymentOperation,
                voucherDetails: {
                  operationNumber: admissionOperation,
                  bankName: "Banco de la Nación",
                  paymentDate: admissionPaymentDate,
                  amountPaid: admissionRate.amount,
                  observations: app.paymentObservations || app.notes || "Pago registrado por el postulante"
                }
              });
              changed = true;
            } else if (existingAdm && admissionRate) {
              const nextVoucherRegistered = !!admissionOperation || !!app.voucherCode || status === "Validado";
              if (
                existingAdm.status !== status ||
                existingAdm.studentName !== fullName ||
                existingAdm.amount !== admissionRate.amount ||
                existingAdm.finalAmount !== admissionRate.amount ||
                existingAdm.voucherRegistered !== nextVoucherRegistered ||
                existingAdm.voucherDetails?.operationNumber !== admissionOperation ||
                existingAdm.voucherDetails?.paymentDate !== admissionPaymentDate ||
                existingAdm.voucherDetails?.amountPaid !== admissionRate.amount
              ) {
                existingAdm.status = status;
                existingAdm.studentName = fullName;
                existingAdm.amount = admissionRate.amount;
                existingAdm.finalAmount = admissionRate.amount;
                existingAdm.voucherRegistered = nextVoucherRegistered;
                existingAdm.voucherDetails = {
                  ...existingAdm.voucherDetails,
                  operationNumber: admissionOperation,
                  bankName: "Banco de la Nación",
                  paymentDate: admissionPaymentDate,
                  amountPaid: admissionRate.amount,
                  observations: app.paymentObservations || app.notes || "Pago registrado por el postulante",
                };
                changed = true;
              }
            }
          });

          enrolls.forEach((enr) => {
            const dni = enr.studentDni;
            if (!dni) return;
            const fullName = enr.studentName || `Estudiante DNI ${dni}`;
            const existingMat = updatedObls.find((o) => o.studentDni === dni && o.conceptCode === "MAT01");

            let status: MafObligation["status"] = "Pendiente";
            if (enr.paymentStatus === "Validado") {
              status = "Validado";
            } else if (enr.paymentStatus === "Observado" || enr.paymentStatus === "Rechazado") {
              status = "Observado";
            } else if (enr.paymentStatus === "POR_VERIFICAR" || enr.paymentStatus === "En Proceso" || enr.paymentStatus === "Pagado" || enr.paymentStatus === "Pendiente") {
              status = "En Proceso";
            }

            const enrollmentPaymentDate = enr.paymentDate || enr.updatedAt?.slice?.(0, 10) || enr.enrollmentDate || new Date().toISOString().split("T")[0];
            const enrollmentOperation = enr.paymentOperation || "";

            if (!existingMat && enrollmentRate) {
              updatedObls.push({
                id: `OBL-MAT-${dni}`,
                studentDni: dni,
                studentName: fullName,
                conceptCode: "MAT01",
                conceptName: enrollmentRate.name,
                amount: enrollmentRate.amount,
                discount: 0,
                finalAmount: enrollmentRate.amount,
                period: enr.period || "Sin período",
                status,
                dateCreated: enr.enrollmentDate || new Date().toISOString().split("T")[0],
                voucherRegistered: !!enr.paymentOperation,
                voucherDetails: {
                  operationNumber: enrollmentOperation,
                  bankName: "Banco de la Nación",
                  paymentDate: enrollmentPaymentDate,
                  amountPaid: enrollmentRate.amount,
                  observations: enr.paymentObservations || "Pago registrado por el ingresante"
                }
              });
              changed = true;
            } else if (existingMat && enrollmentRate) {
              const nextVoucherRegistered = !!enrollmentOperation || status === "Validado";
              if (
                existingMat.status !== status ||
                existingMat.studentName !== fullName ||
                existingMat.amount !== enrollmentRate.amount ||
                existingMat.finalAmount !== enrollmentRate.amount ||
                existingMat.voucherRegistered !== nextVoucherRegistered ||
                existingMat.voucherDetails?.operationNumber !== enrollmentOperation ||
                existingMat.voucherDetails?.paymentDate !== enrollmentPaymentDate ||
                existingMat.voucherDetails?.amountPaid !== enrollmentRate.amount
              ) {
                existingMat.status = status;
                existingMat.studentName = fullName;
                existingMat.amount = enrollmentRate.amount;
                existingMat.finalAmount = enrollmentRate.amount;
                existingMat.voucherRegistered = nextVoucherRegistered;
                existingMat.voucherDetails = {
                  ...existingMat.voucherDetails,
                  operationNumber: enrollmentOperation,
                  bankName: "Banco de la Nación",
                  paymentDate: enrollmentPaymentDate,
                  amountPaid: enrollmentRate.amount,
                  observations: enr.paymentObservations || "Pago registrado por el ingresante",
                };
                changed = true;
              }
            }
          });

          if (changed) {
            localStorage.setItem("maf_obligations", JSON.stringify(updatedObls));
            void saveMafState('obligations', updatedObls).catch(error => console.error('No se pudieron guardar obligaciones MAF:', error));
          }

          return updatedObls;
        });
      } catch (err) {
        console.error("Error syncing MAMC payments into MAF:", err);
      }
    };

    const hydrate = async () => {
      try {
        const [serverConcepts, serverObligations, serverLogs] = await Promise.all([
          readMafState<MafConcept>('concepts'), readMafState<MafObligation>('obligations'), readMafState<MafAuditLog>('auditLogs'),
        ]);
        const localConcepts = JSON.parse(localStorage.getItem('maf_concepts') || '[]') as MafConcept[];
        const localObligations = JSON.parse(localStorage.getItem('maf_obligations') || '[]') as MafObligation[];
        const localLogs = JSON.parse(localStorage.getItem('maf_audit_logs') || '[]') as MafAuditLog[];
        const conceptsToUse = [...(serverConcepts.length ? serverConcepts : localConcepts), ...defaultConcepts.filter(item => !(serverConcepts.length ? serverConcepts : localConcepts).some(old => old.code === item.code))];
        setConcepts(conceptsToUse);
        const obligationsToUse = (serverObligations.length ? serverObligations : localObligations).map(item =>
          (item.status as string) === 'Exonerado' ? { ...item, status: 'Pendiente' as const, discount: 0, finalAmount: item.amount } : item,
        );
        setObligations(obligationsToUse);
        setAuditLogs(serverLogs.length ? serverLogs : localLogs);
        if (!serverConcepts.length) await saveMafState('concepts', conceptsToUse);
        if (obligationsToUse.length && (!serverObligations.length || obligationsToUse.some(item => (serverObligations.find(old => old.id === item.id)?.status as string) === 'Exonerado')))
          await saveMafState('obligations', obligationsToUse);
        if (!serverLogs.length && localLogs.length) await saveMafState('auditLogs', localLogs);
      } catch (error) { console.error('No se pudo cargar el estado MAF desde MongoDB:', error); }
      await syncMamcPayments();
      await refreshServiceRequests().catch(error => console.error('No se pudieron cargar solicitudes:', error));
    };
    void hydrate();
  }, []);

  // Save on updates helper
  const handleConceptsUpdate = (updated: MafConcept[]) => {
    setConcepts(updated);
    localStorage.setItem("maf_concepts", JSON.stringify(updated));
    void saveMafState('concepts', updated).catch(error => triggerNotification(error.message, 'warning'));
  };

  const handleObligationsUpdate = (updated: MafObligation[]) => {
    updated.filter(item => item.id.startsWith("SOL-")).forEach(item => {
      const previous = obligations.find(old => old.id === item.id);
      const operation = item.voucherDetails?.operationNumber || "";
      if (previous && item.status !== 'Validado' && (previous.status !== item.status || (previous.voucherDetails?.operationNumber || "") !== operation)) {
        void updateServiceRequestPayment(item.id, {
          status: item.status,
          paymentOperation: operation,
          paymentDate: item.voucherDetails?.paymentDate || "",
          amountPaid: item.voucherDetails?.amountPaid || 0,
          bankName: item.voucherDetails?.bankName || "",
        }).catch(error => {
          console.error("No se pudo sincronizar el estado de la solicitud:", error);
          triggerNotification("El estado se guardó solo en este navegador; compruebe la conexión con el servidor.", "warning");
        });
      }
    });
    setObligations(updated);
    localStorage.setItem("maf_obligations", JSON.stringify(updated));
    void saveMafState('obligations', updated).catch(error => triggerNotification(error.message, 'warning'));
    syncObligationsToMamcAndMge(updated);
  };

  // Concept CRUD Handlers
  const handleAddConcept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conceptForm.code || !conceptForm.name || conceptForm.amount <= 0) {
      triggerNotification("Por favor rellene todos los campos con valores correctos.", "warning");
      return;
    }

    if (concepts.some(c => c.code.toUpperCase() === conceptForm.code.toUpperCase())) {
      triggerNotification(`El código de tasa ${conceptForm.code.toUpperCase()} ya existe.`, "warning");
      return;
    }

    const newConcept: MafConcept = {
      id: "c" + (concepts.length + 1) + Math.floor(Math.random() * 100),
      code: conceptForm.code.toUpperCase(),
      name: conceptForm.name,
      amount: Number(conceptForm.amount),
      description: conceptForm.description,
      category: conceptForm.category,
      active: true,
    };

    const nextList = [...concepts, newConcept];
    handleConceptsUpdate(nextList);
    addAuditLog("Crear Concepto Académico", `Se creó el concepto ${newConcept.code} (${newConcept.name}) con un valor de S/.${newConcept.amount}.`, "success");
    triggerNotification(`Concepto de tasa ${newConcept.code} agregado con éxito.`);
    setShowAddConceptModal(false);
    setConceptForm({ code: "", name: "", amount: 0, description: "", category: "Servicios", active: true });
  };

  const handleDeleteConcept = (id: string, code: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Eliminar Concepto de Tasa",
      message: `¿Está seguro de que desea eliminar permanentemente el concepto de tasa "${code}" del catálogo institucional?`,
      variant: "danger",
      confirmText: "Eliminar Concepto",
      cancelText: "Cancelar",
      onConfirm: () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        const nextList = concepts.filter(c => c.id !== id);
        handleConceptsUpdate(nextList);
        addAuditLog("Eliminar Concepto Académico", `Se eliminó el concepto ${code} del catálogo institucional.`, "warning");
        triggerNotification("Concepto de tasa eliminado del catálogo.");
      }
    });
  };


  const handleToggleConceptActive = (id: string) => {
    const nextList = concepts.map(c => {
      if (c.id === id) {
        const nextState = !c.active;
        addAuditLog("Alternar Concepto Académico", `Se ${nextState ? "activó" : "desactivó"} la tasa académica ${c.code}.`, "info");
        return { ...c, active: nextState };
      }
      return c;
    });
    handleConceptsUpdate(nextList);
    triggerNotification("Estado del concepto actualizado.");
  };

  // Validation Handlers (Approve/Reject)
  const handleOpenObservePayment = (oblId: string) => {
    setSelectedObligationId(oblId);
    setObservationText("");
    setShowObserveModal(true);
  };

  const handleConfirmObservePayment = async () => {
    if (!selectedObligationId || !observationText.trim()) {
      triggerNotification("Por favor, provea la razón del rechazo / observación para notificar al estudiante.", "warning");
      return;
    }

    const selected = obligations.find(o => o.id === selectedObligationId);
    try {
      if (selected?.id.startsWith('SOL-')) await updateServiceRequestPayment(selected.id, {
        status: 'Observado', paymentOperation: selected.voucherDetails?.operationNumber,
        paymentDate: selected.voucherDetails?.paymentDate, amountPaid: selected.voucherDetails?.amountPaid,
        bankName: selected.voucherDetails?.bankName,
      });
      else if (selected?.conceptCode === 'ADM01') {
        const saved = await updateApplicant(selected.studentDni, { paymentStatus: 'Observado', paymentObservations: observationText });
        if (!saved) throw new Error('No se pudo guardar la observación de admisión.');
      } else if (selected?.conceptCode === 'MAT01') {
        const saved = await updateEnrollment(selected.studentDni, { paymentStatus: 'Observado' });
        if (!saved) throw new Error('No se pudo guardar la observación de matrícula.');
      }
    } catch (error) { triggerNotification(error instanceof Error ? error.message : 'No se guardó la observación.', 'warning'); return; }
    const nextList = obligations.map(o => {
      if (o.id === selectedObligationId) {
        addAuditLog(
          "Validación Observada",
          `El comprobante ${o.voucherDetails?.operationNumber || "N/A"} de ${o.studentName} fue OBSERVADO. Detalle: ${observationText}`,
          "danger"
        );
        return {
          ...o,
          status: "Observado" as const,
          voucherDetails: o.voucherDetails ? {
            ...o.voucherDetails,
            observations: observationText
          } : undefined
        };
      }
      return o;
    });

    handleObligationsUpdate(nextList);
    triggerNotification("Pago calificado como OBSERVADO con éxito.", "warning");
    setShowObserveModal(false);
    setSelectedObligationId(null);
  };

  // Support Ticket Form Submit
  const handleAddTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicket.sender || !newTicket.dni || !newTicket.topic || !newTicket.detail) {
      triggerNotification("Por favor, complete todos los campos de asistencia.", "warning");
      return;
    }

    const t: SupportTicket = {
      id: "T-" + Math.floor(8100 + Math.random() * 900),
      sender: newTicket.sender,
      dni: newTicket.dni,
      topic: newTicket.topic,
      date: new Date().toISOString().split("T")[0],
      status: "Pendiente",
      detail: newTicket.detail
    };

    setTickets([t, ...tickets]);
    addAuditLog("Soporte Técnico Ticket", `Se abrió un ticket de soporte financiero #${t.id} para ${t.sender}.`, "info");
    triggerNotification("Ticket de soporte enviado a los analistas de sistemas MAF.");
    setNewTicket({ sender: "", dni: "", topic: "", detail: "" });
  };

  const handleResolveTicket = (id: string) => {
    setTickets(tickets.map(t => {
      if (t.id === id) {
        addAuditLog("Soporte Técnico Ticket", `Se marcó como RESUELTO el ticket #${id}.`, "success");
        return { ...t, status: "Atendido" };
      }
      return t;
    }));
    triggerNotification(`Ticket ${id} resuelto.`);
  };

  // Filtered queries helper
  const filteredObligations = obligations.filter(o => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      o.studentName.toLowerCase().includes(query) ||
      o.studentDni.includes(query) ||
      o.conceptCode.toLowerCase().includes(query) ||
      o.conceptName.toLowerCase().includes(query);

    if (statusFilter === "todos") return matchesSearch;
    return matchesSearch && o.status === statusFilter;
  });

  const stats = {
    totalRecaudado: obligations.filter(o => o.status === "Validado").reduce((acc, o) => acc + (o.voucherDetails?.amountPaid || o.finalAmount), 0),
    pendientesCount: obligations.filter(o => o.status === "Pendiente" || o.status === "En Proceso").length,
    validadosCount: obligations.filter(o => o.status === "Validado").length,
    vouchersPorValidar: obligations.filter(o => o.status === "En Proceso").length,
  };

  return (
    <div
      id="maf-dashboard"
      className="h-screen w-full overflow-hidden bg-slate-50 font-sans text-slate-800 flex flex-col md:flex-row pb-0"
    >
      {/* 1. Sidebar menu on the left */}
      <Sidebar
        institution={{
          name: "IESTP SFA",
          subtitle: "Admisión & Finanzas"
        }}
        user={{
          name: "Consola Financiera MAF",
          role: "Oficina de Finanzas (MAF)",
          status: "TESORERÍA ACADÉMICA",
        }}
        sections={[
          {
            title: "Operaciones Financieras",
            items: [
              {
                label: "Validación de Pagos",
                icon: <ShieldCheck className="w-4 h-4" />,
                route: "validacion_pagos",
                active: activeTab === "validacion_pagos",
              },
              {
                label: "Estados de Pago",
                icon: <CreditCard className="w-4 h-4" />,
                route: "estados_pago",
                active: activeTab === "estados_pago"
              },
            ]
          },
          {
            title: "Configuración Financiera",
            items: [
              {
                label: "Catálogo de Tasas",
                icon: <Coins className="w-4 h-4" />,
                route: "catalogo_tasas",
                active: activeTab === "catalogo_tasas"
              },
            ]
          },
          {
            title: "Gestión Administrativa",
            items: [
              {
                label: "Solicitudes de Obligaciones",
                icon: <Layers className="w-4 h-4" />,
                route: "registro_transacciones",
                active: activeTab === "registro_transacciones"
              },
              {
                label: "Auditoria de Movimientos",
                icon: <History className="w-4 h-4" />,
                route: "auditoria",
                active: activeTab === "auditoria"
              }
            ]
          },
          {
            title: "Sistema",
            items: [
              {
                label: "Soporte Técnico Financiero",
                icon: <HelpCircle className="w-4 h-4" />,
                route: "soporte",
                active: activeTab === "soporte"
              }
            ]
          }
        ]}
        onItemClick={(route) => setActiveTab(route as typeof activeTab)}
        onLogout={onLogout}
        onGoToPortal={onGoToPortal}
      />

      {/* 2. Main content viewport areas */}
      <main className="flex-1 p-4 md:p-8 h-full overflow-y-auto bg-slate-50 relative custom-scrollbar">

        {/* Toast Notifier */}
        {notification && (
          <div className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-xl flex items-center gap-3 border ${
            notification.type === "success" ? "bg-emerald-55 border-emerald-200 text-white" : "bg-amber-600 border-amber-200 text-white"
          } transition-all animate-bounce`}>
            <Info className="w-5 h-5" />
            <span className="text-xs font-black uppercase tracking-wider">{notification.message}</span>
          </div>
        )}

        {/* Global MAF Module Header */}
        <div className="relative bg-[#800521] text-white rounded-2xl shadow-lg p-6 md:p-7 overflow-hidden text-left border-b-4 border-amber-500 mb-6">
          <div className="absolute inset-0 bg-gradient-to-r from-[#800521] to-slate-900/70 opacity-95" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="bg-amber-400 text-slate-950 text-[9.5px] font-black uppercase tracking-widest px-2.5 py-1 rounded-sm inline-block select-none font-mono">
                SISTEMA INTRANET INSTITUCIONAL • MÓDULO MAF
              </span>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-none text-white uppercase pt-0.5">
                Módulo de Administración y Finanzas (MAF)
              </h1>
              <p className="text-xs text-white/90 font-medium max-w-2xl">
                Consola Operativa y de Control de Caja, Conciliación Bancaria, Tasas Educativas y Trámites Institucionales.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => void refreshServiceRequests().then(count => {
                  triggerNotification(`${count} solicitud(es) consultadas en la base de datos.`);
                }).catch(() => triggerNotification("No se pudieron consultar las solicitudes.", "warning"))}
                className="px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                Sincronizar
              </button>
              {onGoToPortal && (
                <button
                  onClick={onGoToPortal}
                  className="px-3.5 py-2 bg-white hover:bg-amber-50 text-slate-800 hover:text-[#800521] font-black text-xs uppercase tracking-wider rounded-xl transition-all border border-white/40 flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <Home className="w-3.5 h-3.5 text-[#800521]" />
                  Portal Principal
                </button>
              )}
            </div>
          </div>
        </div>

        {/* KPI Scorecard Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="border-l-4 border-l-emerald-600">
            <CardContent className="pt-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Recaudado (Caja)</span>
                <p className="text-xl font-black text-slate-900 mt-1 font-mono">S/. {stats.totalRecaudado.toFixed(2)}</p>
              </div>
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                <Coins className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-blue-600">
            <CardContent className="pt-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Vouchers por Validar</span>
                <p className="text-xl font-black text-slate-900 mt-1 font-mono">{stats.vouchersPorValidar}</p>
              </div>
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-amber-600">
            <CardContent className="pt-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Obligaciones Pendientes</span>
                <p className="text-xl font-black text-slate-900 mt-1 font-mono">{stats.pendientesCount}</p>
              </div>
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                <CreditCard className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

        </div>

        {/* Tab content rendering */}
        {activeTab === "validacion_pagos" && (
          <ValidacionPagosTab
            obligations={obligations}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            vouchersPorValidar={stats.vouchersPorValidar}
            handleOpenObservePayment={handleOpenObservePayment}
            onBankConfirmed={(ids, fileName) => {
              const selected = new Set(ids);
              handleObligationsUpdate(obligations.map(ob => selected.has(ob.id) && ob.status === "En Proceso" ? { ...ob, status: "Validado" } : ob));
              addAuditLog("Conciliación bancaria", `Se importó ${fileName} y se validaron ${ids.length} pagos.`, "success");
            }}
          />
        )}

        {activeTab === "estados_pago" && (
          <EstadosPagoTab
            filteredObligations={filteredObligations}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
          />
        )}

        {activeTab === "catalogo_tasas" && (
          <CatalogoTasasTab
            concepts={concepts}
            setShowAddConceptModal={setShowAddConceptModal}
            handleToggleConceptActive={handleToggleConceptActive}
            handleDeleteConcept={handleDeleteConcept}
          />
        )}


        {activeTab === "registro_transacciones" && (
          <RegistroTransaccionesTab
            obligations={obligations}
          />
        )}

        {activeTab === "auditoria" && <AuditoriaTab auditLogs={auditLogs} />}

        {activeTab === "soporte" && (
          <SoporteTab
            tickets={tickets}
            newTicket={newTicket}
            setNewTicket={setNewTicket}
            handleAddTicket={handleAddTicket}
            handleResolveTicket={handleResolveTicket}
          />
        )}
      </main>

      {/* Modals */}
      <AddConceptModal
        show={showAddConceptModal}
        onClose={() => setShowAddConceptModal(false)}
        conceptForm={conceptForm}
        setConceptForm={setConceptForm}
        handleAddConcept={handleAddConcept}
      />

      <ObserveObligationModal
        show={showObserveModal}
        onClose={() => { setShowObserveModal(false); setSelectedObligationId(null); }}
        observationText={observationText}
        setObservationText={setObservationText}
        handleConfirmObservePayment={handleConfirmObservePayment}
      />


      {/* Reusable Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        variant={confirmModal.variant}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );

}
