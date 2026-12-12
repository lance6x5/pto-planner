// Itinerary helpers: departure-board rows, "Book all recommended", and the plain-text itinerary.
import { acceptSuggestion, remainingBalance } from './planner.js';
import { MONTH_NAMES, WEEKDAY_SHORT, diffDays, formatRange, fromISO } from './dates.js';

const pad = (n) => String(n).padStart(2, '0');

/** Today's date in the user's own time zone, as an ISO day string. */
export function todayISO(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Board-style date, e.g. "FRI 01 JAN". */
export function boardDate(iso) {
  const d = fromISO(iso);
  return `${WEEKDAY_SHORT[d.getUTCDay()]} ${pad(d.getUTCDate())} ${MONTH_NAMES[d.getUTCMonth()].slice(0, 3)}`.toUpperCase();
}

/** Short pass-style date code, e.g. "JAN 01". */
export function dateCode(iso) {
  const d = fromISO(iso);
  return `${MONTH_NAMES[d.getUTCMonth()].slice(0, 3)} ${pad(d.getUTCDate())}`.toUpperCase();
}

/** A stable flight number for a break, from its first day: Jan 1 → "BW0101". */
export function flightCode(start) {
  return `BW${start.slice(5, 7)}${start.slice(8, 10)}`;
}

/** PTO amount for display: 1, 2.5. */
export const formatPto = (n) => String(Math.round(Number(n) * 10) / 10);

/** Free days a break gives on top of the PTO spent on it. */
export const freeDays = (b) => Math.max(0, Math.round((b.daysOff - b.ptoUsed) * 10) / 10);

/** First holiday name inside [start, end], from the planner's day list. */
export function viaHoliday(days, start, end) {
  for (const d of days) {
    if (d.iso > end) break;
    if (d.iso >= start && d.holiday) return d.holiday;
  }
  return null;
}

/**
 * Rows for the departure board: booked breaks plus recommended suggestions not yet booked,
 * in date order. Status is "booked", "departed" (booked and already over) or "suggested".
 */
export function boardRows(profile, suggestions, today = todayISO()) {
  const booked = (profile.accepted || []).map((a) => ({
    id: a.id,
    start: a.start,
    end: a.end,
    daysOff: a.daysOff,
    ptoUsed: a.ptoUsed,
    half: (a.halfDates || []).length > 0,
    status: a.end < today ? 'departed' : 'booked'
  }));
  const planned = suggestions
    .filter((s) => s.recommended)
    .map((s) => ({ id: s.id, start: s.start, end: s.end, daysOff: s.daysOff, ptoUsed: s.ptoUsed, half: false, status: 'suggested' }));
  return [...booked, ...planned]
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end))
    .map((r, i, all) => {
      // Two breaks can leave on the same day (a booked one and a longer suggestion); letter the repeats.
      const repeat = all.slice(0, i).filter((x) => x.start === r.start).length;
      return { ...r, flight: flightCode(r.start) + (repeat ? String.fromCharCode(65 + repeat) : '') };
    });
}

/** The next break that hasn't started yet (booked first, then suggested), with days until it. */
export function nextDeparture(rows, today = todayISO()) {
  const upcoming = rows.filter((r) => r.start >= today && r.status !== 'departed');
  const pick = upcoming.find((r) => r.status === 'booked') || upcoming[0] || null;
  return pick ? { ...pick, inDays: diffDays(today, pick.start) } : null;
}

/** Book every recommended suggestion that still fits the balance. Returns { profile, booked }. */
export function bookAll(profile, suggestions) {
  let next = profile;
  const booked = [];
  for (const s of suggestions.filter((x) => x.recommended)) {
    if (s.ptoUsed > remainingBalance(next) + 1e-9) continue;
    next = acceptSuggestion(next, s);
    booked.push(s);
  }
  return { profile: next, booked };
}

/** Plain-text itinerary of booked breaks, for pasting into a message or a leave request. */
export function itineraryText(profile) {
  const rows = [...(profile.accepted || [])].sort((a, b) => a.start.localeCompare(b.start));
  const lines = [`${profile.name} (${profile.year})`];
  if (!rows.length) lines.push('No breaks booked yet.');
  for (const a of rows) {
    const off = (a.halfDates || []).length ? 'half day' : `${a.daysOff} ${a.daysOff === 1 ? 'day' : 'days'} off`;
    lines.push(`${flightCode(a.start)}  ${formatRange(a.start, a.end)}  ·  ${off}  ·  ${formatPto(a.ptoUsed)} PTO`);
  }
  lines.push(`PTO left: ${formatPto(remainingBalance(profile))} of ${formatPto(profile.balance)}`);
  return lines.join('\n');
}
