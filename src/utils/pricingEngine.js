import { calculateTrayDetails, roundTo50 } from './costCalculator';

/**
 * Calcula la cotización completa a partir de las bandejas y configuración.
 * Aplica el margen por bandeja (no sobre el total) para que las filas del PDF
 * sumen exactamente al subtotal mostrado al cliente.
 *
 * Se cumple siempre:
 *   traysAmount + laborValue + designFeeValue + additionalServiceValue + minimumAdjustment = liquidAmount
 *   liquidAmount + retentionAmount + roundingAmount = totalRounded
 *
 * @param {Array}  trayData
 * @param {Object} config
 * @param {{ includeDesign?: boolean, applyRetention?: boolean, additionalServiceAmount?: number }} options
 */
export const calculateQuote = (trayData, config, { includeDesign = false, applyRetention = true, additionalServiceAmount = 0 } = {}) => {
  const marginPercent = Number(config.margin) || 0;
  const failurePercent = Math.max(0, Number(config.failurePercent) || 0);
  const laborFee = Math.max(0, Math.round(Number(config.laborFee) || 0));
  const minimumCharge = Math.max(0, Math.round(Number(config.minimumCharge) || 0));
  const rate = Number(config.retentionRate ?? 0.1525);
  const retentionRate = rate >= 0 && rate < 1 ? rate : 0.1525;
  const designFeeValue = includeDesign ? Math.max(0, Number(config.designFee ?? 5000) || 0) : 0;
  // Servicio adicional: monto libre por cotización, sin margen (igual que el diseño)
  const additionalServiceValue = Math.max(0, Math.round(Number(additionalServiceAmount) || 0));

  const trayRows = trayData.map((tray, i) => {
    const breakdown = calculateTrayDetails(tray, config);
    return {
      name: tray.name || `Bandeja ${i + 1}`,
      weight: Math.max(0, Number(tray.weight) || 0),
      time: Math.max(0, Number(tray.time) || 0),
      material: tray.material || '',
      printer: tray.printer || '',
      ...breakdown,
      priceWithMargin: Math.round(breakdown.subtotal * (1 + failurePercent / 100) * (1 + marginPercent / 100)),
    };
  });

  const subtotalBase = trayRows.reduce((s, r) => s + r.subtotal, 0);
  // Suma de precios por bandeja con margen aplicado individualmente.
  // Usar este valor (no subtotalBase * factor) garantiza que las filas del PDF sumen al subtotal.
  const traysAmount = trayRows.reduce((s, r) => s + r.priceWithMargin, 0);
  // Sin costo de impresión no hay cotización: no se cobran mano de obra ni mínimo
  const laborValue = traysAmount > 0 ? laborFee : 0;
  const baseAmount = traysAmount + laborValue + designFeeValue + additionalServiceValue;
  const minimumAdjustment = baseAmount > 0 ? Math.max(0, minimumCharge - baseAmount) : 0;
  const liquidAmount = baseAmount + minimumAdjustment;

  const totalRounded = roundTo50(applyRetention ? liquidAmount / (1 - retentionRate) : liquidAmount);
  // La retención es la diferencia con el total redondeado, para que las líneas sumen
  const retentionAmount = applyRetention ? totalRounded - liquidAmount : 0;
  const roundingAmount = applyRetention ? 0 : totalRounded - liquidAmount;

  return {
    trayRows,
    marginPercent,
    applyRetention,
    includeDesign,
    retentionRate,
    subtotalBase: Math.round(subtotalBase),
    traysAmount,
    failurePercent,
    laborValue,
    minimumAdjustment,
    designFeeValue,
    additionalServiceValue,
    liquidAmount,
    retentionAmount,
    roundingAmount,
    totalRounded,
  };
};
