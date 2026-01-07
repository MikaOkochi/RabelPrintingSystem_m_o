import React from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export function PdfExportButton() {
  const handleDownloadPdf = async () => {
    const element = document.getElementById('print-area');
    if (!element) return;

    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');

    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgWidth = 210; // A4 width
    const pageHeight = 297;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    pdf.save('labels.pdf');
  };

  return (
    <button
      onClick={handleDownloadPdf}
      style={{ padding: '8px 16px', backgroundColor: '#1976d2', color: 'white', borderRadius: 4 }}
    >
      PDF出力
    </button>
  );
}
