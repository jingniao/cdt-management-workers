export interface TzParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function tzParts(tz: string, ts: number): TzParts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const out: TzParts = {
    year: 1970,
    month: 1,
    day: 1,
    hour: 0,
    minute: 0,
    second: 0,
  };
  for (const part of fmt.formatToParts(new Date(ts * 1000))) {
    if (part.type === "year") out.year = Number(part.value);
    else if (part.type === "month") out.month = Number(part.value);
    else if (part.type === "day") out.day = Number(part.value);
    else if (part.type === "hour") out.hour = Number(part.value) % 24;
    else if (part.type === "minute") out.minute = Number(part.value);
    else if (part.type === "second") out.second = Number(part.value);
  }
  return out;
}

/** Offset of `tz` from UTC at `ts`, in milliseconds. */
function tzOffsetMs(tz: string, ts: number): number {
  const p = tzParts(tz, ts);
  return (
    Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) -
    ts * 1000
  );
}

/** Wall-clock time in `tz` -> UTC epoch seconds. */
export function zonedToUtc(
  tz: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second = 0,
): number {
  const base = Date.UTC(year, month - 1, day, hour, minute, second);
  let guess = base;
  for (let i = 0; i < 3; i++) {
    guess = base - tzOffsetMs(tz, guess / 1000);
  }
  return Math.floor(guess / 1000);
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function dayKey(tz: string, ts: number): string {
  const p = tzParts(tz, ts);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}
