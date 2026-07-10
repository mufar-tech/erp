const PDFDocument = require('pdfkit');
const cloudinary = require('cloudinary').v2;
const stream = require('stream');

const generateInvoicePDF = (invoice, company) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];

      doc.on('data', buffer => buffers.push(buffer));
      doc.on('end', async () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });
      doc.on('error', reject);

      const pageWidth = doc.page.width - 80;
      let y = 40;

      const drawLine = (yPos) => {
        doc.moveTo(40, yPos).lineTo(pageWidth + 40, yPos).strokeColor('#e5e7eb').stroke();
      };

      doc.fontSize(24).font('Helvetica-Bold').fillColor('#1f2937').text(company.name || 'MuFar Business', 40, y, { width: pageWidth });
      y += 30;

      if (company.address) {
        doc.fontSize(9).font('Helvetica').fillColor('#6b7280');
        const addr = [company.address.street, company.address.city, company.address.state, company.address.pincode].filter(Boolean).join(', ');
        doc.text(addr, 40, y, { width: pageWidth * 0.5 });
      }
      y += 20;
      if (company.gstin) {
        doc.fontSize(9).text(`GSTIN: ${company.gstin}`, 40, y);
        y += 12;
      }
      if (company.email) {
        doc.fontSize(9).text(`Email: ${company.email}`, 40, y);
        y += 12;
      }
      if (company.phone) {
        doc.fontSize(9).text(`Phone: ${company.phone}`, 40, y);
        y += 20;
      }

      doc.fontSize(20).font('Helvetica-Bold').fillColor('#1f2937').text('TAX INVOICE', 40, y, { width: pageWidth, align: 'right' });
      y += 35;

      doc.fontSize(10).font('Helvetica-Bold').fillColor('#374151');
      doc.text(`Invoice #: `, 40, y, { continued: true });
      doc.font('Helvetica').fillColor('#6b7280').text(invoice.invoiceNumber);
      y += 16;
      doc.font('Helvetica-Bold').fillColor('#374151').text(`Date: `, 40, y, { continued: true });
      doc.font('Helvetica').fillColor('#6b7280').text(new Date(invoice.invoiceDate).toLocaleDateString('en-IN'));
      y += 16;
      doc.font('Helvetica-Bold').fillColor('#374151').text(`Due Date: `, 40, y, { continued: true });
      doc.font('Helvetica').fillColor('#6b7280').text(invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-IN') : 'N/A');
      y += 25;

      drawLine(y);

      const billToY = y + 15;
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#1f2937').text('Bill To:', 40, billToY);
      doc.fontSize(10).font('Helvetica').fillColor('#374151').text(invoice.customerName, 40, billToY + 16);
      if (invoice.customerGstin) doc.fontSize(9).fillColor('#6b7280').text(`GSTIN: ${invoice.customerGstin}`, 40, billToY + 32);
      if (invoice.customerAddress) doc.fontSize(9).fillColor('#6b7280').text(invoice.customerAddress, 40, billToY + 46, { width: pageWidth * 0.5 });

      y = Math.max(billToY + 80, y + 100);
      drawLine(y);
      y += 10;

      const tableTop = y;
      const colWidths = [30, 200, 50, 60, 60, 60, 80];
      const colX = [40];
      for (let i = 1; i < colWidths.length; i++) {
        colX.push(colX[i - 1] + colWidths[i - 1]);
      }

      doc.fontSize(8).font('Helvetica-Bold').fillColor('#374151').text('#', colX[0], tableTop, { width: colWidths[0] });
      doc.text('Product', colX[1], tableTop, { width: colWidths[1] });
      doc.text('Qty', colX[2], tableTop, { width: colWidths[2], align: 'center' });
      doc.text('Rate', colX[3], tableTop, { width: colWidths[3], align: 'right' });
      doc.text('Disc', colX[4], tableTop, { width: colWidths[4], align: 'right' });
      doc.text('Tax', colX[5], tableTop, { width: colWidths[5], align: 'right' });
      doc.text('Amount', colX[6], tableTop, { width: colWidths[6], align: 'right' });

      drawLine(tableTop + 16);
      y = tableTop + 24;

      invoice.items.forEach((item, i) => {
        if (y > doc.page.height - 60) {
          doc.addPage();
          y = 40;
        }
        doc.fontSize(8).font('Helvetica').fillColor('#374151');
        doc.text(String(i + 1), colX[0], y, { width: colWidths[0] });
        doc.text(item.productName, colX[1], y, { width: colWidths[1] });
        doc.text(String(item.quantity), colX[2], y, { width: colWidths[2], align: 'center' });
        doc.text(`₹${item.price.toFixed(2)}`, colX[3], y, { width: colWidths[3], align: 'right' });
        doc.text(item.discountAmount ? `₹${item.discountAmount.toFixed(2)}` : '-', colX[4], y, { width: colWidths[4], align: 'right' });
        doc.text(`₹${item.taxAmount.toFixed(2)}`, colX[5], y, { width: colWidths[5], align: 'right' });
        doc.text(`₹${item.total.toFixed(2)}`, colX[6], y, { width: colWidths[6], align: 'right' });
        y += 18;
      });

      drawLine(y + 4);
      y += 14;

      const totalsX = pageWidth + 40 - 200;
      const totals = [
        { label: 'Subtotal', value: invoice.subtotal },
        { label: 'Discount', value: -invoice.discountTotal },
        { label: 'Tax', value: invoice.taxTotal },
      ];
      if (invoice.cgstTotal) totals.push({ label: 'CGST', value: invoice.cgstTotal });
      if (invoice.sgstTotal) totals.push({ label: 'SGST', value: invoice.sgstTotal });
      if (invoice.igstTotal) totals.push({ label: 'IGST', value: invoice.igstTotal });

      let tempY = y;
      totals.forEach(t => {
        doc.fontSize(9).font('Helvetica').fillColor('#374151').text(t.label, totalsX, tempY, { width: 120 });
        doc.text(`₹${t.value.toFixed(2)}`, totalsX + 120, tempY, { width: 80, align: 'right' });
        tempY += 16;
      });

      doc.fontSize(12).font('Helvetica-Bold').fillColor('#1f2937');
      doc.text('Grand Total:', totalsX, tempY + 8, { width: 120 });
      doc.text(`₹${invoice.grandTotal.toFixed(2)}`, totalsX + 120, tempY + 8, { width: 80, align: 'right' });

      const amountInWords = 'Rupees ' + numberToWords(invoice.grandTotal) + ' Only';
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#374151');
      doc.text(`Amount in Words: ${amountInWords}`, 40, tempY + 40, { width: pageWidth * 0.6 });
      tempY += 60;

      doc.fontSize(9).font('Helvetica').fillColor('#6b7280');
      doc.text(`Payment Status: ${invoice.paymentStatus.toUpperCase()}`, 40, tempY, { width: 200 });
      doc.text(`Amount Paid: ₹${(invoice.amountPaid || 0).toFixed(2)}`, 40, tempY + 14, { width: 200 });
      doc.text(`Balance Due: ₹${(invoice.balanceDue || invoice.grandTotal).toFixed(2)}`, 40, tempY + 28, { width: 200 });

      doc.fontSize(8).font('Helvetica').fillColor('#9ca3af').text('This is a computer-generated invoice.', 40, doc.page.height - 40, { align: 'center', width: pageWidth });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

const numberToWords = (num) => {
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  if ((num = num.toString()).length > 9) return 'Overflow';
  const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return '';
  let str = '';
  str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
  str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
  str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
  str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
  str += (n[5] != 0) ? ((str !== '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) + 'Paise ' : '';
  return str || 'Zero';
};

const uploadPDFToCloudinary = async (pdfBuffer, publicId) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.v2.uploader.upload_stream(
      {
        resource_type: 'raw',
        folder: 'mufar-erp/invoices',
        public_id: publicId,
        format: 'pdf',
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    );
    const bufferStream = new stream.PassThrough();
    bufferStream.end(pdfBuffer);
    bufferStream.pipe(uploadStream);
  });
};

module.exports = { generateInvoicePDF, uploadPDFToCloudinary };
