import { jsPDF } from 'jspdf';
import { clientName, dayKey, fmtLongDate, holdsTime, localKey, sortByAppointment } from './bookingHelpers';

// The PDF's built-in font only has Western European letters: drop accents it lacks, then anything else.
const printable = (value) => String(value || '')
  .replace(/[^\x20-\xff]/g, (ch) => ch.normalize('NFD').replace(/[^\x20-\xff]/g, ''))
  .replace(/\s+/g, ' ')
  .trim();

const COLUMNS = [
  { title: 'Time', x: 14, width: 16 },
  { title: 'Client', x: 32, width: 50 },
  { title: 'Phone', x: 84, width: 34 },
  { title: 'Service', x: 120, width: 54 },
  { title: 'Booked', x: 176, width: 20 },
];
const ROW = 7;
const BOTTOM = 280;

export const buildBookedList = (bookings, now = new Date()) => {
  const today = localKey(0);
  const list = bookings.filter((b) => holdsTime(b) && dayKey(b.date) >= today).sort(sortByAppointment);

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 18;

  const fit = (text, width) => {
    let s = printable(text);
    if (doc.getTextWidth(s) <= width) return s;
    while (s && doc.getTextWidth(`${s}...`) > width) s = s.slice(0, -1);
    return `${s}...`;
  };

  doc.setFont('helvetica', 'bold').setFontSize(16).setTextColor(17, 17, 17);
  doc.text('Booked dates and times', 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(90, 90, 90);
  doc.text('Extreme Beauty Lashes & Brows', 14, y);
  y += 7;
  const made = now.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(122, 93, 59);
  doc.text(`List made on ${printable(made)}`, 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(90, 90, 90);
  doc.text('A date or time that is not on this list was free at that moment. Bookings made later are not shown here.', 14, y);
  y += 8;

  const dayHeader = (booking, continued) => {
    doc.setFillColor(246, 241, 234).rect(12, y - 5, 186, 7.5, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(10.5).setTextColor(122, 93, 59);
    doc.text(`${dayKey(booking.date) === today ? 'Today, ' : ''}${fmtLongDate(booking.date)}${continued ? ' (continued)' : ''}`, 14, y);
    y += 7;
    doc.setFontSize(8).setTextColor(140, 140, 140);
    COLUMNS.forEach((c) => doc.text(c.title, c.x, y));
    y += 5.5;
  };

  let lastDay = null;
  list.forEach((b) => {
    const key = dayKey(b.date);
    const newDay = key !== lastDay;
    if (newDay && lastDay) y += 4;
    const pageFull = y + (newDay ? 12.5 : 0) > BOTTOM;
    if (pageFull) { doc.addPage(); y = 18; }
    if (newDay || pageFull) dayHeader(b, !newDay);
    lastDay = key;

    const cells = [b.time, clientName(b), b.phone, b.service, b.source === 'phone' ? 'By phone' : 'Online'];
    cells.forEach((text, i) => {
      doc.setFont('helvetica', i === 0 ? 'bold' : 'normal').setFontSize(i === 0 ? 11 : 9).setTextColor(17, 17, 17);
      doc.text(fit(text, COLUMNS[i].width), COLUMNS[i].x, y);
    });
    doc.setDrawColor(230, 230, 230).line(12, y + 2.2, 198, y + 2.2);
    y += ROW;
  });

  if (!list.length) {
    doc.setFontSize(11).setTextColor(17, 17, 17);
    doc.text('Nothing is booked from today on. Every time is free.', 14, y + 2);
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(140, 140, 140);
    doc.text(`Page ${p} of ${pages}`, 198, 290, { align: 'right' });
  }
  return { doc, count: list.length };
};

// Every booked time from today on. Returns how many there are.
export const downloadBookedList = (bookings) => {
  const now = new Date();
  const { doc, count } = buildBookedList(bookings, now);
  const clock = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  doc.save(`booked-list-${localKey(0)}-${clock}.pdf`);
  return count;
};
