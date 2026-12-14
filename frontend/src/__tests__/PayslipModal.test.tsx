import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PayslipModal } from '@/features/payroll/PayslipModal';
import type { PayrollRun } from '@/types/hr';

const sampleRun: PayrollRun = {
  id: 'run-1',
  employee_id: 'emp-1',
  pay_month: '2026-12',
  gross_salary: 70000,
  pf_deduction: 1800,
  esi_deduction: 0,
  pt_deduction: 200,
  tds_deduction: 2500,
  total_deductions: 4500,
  net_salary: 65500,
  status: 'PROCESSED',
  created_at: '2026-12-14T00:00:00Z',
  updated_at: '2026-12-14T00:00:00Z',
};

describe('PayslipModal', () => {
  it('renders salary deductions, net pay, and triggers close/print handlers', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      <PayslipModal
        run={sampleRun}
        employeeLabel="Ananya Sample (EMP-001)"
        onClose={onClose}
      />
    );

    expect(screen.getByText('Pay Period: 2026-12')).toBeInTheDocument();
    expect(screen.getByText('Ananya Sample (EMP-001)')).toBeInTheDocument();
    expect(screen.getByText('₹65,500')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /print/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /close payslip/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    printSpy.mockRestore();
  });
});
