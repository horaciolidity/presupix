import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import type { Budget, Company, Watermark } from '../types';

interface PdfOptions {
  paperSize: 'a4' | 'letter';
  orientation: 'portrait' | 'landscape';
  margin: number;
}

const fmt = (n: number, lang: string) =>
  n.toLocaleString(lang === 'es' ? 'es-AR' : 'en-US', { minimumFractionDigits: 2 });

export const generateBudgetHtml = (
  budget: Budget,
  company: Company,
  watermark: Watermark,
  clientName: string,
  clientCompany: string,
  clientCuit: string,
  clientAddress: string
): string => {
  const primaryColor = company.primaryColor || '#4f46e5';
  const pdfColor = company.pdfColor || '#1e293b';
  const lang = company.language || 'es';

  const dateStr = new Date(budget.date).toLocaleDateString(lang === 'es' ? 'es-AR' : 'en-US');
  const validityDate = new Date(budget.date);
  validityDate.setDate(validityDate.getDate() + budget.validityDays);
  const validityStr = validityDate.toLocaleDateString(lang === 'es' ? 'es-AR' : 'en-US');

  // Build items rows as string concatenation to avoid nested backtick issues
  let itemsRows = '';
  budget.items.forEach((item) => {
    const itemSubtotal = item.quantity * item.unitPrice * (1 - item.discount / 100);
    const discountCell = item.discount > 0 ? (item.discount + '%') : '-';
    const noteRow = item.notes
      ? '<div style="font-size:10px;color:#64748b;margin-top:2px;">' + item.notes + '</div>'
      : '';
    itemsRows +=
      '<tr style="border-bottom:1px solid #e2e8f0;">' +
        '<td style="padding:10px 8px;font-family:monospace;font-size:11px;font-weight:bold;color:#475569;">' + item.code + '</td>' +
        '<td style="padding:10px 8px;text-align:left;font-size:12px;color:#0f172a;"><div><strong>' + item.description + '</strong></div>' + noteRow + '</td>' +
        '<td style="padding:10px 8px;text-align:center;font-size:11px;color:#475569;">' + item.unit + '</td>' +
        '<td style="padding:10px 8px;text-align:right;font-size:12px;font-weight:500;">' + item.quantity + '</td>' +
        '<td style="padding:10px 8px;text-align:right;font-size:12px;font-family:monospace;">' + company.currency + ' ' + fmt(item.unitPrice, lang) + '</td>' +
        '<td style="padding:10px 8px;text-align:right;font-size:12px;font-family:monospace;">' + discountCell + '</td>' +
        '<td style="padding:10px 8px;text-align:right;font-size:12px;font-family:monospace;font-weight:600;color:#0f172a;">' + company.currency + ' ' + fmt(itemSubtotal, lang) + '</td>' +
      '</tr>';
  });

  // Watermark HTML
  let watermarkHtml = '';
  if (watermark.visibility !== 'none' && watermark.visibility !== 'preview') {
    const wmStyle = [
      'position:absolute', 'top:50%', 'left:50%',
      'transform:translate(-50%,-50%) rotate(' + watermark.rotation + 'deg) scale(' + watermark.scale + ')',
      'opacity:' + watermark.opacity,
      'font-size:80px', 'font-weight:900', 'color:#000',
      'letter-spacing:10px', 'pointer-events:none', 'z-index:0',
      'text-transform:uppercase', 'white-space:nowrap'
    ].join(';');
    const wmContent = watermark.image
      ? '<img src="' + watermark.image + '" style="width:300px;height:auto;" />'
      : watermark.text;
    watermarkHtml = '<div style="' + wmStyle + '">' + wmContent + '</div>';
  }

  const qrData = 'Nro: ' + budget.number + ' | Cliente: ' + clientName + ' | Total: ' + company.currency + ' ' + budget.total.toFixed(2);
  const qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=' + encodeURIComponent(qrData);

  const logoHtml = company.logo
    ? '<img src="' + company.logo + '" style="max-height:50px;max-width:180px;object-fit:contain;margin-bottom:8px;" />'
    : '<div style="font-size:20px;font-weight:800;color:' + primaryColor + ';margin-bottom:5px;">' + company.name + '</div>';

  const clientCompanyRow = clientCompany
    ? '<div style="font-size:11px;color:#475569;font-weight:500;margin-top:2px;">Empresa: ' + clientCompany + '</div>'
    : '';
  const clientCuitRow = clientCuit
    ? '<div style="font-size:11px;color:#475569;margin-top:2px;">CUIT / DNI: ' + clientCuit + '</div>'
    : '';
  const clientAddressRow = clientAddress
    ? '<div style="font-size:11px;color:#475569;margin-top:2px;">Dirección: ' + clientAddress + '</div>'
    : '';

  const discountRow = budget.discountGlobal > 0
    ? '<div style="display:flex;justify-content:space-between;padding:4px 0;color:#10b981;"><span>Descuento Global (' + budget.discountGlobal + '%):</span><span style="font-family:monospace;">-' + company.currency + ' ' + fmt(budget.subtotal * budget.discountGlobal / 100, lang) + '</span></div>'
    : '';
  const recargoRow = budget.recargoGlobal > 0
    ? '<div style="display:flex;justify-content:space-between;padding:4px 0;color:#f59e0b;"><span>Recargo Global (' + budget.recargoGlobal + '%):</span><span style="font-family:monospace;">+' + company.currency + ' ' + fmt(budget.subtotal * budget.recargoGlobal / 100, lang) + '</span></div>'
    : '';
  const percepcionesRow = budget.percepciones > 0
    ? '<div style="display:flex;justify-content:space-between;padding:4px 0;"><span style="color:#64748b;">Percepciones (' + budget.percepciones + '%):</span><span style="font-family:monospace;">' + company.currency + ' ' + fmt(budget.total * budget.percepciones / 100, lang) + '</span></div>'
    : '';
  const retencionesRow = budget.retenciones > 0
    ? '<div style="display:flex;justify-content:space-between;padding:4px 0;color:#ef4444;"><span>Retenciones (' + budget.retenciones + '%):</span><span style="font-family:monospace;">-' + company.currency + ' ' + fmt(budget.total * budget.retenciones / 100, lang) + '</span></div>'
    : '';

  const signatureHtml = company.signature
    ? '<div><img src="' + company.signature + '" style="height:55px;max-width:130px;object-fit:contain;" /><div style="border-top:1px solid #94a3b8;width:120px;margin-top:4px;padding-top:3px;color:#475569;">Firma Autorizada</div></div>'
    : '';
  const stampHtml = company.stamp
    ? '<div><img src="' + company.stamp + '" style="height:55px;max-width:90px;object-fit:contain;" /><div style="border-top:1px solid #94a3b8;width:80px;margin-top:4px;padding-top:3px;color:#475569;">Sello Comercial</div></div>'
    : '';

  const budgetDescRow = budget.description
    ? '<div style="margin-top:4px;color:#475569;font-style:italic;">"' + budget.description + '"</div>'
    : '';

  return (
    '<div id="pdf-rendering-target" style="width:794px;min-height:1120px;background:white;padding:40px;box-sizing:border-box;position:relative;font-family:Helvetica,Arial,sans-serif;color:#1e293b;line-height:1.5;border:1px solid #e2e8f0;border-radius:8px;">' +

      watermarkHtml +

      // Header
      '<div style="display:flex;justify-content:space-between;border-bottom:2px solid ' + primaryColor + ';padding-bottom:20px;margin-bottom:25px;position:relative;z-index:1;">' +
        '<div>' +
          logoHtml +
          '<div style="font-size:11px;color:#475569;">' +
            '<div>Razón Social: <strong>' + company.razonSocial + '</strong></div>' +
            '<div>CUIT: <strong>' + company.cuit + '</strong> | IIBB: <strong>' + company.ingresosBrutos + '</strong></div>' +
            '<div>IVA: ' + company.ivaCondition + '</div>' +
            '<div>Dir: ' + company.address + ', ' + company.city + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="text-align:right;">' +
          '<div style="font-size:24px;font-weight:800;color:' + pdfColor + ';letter-spacing:-0.5px;">PRESUPUESTO</div>' +
          '<div style="font-family:monospace;font-size:14px;font-weight:bold;color:' + primaryColor + ';margin:2px 0 6px;">' + budget.number + '</div>' +
          '<div style="font-size:11px;color:#475569;">' +
            '<div>Fecha Emisión: <strong>' + dateStr + '</strong></div>' +
            '<div>Validez: <strong>' + budget.validityDays + ' días</strong> (Vence: ' + validityStr + ')</div>' +
            '<div>Responsable: <strong>' + (budget.responsible || 'Ventas') + '</strong></div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // Parties
      '<div style="display:flex;gap:30px;margin-bottom:25px;position:relative;z-index:1;">' +
        '<div style="flex:1;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:15px;">' +
          '<div style="font-size:10px;font-weight:bold;color:' + primaryColor + ';margin-bottom:8px;">DESTINATARIO / CLIENTE</div>' +
          '<div style="font-size:13px;font-weight:bold;color:#0f172a;">' + clientName + '</div>' +
          clientCompanyRow + clientCuitRow + clientAddressRow +
        '</div>' +
        '<div style="width:250px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:15px;font-size:11px;">' +
          '<div style="font-size:10px;font-weight:bold;color:' + primaryColor + ';margin-bottom:8px;">PROYECTO / REFERENCIA</div>' +
          '<div>Proyecto: <strong>' + (budget.project || 'General') + '</strong></div>' +
          budgetDescRow +
        '</div>' +
      '</div>' +

      // Items table
      '<table style="width:100%;border-collapse:collapse;margin-bottom:25px;position:relative;z-index:1;text-align:left;">' +
        '<thead>' +
          '<tr style="background:' + pdfColor + ';color:white;font-size:11px;font-weight:600;">' +
            '<th style="padding:10px 8px;width:80px;border-top-left-radius:6px;border-bottom-left-radius:6px;">Código</th>' +
            '<th style="padding:10px 8px;text-align:left;">Descripción</th>' +
            '<th style="padding:10px 8px;text-align:center;width:60px;">Unidad</th>' +
            '<th style="padding:10px 8px;text-align:right;width:60px;">Cant.</th>' +
            '<th style="padding:10px 8px;text-align:right;width:100px;">P. Unit</th>' +
            '<th style="padding:10px 8px;text-align:right;width:70px;">Desc.</th>' +
            '<th style="padding:10px 8px;text-align:right;width:110px;border-top-right-radius:6px;border-bottom-right-radius:6px;">Subtotal</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody>' + itemsRows + '</tbody>' +
      '</table>' +

      // Totals + conditions
      '<div style="display:flex;gap:40px;margin-top:20px;position:relative;z-index:1;">' +
        '<div style="flex:1;font-size:11px;">' +
          '<div style="font-weight:bold;color:' + primaryColor + ';margin-bottom:4px;">CONDICIONES COMERCIALES:</div>' +
          '<div style="color:#475569;">' + (budget.conditions || company.commercialConditions) + '</div>' +
          '<div style="margin-top:10px;">' +
            '<div style="font-weight:bold;color:' + primaryColor + ';margin-bottom:4px;">OBSERVACIONES / PLAZOS:</div>' +
            '<div style="color:#475569;">' + (budget.observations || company.defaultObservations) + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="width:280px;flex-shrink:0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:15px;font-size:12px;font-weight:500;">' +
          '<div style="display:flex;justify-content:space-between;padding:4px 0;"><span style="color:#64748b;">Subtotal:</span><span style="font-family:monospace;">' + company.currency + ' ' + fmt(budget.subtotal, lang) + '</span></div>' +
          discountRow +
          recargoRow +
          '<div style="display:flex;justify-content:space-between;padding:4px 0;"><span style="color:#64748b;">IVA (' + company.defaultTaxPercent + '%):</span><span style="font-family:monospace;">' + company.currency + ' ' + fmt(budget.totalIva, lang) + '</span></div>' +
          percepcionesRow +
          retencionesRow +
          '<div style="display:flex;justify-content:space-between;padding:8px 0 4px;border-top:1px solid #cbd5e1;font-size:15px;font-weight:800;color:#0f172a;">' +
            '<span>TOTAL:</span>' +
            '<span style="font-family:monospace;color:' + primaryColor + ';">' + company.currency + ' ' + fmt(budget.total, lang) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // Footer: QR + legal + signatures
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px;border-top:1px solid #e2e8f0;padding-top:20px;position:relative;z-index:1;">' +
        '<div style="display:flex;align-items:center;gap:15px;">' +
          '<img src="' + qrUrl + '" style="height:75px;width:75px;border:1px solid #e2e8f0;border-radius:6px;padding:2px;" />' +
          '<div style="max-width:320px;font-size:9px;color:#64748b;line-height:1.3;"><strong>Documento Legal:</strong> ' + company.legalText + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:30px;text-align:center;font-size:10px;font-weight:bold;">' +
          signatureHtml +
          stampHtml +
        '</div>' +
      '</div>' +

      // Footer text
      '<div style="text-align:center;font-size:9px;color:#94a3b8;margin-top:40px;border-top:1px dashed #e2e8f0;padding-top:10px;position:relative;z-index:1;">' +
        company.footerText +
      '</div>' +
    '</div>'
  );
};

export const exportBudgetToPdf = async (
  budget: Budget,
  company: Company,
  watermark: Watermark,
  clientName: string,
  clientCompany: string,
  clientCuit: string,
  clientAddress: string,
  options: PdfOptions = { paperSize: 'a4', orientation: 'portrait', margin: 10 }
): Promise<void> => {
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '-9999px';
  container.style.width = '900px';
  container.innerHTML = generateBudgetHtml(budget, company, watermark, clientName, clientCompany, clientCuit, clientAddress);
  document.body.appendChild(container);

  const targetEl = container.querySelector('#pdf-rendering-target') as HTMLElement;
  if (!targetEl) {
    document.body.removeChild(container);
    throw new Error('Element rendering failed');
  }

  try {
    const canvas = await html2canvas(targetEl, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff'
    });

    const imgData = canvas.toDataURL('image/jpeg', 1.0);
    const pdf = new jsPDF({
      orientation: options.orientation,
      unit: 'mm',
      format: options.paperSize
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const margin = options.margin;
    const printableWidth = pdfWidth - 2 * margin;
    const printableHeight = pdfHeight - 2 * margin;
    const imgRatio = canvas.width / canvas.height;
    let finalW = printableWidth;
    let finalH = printableWidth / imgRatio;
    if (finalH > printableHeight) {
      finalH = printableHeight;
      finalW = printableHeight * imgRatio;
    }

    pdf.addImage(
      imgData,
      'JPEG',
      margin + (printableWidth - finalW) / 2,
      margin,
      finalW,
      finalH
    );

    pdf.save('presupuesto_' + budget.number + '.pdf');
  } finally {
    document.body.removeChild(container);
  }
};
