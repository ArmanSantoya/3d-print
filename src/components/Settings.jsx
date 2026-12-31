import { useNavigate } from 'react-router-dom';
import { validateConfig } from '../utils/validation';

export default function Settings({ config, setConfig, saveConfig }) {
  const navigate = useNavigate();

  const handleMaterialChange = (mat, value) => {
    setConfig(prev => ({
      ...prev,
      materials: {
        ...prev.materials,
        [mat]: parseFloat(value) || 0
      }
    }));
  };

  const handleElectricityChange = (key, value) => {
    setConfig(prev => ({
      ...prev,
      electricity: {
        ...prev.electricity,
        [key]: parseFloat(value) || 0
      }
    }));
  };

  const handlePrinterChange = (printer, field, value) => {
    setConfig(prev => ({
      ...prev,
      printers: {
        ...prev.printers,
        [printer]: {
          ...prev.printers[printer],
          [field]: parseFloat(value) || 0
        }
      }
    }));
  };

  const handleSimpleChange = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: parseFloat(value) || 0 }));
  };

  const handleSave = () => {
    const error = validateConfig(config);
    if (error) {
      alert(error);
      return;
    }
    saveConfig();
    alert('Configuración guardada');
  };

  return (
    <div className="settings-container">
      <h2>Configuración</h2>

      {/* Materiales */}
      <div className="settings-section">
        <h4>Materiales (CLP/kg)</h4>
        {Object.keys(config.materials || {}).map(mat => (
          <div key={mat}>
            <label>{mat}:</label>
            <input
              type="number"
              value={config.materials[mat]}
              onChange={e => handleMaterialChange(mat, e.target.value)}
            />
          </div>
        ))}
      </div>

      {/* Electricidad */}
      <div className="settings-section">
        <h4>Electricidad</h4>

        <label>Precio por kWh (CLP):</label>
        <input
          type="number"
          value={config.electricity?.pricePerKwh ?? 0}
          onChange={e => handleElectricityChange('pricePerKwh', e.target.value)}
        />

        <h5>Consumo por impresora (kW)</h5>
        {Object.keys(config.printers || {}).map(printer => (
          <div key={printer}>
            <label>{printer} - Consumo (kW):</label>
            <input
              type="number"
              step="0.01"
              value={config.printers[printer]?.consumptionKw ?? 0}
              onChange={e => handlePrinterChange(printer, 'consumptionKw', e.target.value)}
            />
            <label>{printer} - Costo máquina (CLP/h):</label>
            <input
              type="number"
              value={config.printers[printer]?.machineCostPerHour ?? 0}
              onChange={e => handlePrinterChange(printer, 'machineCostPerHour', e.target.value)}
            />
          </div>
        ))}
      </div>

      {/* Margen de ganancia */}
      <div className="settings-section">
        <h4>Margen de ganancia</h4>
        <label>Porcentaje (%):</label>
        <input
          type="number"
          value={config.margin ?? 0}
          onChange={e => handleSimpleChange('margin', e.target.value)}
        />
      </div>

      {/* Otros */}
      <div className="settings-section">
        <h4>Otros</h4>
        <label>Impresiones fallidas (% sobre el costo):</label>
        <input
          type="number"
          min="0"
          value={config.failurePercent ?? 0}
          onChange={e => handleSimpleChange('failurePercent', e.target.value)}
        />

        <label>Mano de obra por cotización (CLP):</label>
        <input
          type="number"
          min="0"
          value={config.laborFee ?? 0}
          onChange={e => handleSimpleChange('laborFee', e.target.value)}
        />

        <label>Cobro mínimo sin retención (CLP):</label>
        <input
          type="number"
          min="0"
          value={config.minimumCharge ?? 0}
          onChange={e => handleSimpleChange('minimumCharge', e.target.value)}
        />

        <label>Coste diseño (CLP):</label>
        <input
          type="number"
          value={config.designFee ?? 0}
          onChange={e => handleSimpleChange('designFee', e.target.value)}
        />

        <label>Tasa de Retención para Boleta de Honorarios (decimal, ej. 0.1525 = 15.25%):</label>
        <input
          type="number"
          step="0.0001"
          value={config.retentionRate ?? 0.1525}
          onChange={e => handleSimpleChange('retentionRate', e.target.value)}
        />

        <label>Mantenimiento de impresoras (% del costo base):</label>
        <input
          type="number"
          value={config.maintenancePercent ?? 20}
          onChange={e => handleSimpleChange('maintenancePercent', e.target.value)}
        />
      </div>

      <div className="settings-buttons">
        <button className="btn-orange" onClick={handleSave}>Guardar</button>
        <button className="btn-white" onClick={() => navigate('/')}>⬅️ Volver</button>
      </div>
    </div>
  );
}