// Retención de boletas de honorarios según el año (Ley 21.133)
export const OFFICIAL_RETENTION_RATES = [0.145, 0.1525, 0.16, 0.17];

export const retentionForDate = (date = new Date()) => {
  const year = date.getFullYear();
  if (year <= 2025) return 0.145;
  if (year === 2026) return 0.1525;
  if (year === 2027) return 0.16;
  return 0.17;
};

export const CONFIG_VERSION = 2;

export const defaultConfig = {
  configVersion: CONFIG_VERSION,

  materials: {
    PLA: 16000,
    PETG: 20000,
    ABS: 22000,
    TPU: 40000
  },

  printers: {
    'P1S': { consumptionKw: 0.35, machineCostPerHour: 1200 },
    'Snapmaker U1': { consumptionKw: 0.6, machineCostPerHour: 1200 },
    'Ender3 Standard': { consumptionKw: 0.3, machineCostPerHour: 800 }
  },

  electricity: {
    pricePerKwh: 243.3     // CLP/kWh (Enel BT1 Ñuñoa, con IVA)
  },

  margin: 30,                    // % de ganancia sobre subtotal
  retentionRate: retentionForDate(), // Retención para Boletas de Honorarios
  failurePercent: 10,            // % sobre el costo de cada bandeja por impresiones fallidas
  laborFee: 0,                   // CLP de mano de obra por cotización, sin margen
  minimumCharge: 5000,           // CLP líquidos mínimos por cotización
  designFee: 5000,               // CLP fijo por diseño
  maintenancePercent: 20         // % del costo base reservado para mantenimiento de impresoras
};
export default defaultConfig;