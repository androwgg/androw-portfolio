/** hr.employee._shift_days: inside the grace nothing counts, past it every minute does */
export function day({ start, grace, came, excuse, now }) {
  if (came == null) return { state: excuse ? 'excused' : now < start + grace ? 'later' : 'absent', late: 0 };
  const min = came - start, late = min > grace ? min : 0;
  return { state: late && excuse ? 'excused' : late ? 'late' : 'ok', late: excuse ? 0 : late };
}
export const clock = (m) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
