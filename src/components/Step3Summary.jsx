import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdCheckCircle, MdArrowBack, MdAddCircle, MdSave, MdPictureAsPdf } from 'react-icons/md';
import { useAuth } from '../context/AuthContext';
import PdfGenerator from './PdfGenerator';
import QuoteOptions from './QuoteOptions';
import { calculateQuote } from '../utils/pricingEngine';
import { projectsApi } from '../utils/database';
import { useAsync } from '../hooks/useAsync';
import { buildSnapshot } from '../utils/quoteSnapshot';

export default function Step3Summary({ trayData = [], config = {}, projectName = '', quoteOptions, updateQuoteOption, prevStep, resetAndCreateNew, editProject, useCurrentPrices, setUseCurrentPrices }) {
  const { user, hasAccess, loadingAccess, accessError, retryAccess } = useAuth();
  const navigate = useNavigate();
  const [saveMessage, setSaveMessage] = useState('');
  const { loading: isSaving, execute: runSave } = useAsync();

  const handleSaveProject = async () => {
    if (!user?.id) {
      setSaveMessage('Debes iniciar sesión para guardar proyectos');
      return;
    }

    if (!projectName.trim()) {
      setSaveMessage('Por favor ingresa un nombre para el proyecto');
      return;
    }

    if (editProject) {
      const before = editProject.total_cost.toLocaleString('es-CL');
      const after = calculateQuote(trayData, config, quoteOptions).totalRounded.toLocaleString('es-CL');
      if (before !== after && !window.confirm(`El monto cambia de $${before} a $${after}. ¿Guardar los cambios?`)) return;
    }

    const result = await runSave(async () => {
      const totalWeight = Math.round(trayData.reduce((sum, tray) => sum + (Number(tray.weight) || 0), 0) * 100) / 100;
      const totalTime = trayData.reduce((sum, tray) => sum + (Number(tray.time) || 0), 0);

      const projectData = {
        name: projectName,
        weight_total_g: totalWeight,
        time_total_hours: totalTime,
        material_used_g: totalWeight,
        liquid_cost: quote.liquidAmount,
        total_cost: quote.totalRounded,
        quote_snapshot: buildSnapshot(quote, config, quoteOptions.serviceDesc)
      };

      const details = quote.trayRows.map((row, i) => ({
        tray_name: row.name,
        weight_g: row.weight,
        time_hours: Number(trayData[i].time) || 0,
        material: row.material,
        printer: row.printer,
        electricity_cost: row.electricityCost,
        cost: row.subtotal
      }));

      if (editProject) {
        await projectsApi.updateWithDetails(editProject.id, projectData, details);
      } else {
        await projectsApi.saveWithDetails({ ...projectData, status: 'draft' }, details, user.id);
      }
      return 'ok';
    });

    if (result && editProject) {
      navigate(`/project/${editProject.id}`);
      return;
    }

    setSaveMessage(result ? 'Proyecto guardado exitosamente' : 'Error al guardar el proyecto');
  };

  const formatTotalTime = (hoursDecimal) => {
    let totalMinutes = Math.round((Number(hoursDecimal) || 0) * 60);
    const days = Math.floor(totalMinutes / (24 * 60));
    totalMinutes -= days * 24 * 60;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes - hours * 60;

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);

    return parts.join(' ');
  };

  const totalWeight = Math.round(trayData.reduce((sum, tray) => sum + (Number(tray.weight) || 0), 0) * 100) / 100;
  const totalTime = trayData.reduce((sum, tray) => sum + (Number(tray.time) || 0), 0);
  const quote = calculateQuote(trayData, config, quoteOptions);
  const { trayRows, subtotalBase, liquidAmount, marginPercent, retentionRate, retentionAmount, totalRounded } = quote;

  return (
    <div>
      <h2 className="step-title">
        <MdCheckCircle size={28} />
        Resumen Final
      </h2>

      {projectName && (
        <div style={{ 
          background: 'rgba(245, 124, 0, 0.05)', 
          padding: '1rem', 
          borderRadius: '8px', 
          borderLeft: '4px solid #f57c00',
          marginBottom: '1.5rem'
        }}>
          <p style={{ margin: 0, fontWeight: '600', color: '#333', fontSize: '1.05rem' }}>
            Proyecto: {projectName}
          </p>
        </div>
      )}

      {/* Detalles por Bandeja */}
      <div style={{ marginBottom: '2rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: '#333', marginBottom: '1rem' }}>
          Detalles de Bandejas
        </h3>
        <table className="summary-table">
          <thead>
            <tr>
              <th>Bandeja</th>
              <th>Peso (g)</th>
              <th>Tiempo (h)</th>
              <th>Material</th>
              <th>Impresora</th>
              <th>Costo</th>
            </tr>
          </thead>
          <tbody>
            {trayRows.map((row, i) => (
              <tr key={i}>
                <td>{row.name}</td>
                <td>{row.weight}g</td>
                <td>{trayData[i].time}h</td>
                <td>{row.material}</td>
                <td>{row.printer}</td>
                <td style={{ fontWeight: '600', color: '#f57c00' }}>${row.subtotal.toLocaleString('es-CL')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Resumen de Costos */}
      <div className="summary-info">
        <div className="summary-item">
          <div className="summary-item-label">Peso Total</div>
          <div className="summary-item-value">{totalWeight}g</div>
        </div>
        <div className="summary-item">
          <div className="summary-item-label">Tiempo Total</div>
          <div className="summary-item-value">{formatTotalTime(totalTime)}</div>
        </div>
        <div className="summary-item">
          <div className="summary-item-label">Subtotal Base</div>
          <div className="summary-item-value">${subtotalBase.toLocaleString('es-CL')}</div>
        </div>
        <div className="summary-item">
          <div className="summary-item-label">Líquido (recargo {marginPercent}%)</div>
          <div className="summary-item-value">${liquidAmount.toLocaleString('es-CL')}</div>
        </div>
      </div>

      {quote.minimumAdjustment > 0 && (
        <p style={{ color: '#666' }}>
          Incluye ajuste por pedido mínimo: ${quote.minimumAdjustment.toLocaleString('es-CL')}
        </p>
      )}

      {editProject && (editProject.quote_snapshot ? (
        <label className="pdf-panel-option">
          <input type="checkbox" className="checkbox-block" checked={useCurrentPrices} onChange={(e) => setUseCurrentPrices(e.target.checked)} />
          <span>Usar precios actuales</span>
        </label>
      ) : (
        <p style={{ color: '#c62828', fontWeight: 600 }}>
          Este proyecto no guardó sus precios: se recalcula con los actuales. Monto guardado: ${editProject.total_cost.toLocaleString('es-CL')}
        </p>
      ))}

      <QuoteOptions options={quoteOptions} onChange={updateQuoteOption} config={config} />

      {/* Cálculo Final */}
      <div style={{
        background: 'white',
        border: '2px solid #f57c00',
        borderRadius: '8px',
        padding: '1.5rem',
        marginTop: '1.5rem',
        textAlign: 'center'
      }}>
        {quote.applyRetention ? (
          <>
            <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.85rem', fontWeight: '600', color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Retención Boleta de Honorarios ({(retentionRate * 100).toFixed(2)}%)
            </p>
            <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.95rem', color: '#666' }}>
              ${retentionAmount.toLocaleString('es-CL')}
            </p>
          </>
        ) : (
          <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.95rem', color: '#666' }}>No se cobra como boleta</p>
        )}
        <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.85rem', fontWeight: '600', color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {quote.applyRetention ? 'Monto Bruto a Facturar' : 'Monto a Cobrar'}
        </p>
        <p style={{ margin: 0, fontSize: '2rem', fontWeight: '700', color: '#f57c00' }}>
          ${totalRounded.toLocaleString('es-CL')}
        </p>
      </div>

      {/* Mensajes */}
      {accessError && (
        <p role="alert" style={{ textAlign: 'center', color: '#c62828' }}>
          No se pudieron verificar tus permisos.{' '}
          <button type="button" className="btn btn-secondary" onClick={retryAccess}>Reintentar</button>
        </p>
      )}

      {!hasAccess && !loadingAccess && !accessError && (
        <div style={{
          marginTop: '1rem',
          padding: '1rem',
          borderRadius: '8px',
          background: '#fff3e0',
          color: '#e65100',
          textAlign: 'center',
          fontWeight: '600',
          fontSize: '0.95rem',
          border: '1px solid #ffb74d'
        }}>
          ⚠️ No tienes permiso para guardar proyectos. Puedes generar cotizaciones y PDFs, pero no podrás guardarlos.
        </div>
      )}

      {saveMessage && (
        <div style={{
          marginTop: '1rem',
          padding: '1rem',
          borderRadius: '8px',
          background: saveMessage.includes('error') || saveMessage.includes('Error') ? '#ffebee' : '#e8f5e9',
          color: saveMessage.includes('error') || saveMessage.includes('Error') ? '#c62828' : '#2e7d32',
          textAlign: 'center',
          fontWeight: '600',
          fontSize: '0.95rem'
        }}>
          {saveMessage}
        </div>
      )}

      {/* Botones */}
      <div className="button-group">
        <button 
          type="button" 
          className="btn btn-secondary" 
          onClick={prevStep}
        >
          <MdArrowBack size={20} />
          Atrás
        </button>
        {!editProject && (
          <button 
            type="button" 
            className="btn btn-secondary" 
            onClick={resetAndCreateNew}
          >
            <MdAddCircle size={20} />
            Nueva Cotización
          </button>
        )}
        {hasAccess && (
          <button 
            type="button"
            className="btn btn-success" 
            onClick={handleSaveProject}
            disabled={isSaving || totalRounded <= 0}
          >
            <MdSave size={20} />
            {isSaving ? 'Guardando...' : editProject ? 'Guardar cambios' : 'Guardar Proyecto'}
          </button>
        )}
        <PdfGenerator quote={quote} projectName={projectName} serviceDesc={quoteOptions.serviceDesc} />
      </div>
    </div>
  );
}
