export default function QuoteOptions({ options, onChange, config }) {
  return (
    <div className="pdf-panel visible">
      <h4 className="pdf-panel-title">Opciones de cotización</h4>
      <label className="pdf-panel-option">
        <input
          type="checkbox"
          className="checkbox-block"
          checked={options.includeDesign}
          onChange={(e) => onChange('includeDesign', e.target.checked)}
        />
        <span>Incluye diseño (+ ${Number(config.designFee ?? 5000).toLocaleString('es-CL')} CLP)</span>
      </label>
      <label className="pdf-panel-option">
        <input
          type="checkbox"
          className="checkbox-block"
          checked={options.applyRetention}
          onChange={(e) => onChange('applyRetention', e.target.checked)}
        />
        <span>Aplicar retención {((config.retentionRate ?? 0) * 100).toLocaleString('es-CL')}% (Boleta de Honorarios)</span>
      </label>
      <div className="pdf-panel-option pdf-panel-service">
        <label htmlFor="pdf-service-amount">Servicio adicional (CLP):</label>
        <input
          id="pdf-service-amount"
          type="number"
          min="0"
          placeholder="0"
          value={options.additionalServiceAmount}
          onChange={(e) => onChange('additionalServiceAmount', e.target.value)}
        />
        <input
          type="text"
          placeholder="Descripción (opcional, ej. Pintado a mano)"
          value={options.serviceDesc}
          onChange={(e) => onChange('serviceDesc', e.target.value)}
        />
      </div>
    </div>
  );
}
