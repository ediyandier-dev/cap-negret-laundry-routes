import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Cliente, Jornada, Reparto } from "./data";
import { fmtCantidad } from "./cantidad";
import { horaCorta, totales } from "./ruta";
import { deliverFile } from "./file-delivery";

export function crearInforme(fecha: string, clientes: Cliente[], repartos: Reparto[], jornada: Jornada) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text("INFORME DE REPARTO (CHÓFER)", 14, 16);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10);
  doc.text(`Fecha: ${fecha.split("-").reverse().join("/")}     Salida: ${horaCorta(jornada.hora_salida) || "—"}     Llegada: ${horaCorta(jornada.hora_llegada) || "—"}`, 14, 24);
  doc.text(`Matrícula: ${jornada.matricula || "—"}     Chófer: ${jornada.chofer || "—"}`, 14, 31);
  const rows = [...clientes].sort((a, b) => a.orden - b.orden).map((c) => {
    const r = repartos.find((x) => x.cliente_id === c.id);
    return [c.zona, c.hora_apertura || "", c.hora_recogida || "", c.nombre, (r?.papel ?? c.papel) ? "X" : "", (r as { pago_contado?: boolean } | undefined)?.pago_contado ? "X" : "", c.tiene_llaves ? "X" : "", c.codigo_acceso || "", r?.recogida ? "X" : "", ...[r?.salen_carros, r?.salen_sacas, r?.entran_carros, r?.entran_sacas].map((n) => n == null ? "" : fmtCantidad(n)), r?.observaciones || ""];
  });
  const t = totales(repartos);
  autoTable(doc, { startY: 37, theme: "grid", head: [["Zona", "H.Ap.", "H.Re.", "Cliente", "Pa", "PC", "Ll", "Cód.Ac.", "R", "SC", "SS", "CE", "SE", "Nota"]], body: rows, foot: [["TOTALES", "", "", "", "", "", "", "", "", fmtCantidad(t.sc), fmtCantidad(t.ss), fmtCantidad(t.ce), fmtCantidad(t.se), ""]],
    styles: { fontSize: 9, textColor: 0, lineColor: 0, lineWidth: 0.2, cellPadding: 2.5 }, headStyles: { fillColor: 255, textColor: 0, fontStyle: "bold" }, footStyles: { fillColor: 255, textColor: 0, fontStyle: "bold" }, columnStyles: { 3: { cellWidth: 56 } }, margin: { left: 14, right: 14 } });
  return doc.output("blob");
}

export function exportarInforme(fecha: string, clientes: Cliente[], repartos: Reparto[], jornada: Jornada) {
  return deliverFile(crearInforme(fecha, clientes, repartos, jornada), `reparto-${fecha}.pdf`);
}