/** Calendar helpers that do not depend on the Host process time zone. */

export const DEFAULT_TIMEZONE = 'Asia/Shanghai'

export function normalizeTimeZone(value, fallback = DEFAULT_TIMEZONE) {
  const zone = typeof value === 'string' && value.trim() ? value.trim() : fallback
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone }).format(new Date())
    return zone
  } catch {
    return fallback
  }
}

export function isValidTimeZone(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 80) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value.trim() }).format(new Date())
    return true
  } catch {
    return false
  }
}

function zonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const pick = (type) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  return { year: pick('year'), month: pick('month'), day: pick('day'), hour: pick('hour'), minute: pick('minute'), second: pick('second') }
}

function zonedOffsetMs(instant, timeZone) {
  const p = zonedParts(new Date(instant), timeZone)
  const asIfUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asIfUtc - Math.floor(instant / 1000) * 1000
}

/** Convert a wall-clock date at midnight in an IANA zone to a UTC instant. */
export function zonedMidnightUtc(year, month, day, timeZone) {
  const wall = Date.UTC(year, month - 1, day)
  let guess = wall
  for (let i = 0; i < 4; i += 1) {
    const next = wall - zonedOffsetMs(guess, timeZone)
    if (next === guess) break
    guess = next
  }
  return new Date(guess)
}

/** Monday 00:00 in `timeZone` for the calendar week containing `now`. */
export function startOfWeek(now, timeZone = DEFAULT_TIMEZONE) {
  const zone = normalizeTimeZone(timeZone)
  const date = now instanceof Date ? now : new Date(now)
  if (Number.isNaN(date.getTime())) return null
  const p = zonedParts(date, zone)
  const calendar = new Date(Date.UTC(p.year, p.month - 1, p.day))
  const day = calendar.getUTCDay()
  const daysSinceMonday = (day + 6) % 7
  const monday = new Date(Date.UTC(p.year, p.month - 1, p.day - daysSinceMonday))
  const start = zonedMidnightUtc(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate(), zone)
  return {
    timeZone: zone,
    start,
    startMs: start.getTime(),
    end: date,
    endMs: date.getTime(),
    weekStartIso: start.toISOString(),
    weekKey: `${monday.getUTCFullYear()}-${String(monday.getUTCMonth() + 1).padStart(2, '0')}-${String(monday.getUTCDate()).padStart(2, '0')}`,
  }
}
