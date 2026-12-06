// Month helpers. All dates are handled in UTC so results are the same on every server.
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

const currentMonth = () => new Date().toISOString().slice(0, 7);

// "2026-12" -> { start: 2026-12-01T00:00Z, end: 2027-01-01T00:00Z }
function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  return { start: new Date(Date.UTC(y, m - 1, 1)), end: new Date(Date.UTC(y, m, 1)) };
}

// Returns the last `count` months ending at `month`, oldest first.
function lastMonths(count, month = currentMonth()) {
  const [y, m] = month.split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (count - 1 - i), 1));
    return d.toISOString().slice(0, 7);
  });
}

module.exports = { MONTH_RE, currentMonth, monthRange, lastMonths };
