// Date-only fields (appliedOn, followUpOn) are stored as midnight UTC, so they are
// always formatted in UTC to avoid showing the previous day in western timezones.
const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

const isValid = (date) => !Number.isNaN(date.getTime());

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return isValid(date) ? dateFormatter.format(date) : '—';
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return isValid(date) ? dateTimeFormatter.format(date) : '—';
}

/** API date (ISO string) -> "YYYY-MM-DD" for <input type="date">. */
export function toInputDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return isValid(date) ? date.toISOString().slice(0, 10) : '';
}

/** Today's date in the user's timezone as "YYYY-MM-DD". */
export function todayInputDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** Whole days from today until the given date-only value (negative when overdue). */
export function daysUntil(value) {
  return Math.round((Date.parse(toInputDate(value)) - Date.parse(todayInputDate())) / 86400000);
}
