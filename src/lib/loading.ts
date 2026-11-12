type LoadStop = { salen_carros: number; salen_sacas: number; carros_cargados: boolean; sacas_cargadas: boolean };

export function pendingLoading(stops: LoadStop[]) {
  return stops.filter(p => (p.salen_carros > 0 && !p.carros_cargados) || (p.salen_sacas > 0 && !p.sacas_cargadas));
}

export function loadingSummary(stops: LoadStop[]) {
  return stops.reduce((total, stop) => ({
    carros: total.carros + stop.salen_carros,
    sacas: total.sacas + stop.salen_sacas,
    carrosCargados: total.carrosCargados + (stop.carros_cargados ? stop.salen_carros : 0),
    sacasCargadas: total.sacasCargadas + (stop.sacas_cargadas ? stop.salen_sacas : 0),
  }), { carros: 0, sacas: 0, carrosCargados: 0, sacasCargadas: 0 });
}