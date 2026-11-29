import { academicToday } from "./attendance";

export const DEMO_EGRESS_EVENT = "sfa:demo-egress-updated";

export interface DemoEgressCertificate {
  version: 1;
  studentDni: string;
  studentName: string;
  program: string;
  number: string;
  issuedDate: string;
  issuerName: string;
  verificationCode: string;
  cyclesCompleted: 6;
  creditsApproved: 120;
  status: "Emitido - Demostración local";
}

const storageKey = (dni: string) => `sfa_demo_egress_certificate_${dni}`;

const isCertificate = (value: unknown): value is DemoEgressCertificate => {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<DemoEgressCertificate>;
  return row.version === 1
    && typeof row.studentDni === "string"
    && typeof row.studentName === "string"
    && typeof row.program === "string"
    && typeof row.number === "string"
    && typeof row.issuedDate === "string"
    && typeof row.issuerName === "string"
    && typeof row.verificationCode === "string"
    && row.cyclesCompleted === 6
    && row.creditsApproved === 120;
};

export function getDemoEgressCertificate(dni: string): DemoEgressCertificate | null {
  if (typeof window === "undefined" || !dni) return null;
  try {
    const raw = window.localStorage.getItem(storageKey(dni));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isCertificate(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function issueDemoEgressCertificate(input: {
  studentDni: string;
  studentName: string;
  program: string;
}): DemoEgressCertificate {
  const date = academicToday();
  const compactDate = date.replaceAll("-", "");
  const suffix = Date.now().toString(36).toUpperCase().slice(-6);
  const certificate: DemoEgressCertificate = {
    version: 1,
    studentDni: input.studentDni,
    studentName: input.studentName.trim(),
    program: input.program.trim(),
    number: `CE-DEMO-${compactDate}-${input.studentDni}`,
    issuedDate: date,
    issuerName: "IESTP San Francisco de Asís - MGE Demo",
    verificationCode: `DEMO-${input.studentDni}-${suffix}`,
    cyclesCompleted: 6,
    creditsApproved: 120,
    status: "Emitido - Demostración local",
  };
  window.localStorage.setItem(storageKey(input.studentDni), JSON.stringify(certificate));
  window.dispatchEvent(new CustomEvent(DEMO_EGRESS_EVENT, { detail: { dni: input.studentDni } }));
  return certificate;
}

export function removeDemoEgressCertificate(dni: string) {
  if (typeof window === "undefined" || !dni) return;
  window.localStorage.removeItem(storageKey(dni));
  window.dispatchEvent(new CustomEvent(DEMO_EGRESS_EVENT, { detail: { dni } }));
}

export async function downloadDemoEgressCertificate(certificate: DemoEgressCertificate) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });

  pdf.setFillColor(128, 5, 33);
  pdf.rect(0, 0, 210, 30, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.text("IESTP SAN FRANCISCO DE ASÍS", 105, 13, { align: "center" });
  pdf.setFontSize(9);
  pdf.text("MÓDULO DE GESTIÓN ESTUDIANTIL - SIMULACIÓN LOCAL", 105, 20, { align: "center" });

  pdf.setTextColor(128, 5, 33);
  pdf.setFontSize(20);
  pdf.text("CONSTANCIA DE EGRESO", 105, 51, { align: "center" });
  pdf.setFontSize(11);
  pdf.text(`N.º ${certificate.number}`, 105, 60, { align: "center" });

  pdf.setDrawColor(217, 119, 6);
  pdf.setLineWidth(0.8);
  pdf.line(25, 67, 185, 67);

  pdf.setTextColor(30, 41, 59);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(12);
  const body = [
    "Se deja constancia, exclusivamente para fines de demostración del sistema, que:",
    "",
    certificate.studentName.toUpperCase(),
    `identificado(a) con DNI N.º ${certificate.studentDni}, ha culminado los seis ciclos`,
    `académicos del programa de estudios de ${certificate.program}, acreditando`,
    `${certificate.creditsApproved} créditos en esta simulación local.`,
  ];
  let y = 82;
  body.forEach((line, index) => {
    pdf.setFont("helvetica", index === 2 ? "bold" : "normal");
    pdf.text(line, 105, y, { align: "center" });
    y += index === 1 ? 8 : 9;
  });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(`Fecha de emisión simulada: ${certificate.issuedDate}`, 25, 151);
  pdf.text(`Emisor: ${certificate.issuerName}`, 25, 159);
  pdf.text(`Código de verificación local: ${certificate.verificationCode}`, 25, 167);

  pdf.setFillColor(255, 247, 237);
  pdf.setDrawColor(217, 119, 6);
  pdf.roundedRect(22, 183, 166, 35, 3, 3, "FD");
  pdf.setTextColor(154, 52, 18);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text("DOCUMENTO DE DEMOSTRACIÓN - SIN VALIDEZ OFICIAL", 105, 197, { align: "center" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text("Generado y almacenado solo en este navegador. No acredita egreso real ni firma digital.", 105, 207, { align: "center" });

  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(8);
  pdf.text("IESTP SFA - Flujo local de prueba", 20, 286);
  pdf.text("Página 1 de 1", 190, 286, { align: "right" });
  pdf.save(`Constancia_Egreso_DEMO_${certificate.studentDni}.pdf`);
}
