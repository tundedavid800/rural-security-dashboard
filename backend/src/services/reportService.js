const PDFDocument = require('pdfkit');
const logger = require('../utils/logger');

const INCIDENT_LABELS = {
  armed_attack: 'Armed Attack', armed_group_sighting: 'Armed Group Sighting',
  kidnapping: 'Kidnapping', cattle_rustling: 'Cattle Rustling',
  banditry: 'Banditry', suspicious_movement: 'Suspicious Movement',
  ied_found: 'IED Found', ambush: 'Ambush', village_raid: 'Village Raid', other: 'Other',
};

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' });
}

async function generatePDFReport(data, outputStream) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      doc.pipe(outputStream);

      // Header
      doc.rect(0, 0, doc.page.width, 90).fill('#1a1a2e');
      doc.fillColor('white').fontSize(20).font('Helvetica-Bold')
        .text('RURAL COMMUNITY SECURITY INTELLIGENCE DASHBOARD', 50, 25, { align: 'center' });
      doc.fontSize(11).font('Helvetica')
        .text('Security Incident Report — CONFIDENTIAL', 50, 55, { align: 'center' });

      doc.fillColor('#333').moveDown(3);

      // Report metadata
      doc.fontSize(10).font('Helvetica')
        .text(`Report Period: ${formatDate(data.period.from)} to ${formatDate(data.period.to)}`, 50, 110)
        .text(`Coverage Area: ${data.state}`, 50, 125)
        .text(`Generated: ${formatDate(data.generatedAt)} by ${data.generatedBy}`, 50, 140)
        .text('Classification: RESTRICTED — Law Enforcement and Authorized Personnel Only', 50, 155);

      doc.moveTo(50, 175).lineTo(545, 175).strokeColor('#cc0000').lineWidth(2).stroke();

      // Summary statistics
      doc.moveDown(1).fontSize(14).font('Helvetica-Bold').fillColor('#1a1a2e')
        .text('EXECUTIVE SUMMARY', 50, 185);

      const s = data.summary;
      const stats = [
        ['Total Incidents', s.total || 0],
        ['High-Threat Incidents (Level 4–5)', s.high_threat || 0],
        ['Total Casualties Reported', s.total_casualties || 0],
        ['Communities Affected', s.communities_affected || 0],
      ];

      let yPos = 210;
      stats.forEach(([label, value]) => {
        doc.rect(50, yPos, 240, 30).fill('#f8f9fa').stroke('#dee2e6');
        doc.rect(300, yPos, 245, 30).fill('#fff3cd').stroke('#dee2e6');
        doc.fillColor('#333').fontSize(10).font('Helvetica').text(label, 60, yPos + 9);
        doc.fontSize(12).font('Helvetica-Bold').fillColor('#cc0000').text(String(value), 310, yPos + 7);
        yPos += 32;
      });

      // Incident breakdown by type
      doc.moveDown(1).fontSize(14).font('Helvetica-Bold').fillColor('#1a1a2e').text('INCIDENTS BY TYPE', 50, yPos + 20);
      yPos += 45;

      data.byType.forEach((row) => {
        const label = INCIDENT_LABELS[row.incident_type] || row.incident_type;
        const barWidth = Math.min(300, (parseInt(row.count) / parseInt(s.total || 1)) * 300);
        doc.rect(50, yPos, barWidth, 16).fill('#dc3545');
        doc.fillColor('#333').fontSize(9).font('Helvetica').text(`${label}: ${row.count}`, 360, yPos + 2);
        yPos += 22;
        if (yPos > 720) { doc.addPage(); yPos = 50; }
      });

      // Incident table
      if (data.incidents.length > 0) {
        doc.addPage();
        doc.fontSize(14).font('Helvetica-Bold').fillColor('#1a1a2e').text('INCIDENT LOG', 50, 50);

        // Table header
        let y = 75;
        const cols = [50, 130, 240, 330, 410, 480];
        const headers = ['Ref #', 'Community', 'Type', 'Level', 'Date', 'Casualties'];
        doc.rect(50, y, 495, 18).fill('#1a1a2e');
        headers.forEach((h, i) => {
          doc.fillColor('white').fontSize(8).font('Helvetica-Bold').text(h, cols[i] + 3, y + 4);
        });
        y += 20;

        data.incidents.slice(0, 50).forEach((inc, idx) => {
          if (y > 750) { doc.addPage(); y = 50; }
          const bg = idx % 2 === 0 ? '#f8f9fa' : '#ffffff';
          doc.rect(50, y, 495, 16).fill(bg);
          const row = [
            inc.reference_number?.substring(0, 14) || '',
            `${inc.community_name}, ${inc.state}`.substring(0, 20),
            INCIDENT_LABELS[inc.incident_type]?.substring(0, 18) || '',
            String(inc.threat_level),
            formatDate(inc.incident_at),
            String(inc.casualties_reported || 0),
          ];
          row.forEach((cell, i) => {
            doc.fillColor('#333').fontSize(7).font('Helvetica').text(cell, cols[i] + 3, y + 4, { width: 75 });
          });
          y += 17;
        });
      }

      // Footer
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc.fontSize(7).fillColor('#888')
          .text(
            'CONFIDENTIAL — Rural Community Security Intelligence Dashboard | For authorized law enforcement and humanitarian organizations only | NDPR Compliant',
            50, doc.page.height - 30, { align: 'center' }
          );
      }

      doc.end();
      doc.on('end', resolve);
      doc.on('error', reject);
    } catch (err) {
      logger.error('PDF generation error:', err);
      reject(err);
    }
  });
}

module.exports = { generatePDFReport };
