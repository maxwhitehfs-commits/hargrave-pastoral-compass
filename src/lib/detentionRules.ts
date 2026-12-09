export type DetentionView = 'past' | 'today' | 'future' | 'missed' | 'unscheduled';
export function schoolDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function weekdayDate(days: number, now = new Date()) {
  const date = new Date(`${schoolDate(now)}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}
export function matchesDetentionView(row: { scheduled_date: string | null; status: string }, view: DetentionView, today = schoolDate()) {
  if (view === 'unscheduled') return !row.scheduled_date;
  if (view === 'missed') return row.status === 'not_attended' && Boolean(row.scheduled_date && row.scheduled_date <= today);
  if (!row.scheduled_date) return false;
  return view === 'today' ? row.scheduled_date === today : view === 'past' ? row.scheduled_date < today : row.scheduled_date > today;
}
export function nextAttendance(status: string): 'pending' | 'attended' | 'not_attended' {
  return status === 'pending' ? 'attended' : status === 'attended' ? 'not_attended' : 'pending';
}
