// Main planning screen: pre-flight check, departure board, route choice, booked tickets,
// boarding passes, and the full-year calendar.
import { useMemo, useState } from 'react';
import Calendar from './Calendar.jsx';
import Suggestions from './Suggestions.jsx';
import Summary from './Summary.jsx';
import DepartureBoard from './DepartureBoard.jsx';
import { useReducedMotion } from '../hooks.js';
import { STRATEGIES, acceptSuggestion, remainingBalance } from '../lib/planner.js';
import { bookAll, boardRows, formatPto, itineraryText, nextDeparture, todayISO } from '../lib/itinerary.js';
import { buildICS } from '../lib/ics.js';
import { downloadFile } from '../lib/download.js';
import { loadSettings, saveSettings } from '../lib/storage.js';
import { formatDay, formatRange } from '../lib/dates.js';
import { CheckIcon } from './Icons.jsx';

const BRUSHES = [
  { id: 'select', label: 'Shows its break', swatch: 'work', hint: '' },
  { id: 'holiday', label: 'Adds a holiday', swatch: 'holiday', hint: 'Tap days to add or remove company holidays.' },
  { id: 'blackout', label: 'Adds a blackout', swatch: 'blackout', hint: 'Tap days when PTO can’t be taken.' },
  { id: 'must', label: 'Marks must include', swatch: 'must', hint: 'Tap days you definitely want off.' },
  { id: 'pto', label: 'Adds a PTO day', swatch: 'accepted', hint: 'Tap workdays to book or remove a full PTO day.' },
  { id: 'half', label: 'Adds a half PTO day', swatch: 'half', hint: 'Tap workdays to book or remove a half PTO day.' }
];

const ROUTES = [
  { id: STRATEGIES.longWeekends, label: 'Long weekends', note: 'Fewest PTO days per break' },
  { id: STRATEGIES.bigVacations, label: 'Big vacations', note: 'One or two long trips' }
];

const toggleIn = (list, iso) => (list.includes(iso) ? list.filter((d) => d !== iso) : [...list, iso].sort());
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';

function Preflight({ profile, update, onDone }) {
  const yearHolidays = profile.holidays.filter((h) => h.date.startsWith(`${profile.year}-`)).length;
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const wd = profile.workdays;
  const contiguous = wd.length > 2 && wd.every((d, i) => i === 0 || d === wd[i - 1] + 1);
  const week = contiguous ? `${days[wd[0]]}–${days[wd[wd.length - 1]]}` : wd.map((d) => days[d]).join(' ');
  return (
    <section className="preflight" aria-labelledby="preflight-h">
      <div className="preflight-text">
        <h2 id="preflight-h">Pre-flight check</h2>
        <p>Bridgewise filled in a few things for {profile.year}. Check them before you book, so the passes fit your job.</p>
      </div>
      <ul className="preflight-list">
        <li>
          <label className="preflight-field">
            <span className="field-label">PTO balance</span>
            <span className="preflight-input">
              <input
                type="number"
                min="0"
                max="365"
                step="0.5"
                inputMode="decimal"
                value={profile.balance}
                onChange={(e) => update((p) => ({ ...p, balance: Math.max(0, Math.round((parseFloat(e.target.value) || 0) * 2) / 2) }))}
              />
              <span>days</span>
            </span>
          </label>
        </li>
        <li>
          <span className="field-label">Workweek</span>
          <span className="preflight-value">{week}</span>
        </li>
        <li>
          <span className="field-label">Holidays</span>
          <span className="preflight-value">{yearHolidays} in {profile.year}</span>
        </li>
      </ul>
      <div className="preflight-actions">
        <button type="button" className="btn btn-signal" onClick={onDone}>
          <CheckIcon size={18} /> Looks right
        </button>
        <a className="btn btn-quiet" href="#/setup" onClick={onDone}>
          Change holidays or workweek
        </a>
      </div>
    </section>
  );
}

export default function PlanView({ profile, update, result, summary, announce }) {
  const [selectedId, setSelectedId] = useState(null);
  const [brush, setBrush] = useState('select');
  const [preflightDone, setPreflightDone] = useState(() => !!loadSettings().preflightDone);
  const reduced = useReducedMotion();
  const { suggestions, warnings, days } = result;
  const today = todayISO();
  const rows = useMemo(() => boardRows(profile, suggestions, today), [profile, suggestions, today]);
  const next = useMemo(() => nextDeparture(rows, today), [rows, today]);

  const selected = suggestions.find((s) => s.id === selectedId) || null;
  const suggestedDates = useMemo(() => {
    const set = new Set();
    suggestions.filter((s) => s.recommended).forEach((s) => s.ptoDates.forEach((d) => set.add(d)));
    // A selected alternative also shows its PTO days.
    if (selected) selected.ptoDates.forEach((d) => set.add(d));
    return set;
  }, [suggestions, selected]);

  const finishPreflight = () => {
    saveSettings({ ...loadSettings(), preflightDone: true });
    setPreflightDone(true);
  };
  const showPreflight = !preflightDone && profile.accepted.length === 0;

  const accept = (s) => {
    const before = profile;
    try {
      update((p) => acceptSuggestion(p, s));
      setSelectedId(null);
      if (showPreflight) finishPreflight();
      announce(`Booked ${formatRange(s.start, s.end)}: ${s.daysOff} days off for ${formatPto(s.ptoUsed)} PTO.`, before);
    } catch (err) {
      announce(err.message);
    }
  };

  const acceptAll = () => {
    const before = profile;
    const { booked } = bookAll(profile, suggestions);
    if (!booked.length) return announce('Not enough PTO left to book these breaks.');
    update((p) => bookAll(p, suggestions).profile);
    setSelectedId(null);
    if (showPreflight) finishPreflight();
    const daysOff = booked.reduce((n, s) => n + s.daysOff, 0);
    const pto = booked.reduce((n, s) => n + s.ptoUsed, 0);
    announce(`Booked ${booked.length} breaks: ${daysOff} days off for ${formatPto(pto)} PTO.`, before);
  };

  const dismiss = (s) => {
    const before = profile;
    update((p) => ({ ...p, dismissed: [...p.dismissed, s.id] }));
    if (selectedId === s.id) setSelectedId(null);
    announce(`Dismissed ${formatRange(s.start, s.end)}.`, before);
  };

  const removeAccepted = (id) => {
    const before = profile;
    const a = profile.accepted.find((x) => x.id === id);
    update((p) => ({ ...p, accepted: p.accepted.filter((x) => x.id !== id) }));
    announce(a ? `Removed ${formatRange(a.start, a.end)} from your plan.` : 'Removed from plan.', before);
  };

  /** Highlight a pass on the calendar and bring its month into view. */
  const selectPass = (s) => {
    const on = s.id !== selectedId;
    setSelectedId(on ? s.id : null);
    if (on) {
      const month = Number(s.start.slice(5, 7));
      const target = s.start.startsWith(`${profile.year}-`) ? month : 1;
      document.getElementById(`month-${target}`)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
  };

  const copyItinerary = async () => {
    const text = itineraryText(profile);
    try {
      await navigator.clipboard.writeText(text);
      announce('Itinerary copied. Paste it into a message or a leave request.');
    } catch {
      announce('Could not copy here. Use "Add to calendar" instead.');
    }
  };

  const exportIcs = () => {
    if (!profile.accepted.length) return announce('Book a break first.');
    downloadFile(`${slug(profile.name)}.ics`, buildICS(profile.accepted, profile.name), 'text/calendar');
    announce('Calendar file downloaded. Open it to add your breaks to Outlook or Google Calendar.');
  };

  /** Apply the active brush to a clicked day. */
  const onDayClick = (day) => {
    const iso = day.iso;
    if (brush === 'select') {
      const hit = suggestions.find((s) => s.start <= iso && iso <= s.end);
      setSelectedId(hit ? hit.id : null);
      if (hit) announce(`${formatRange(hit.start, hit.end)}: ${hit.daysOff} days off for ${formatPto(hit.ptoUsed)} PTO.`);
      return;
    }
    if (brush === 'holiday') {
      update((p) => {
        const exists = p.holidays.some((h) => h.date === iso);
        return {
          ...p,
          holidays: exists
            ? p.holidays.filter((h) => h.date !== iso)
            : [...p.holidays, { date: iso, name: 'Company holiday' }].sort((a, b) => a.date.localeCompare(b.date))
        };
      });
      return;
    }
    if (brush === 'blackout') return update((p) => ({ ...p, blackout: toggleIn(p.blackout, iso) }));
    if (brush === 'must') return update((p) => ({ ...p, mustInclude: toggleIn(p.mustInclude, iso) }));

    if (brush === 'pto' || brush === 'half') {
      const amount = brush === 'half' ? 0.5 : 1;
      // Clicking an existing PTO/half day removes it.
      const owner = profile.accepted.find((a) => a.ptoDates.includes(iso) || (a.halfDates || []).includes(iso));
      if (owner) {
        update((p) => ({
          ...p,
          accepted: p.accepted
            .map((a) => {
              if (a.id !== owner.id) return a;
              const halfDates = a.halfDates || [];
              const isHalf = halfDates.includes(iso);
              return {
                ...a,
                ptoDates: a.ptoDates.filter((d) => d !== iso),
                halfDates: halfDates.filter((d) => d !== iso),
                ptoUsed: a.ptoUsed - (isHalf ? 0.5 : 1)
              };
            })
            .filter((a) => a.ptoDates.length + a.halfDates.length > 0)
        }));
        announce(`Removed PTO on ${formatDay(iso)}.`);
        return;
      }
      if (!day.inYear || day.free || day.blackout) {
        announce(`${formatDay(iso)} is not a workday you can book. Pick a working day in ${profile.year} that isn’t blacked out.`);
        return;
      }
      if (remainingBalance(profile) < amount) {
        announce('Not enough PTO left. Remove a booked break or raise your balance in Setup.');
        return;
      }
      const entry = {
        id: `manual_${iso}`,
        start: iso,
        end: iso,
        ptoDates: amount === 1 ? [iso] : [],
        halfDates: amount === 0.5 ? [iso] : [],
        ptoUsed: amount,
        daysOff: amount === 1 ? 1 : 0
      };
      update((p) => ({ ...p, accepted: [...p.accepted, entry] }));
      announce(`Added ${amount === 1 ? 'a PTO day' : 'a half PTO day'} on ${formatDay(iso)}.`);
    }
  };

  return (
    <div className="plan">
      {showPreflight && <Preflight profile={profile} update={update} onDone={finishPreflight} />}

      <DepartureBoard rows={rows} summary={summary} profile={profile} next={next} onCopy={copyItinerary} onExportIcs={exportIcs} />

      <div className="plan-layout">
        <div className="plan-side">
          <section className="route" aria-labelledby="route-heading">
            <h2 id="route-heading" className="visually-hidden">
              Route
            </h2>
            <div className="route-switch" role="radiogroup" aria-label="Kind of breaks to suggest">
              {ROUTES.map((r) => (
                <label key={r.id} className="route-option">
                  <input
                    type="radio"
                    name="strategy"
                    checked={profile.strategy === r.id}
                    onChange={() => update((p) => ({ ...p, strategy: r.id }))}
                  />
                  <span className="route-label">{r.label}</span>
                  <span className="route-note">{r.note}</span>
                </label>
              ))}
            </div>
            {profile.strategy === STRATEGIES.bigVacations && (
              <label className="inline-field">
                Number of trips
                <select value={profile.vacationCount} onChange={(e) => update((p) => ({ ...p, vacationCount: Number(e.target.value) }))}>
                  <option value={1}>1</option>
                  <option value={2}>Up to 2</option>
                </select>
              </label>
            )}
          </section>

          <Summary profile={profile} onRemove={removeAccepted} />

          <Suggestions
            suggestions={suggestions}
            warnings={warnings}
            remaining={result.remaining}
            days={days}
            selectedId={selectedId}
            onSelect={selectPass}
            onAccept={accept}
            onBookAll={acceptAll}
            onDismiss={dismiss}
            dismissedCount={profile.dismissed.length}
            onRestore={() => update((p) => ({ ...p, dismissed: [] }))}
          />
        </div>

        <Calendar
          year={profile.year}
          days={days}
          suggestedDates={suggestedDates}
          highlight={selected}
          onDayClick={onDayClick}
          brush={brush}
          brushes={BRUSHES}
          onBrush={setBrush}
        />
      </div>
    </div>
  );
}
