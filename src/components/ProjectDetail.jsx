import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { MdArrowBack, MdCheckCircle, MdDelete } from 'react-icons/md'
import { projectsApi } from '../utils/database'
import { useAsync } from '../hooks/useAsync'
import { useConfig } from '../hooks/useConfig'
import { useAuth } from '../context/AuthContext'
import PdfGenerator from './PdfGenerator'
import QuoteOptions from './QuoteOptions'
import { calculateQuote } from '../utils/pricingEngine'
import { isWithoutReceipt } from '../utils/receipt'
import { DEFAULT_QUOTE_OPTIONS } from '../utils/quoteOptions'
import '../styles/savedProjects.css'
import '../styles/projectDetail.css'

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [currentConfig] = useConfig()
  const { user, isSuperAdmin } = useAuth()
  const [project, setProject] = useState(null)
  // Con snapshot se usan los precios del día en que se guardó
  const snapshot = project?.quote_snapshot
  const config = snapshot?.config ?? currentConfig
  const [quoteOptions, setQuoteOptions] = useState(DEFAULT_QUOTE_OPTIONS)
  const { loading, execute } = useAsync({ initialLoading: true })

  useEffect(() => {
    if (!user?.id) return
    execute(async () => {
      try {
        const data = await projectsApi.getWithDetails(id, { userId: user.id, isSuperAdmin })
        setProject(data)
      } catch (err) {
        // Proyecto inexistente o ajeno: no distinguimos para no revelar su existencia
        navigate('/saved-projects', { replace: true })
        throw err
      }
    })
  }, [id, user?.id, isSuperAdmin])

  const formatDate = (dateString) => new Date(dateString).toLocaleDateString('es-CL')

  const formatTime = (hours) => {
    const totalMinutes = Math.round((hours || 0) * 60)
    const days = Math.floor(totalMinutes / (24 * 60))
    const rem = totalMinutes % (24 * 60)
    const h = Math.floor(rem / 60)
    const m = rem % 60
    const parts = []
    if (days > 0) parts.push(`${days}d`)
    if (h > 0) parts.push(`${h}h`)
    if (m > 0 || parts.length === 0) parts.push(`${m}m`)
    return parts.join(' ')
  }

  const getStatusLabel = (status) => {
    const map = { draft: '📝 Borrador', printing: '🖨️ Imprimiendo', completed: '✅ Completado', paid: '💰 Pagado' }
    return map[status] || status
  }

  const getMaterialCost = (d) => {
    const materialPricePerKg = config.materials?.[d.material] || 0
    return Math.round((d.weight_g || 0) * (materialPricePerKg / 1000))
  }

  const getTotalElectricity = (details) => {
    if (!details?.length) return 0
    return details.reduce((sum, d) => {
      if (d.electricity_cost != null) return sum + d.electricity_cost
      const kw = config.printers?.[d.printer]?.consumptionKw || 0
      const rate = config.electricity?.pricePerKwh || 0
      return sum + Math.round((d.time_hours || 0) * kw * rate)
    }, 0)
  }

  const getLiquidCost = (p) => {
    if (p.liquid_cost != null) return p.liquid_cost
    const retentionRate = config.retentionRate || 0.1525
    return Math.round(p.total_cost * (1 - retentionRate))
  }

  const handleMarkAsPaid = async () => {
    if (!window.confirm('¿Marcar este proyecto como pagado?')) return
    try {
      await projectsApi.markAsPaid(id)
      navigate('/saved-projects')
    } catch {
      alert('❌ Error al marcar como pagado')
    }
  }

  const handleMarkWithoutReceipt = async () => {
    const amount = project.liquid_cost.toLocaleString('es-CL')
    if (!window.confirm(`¿Registrar que se cobró $${amount} sin boleta?`)) return
    try {
      const updated = await projectsApi.update(id, { total_cost: project.liquid_cost })
      if (!updated) throw new Error('sin cambios')
      setProject((prev) => ({ ...prev, ...updated }))
    } catch {
      alert('❌ Error al actualizar el proyecto')
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('¿Eliminar este proyecto? Esta acción no se puede deshacer.')) return
    try {
      await projectsApi.delete(id)
      navigate('/saved-projects')
    } catch {
      alert('❌ Error al eliminar el proyecto')
    }
  }

  if (loading) {
    return (
      <div className="project-detail-page">
        <p className="project-detail-loading">Cargando proyecto...</p>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="project-detail-page">
        <p className="project-detail-loading">Cargando proyecto...</p>
      </div>
    )
  }

  const details = project.details || []
  const liquidCost = getLiquidCost(project)
  const retentionAmount = project.total_cost - liquidCost
  const retentionRate = snapshot
    ? (snapshot.quote.applyRetention ? snapshot.quote.retentionRate : 0)
    : (project.total_cost > 0 ? retentionAmount / project.total_cost : 0)
  const totalElectricity = getTotalElectricity(details)
  const totalFilament = details.reduce((sum, d) => sum + getMaterialCost(d), 0)
  const costoBase = details.reduce((sum, d) => sum + (d.cost || 0), 0)
  const margen = liquidCost - costoBase
  const margenPercent = costoBase > 0 ? Math.round((margen / costoBase) * 100) : 0
  const maintenancePercent = config.maintenancePercent ?? 20
  const mantenimiento = Math.round(costoBase * (maintenancePercent / 100))
  // Flujo de caja neto: lo que queda tras pagar electricidad, material y apartar el mantenimiento
  const gananciaReal = liquidCost - mantenimiento - totalElectricity - totalFilament

  // trayData compatible con PdfGenerator
  const trayDataForPdf = details.map(d => ({
    name: d.tray_name,
    weight: d.weight_g,
    time: d.time_hours,
    material: d.material,
    printer: d.printer,
  }))
  const withoutReceipt = isWithoutReceipt(project)
  const pdfQuote = snapshot?.quote ?? calculateQuote(trayDataForPdf, config, {
    ...quoteOptions,
    applyRetention: quoteOptions.applyRetention && !withoutReceipt,
  })

  return (
    <div className="project-detail-page">
      <button className="project-detail-back" onClick={() => navigate('/saved-projects')}>
        <MdArrowBack size={16} /> Volver a proyectos
      </button>

      <div className="project-detail-title-banner">
        <h2>Proyecto: {project.name}</h2>
        <span className="project-detail-status-badge">{getStatusLabel(project.status)}</span>
      </div>

      {/* Fechas */}
      <div className="project-detail-meta">
        <div className="project-detail-meta-item">
          <strong>Creado:</strong>
          <span>{formatDate(project.created_at)}</span>
        </div>
        {project.paid_at && (
          <div className="project-detail-meta-item">
            <strong>Pagado:</strong>
            <span>{formatDate(project.paid_at)}</span>
          </div>
        )}
      </div>

      {/* Tabla por bandeja */}
      <h3 className="project-detail-section-title">Detalle por Bandeja</h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="project-detail-table">
          <thead>
            <tr>
              <th>Bandeja</th>
              <th className="right">Peso</th>
              <th className="right">Tiempo</th>
              <th>Material</th>
              <th className="right">Costo Filamento</th>
              <th>Impresora</th>
              <th className="right">Costo Máquina</th>
              <th className="right">Electricidad</th>
              <th className="right">Costo Bandeja</th>
            </tr>
          </thead>
          <tbody>
            {details.map((d, i) => {
              const materialPricePerKg = config.materials?.[d.material] || 0
              const materialCost = getMaterialCost(d)
              const machineCostPerHour = Number(config.printers?.[d.printer]?.machineCostPerHour) || Number(config.machineCostPerHour) || 0
              const machineCost = Math.round(d.time_hours * machineCostPerHour)
              return (
                <tr key={i}>
                  <td>{d.tray_name}</td>
                  <td className="right">{d.weight_g} g</td>
                  <td className="right">{formatTime(d.time_hours)}</td>
                  <td>{d.material}</td>
                  <td className="right">
                    ${materialCost.toLocaleString('es-CL')}
                    <span className="project-detail-table-sub">${materialPricePerKg.toLocaleString('es-CL')}/kg</span>
                  </td>
                  <td>{d.printer || '—'}</td>
                  <td className="right">
                    ${machineCost.toLocaleString('es-CL')}
                    {machineCostPerHour > 0 && (
                      <span className="project-detail-table-sub">${machineCostPerHour.toLocaleString('es-CL')}/h</span>
                    )}
                  </td>
                  <td className="right">
                    {d.electricity_cost != null
                      ? `$${Math.round(d.electricity_cost).toLocaleString('es-CL')}`
                      : '—'}
                  </td>
                  <td className="right highlight">${d.cost.toLocaleString('es-CL')}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Totales */}
      <h3 className="project-detail-section-title">Resumen de Costos</h3>
      <div className="project-detail-totals">
        <div className="project-detail-total-card">
          <div className="project-detail-total-label">Peso Total</div>
          <div className="project-detail-total-value">{project.weight_total_g} g</div>
        </div>
        <div className="project-detail-total-card">
          <div className="project-detail-total-label">Tiempo Total</div>
          <div className="project-detail-total-value">{formatTime(project.time_total_hours)}</div>
        </div>
        <div className="project-detail-total-card">
          <div className="project-detail-total-label">Electricidad</div>
          <div className="project-detail-total-value">${totalElectricity.toLocaleString('es-CL')}</div>
        </div>
        <div className="project-detail-total-card">
          <div className="project-detail-total-label">Costo Filamento</div>
          <div className="project-detail-total-value">${totalFilament.toLocaleString('es-CL')}</div>
        </div>
        <div className="project-detail-total-card">
          <div className="project-detail-total-label">Costo Base</div>
          <div className="project-detail-total-value">${costoBase.toLocaleString('es-CL')}</div>
        </div>
        <div className="project-detail-total-card">
          <div className="project-detail-total-label">Mantenimiento ({maintenancePercent}%)</div>
          <div className="project-detail-total-value">${mantenimiento.toLocaleString('es-CL')}</div>
        </div>
        <div className="project-detail-total-card">
          <div className="project-detail-total-label">Recargo ({margenPercent}%)</div>
          <div className="project-detail-total-value">${margen.toLocaleString('es-CL')}</div>
        </div>
        <div className="project-detail-total-card">
          <div className="project-detail-total-label">Líquido cobrado</div>
          <div className="project-detail-total-value">${liquidCost.toLocaleString('es-CL')}</div>
        </div>
        <div className="project-detail-total-card project-detail-total-card--profit">
          <div className="project-detail-total-label">Ganancia Real</div>
          <div className="project-detail-total-value">${gananciaReal.toLocaleString('es-CL')}</div>
        </div>
      </div>

      {/* Bloque final prominente */}
      <div className="project-detail-final-block">
        {withoutReceipt ? (
          <>
            <p className="project-detail-final-label">No se cobró como boleta</p>
            <p className="project-detail-bruto-label">Monto cobrado</p>
            <p className="project-detail-bruto-value">
              ${project.total_cost.toLocaleString('es-CL')}
            </p>
          </>
        ) : (
          <>
            <p className="project-detail-final-label">
              Retención Boleta de Honorarios ({(retentionRate * 100).toFixed(2)}%)
            </p>
            <p className="project-detail-final-amount">
              ${Math.round(retentionAmount).toLocaleString('es-CL')}
            </p>
            <p className="project-detail-bruto-label">Monto Bruto a Facturar</p>
            <p className="project-detail-bruto-value">
              ${project.total_cost.toLocaleString('es-CL')}
            </p>
          </>
        )}
      </div>

      {!snapshot && (
        <>
          <p className="project-detail-bruto-label">
            Proyecto anterior sin precios guardados: el PDF y los costos se calculan con la configuración actual (recalculado).
          </p>
          <QuoteOptions
            options={quoteOptions}
            onChange={(key, value) => setQuoteOptions((prev) => ({ ...prev, [key]: value }))}
            config={config}
          />
        </>
      )}

      {/* Acciones */}
      <div className="project-detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate('/saved-projects')}>
          <MdArrowBack size={16} /> Volver
        </button>
        {project.status === 'draft' && (
          <button className="btn btn-primary" onClick={() => navigate(`/project/${id}/edit`)}>
            Editar
          </button>
        )}
        {!snapshot && !withoutReceipt && project.liquid_cost != null && (
          <button className="btn btn-secondary" onClick={handleMarkWithoutReceipt}>
            Se cobró sin boleta
          </button>
        )}
        {project.status !== 'paid' && (
          <button className="btn btn-primary" onClick={handleMarkAsPaid}>
            <MdCheckCircle size={16} /> Marcar como Pagado
          </button>
        )}
        <PdfGenerator quote={pdfQuote} projectName={project.name} serviceDesc={snapshot?.serviceDesc ?? quoteOptions.serviceDesc} />
        <button className="btn btn-danger" onClick={handleDelete}>
          <MdDelete size={16} /> Eliminar Proyecto
        </button>
      </div>
    </div>
  )
}
