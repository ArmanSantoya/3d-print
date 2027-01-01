import { useState, useCallback } from 'react';
import { DEFAULT_QUOTE_OPTIONS } from '../utils/quoteOptions';
import { defaultTray } from '../utils/tray';

export const useQuoteForm = (initial) => {
  const [step, setStep] = useState(1);
  const [exiting, setExiting] = useState(false);
  const [trayData, setTrayData] = useState(initial?.trayData ?? []);
  const [projectName, setProjectName] = useState(initial?.projectName ?? '');
  const [quoteOptions, setQuoteOptions] = useState(initial?.quoteOptions ?? DEFAULT_QUOTE_OPTIONS);
  const trayCount = trayData.length;

  const updateQuoteOption = useCallback((key, value) => {
    setQuoteOptions((prev) => ({ ...prev, [key]: value }));
  }, []);

  const goToStep = useCallback((targetStep) => {
    setExiting(true);
    setTimeout(() => {
      setStep(targetStep);
      setExiting(false);
    }, 300);
  }, []);

  // Cambia la cantidad de bandejas conservando los datos ya ingresados.
  const setTrayCount = useCallback((count) => {
    const n = Math.max(0, parseInt(count, 10) || 0);
    setTrayData((prev) => Array.from({ length: n }, (_, i) => prev[i] ?? defaultTray(i)));
  }, []);

  const addTray = useCallback(() => {
    setTrayData((prev) => [...prev, defaultTray(prev.length)]);
  }, []);

  const removeTray = useCallback((index) => {
    setTrayData((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Actualiza un campo de texto/select de una bandeja específica.
  const updateTray = useCallback((index, field, value) => {
    setTrayData((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  }, []);

  // Actualiza el tiempo de impresión a partir de horas y minutos separados.
  // Convierte a decimal (ej. 2h 30m → 2.5) y guarda los campos raw para
  // que el formulario pueda mostrarlos sin perder la edición parcial.
  const updateTrayTime = useCallback((index, hours, minutes) => {
    const h = parseInt(hours, 10) || 0;
    const m = parseInt(minutes, 10) || 0;
    setTrayData((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        hours: h,
        minutes: m,
        time: parseFloat((h + m / 60).toFixed(2)),
      };
      return updated;
    });
  }, []);

  // Reinicia todas las bandejas a valores vacíos manteniendo el conteo actual.
  const resetTrays = useCallback(() => {
    setTrayData((prev) => prev.map((_, i) => defaultTray(i)));
  }, []);

  const resetAndCreateNew = useCallback(() => {
    setTrayData([]);
    setProjectName('');
    setQuoteOptions(DEFAULT_QUOTE_OPTIONS);
    goToStep(1);
  }, [goToStep]);

  return {
    step,
    exiting,
    trayCount,
    trayData,
    projectName,
    quoteOptions,
    updateQuoteOption,
    goToStep,
    setTrayCount,
    addTray,
    removeTray,
    setProjectName,
    updateTray,
    updateTrayTime,
    resetTrays,
    resetAndCreateNew,
  };
};
