import { describe, it, expect } from 'vitest';
import { acceptSuggestion, remainingBalance, suggest } from '../src/lib/planner.js';
import { createProfile } from '../src/lib/profile.js';
import { usFederalHolidays } from '../src/lib/holidays.js';
import {
  boardDate,
  boardRows,
  bookAll,
  dateCode,
  flightCode,
  freeDays,
  itineraryText,
  nextDeparture,
  todayISO,
  viaHoliday
} from '../src/lib/itinerary.js';

const base = (overrides = {}) =>
  createProfile({ id: 'test', name: 'Test plan', year: 2027, balance: 10, holidays: usFederalHolidays(2027), ...overrides });

describe('labels', () => {
  it('formats board dates, pass codes and flight numbers', () => {
    expect(boardDate('2027-01-01')).toBe('FRI 01 JAN');
    expect(dateCode('2027-12-24')).toBe('DEC 24');
    expect(flightCode('2027-07-02')).toBe('BW0702');
    expect(freeDays({ daysOff: 4, ptoUsed: 1 })).toBe(3);
  });

  it('uses the local calendar day for today', () => {
    expect(todayISO(new Date(2027, 0, 5, 23, 30))).toBe('2027-01-05');
  });

  it('names the holiday a break bridges', () => {
    const { suggestions, days } = suggest(base());
    const newYear = suggestions.find((s) => s.start === '2027-01-01');
    expect(viaHoliday(days, newYear.start, newYear.end)).toBe("New Year's Day");
  });
});

describe('boardRows', () => {
  it('lists booked and recommended breaks in date order with a status', () => {
    let p = base();
    const first = suggest(p).suggestions.find((s) => s.recommended);
    p = acceptSuggestion(p, first);
    const rows = boardRows(p, suggest(p).suggestions, '2026-12-11');
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.map((r) => r.start)).toEqual([...rows.map((r) => r.start)].sort());
    expect(rows.find((r) => r.id === first.id).status).toBe('booked');
    expect(rows.some((r) => r.status === 'suggested')).toBe(true);
  });

  it('marks booked breaks that are over as departed and letters repeated flight numbers', () => {
    const p = base({
      accepted: [{ id: 'a', start: '2027-01-01', end: '2027-01-04', ptoDates: ['2027-01-04'], halfDates: [], ptoUsed: 1, daysOff: 4 }]
    });
    const extra = { id: 'b', start: '2027-01-01', end: '2027-01-05', daysOff: 5, ptoUsed: 1, recommended: true, ptoDates: ['2027-01-05'] };
    const rows = boardRows(p, [extra], '2027-03-01');
    expect(rows[0].status).toBe('departed');
    expect(rows.map((r) => r.flight)).toEqual(['BW0101', 'BW0101B']);
  });
});

describe('nextDeparture', () => {
  it('prefers the next booked break and counts the days to it', () => {
    const rows = [
      { start: '2027-01-08', status: 'suggested' },
      { start: '2027-02-12', status: 'booked' }
    ];
    expect(nextDeparture(rows, '2027-01-01').start).toBe('2027-02-12');
    expect(nextDeparture(rows, '2027-01-01').inDays).toBe(42);
    expect(nextDeparture([], '2027-01-01')).toBe(null);
  });
});

describe('bookAll', () => {
  it('books every recommended break within the balance', () => {
    const p = base({ balance: 6 });
    const { suggestions } = suggest(p);
    const { profile, booked } = bookAll(p, suggestions);
    expect(booked.length).toBe(suggestions.filter((s) => s.recommended).length);
    expect(remainingBalance(profile)).toBeGreaterThanOrEqual(0);
    expect(profile.accepted.every((a) => Array.isArray(a.halfDates))).toBe(true);
  });

  it('skips passes that no longer fit', () => {
    const p = base({ balance: 1 });
    const s = [
      { id: 'x', start: '2027-01-01', end: '2027-01-04', ptoDates: ['2027-01-04'], ptoUsed: 1, daysOff: 4, recommended: true },
      { id: 'y', start: '2027-05-28', end: '2027-05-31', ptoDates: ['2027-05-28'], ptoUsed: 1, daysOff: 4, recommended: true }
    ];
    expect(bookAll(p, s).booked.map((b) => b.id)).toEqual(['x']);
  });
});

describe('acceptSuggestion merging', () => {
  it('merges a pass that extends a booked break into one ticket', () => {
    let p = base();
    p = acceptSuggestion(p, { id: 'a', start: '2027-01-01', end: '2027-01-04', ptoDates: ['2027-01-04'], ptoUsed: 1, daysOff: 4 });
    p = acceptSuggestion(p, { id: 'b', start: '2027-01-01', end: '2027-01-05', ptoDates: ['2027-01-05'], ptoUsed: 1, daysOff: 5 });
    expect(p.accepted).toHaveLength(1);
    expect(p.accepted[0].ptoDates).toEqual(['2027-01-04', '2027-01-05']);
    expect(p.accepted[0].ptoUsed).toBe(2);
    expect(p.accepted[0].daysOff).toBe(5);
    expect(remainingBalance(p)).toBe(8);
  });
});

describe('itineraryText', () => {
  it('lists booked breaks and the PTO left', () => {
    const p = base({
      accepted: [{ id: 'a', start: '2027-01-01', end: '2027-01-04', ptoDates: ['2027-01-04'], halfDates: [], ptoUsed: 1, daysOff: 4 }]
    });
    const text = itineraryText(p);
    expect(text).toContain('Test plan (2027)');
    expect(text).toContain('BW0101  Fri, Jan 1 – Mon, Jan 4, 2027  ·  4 days off  ·  1 PTO');
    expect(text).toContain('PTO left: 9 of 10');
  });

  it('says so when nothing is booked', () => {
    expect(itineraryText(base())).toContain('No breaks booked yet.');
  });
});
