// Suggested breaks as boarding passes: the recommended plan first, then standby alternatives.
// Booking tears the stub off the pass (instant under reduced motion).
import { useState } from 'react';
import { useReducedMotion } from '../hooks.js';
import { formatDay, formatRange } from '../lib/dates.js';
import { dateCode, flightCode, formatPto, freeDays, viaHoliday } from '../lib/itinerary.js';
import { LocateIcon, PlaneIcon, TicketIcon } from './Icons.jsx';

const CLASS_LABEL = {
  'must-include': 'Reserved',
  plan: 'Priority',
  alternative: 'Standby'
};
const STANDBY_SHOWN = 4;
const PLAN_SHOWN = 5;

function Pass({ s, days, selected, tearing, remaining, onSelect, onBook, onDismiss }) {
  const tooExpensive = s.ptoUsed > remaining;
  const range = formatRange(s.start, s.end);
  const via = viaHoliday(days, s.start, s.end);
  const startYear = s.start.slice(0, 4);
  const endYear = s.end.slice(0, 4);
  return (
    <li className={`pass pass-${s.reason}${selected ? ' is-selected' : ''}${tearing ? ' is-tearing' : ''}`}>
      <article className="pass-body" aria-label={`${CLASS_LABEL[s.reason]} pass: ${range}`}>
        <header className="pass-head">
          <span className="pass-carrier">
            <PlaneIcon size={16} /> Bridgewise · {flightCode(s.start)}
          </span>
          <span className="pass-class">{CLASS_LABEL[s.reason]}</span>
        </header>
        <div className="pass-route">
          <div className="pass-end">
            <span className="field-label">Departs</span>
            <span className="pass-code">{dateCode(s.start)}</span>
            <span className="pass-sub">{formatDay(s.start, { year: false }).split(',')[0]} · {startYear}</span>
          </div>
          <div className="pass-path" aria-hidden="true">
            <span className="pass-line" />
            <PlaneIcon size={18} />
            <span className="pass-line" />
          </div>
          <div className="pass-end pass-end-to">
            <span className="field-label">Returns</span>
            <span className="pass-code">{dateCode(s.end)}</span>
            <span className="pass-sub">{formatDay(s.end, { year: false }).split(',')[0]} · {endYear}</span>
          </div>
        </div>
        <dl className="pass-fields">
          <div>
            <dt className="field-label">PTO used</dt>
            <dd>{formatPto(s.ptoUsed)}</dd>
          </div>
          <div>
            <dt className="field-label">Free days</dt>
            <dd>+{freeDays(s)}</dd>
          </div>
          <div>
            <dt className="field-label">Value</dt>
            <dd>
              ×{s.efficiency.toFixed(1)}
              <span className="visually-hidden"> days off for each PTO day</span>
            </dd>
          </div>
        </dl>
        <div className="pass-foot">
          <p className="pass-via">
            <span className="field-label">Via</span> {via || 'A weekend'}
          </p>
          <button type="button" className="pass-locate" aria-pressed={selected} onClick={() => onSelect(s)}>
            <LocateIcon size={16} /> {selected ? 'On the calendar' : 'Show on calendar'}
          </button>
        </div>
      </article>
      <div className="pass-stub">
        <span className="field-label">Days off</span>
        <span className="pass-stub-days">{String(s.daysOff).padStart(2, '0')}</span>
        <button type="button" className="btn btn-signal" onClick={() => onBook(s)} disabled={tooExpensive || tearing} aria-label={`Book ${range}`}>
          <TicketIcon size={18} /> Book
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => onDismiss(s)} aria-label={`Dismiss ${range}`}>
          Dismiss
        </button>
        {tooExpensive && <span className="pass-note">Needs {formatPto(s.ptoUsed)} PTO</span>}
      </div>
    </li>
  );
}

export default function Suggestions({
  suggestions,
  warnings,
  remaining,
  days,
  selectedId,
  onSelect,
  onAccept,
  onBookAll,
  onDismiss,
  dismissedCount,
  onRestore
}) {
  const reduced = useReducedMotion();
  const [tearing, setTearing] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [showPlan, setShowPlan] = useState(false);
  const recommended = suggestions.filter((s) => s.recommended);
  const standby = suggestions.filter((s) => !s.recommended);
  const shownStandby = showAll ? standby : standby.slice(0, STANDBY_SHOWN);
  const recCost = recommended.reduce((n, s) => n + s.ptoUsed, 0);
  const recDays = recommended.reduce((n, s) => n + s.daysOff, 0);

  const book = (s) => {
    if (reduced) return onAccept(s);
    setTearing(s.id);
    setTimeout(() => {
      setTearing(null);
      onAccept(s);
    }, 280);
  };

  const passProps = { days, remaining, onSelect, onBook: book, onDismiss };

  return (
    <section className="passes" aria-labelledby="sugg-heading">
      <div className="section-head">
        <h2 id="sugg-heading">Boarding passes</h2>
        {dismissedCount > 0 && (
          <button type="button" className="link-button" onClick={onRestore}>
            Restore {dismissedCount} dismissed
          </button>
        )}
      </div>
      {warnings.length > 0 && (
        <ul className="warnings">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      {suggestions.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">{remaining < 1 ? 'Your PTO is all booked.' : 'No breaks found for this route.'}</p>
          <p className="muted">
            {remaining < 1
              ? 'Remove a booked break or raise your PTO balance in Setup to see more passes.'
              : 'Try the other route, add company holidays in Setup, or restore dismissed passes.'}
          </p>
        </div>
      ) : (
        <>
          {recommended.length > 0 && (
            <div className="pass-group">
              <div className="group-head">
                <h3>Recommended plan</h3>
                <p className="muted small">
                  {recommended.length} {recommended.length === 1 ? 'break' : 'breaks'} · {recDays} days off for {formatPto(recCost)} PTO
                </p>
                {recommended.length > 1 && (
                  <button type="button" className="btn btn-signal btn-wide" onClick={onBookAll}>
                    <TicketIcon size={18} /> Book all {recommended.length}
                  </button>
                )}
              </div>
              <ol className="pass-list">
                {(showPlan ? recommended : recommended.slice(0, PLAN_SHOWN)).map((s) => (
                  <Pass key={s.id} s={s} selected={selectedId === s.id} tearing={tearing === s.id} {...passProps} />
                ))}
              </ol>
              {recommended.length > PLAN_SHOWN && (
                <button type="button" className="btn btn-quiet btn-wide" aria-expanded={showPlan} onClick={() => setShowPlan((v) => !v)}>
                  {showPlan ? 'Show fewer recommended passes' : `Show all ${recommended.length} recommended passes`}
                </button>
              )}
            </div>
          )}
          {standby.length > 0 && (
            <div className="pass-group">
              <div className="group-head">
                <h3>Standby</h3>
                <p className="muted small">Other breaks that fit your balance on their own.</p>
              </div>
              <ol className="pass-list">
                {shownStandby.map((s) => (
                  <Pass key={s.id} s={s} selected={selectedId === s.id} tearing={tearing === s.id} {...passProps} />
                ))}
              </ol>
              {standby.length > STANDBY_SHOWN && (
                <button type="button" className="btn btn-quiet btn-wide" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
                  {showAll ? 'Show fewer standby passes' : `Show ${standby.length - STANDBY_SHOWN} more standby passes`}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
