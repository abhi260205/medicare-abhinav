/**
 * Generates time slots for a doctor based on their timings JSON.
 * Expected timings format:
 * { "start": "09:00", "end": "17:00", "slot_minutes": 30, "off_days": [0] }
 * where off_days uses JS Date.getDay() (0 = Sunday, 6 = Saturday).
 */
function parseTimings(timingsRaw) {
  let timings = timingsRaw;
  if (typeof timingsRaw === 'string') {
    try {
      timings = JSON.parse(timingsRaw);
    } catch {
      timings = {};
    }
  }
  return {
    start: timings?.start || '09:00',
    end: timings?.end || '17:00',
    slot_minutes: Number(timings?.slot_minutes) || 30,
    off_days: Array.isArray(timings?.off_days) ? timings.off_days : [0]
  };
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function formatTime24(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}:00`;
}

function formatTime12(minutes) {
  const h24 = Math.floor(minutes / 60);
  const m = String(minutes % 60).padStart(2, '0');
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${m} ${ampm}`;
}

function generateDaySlots(timingsRaw) {
  const t = parseTimings(timingsRaw);
  const startMin = toMinutes(t.start);
  const endMin = toMinutes(t.end);
  const slots = [];

  for (let m = startMin; m + t.slot_minutes <= endMin; m += t.slot_minutes) {
    slots.push({
      time: formatTime24(m),
      label: formatTime12(m)
    });
  }
  return { timings: t, slots };
}

function isPastDate(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  return target < today;
}

function isToday(dateStr) {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return dateStr === `${yyyy}-${mm}-${dd}`;
}

function isPastSlotToday(dateStr, slotTimeStr) {
  if (!isToday(dateStr)) return false;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const [h, m] = slotTimeStr.split(':').map(Number);
  return h * 60 + m <= nowMin;
}

function getDayOfWeek(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

module.exports = {
  parseTimings,
  generateDaySlots,
  isPastDate,
  isPastSlotToday,
  getDayOfWeek
};
