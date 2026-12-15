/** GoShorty policy dates are calendar dates stored at UTC midnight; times are London wall time. */
export type PolicyTimeData = {
  startDate: string | Date | null;
  startTime: string | null;
  endDate: string | Date | null;
  endTime: string | null;
  status?: string | null;
};

const londonFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
function londonParts(instant: Date): Record<string, number> {
  return Object.fromEntries(londonFormatter.formatToParts(instant)
    .filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)]));
}
/** Mirrors the Cuvva backend's London wall-time conversion, including its autumn DST choice. */
export function policyDateTimeToInstant(dateValue: string | Date | null, timeValue: string | null): Date | null {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeValue || '');
  if (Number.isNaN(date.getTime()) || !match) return null;
  const year = date.getUTCFullYear(), month = date.getUTCMonth() + 1, day = date.getUTCDate();
  const hour = Number(match[1]), minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  const desired = Date.UTC(year, month - 1, day, hour, minute);
  let instant = new Date(desired);
  for (let i = 0; i < 3; i++) {
    const p = londonParts(instant);
    const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    instant = new Date(desired - (represented - instant.getTime()));
  }
  const p = londonParts(instant);
  if (p.year !== year || p.month !== month || p.day !== day || p.hour !== hour || p.minute !== minute) return null;
  return instant;
}

/** Match Cuvva: the end minute is covered in full, cancellation remains terminal. */
export function getPolicyWindow(policy: PolicyTimeData): { startMs: number; expiryMs: number } | null {
  const start = policyDateTimeToInstant(policy.startDate, policy.startTime);
  const end = policyDateTimeToInstant(policy.endDate, policy.endTime);
  if (!start || !end) return null;
  const startMs = start.getTime();
  let resolvedEnd = end;
  const endDate = new Date(policy.endDate!);
  // Legacy same-day overnight rows advance London calendar days, not fixed
  // 24-hour durations (which differ at the BST/GMT changes).
  for (let days = 1; resolvedEnd.getTime() <= startMs && days <= 366; days++) {
    const nextDate = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate() + days));
    const next = policyDateTimeToInstant(nextDate, policy.endTime);
    if (!next) return null;
    resolvedEnd = next;
  }
  if (resolvedEnd.getTime() <= startMs) return null;
  return { startMs, expiryMs: resolvedEnd.getTime() + 60000 };
}
export function getPolicyClock(policy: PolicyTimeData, nowMs: number = Date.now()) {
  if (policy.status === 'Cancelled') return { status: 'Cancelled', remainingMs: null, window: null };
  const window = getPolicyWindow(policy);
  if (!window || !Number.isFinite(nowMs)) return { status: null, remainingMs: null, window: null };
  const status = nowMs < window.startMs ? 'Upcoming' : nowMs < window.expiryMs ? 'Active' : 'Expired';
  // Recalculate from the actual instant each tick, rather than decrementing an interval.
  const remainingMs = status === 'Upcoming' ? window.startMs - nowMs : status === 'Active' ? window.expiryMs - nowMs : 0;
  return { status, remainingMs, window };
}
