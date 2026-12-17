const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function kstDateAt(offset = 0, now = new Date()) {
  return new Date(now.getTime() + KST_OFFSET_MS + offset * DAY_MS).toISOString().slice(0, 10);
}

export function isIsoDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function recommendationRangeError(from: string, to: string, now = new Date()) {
  if (!isIsoDate(from) || !isIsoDate(to)) return '시작일과 종료일을 선택해 주세요.';
  if (from > to) return '종료일은 시작일과 같거나 이후여야 해요.';
  if (to < kstDateAt(0, now) || from > kstDateAt(6, now)) return '한국 시간 기준 오늘부터 7일 이내와 겹치는 기간을 선택해 주세요.';
  return null;
}

export function calendarTimes(date: string, hour: number) {
  if (!Number.isInteger(hour) || hour < 9 || hour > 18) return null;
  return calendarRange(date, String(hour).padStart(2, '0') + ':00', String(hour + 1) + ':00');
}

export function calendarRange(date: string, from: string, to: string) {
  const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (!isIsoDate(date) || !clock.test(from) || !clock.test(to) || from >= to) return null;
  return {
    start: Date.parse(`${date}T${from}:00+09:00`),
    end: Date.parse(`${date}T${to}:00+09:00`),
  };
}
