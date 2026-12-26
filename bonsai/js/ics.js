// Reminders as a calendar file: the iPhone's own Calendar does the alerting.
const p = (n) => String(n).padStart(2, '0');
const stamp = (t) => { const d = new Date(t); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`; };
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const fold = (l) => { // 75 octets a line, never splitting a character
  const e = new TextEncoder(); let out = '', n = 0;
  for (const ch of l) { const b = e.encode(ch).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += ch; n += b; }
  return out;
};
export function calendar(events, now = Date.now()) {
  const utc = new Date(now).toISOString().replace(/[-:]|\.\d+/g, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bonsai almanac//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Bonsai'];
  for (const e of events) {
    L.push('BEGIN:VEVENT', `UID:${e.id}@bonsai-almanac`, `DTSTAMP:${utc}`, `DTSTART:${stamp(e.t)}`, `DTEND:${stamp(e.t + 10 * 60e3)}`, `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.text || '')}`);
    if (e.rule) L.push(`RRULE:${e.rule}`);
    L.push('TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}
