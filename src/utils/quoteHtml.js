const escapeHtml = (text) =>
  String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const clp = (value) => `$ ${Number(value).toLocaleString('es-CL')}`;

const line = (label, value) =>
  `<p style="margin:4px 0;"><strong>${escapeHtml(label)}:</strong> ${clp(value)} CLP</p>`;

const cell = (content, align) =>
  `<td style="border:1px solid #ccc;padding:8px;text-align:${align};">${content}</td>`;

// HTML de la cotización visible al cliente. No incluye el margen.
export const buildQuotationHtml = ({ quote, projectName = '', serviceDesc = '', logoPath = '' }) => {
  const rowsHtml = quote.trayRows
    .map((r) => `<tr>${cell(escapeHtml(r.name), 'center')}${cell(`${r.weight} g`, 'right')}${cell(escapeHtml(r.material), 'center')}${cell(escapeHtml(r.printer), 'center')}${cell(clp(r.priceWithMargin), 'right')}</tr>`)
    .join('');

  const extras = [
    quote.laborValue > 0 && line('Preparación y acabado', quote.laborValue),
    quote.designFeeValue > 0 && line('Recargo por diseño', quote.designFeeValue),
    quote.additionalServiceValue > 0 && line(serviceDesc.trim() || 'Servicio adicional', quote.additionalServiceValue),
    quote.minimumAdjustment > 0 && line('Ajuste por pedido mínimo', quote.minimumAdjustment),
  ].filter(Boolean);

  const lines = [
    extras.length > 0 && line('Impresión', quote.traysAmount),
    ...extras,
    line('Subtotal (Líquido)', quote.liquidAmount),
    quote.applyRetention && line(`Retención (${(quote.retentionRate * 100).toFixed(2)}%)`, quote.retentionAmount),
    quote.roundingAmount !== 0 && line('Redondeo', quote.roundingAmount),
  ].filter(Boolean).join('');

  const totalLabel = quote.applyRetention ? 'Monto Bruto (Boleta de Honorarios)' : 'Monto Total';
  const header = ['Bandeja', 'Peso', 'Material', 'Impresora', 'Precio (CLP)']
    .map((h) => `<th style="border:1px solid #ccc;padding:8px;">${h}</th>`)
    .join('');

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#111;padding:16px;width:800px;background:#fff;">
      <div style="display:flex;align-items:center;gap:12px;">
        <img src="${logoPath}" alt="Arman3D" crossorigin="anonymous" style="height:72px;object-fit:contain;" />
        <div>
          <h1 style="margin:0 0 4px 0;font-size:20px;">Cotización</h1>
          ${projectName ? `<div style="font-size:14px;font-weight:bold;margin:4px 0;">Proyecto: ${escapeHtml(projectName)}</div>` : ''}
          <div style="font-size:12px;color:#666;">Generado: ${new Date().toLocaleString('es-CL')}</div>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;margin-top:12px;">
        <thead><tr style="background:#f5f5f5">${header}</tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div style="margin-top:12px;font-size:1rem;">
        ${lines}
        <h2 style="margin-top:12px;">${totalLabel}: ${clp(quote.totalRounded)} CLP</h2>
      </div>
    </div>
  `;
};
