import { useState } from 'react';
import { validateTray } from '../utils/validation';
import { MdNavigateBefore, MdNavigateNext, MdRefresh, MdArrowBack } from 'react-icons/md';

export default function Step2TrayInputs({ trayData, updateTray, updateTrayTime, resetTrays, addTray, removeTray, isEditing, nextStep, prevStep, config }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [formError, setFormError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const invalid = trayData.findIndex((tray) => validateTray(tray));
    if (invalid >= 0) {
      setCurrentIndex(invalid);
      setFormError(`Bandeja ${invalid + 1}: ${validateTray(trayData[invalid])}`);
      return;
    }
    setFormError('');
    nextStep();
  };

  const index = Math.min(currentIndex, Math.max(0, trayData.length - 1));
  const currentTray = trayData[index];
  const total = trayData.length;

  if (!currentTray || !config || !config.materials || !config.printers) {
    return (
      <div>
        <h2 className="step-title">Datos de Bandejas</h2>
        <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
          <p>Por favor completa el primer paso para continuar.</p>
          <button className="btn btn-secondary" onClick={prevStep} type="button">
            <MdArrowBack size={20} />
            Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2 className="step-title">
        Datos de Bandeja {index + 1} / {total}
      </h2>

      <div style={{ textAlign: 'left' }}>
        <div className="form-row full">
          <div className="form-group">
            <label className="form-label">Nombre de Bandeja</label>
            <input
              type="text"
              className="form-input"
              value={currentTray.name || ''}
              onChange={(e) => updateTray(index, 'name', e.target.value)}
              placeholder="Ej: Bandeja Superior"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Peso (g)</label>
            <input
              type="number"
              className="form-input"
              step="0.1"
              min="0"
              value={currentTray.weight}
              onChange={(e) => updateTray(index, 'weight', e.target.value)}
              placeholder="150"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Material</label>
            <select
              className="form-select"
              value={currentTray.material}
              onChange={(e) => updateTray(index, 'material', e.target.value)}
            >
              {Object.keys(config.materials || {}).map((mat) => (
                <option key={mat} value={mat}>{mat}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Tiempo de Impresión - Horas</label>
            <input
              type="number"
              className="form-input"
              min="0"
              step="1"
              value={currentTray.hours || ''}
              onChange={(e) => updateTrayTime(index, e.target.value, currentTray.minutes)}
              placeholder="2"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Minutos</label>
            <input
              type="number"
              className="form-input"
              min="0"
              max="59"
              step="1"
              value={currentTray.minutes || ''}
              onChange={(e) => updateTrayTime(index, currentTray.hours, e.target.value)}
              placeholder="30"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Impresora</label>
            <select
              className="form-select"
              value={currentTray.printer}
              onChange={(e) => updateTray(index, 'printer', e.target.value)}
            >
              {Object.keys(config.printers || {}).map((printer) => (
                <option key={printer} value={printer}>{printer}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {total > 1 && (
        <div className="form-row full">
          <div className="step-nav" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCurrentIndex(index - 1)}
              disabled={index === 0}
            >
              <MdNavigateBefore size={20} />
              Anterior
            </button>
            <span style={{ fontSize: '0.95rem', fontWeight: '600', color: '#666' }}>
              Bandeja {index + 1} de {total}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCurrentIndex(index + 1)}
              disabled={index === total - 1}
            >
              Siguiente
              <MdNavigateNext size={20} />
            </button>
          </div>
        </div>
      )}

      <div className="button-group">
        <button type="button" className="btn btn-secondary" onClick={() => { addTray(); setCurrentIndex(total); }}>
          Agregar bandeja
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => removeTray(index)} disabled={total === 1}>
          Quitar esta bandeja
        </button>
      </div>

      {formError && <p role="alert" style={{ color: '#c62828', fontWeight: 600 }}>{formError}</p>}

      <div className="button-group">
        <button type="button" className="btn btn-secondary" onClick={prevStep}>
          <MdArrowBack size={20} />
          Atrás
        </button>
        {!isEditing && (
          <button type="button" className="btn btn-secondary" onClick={resetTrays}>
            <MdRefresh size={20} />
            Reiniciar
          </button>
        )}
        <button type="submit" className="btn btn-primary">
          Siguiente
        </button>
      </div>
    </form>
  );
}
