import { MdPictureAsPdf } from 'react-icons/md';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import logoPath from '/logo.jpg';
import { buildQuotationHtml } from '../utils/quoteHtml';

export default function PdfGenerator({ quote, projectName = '', serviceDesc = '' }) {
  const generatePdf = async () => {
    const wrapper = document.createElement('div');
    wrapper.style.position = 'fixed';
    wrapper.style.left = '-9999px';
    wrapper.style.top = '0';
    wrapper.style.background = '#fff';
    wrapper.innerHTML = buildQuotationHtml({ quote, projectName, serviceDesc, logoPath });
    document.body.appendChild(wrapper);

    try {
      const canvas = await html2canvas(wrapper, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(imgData);
      const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
      for (let offset = 0; offset < imgHeight; offset += pageHeight) {
        if (offset > 0) pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, -offset, pdfWidth, imgHeight);
      }
      pdf.save(`${new Date().toISOString().slice(0, 10)}_cotizacion_${projectName}.pdf`);
    } catch (err) {
      console.error(err);
      alert('Ocurrió un error generando el PDF.');
    } finally {
      document.body.removeChild(wrapper);
    }
  };

  return (
    <button type="button" className="btn btn-primary" onClick={generatePdf} disabled={quote.totalRounded <= 0}>
      <MdPictureAsPdf size={20} />
      Generar PDF
    </button>
  );
}
