import React from 'react';
import { Printer, X } from 'lucide-react';
import type { PayrollRun } from '@/types/hr';

interface PayslipModalProps {
  run: PayrollRun;
  employeeLabel: string;
  onClose: () => void;
}

export const PayslipModal: React.FC<PayslipModalProps> = ({
  run,
  employeeLabel,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payslipTitle"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Sprout Workforce Solutions — Payslip
            </p>
            <h3
              id="payslipTitle"
              className="text-xl font-extrabold text-slate-900 mt-1"
            >
              Pay Period: {run.pay_month}
            </h3>
            <p className="text-sm text-slate-600 mt-0.5">{employeeLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payslip"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-600 font-medium">Gross Salary</span>
            <span className="font-bold text-slate-900">
              ₹{run.gross_salary.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between py-1 text-slate-600">
            <span>Provident Fund (EPF)</span>
            <span>- ₹{run.pf_deduction.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between py-1 text-slate-600">
            <span>Employee State Insurance (ESIC)</span>
            <span>- ₹{run.esi_deduction.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between py-1 text-slate-600">
            <span>Professional Tax (PT)</span>
            <span>- ₹{run.pt_deduction.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between py-1 text-slate-600 border-b border-slate-100 pb-2">
            <span>Tax Deducted at Source (TDS)</span>
            <span>- ₹{run.tds_deduction.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between py-1 text-slate-700 font-semibold">
            <span>Total Deductions</span>
            <span>₹{run.total_deductions.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between items-center bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 mt-2">
            <span className="font-bold text-emerald-900">Net Take-Home Pay</span>
            <span className="text-xl font-extrabold text-emerald-700">
              ₹{run.net_salary.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            Status: {run.status}
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-500 text-white text-sm font-semibold hover:bg-brand-600 transition"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
