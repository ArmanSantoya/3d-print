// Con snapshot manda la opción guardada. Los proyectos antiguos no la guardaron:
// se consideran sin boleta cuando el total es igual al líquido.
export const isWithoutReceipt = (project) =>
  project.quote_snapshot
    ? project.quote_snapshot.quote.applyRetention === false
    : project.liquid_cost != null && project.total_cost === project.liquid_cost;
