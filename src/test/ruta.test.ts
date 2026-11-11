import { describe, expect, it } from "vitest";
import { agruparPorZona, totales } from "@/lib/ruta";
import type { Cliente, Reparto } from "@/lib/data";

describe("reglas de reparto", () => {
  it("suma los cuatro totales del día por separado", () => {
    const rows = [{ salen_carros: 2, salen_sacas: 3, entran_carros: 4, entran_sacas: 5 }, { salen_carros: 7, salen_sacas: 8, entran_carros: 9, entran_sacas: 10 }] as Reparto[];
    expect(totales(rows)).toEqual({ sc: 9, ss: 11, ce: 13, se: 15 });
  });
  it("agrupa por zona respetando el orden de ruta", () => {
    const rows = [{ id: "c", zona: "Norte", orden: 3 }, { id: "b", zona: "Sur", orden: 2 }, { id: "a", zona: "Norte", orden: 1 }] as Cliente[];
    expect(agruparPorZona(rows).map(([z, cs]) => [z, cs.map((c) => c.id)])).toEqual([["Norte", ["a", "c"]], ["Sur", ["b"]]]);
  });
  it("la ruta vacía no genera clientes y los totales son cero", () => {
    expect(agruparPorZona([])).toEqual([]);
    expect(totales([])).toEqual({ sc: 0, ss: 0, ce: 0, se: 0 });
  });
});