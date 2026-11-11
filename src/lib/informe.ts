import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Cliente, Jornada, Reparto } from "./data";
import { fmtCantidad } from "./cantidad";
import { horaCorta, totales } from "./ruta";

export function exportarInforme(fecha: string, clientes: Cliente[], repartos: Reparto[], jornada: Jornada) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text("INFORME DE REPARTO (CHÓFER)", 14, 16);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10);
  doc.text(`Fecha: ${fecha.split("-").reverse().join("/")}     Salida: ${horaCorta(jornada.hora_salida) || "—"}     Llegada: ${horaCorta(jornada.hora_llegada) || "—"}`, 14, 24);
  doc.text(`Matrícula: ${jornada.matricula || "—"}     Chófer: ${jornada.chofer || "—"}`, 14, 31);
  const rows = [...clientes].sort((a, b) => a.orden - b.orden).map((c) => {
    const r = repartos.find((x) => x.cliente_id === c.id);
    return [c.zona, c.hora_apertura || "", c.hora_recogida || "", c.nombre, (r?.papel ?? c.papel) ? "X" : "", (r as { pago_contado?: boolean } | undefined)?.pago_contado ? "X" : "", c.tiene_llaves ? "X" : "", c.codigo_acceso || "", r?.recogida ? "X" : "", ...[r?.salen_carros, r?.salen_sacas, r?.entran_carros, r?.entran_sacas].map((n) => n == null ? "" : fmtCantidad(n))];
  });
  const t = totales(repartos);
  autoTable(doc, { startY: 37, theme: "grid", head: [["Zona", "H.Ap.", "H.Re.", "Cliente", "Pa", "PC", "Ll", "Cód.Ac.", "R", "SC", "SS", "CE", "SE"]], body: rows, foot: [["TOTALES", "", "", "", "", "", "", "", "", fmtCantidad(t.sc), fmtCantidad(t.ss), fmtCantidad(t.ce), fmtCantidad(t.se)]],
    styles: { fontSize: 9, textColor: 0, lineColor: 0, lineWidth: 0.2, cellPadding: 2.5 }, headStyles: { fillColor: 255, textColor: 0, fontStyle: "bold" }, footStyles: { fillColor: 255, textColor: 0, fontStyle: "bold" }, columnStyles: { 3: { cellWidth: 56 } }, margin: { left: 14, right: 14 } });
  return deliverFile(doc.output("blob"), `reparto-${fecha}.pdf`);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: "application/pdf" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (e) { if ((e as DOMException).name === "AbortError") return; }
  }
  downloadBlob(blob, filename);
}