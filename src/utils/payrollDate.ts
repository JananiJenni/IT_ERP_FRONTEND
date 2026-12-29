import dayjs from 'dayjs';

export function formatPayrollDate(value?: string | Date | null): string {
  if (!value) return '—';
  const d = dayjs(value);
  return d.isValid() ? d.format('DD MMM YYYY') : '—';
}

export function getSalaryPeriod(month?: string | null): string {
  if (!month || month === 'all') return '—';
  const parsed = dayjs(new Date(`${month} 1`));
  if (!parsed.isValid()) return '—';
  return `${parsed.startOf('month').format('DD MMM YYYY')} – ${parsed.endOf('month').format('DD MMM YYYY')}`;
}

export function getScheduledPayDate(month?: string | null): string | null {
  if (!month || month === 'all') return null;
  const parsed = dayjs(new Date(`${month} 1`));
  if (!parsed.isValid()) return null;
  return parsed.endOf('month').format('YYYY-MM-DD');
}

export function formatPayDateLabel(record: {
  status?: string | null;
  disbursedAt?: string | Date | null;
  paidAt?: string | Date | null;
  payDate?: string | Date | null;
  month?: string | null;
}): string {
  const s = String(record.status || '').toUpperCase();
  const actual = record.disbursedAt || record.paidAt;
  if ((s === 'DISBURSED' || s === 'PAID') && actual) {
    return `Paid ${formatPayrollDate(actual)}`;
  }
  if (record.payDate) {
    return `Scheduled ${formatPayrollDate(record.payDate)}`;
  }
  const scheduled = getScheduledPayDate(record.month);
  return scheduled ? `Scheduled ${formatPayrollDate(scheduled)}` : '—';
}

export function extractPaymentRef(reason?: string | null): string | null {
  if (!reason) return null;
  const m = String(reason).match(/\bref\s+([^\s|]+)/i);
  if (!m || !m[1] || m[1].toLowerCase() === 'pending') return null;
  return m[1];
}

export function isTestPaidRecord(reason?: string | null): boolean {
  return String(reason || '').includes('[TEST_PAY]');
}
