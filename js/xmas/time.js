// Christmas dates and the countdown. Everything here is a pure function of a Date, so a test can try any day of the year.
// The festive look is on from Nov 27 (the day after Thanksgiving) through Jan 5 (the 12th day of Christmas), unless a grown-up chose On or Off.
const DAY = 86400000;

/** Is the Christmas look showing? mode is the Grown-up setting: 'auto' (default), 'on' or 'off'. */
export function xmasOn(mode = 'auto', now = new Date()) {
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  const m = now.getMonth(), d = now.getDate();
  return (m === 10 && d >= 27) || m === 11 || (m === 0 && d <= 5);
}

/** The Christmas this season is counting towards or celebrating (Jan 1-5 still belongs to the Christmas that just happened). */
function seasonYear(now) { return now.getMonth() === 0 && now.getDate() <= 5 ? now.getFullYear() - 1 : now.getFullYear(); }

/**
 * Where we are on the way to Christmas.
 *   phase 'before'  : { days, hours, mins, secs } left until Dec 25 at midnight, on this device's clock
 *   phase 'day'     : it is Christmas Day
 *   phase 'twelve'  : Dec 26 - Jan 5, the rest of the 12 Days of Christmas; n = which day (2..12)
 */
export function until(now = new Date()) {
  const y = seasonYear(now);
  const xmas = new Date(y, 11, 25, 0, 0, 0, 0);
  const ms = xmas - now;
  if (ms > 0) {
    const s = Math.floor(ms / 1000);
    return { phase: 'before', days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), mins: Math.floor((s % 3600) / 60), secs: s % 60 };
  }
  // whole calendar days since Dec 25 (UTC arithmetic on the calendar date, so a clock change never moves it)
  const n = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, 11, 25)) / DAY) + 1;
  return n <= 1 ? { phase: 'day', n: 1 } : { phase: 'twelve', n: Math.min(n, 12) };
}

/** A short key that changes exactly when the countdown text changes (once a minute, once a second on the last day), so the screen only redraws when it must. */
export function stamp(u) {
  return u.phase === 'before' ? (u.days > 0 ? `${u.days}.${u.hours}.${u.mins}` : `${u.hours}.${u.mins}.${u.secs}`) : u.phase + (u.n || '');
}

/**
 * Which door of the Christmas Fact Calendar is "today's door" (1-24, the position in SCHEDULE in data/xmas.js).
 * Dec 1-24 = that day's door (before that: door 1). Christmas Day shows door 20 (Why December 25?), Dec 26 shows door 21 (Kwanzaa) and Jan 6 shows door 23 (Three Kings Day).
 * The days in between go around the calendar again; any other time of year it goes around by day of the year.
 */
export function doorDay(now = new Date()) {
  const m = now.getMonth(), d = now.getDate();
  if (m === 11) return d <= 24 ? d : d === 25 ? 20 : d === 26 ? 21 : ((d - 27) % 24) + 1;
  if (m === 0) return d === 6 ? 23 : ((d + 4) % 24) + 1;
  if (m === 10) return 1;
  const doy = Math.floor((Date.UTC(now.getFullYear(), m, d) - Date.UTC(now.getFullYear(), 0, 0)) / DAY);
  return (doy % 24) + 1;
}
