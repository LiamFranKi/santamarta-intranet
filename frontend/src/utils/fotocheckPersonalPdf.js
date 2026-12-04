import { jsPDF } from 'jspdf';

function formatearFechaNacimiento(valor) {
  const s = String(valor || '').slice(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const fecha = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleDateString('es-PE', { year: 'numeric', month: 'long', day: 'numeric' });
}

function svgAPng(svg) {
  const clon = svg.cloneNode(true);
  if (!clon.getAttribute('xmlns')) clon.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const svgData = new XMLSerializer().serializeToString(clon);
  const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer el código QR'));
    };
    img.src = url;
  });
}

/**
 * Fotocheck vertical (54×89 mm), el mismo formato que Mi QR del docente.
 * @param {{ svg: SVGElement, nombres?: string, apellidos?: string, fecha_nacimiento?: string, colegio_nombre?: string, anio?: string|number }} datos
 */
export async function exportarFotocheckPersonalPdf(datos) {
  if (!datos?.svg) throw new Error('No está el código QR en pantalla');
  const png = await svgAPng(datos.svg);

  const width = 54;
  const height = 89;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [width, height] });
  const margin = 2.5;
  const contentWidth = width - margin * 2;
  const headerHeight = 8;
  const footerHeight = 6;

  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, width, height, 'F');
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, width, height * 0.6, 'F');
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, width, headerHeight, 'F');
  doc.setFillColor(99, 102, 241);
  doc.rect(0, headerHeight * 0.5, width, headerHeight * 0.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  const colegio = String(datos.colegio_nombre || 'Colegio').toUpperCase();
  const colegioLines = doc.splitTextToSize(colegio, contentWidth);
  doc.text(colegioLines[0], width / 2, 5.5, { align: 'center' });

  const qrSize = 28;
  const qrY = headerHeight + 3;
  const qrBoxSize = qrSize + 2;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = qrY - 1;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 1, 1, 'F');
  doc.setDrawColor(224, 231, 255);
  doc.setLineWidth(0.5);
  doc.roundedRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 1, 1);
  doc.addImage(png, 'PNG', qrBoxX + 1, qrBoxY + 1, qrSize, qrSize);

  const cardPadding = 1.5;
  const cardSpacing = 2.5;
  let currentY = qrY + qrSize + 6;

  const tarjeta = (etiqueta, valor, anchoEtiqueta) => {
    const texto = String(valor || '').trim();
    if (!texto) return;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, currentY, contentWidth, 9, 1, 1, 'F');
    doc.setDrawColor(224, 231, 255);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, currentY, contentWidth, 9, 1, 1);
    const labelX = (width - anchoEtiqueta) / 2;
    doc.setFillColor(238, 242, 255);
    doc.roundedRect(labelX, currentY + 0.5, anchoEtiqueta, 2.5, 0.5, 0.5, 'F');
    doc.setTextColor(99, 102, 241);
    doc.setFontSize(5);
    doc.setFont('helvetica', 'bold');
    doc.text(etiqueta, width / 2, currentY + 2, { align: 'center' });
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    const lines = doc.splitTextToSize(texto, contentWidth - cardPadding * 2 - 2);
    lines.slice(0, 2).forEach((line, idx) => {
      doc.text(line, width / 2, currentY + 5.5 + idx * 3.2, { align: 'center' });
    });
    currentY += 9 + cardSpacing;
  };

  tarjeta('NOMBRES:', datos.nombres, 12);
  tarjeta('APELLIDOS:', datos.apellidos, 13);
  tarjeta('F. NACIMIENTO:', formatearFechaNacimiento(datos.fecha_nacimiento), 18);

  const footerY = height - footerHeight;
  doc.setFillColor(79, 70, 229);
  doc.rect(0, footerY, width, footerHeight, 'F');
  doc.setFillColor(99, 102, 241);
  doc.rect(0, footerY + footerHeight * 0.5, width, footerHeight * 0.5, 'F');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(String(datos.anio || new Date().getFullYear()), width / 2, footerY + 4, { align: 'center' });

  const base = `${datos.apellidos || ''} ${datos.nombres || ''}`.trim().replace(/\s+/g, '_') || 'Personal';
  doc.save(`Fotocheck_${base}.pdf`);
}
