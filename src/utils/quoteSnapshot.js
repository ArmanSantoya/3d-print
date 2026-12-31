// Foto de la cotización al guardar: un proyecto guardado no cambia de precio
export const buildSnapshot = (quote, config, serviceDesc = '') => ({
  version: 1,
  quote,
  serviceDesc,
  config: {
    materials: config.materials,
    printers: config.printers,
    electricity: config.electricity,
    maintenancePercent: config.maintenancePercent,
  },
});
