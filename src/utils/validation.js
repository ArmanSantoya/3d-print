export const validateTray = (tray) => {
  if (!(Number(tray.weight) > 0)) return 'El peso debe ser mayor que 0.';
  const hours = Number(tray.hours) || 0;
  const minutes = Number(tray.minutes) || 0;
  if (hours < 0 || minutes < 0 || minutes > 59) return 'Revisa el tiempo: sin negativos y minutos entre 0 y 59.';
  if (!(Number(tray.time) > 0)) return 'El tiempo de impresión debe ser mayor que 0.';
  return null;
};

export const validateConfig = (config) => {
  const rate = config.retentionRate;
  if (!(rate >= 0 && rate < 1)) return 'La tasa de retención debe ir en decimal, entre 0 y 1 (ej. 0.16).';
  const values = [
    ...Object.values(config.materials || {}),
    ...Object.values(config.printers || {}).flatMap((p) => [p.consumptionKw, p.machineCostPerHour]),
    config.electricity?.pricePerKwh,
    config.margin,
    config.designFee,
    config.maintenancePercent,
    config.failurePercent,
    config.laborFee,
    config.minimumCharge,
  ];
  return values.some((v) => Number(v) < 0) ? 'No se permiten valores negativos.' : null;
};
