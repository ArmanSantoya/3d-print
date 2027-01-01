import { defaultTray } from './tray';
import { DEFAULT_QUOTE_OPTIONS } from './quoteOptions';
import { isWithoutReceipt } from './receipt';

// Estado inicial de la calculadora a partir de un proyecto guardado
export const formFromProject = (project) => {
  // Las bandejas sin peso ni tiempo no aportan nada: no se cargan
  const trayData = (project.details || [])
    .filter((d) => d.weight_g > 0 || d.time_hours > 0)
    .map((d) => {
      const minutes = Math.round((d.time_hours || 0) * 60);
      return {
        name: d.tray_name,
        weight: d.weight_g,
        time: d.time_hours,
        material: d.material,
        printer: d.printer,
        hours: Math.floor(minutes / 60),
        minutes: minutes % 60,
      };
    });

  const snapshot = project.quote_snapshot;
  return {
    projectName: project.name,
    trayData: trayData.length ? trayData : [defaultTray(0)],
    quoteOptions: {
      ...DEFAULT_QUOTE_OPTIONS,
      includeDesign: snapshot?.quote.includeDesign ?? false,
      applyRetention: !isWithoutReceipt(project),
      additionalServiceAmount: snapshot?.quote.additionalServiceValue || '',
      serviceDesc: snapshot?.serviceDesc ?? '',
    },
  };
};

// Precios con que se edita: los guardados en el proyecto, salvo que se pidan los actuales
export const configForEdit = (project, currentConfig, useCurrentPrices = false) => {
  const snapshot = project.quote_snapshot;
  if (!snapshot || useCurrentPrices) return currentConfig;

  const { quote, config: saved } = snapshot;
  return {
    ...currentConfig,
    margin: quote.marginPercent,
    retentionRate: quote.retentionRate,
    failurePercent: quote.failurePercent,
    laborFee: quote.laborValue,
    designFee: quote.includeDesign ? quote.designFeeValue : currentConfig.designFee,
    ...saved,
    materials: { ...currentConfig.materials, ...saved.materials },
    printers: { ...currentConfig.printers, ...saved.printers },
  };
};
