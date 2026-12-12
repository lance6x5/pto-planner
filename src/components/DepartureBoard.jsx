// Split-flap departure board: the year's breaks (booked and suggested) with plan totals.
// Rows are board "slots", so when the plan changes the letters in each slot flip to the new
// value. Under reduced motion the new text appears at once.
import { useEffect, useState } from 'react';
import { useMediaQuery, useReducedMotion } from '../hooks.js';
import { boardDate, dateCode, formatPto } from '../lib/itinerary.js';
import { formatRange } from '../lib/dates.js';
import { CalendarDownIcon, CopyIcon } from './Icons.jsx';

const FLAP = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const STATUS = { booked: 'BOOKED', suggested: 'SUGGESTED', departed: 'DEPARTED', empty: '' };
const MAX_ROWS = 6;

/** One run of split-flap characters. Each changed cell cycles a few letters, then lands. */
function Flap({ text, width }) {
  const target = String(text).toUpperCase().padEnd(width).slice(0, width);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(target);

  useEffect(() => {
    if (reduced) {
      setShown(target);
      return undefined;
    }
    let step = 0;
    let cur = shown.padEnd(width).slice(0, width);
    if (cur === target) return undefined;
    const id = setInterval(() => {
      step += 1;
      cur = [...target]
        .map((ch, i) => {
          if (cur[i] === ch) return ch;
          if (step > 2 + (i % 4)) return ch;
          return FLAP[(FLAP.indexOf(cur[i]) + 7 + i) % FLAP.length];
        })
        .join('');
      setShown(cur);
      if (cur === target) clearInterval(id);
    }, 60);
    return () => clearInterval(id);
  }, [target, reduced]);

  return (
    <span className="flap" aria-hidden="true">
      {[...shown].map((ch, i) => (
        <span key={i} className={`flap-cell${ch !== target[i] ? ' is-flipping' : ''}`}>
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </span>
  );
}

function Cell({ text, width, label, className = '' }) {
  return (
    <td className={className}>
      <Flap text={text} width={width} />
      <span className="visually-hidden">{label ?? text}</span>
    </td>
  );
}

export default function DepartureBoard({ rows, summary, profile, next, onCopy, onExportIcs }) {
  const narrow = useMediaQuery('(max-width: 640px)');
  // Phones show "01 JAN"; wider screens add the weekday: "FRI 01 JAN".
  const departs = (iso) => (narrow ? dateCode(iso).split(' ').reverse().join(' ') : boardDate(iso));
  const visible = rows.slice(0, MAX_ROWS);
  const more = rows.length - visible.length;
  // Keep at least three lines on the board so it reads as a board even when nearly empty.
  const slots = [...visible, ...Array.from({ length: Math.max(0, 3 - visible.length) }, () => null)];
  const booked = profile.accepted.length;

  return (
    <section className="board" aria-labelledby="board-heading">
      <div className="board-head">
        <h2 id="board-heading">Departures {profile.year}</h2>
        <dl className="board-stats">
          <div className={summary.remaining < 0 ? 'is-negative' : ''}>
            <dt>PTO left</dt>
            <dd>
              {formatPto(summary.remaining)}
              <span className="board-of"> / {formatPto(profile.balance)}</span>
            </dd>
          </div>
          <div>
            <dt>Days off</dt>
            <dd>{summary.daysOff}</dd>
          </div>
          <div>
            <dt>Longest</dt>
            <dd>
              {summary.longest}
              <span className="board-of"> days</span>
            </dd>
          </div>
          <div>
            <dt>Next break</dt>
            <dd>
              {next ? (next.inDays === 0 ? 'Today' : `${next.inDays}`) : '–'}
              {next && next.inDays > 0 && <span className="board-of"> {next.inDays === 1 ? 'day' : 'days'}</span>}
            </dd>
          </div>
        </dl>
        <div className="board-actions">
          <button type="button" className="btn btn-board" onClick={onCopy} disabled={!booked}>
            <CopyIcon size={18} /> Copy itinerary
          </button>
          <button type="button" className="btn btn-board" onClick={onExportIcs} disabled={!booked}>
            <CalendarDownIcon size={18} /> Add to calendar
          </button>
        </div>
      </div>

      <div className="board-frame">
        <table className="board-table">
          <caption className="visually-hidden">Upcoming breaks for {profile.year}: booked and suggested</caption>
          <thead>
            <tr>
              <th scope="col" className="col-flight">Flight</th>
              <th scope="col">Departs</th>
              <th scope="col" className="col-return">Returns</th>
              <th scope="col" className="col-num">Days</th>
              <th scope="col" className="col-pto col-num">PTO</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {slots.map((r, i) =>
              r ? (
                <tr key={i} className={`is-${r.status}`}>
                  <Cell className="col-flight" text={r.flight} width={7} />
                  <Cell text={departs(r.start)} width={narrow ? 6 : 10} label={formatRange(r.start, r.end)} />
                  <Cell className="col-return" text={boardDate(r.end)} width={10} />
                  <Cell className="col-num" text={r.half ? '½' : String(r.daysOff).padStart(2, '0')} width={2} label={r.half ? 'half day' : `${r.daysOff} days off`} />
                  <Cell className="col-pto col-num" text={formatPto(r.ptoUsed)} width={3} label={`${formatPto(r.ptoUsed)} PTO`} />
                  <Cell className="col-status" text={STATUS[r.status]} width={9} />
                </tr>
              ) : (
                <tr key={i} className="is-empty">
                  <Cell className="col-flight" text="" width={7} label="" />
                  <Cell text={i === 0 && !visible.length ? 'NO BREAKS' : ''} width={narrow ? 6 : 10} label={i === 0 && !visible.length ? 'No breaks planned yet' : ''} />
                  <Cell className="col-return" text="" width={10} label="" />
                  <Cell className="col-num" text="" width={2} label="" />
                  <Cell className="col-pto col-num" text="" width={3} label="" />
                  <Cell className="col-status" text="" width={9} label="" />
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
      <p className="board-foot">
        {more > 0
          ? `${more} more ${more === 1 ? 'break' : 'breaks'} later in the year. See the passes below.`
          : !rows.length
            ? 'Nothing to board yet. Add PTO days or holidays in Setup, or switch the route below.'
            : booked
              ? 'Booked breaks are saved in this browser. Suggested ones wait for you to book them.'
              : 'These are suggestions. Book the ones you want from the passes below.'}
      </p>
    </section>
  );
}
