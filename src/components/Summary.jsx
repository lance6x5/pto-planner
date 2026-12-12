// Booked breaks: torn-off ticket stubs for everything accepted this year, each removable.
import { formatRange } from '../lib/dates.js';
import { dateCode, flightCode, formatPto } from '../lib/itinerary.js';
import { CloseIcon } from './Icons.jsx';

export default function Summary({ profile, onRemove }) {
  const accepted = [...profile.accepted].sort((a, b) => a.start.localeCompare(b.start));
  return (
    <section className="booked" aria-labelledby="booked-heading">
      <div className="section-head">
        <h2 id="booked-heading">Booked</h2>
        <p className="muted small">{accepted.length ? `${accepted.length} ${accepted.length === 1 ? 'ticket' : 'tickets'}` : ''}</p>
      </div>
      {accepted.length === 0 ? (
        <p className="muted booked-empty">No tickets yet. Book a pass below, or set the calendar to "Add a PTO day" and tap a workday.</p>
      ) : (
        <ul className="ticket-list">
          {accepted.map((a) => {
            const half = (a.halfDates || []).length > 0;
            const range = formatRange(a.start, a.end);
            return (
              <li key={a.id} className="ticket">
                <span className="ticket-code">{flightCode(a.start)}</span>
                <span className="ticket-main">
                  <span className="ticket-route">
                    {dateCode(a.start)}
                    {a.end !== a.start && <> → {dateCode(a.end)}</>}
                  </span>
                  <span className="ticket-meta">
                    <span className="visually-hidden">{range}: </span>
                    {half ? 'Half day' : `${a.daysOff} ${a.daysOff === 1 ? 'day' : 'days'} off`} · {formatPto(a.ptoUsed)} PTO
                  </span>
                </span>
                <button type="button" className="icon-btn" onClick={() => onRemove(a.id)} aria-label={`Remove ${range} from plan`} title="Remove from plan">
                  <CloseIcon size={18} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
