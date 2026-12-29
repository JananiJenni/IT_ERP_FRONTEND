import React from 'react';
import { formatPayrollDate, formatPayDateLabel } from '../../utils/payrollDate';

export interface PremiumPayslipData {
  companyName?: string;
  companyTagline?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  employeeName: string;
  empId?: string;
  designation?: string;
  department?: string;
  month?: string;
  payDate?: string | Date | null;
  disbursedAt?: string | Date | null;
  status?: string;
  accountNo?: string;
  accountHolder?: string;
  bankName?: string;
  payableDays?: number;
  totalDays?: number;
  otHours?: number;
  earnedSalary?: number;
  bonus?: number;
  overtimePay?: number;
  otherExpenses?: number;
  pfDeduction?: number;
  esiDeduction?: number;
  otherDeductions?: number;
  advanceDeduction?: number;
  advanceTotalPaid?: number;
  advanceBalance?: number;
  grossSalary?: number;
  totalDeductions?: number;
  netPayable?: number;
  note?: string;
}

const inr = (v?: number) =>
  `₹${Math.round(Number(v || 0)).toLocaleString('en-IN')}`;

export const PremiumPayslipTemplate: React.FC<{ data: PremiumPayslipData }> = ({ data }) => {
  const daysLabel =
    data.payableDays !== undefined && data.totalDays !== undefined
      ? `${data.payableDays}/${data.totalDays} days`
      : '—';
  const otLabel = data.otHours !== undefined ? `${data.otHours} hrs` : '—';

  const allRows: Array<{ label: string; type: 'Earning' | 'Deduction'; qty: string; amount: number }> = [
    { label: 'Earned Salary', type: 'Earning', qty: daysLabel, amount: Number(data.earnedSalary || 0) },
    { label: 'Bonus', type: 'Earning', qty: '—', amount: Number(data.bonus || 0) },
    { label: 'OT Pay', type: 'Earning', qty: otLabel, amount: Number(data.overtimePay || 0) },
    { label: 'Other Expenses', type: 'Earning', qty: '—', amount: Number(data.otherExpenses || 0) },
    { label: 'PF', type: 'Deduction', qty: '—', amount: Number(data.pfDeduction || 0) },
    { label: 'ESI', type: 'Deduction', qty: '—', amount: Number(data.esiDeduction || 0) },
    { label: 'Other Deductions', type: 'Deduction', qty: '—', amount: Number(data.otherDeductions || 0) },
    { label: 'Advance', type: 'Deduction', qty: '—', amount: Number(data.advanceDeduction || 0) },
  ];
  const rows = allRows.filter((r) => r.amount > 0);

  // Use saved values directly (do not recalculate)
  const gross = Number(data.grossSalary ?? 0);
  const deductions = Number(data.totalDeductions ?? 0);
  const otherExpenses = Number(data.otherExpenses ?? 0);
  const net = Number(data.netPayable ?? 0);

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 794,
        margin: '0 auto',
        background: '#FFFFFF',
        fontFamily: "'Inter', 'Noto Sans', 'Segoe UI', sans-serif",
        color: '#334155',
        borderRadius: 6,
        overflow: 'hidden',
        boxShadow: '0 12px 36px rgba(15, 23, 42, 0.14)',
        fontVariantNumeric: 'tabular-nums',
        printColorAdjust: 'exact',
        WebkitPrintColorAdjust: 'exact',
      }}
    >
      {/* Curved Slate-Blue Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #4E60A6 0%, #3E4F8E 100%)',
          color: '#FFFFFF',
          padding: '30px 40px 58px',
          borderBottomLeftRadius: 36,
          borderBottomRightRadius: 36,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 6px)', gap: 5 }}>
              {Array.from({ length: 9 }).map((_, i) => (
                <span
                  key={i}
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: i % 2 === 0 ? '#E86B8A' : '#F28BA5',
                    display: 'block',
                  }}
                />
              ))}
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.06em', lineHeight: 1.1 }}>
                {data.companyName || 'IT ERP'}
              </div>
              <div style={{ fontSize: 10.5, letterSpacing: '0.14em', opacity: 0.85, marginTop: 3 }}>
                {data.companyTagline || 'SALARY PAYSLIP'}
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right', fontSize: 11.5, lineHeight: 1.55, opacity: 0.92 }}>
            <div style={{ fontWeight: 700, letterSpacing: '0.08em', marginBottom: 4 }}>CONTACT</div>
            <div>{data.companyAddress || 'Chennai, Tamil Nadu, India'}</div>
            {data.companyPhone && <div>{data.companyPhone}</div>}
            {data.companyEmail && <div>{data.companyEmail}</div>}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 28, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 4 }}>Employee</div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{data.employeeName}</div>
            <div style={{ fontSize: 12, opacity: 0.88 }}>
              {[data.empId, data.designation].filter(Boolean).join(' • ') || '—'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 32, textAlign: 'left' }}>
            <div>
              <div style={{ fontSize: 11, opacity: 0.78 }}>Salary Month</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>{data.month || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, opacity: 0.78 }}>Pay Date</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>
                {formatPayDateLabel({ status: data.status, disbursedAt: data.disbursedAt, payDate: data.payDate, month: data.month })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping Rounded Table Header Pill */}
      <div style={{ padding: '0 34px', marginTop: -28, position: 'relative', zIndex: 2 }}>
        <div
          style={{
            background: '#F1F5F9',
            borderRadius: 16,
            boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)',
            display: 'grid',
            gridTemplateColumns: '48px 1fr 100px 105px 120px',
            padding: '15px 20px',
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: '#334155',
          }}
        >
          <div>NO.</div>
          <div>DESCRIPTION</div>
          <div style={{ textAlign: 'center' }}>TYPE</div>
          <div style={{ textAlign: 'center' }}>DAYS/HOURS</div>
          <div style={{ textAlign: 'right' }}>AMOUNT</div>
        </div>
      </div>

      {/* Clean Borderless Rows (Zero rows hidden) */}
      <div style={{ padding: '14px 54px 18px' }}>
        {rows.length === 0 ? (
          <div style={{ padding: '18px 0', textAlign: 'center', color: '#94A3B8', fontSize: 12.5 }}>
            No non-zero payroll items
          </div>
        ) : (
          rows.map((r, idx) => (
            <div
              key={r.label}
              style={{
                display: 'grid',
                gridTemplateColumns: '48px 1fr 100px 105px 120px',
                padding: '12px 0',
                fontSize: 13,
                borderBottom: '1px solid #E2E8F0',
                alignItems: 'center',
              }}
            >
              <div style={{ color: '#64748B' }}>{idx + 1}.</div>
              <div style={{ fontWeight: 500, color: '#1E293B' }}>{r.label}</div>
              <div
                style={{
                  textAlign: 'center',
                  fontSize: 11,
                  fontWeight: 600,
                  color: r.type === 'Deduction' ? '#DC2626' : '#059669',
                }}
              >
                {r.type}
              </div>
              <div style={{ textAlign: 'center', fontSize: 12, color: '#64748B' }}>{r.qty}</div>
              <div style={{ textAlign: 'right', fontWeight: 600, color: r.type === 'Deduction' ? '#DC2626' : '#0F172A' }}>
                {r.type === 'Deduction' ? `-${inr(r.amount)}` : inr(r.amount)}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Bottom Summary & Bank/Advance Box */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '8px 40px 28px', gap: 28, flexWrap: 'wrap' }}>
        <div
          style={{
            flex: '1 1 260px',
            border: '1px solid #CBD5E1',
            borderRadius: 12,
            padding: '15px 18px',
            background: '#F8FAFC',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: '#334155', marginBottom: 7 }}>
            BANK DETAILS
          </div>
          <div style={{ fontSize: 12, lineHeight: 1.65, color: '#475569' }}>
            <div>Account No : <strong>{data.accountNo || '—'}</strong></div>
            <div>Account Name : <strong>{data.accountHolder || data.employeeName}</strong></div>
            <div>Bank Name : <strong>{data.bankName || '—'}</strong></div>
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: '#334155', marginTop: 12, marginBottom: 5 }}>
            ADVANCE
          </div>
          <div style={{ fontSize: 12, lineHeight: 1.65, color: '#475569' }}>
            <div>Total Paid : <strong>{inr(data.advanceTotalPaid)}</strong></div>
            <div>Balance : <strong>{inr(data.advanceBalance)}</strong></div>
          </div>
        </div>

        <div style={{ flex: '0 1 255px', fontSize: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px' }}>
            <span style={{ color: '#475569' }}>Gross</span>
            <span style={{ fontWeight: 600 }}>{inr(gross)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px' }}>
            <span style={{ color: '#475569' }}>Total Deductions</span>
            <span style={{ fontWeight: 600, color: '#DC2626' }}>-{inr(deductions)}</span>
          </div>
          {otherExpenses > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px' }}>
              <span style={{ color: '#475569' }}>Other Expenses</span>
              <span style={{ fontWeight: 600 }}>{inr(otherExpenses)}</span>
            </div>
          )}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#4E60A6',
              color: '#FFFFFF',
              borderRadius: 10,
              padding: '10px 18px',
              marginTop: 10,
              fontWeight: 700,
              fontSize: 14.5,
              boxShadow: '0 4px 12px rgba(78, 96, 166, 0.25)',
            }}
          >
            <span>Net Salary</span>
            <span>{inr(net)}</span>
          </div>

          <div style={{ textAlign: 'center', marginTop: 32, paddingTop: 8, borderTop: '1px solid #CBD5E1', fontSize: 11.5, color: '#475569', fontWeight: 600 }}>
            Authorised Sign
          </div>
          {data.disbursedAt && (
            <div style={{ textAlign: 'center', fontSize: 10.5, color: '#94A3B8', marginTop: 4 }}>
              Paid on {formatPayrollDate(data.disbursedAt)}
            </div>
          )}
        </div>
      </div>

      {/* Curved Footer Bar */}
      <div style={{ padding: '0 40px' }}>
        <div
          style={{
            background: '#4E60A6',
            color: '#FFFFFF',
            textAlign: 'center',
            padding: '10px 16px',
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            fontSize: 11.5,
            fontWeight: 500,
          }}
        >
          Thank you for your contribution
        </div>
      </div>
    </div>
  );
};

export default PremiumPayslipTemplate;
