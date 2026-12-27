/** Calendar dates are "YYYY-MM-DD" strings, as in the API. They have no time zone and must never pass through UTC. */
export type DateString = string;

export function toDateString(date: Date): DateString {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export const today = () => toDateString(new Date());

function parse(value: DateString) {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(value: DateString, days: number): DateString {
  const date = parse(value);
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

/** Weeks start on Monday, as on the server. */
export function startOfWeek(value: DateString): DateString {
  return addDays(value, -((parse(value).getDay() + 6) % 7));
}

/** The Monday that begins a period of whole weeks ending this week. */
export const weeksAgo = (weeks: number, from: DateString = today()) => addDays(startOfWeek(from), -7 * (weeks - 1));

const long = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const short = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

export const formatDate = (value: DateString) => long.format(parse(value));
export const formatDay = (value: DateString) => short.format(parse(value));
