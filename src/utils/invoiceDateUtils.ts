import dayjs, { type Dayjs } from 'dayjs';

export function getKolkataToday(): Dayjs {
  const todayStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return dayjs(todayStr);
}

export function parsePaymentTermsDays(
  paymentTerms?: string | null,
  fallbackDays = 30,
): number {
  const raw = (paymentTerms ?? '').trim();
  if (raw) {
    if (/due\s*on\s*receipt|immediate/i.test(raw)) {
      return 0;
    }
    const match = raw.match(/(?:net\s*)?(\d+)\s*(?:days?)?/i);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed >= 0) {
        return parsed;
      }
    }
  }
  return Number.isFinite(fallbackDays) && fallbackDays >= 0 ? fallbackDays : 30;
}
