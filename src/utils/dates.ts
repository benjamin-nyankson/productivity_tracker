export type DateRange = {
  start: Date;
  end: Date;
};

export type DatePresetKey =
  | "today"
  | "yesterday"
  | "this_week"
  | "last_week"
  | "this_month"
  | "last_month"
  | "last_7_days"
  | "last_30_days"
  | "custom";

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Monday-based week start */
function startOfWeek(date: Date): Date {
  const result = startOfDay(date);
  const day = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - day);
  return result;
}

function startOfMonth(date: Date): Date {
  const result = startOfDay(date);
  result.setDate(1);
  return result;
}

function endOfMonth(date: Date): Date {
  const result = startOfMonth(date);
  result.setMonth(result.getMonth() + 1);
  return addDays(endOfDay(result), -1);
}

export function resolveDatePreset(preset: DatePresetKey, now = new Date()): DateRange {
  switch (preset) {
    case "today":
      return { start: startOfDay(now), end: endOfDay(now) };
    case "yesterday": {
      const yesterday = addDays(now, -1);
      return { start: startOfDay(yesterday), end: endOfDay(yesterday) };
    }
    case "this_week":
      return { start: startOfWeek(now), end: endOfDay(now) };
    case "last_week": {
      const lastWeekStart = addDays(startOfWeek(now), -7);
      return {
        start: lastWeekStart,
        end: addDays(endOfDay(lastWeekStart), 6),
      };
    }
    case "this_month":
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case "last_month": {
      const firstOfThisMonth = startOfMonth(now);
      const lastMonthEnd = addDays(firstOfThisMonth, -1);
      return { start: startOfMonth(lastMonthEnd), end: endOfMonth(lastMonthEnd) };
    }
    case "last_7_days":
      return { start: startOfDay(addDays(now, -6)), end: endOfDay(now) };
    case "last_30_days":
      return { start: startOfDay(addDays(now, -29)), end: endOfDay(now) };
    case "custom":
      return { start: startOfDay(addDays(now, -29)), end: endOfDay(now) };
  }
}

export function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Parses a YYYY-MM-DD string to a local-time Date, or null when invalid. */
export function parseDateInput(value: string | undefined | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function clampSessionSeconds(
  startedAt: Date,
  endedAt: Date,
  range: DateRange,
): number {
  const overlapStartMs = Math.max(startedAt.getTime(), range.start.getTime());
  const overlapEndMs = Math.min(endedAt.getTime(), range.end.getTime());
  return Math.max(0, Math.floor((overlapEndMs - overlapStartMs) / 1000));
}
