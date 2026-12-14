import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileText } from 'lucide-react';
import { PayslipModal } from '@/features/payroll/PayslipModal';
import { employeesApi, payrollApi } from '@/lib/api';
import { downloadCsv } from '@/lib/csv';
import type { PayrollRun, PayrollStatus } from '@/types/hr';

const PAYROLL_STATUSES: PayrollStatus[] = ['DRAFT', 'PROCESSED', 'PAID'];

export const PayrollPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [employeeId, setEmployeeId] = useState('');
  const [payMonth, setPayMonth] = useState('2026-12');
  const [basicSalary, setBasicSalary] = useState('40000');
  const [hra, setHra] = useState('16000');
  const [specialAllowance, setSpecialAllowance] = useState('14000');
  const [pfEnabled, setPfEnabled] = useState(true);
  const [esiEnabled, setEsiEnabled] = useState(false);
  const [professionalTax, setProfessionalTax] = useState('200');
  const [tdsMonthly, setTdsMonthly] = useState('2500');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);

  const employeesQuery = useQuery({
    queryKey: ['employees'],
    queryFn: employeesApi.listEmployees,
  });

  const runsQuery = useQuery({
    queryKey: ['payroll-runs'],
    queryFn: payrollApi.listRuns,
  });

  const upsertMutation = useMutation({
    mutationFn: payrollApi.upsertStructure,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-runs'] });
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const generateMutation = useMutation({
    mutationFn: ({ id, month }: { id: string; month: string }) =>
      payrollApi.generateRun(id, month),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-runs'] });
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PayrollStatus }) =>
      payrollApi.updateRunStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-runs'] });
    },
  });

  const empNameById = new Map(
    (employeesQuery.data ?? []).map((e) => [
      e.id,
      `${e.first_name} ${e.last_name} (${e.employee_code})`,
    ])
  );

  if (runsQuery.isError) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Payroll configuration and monthly runs are restricted to HR Managers and
        Super Admins.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Payroll &amp; Indian Statutory Compliance
        </h1>
        <p className="text-sm text-slate-500">
          Configure salary structures and generate monthly EPF, ESIC, PT, and
          TDS calculations.
        </p>
      </div>

      {errorMsg && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!employeeId) return;
            upsertMutation.mutate({
              employee_id: employeeId,
              basic_salary: Number(basicSalary),
              hra: Number(hra),
              special_allowance: Number(specialAllowance),
              pf_enabled: pfEnabled,
              esi_enabled: esiEnabled,
              professional_tax: Number(professionalTax),
              tds_monthly: Number(tdsMonthly),
            });
          }}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <h2 className="font-bold text-slate-900">
            1. Configure Salary Structure
          </h2>
          <select
            required
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Select Employee</option>
            {(employeesQuery.data ?? []).map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.first_name} {emp.last_name} ({emp.employee_code})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Basic (INR)
              </label>
              <input
                type="number"
                required
                value={basicSalary}
                onChange={(e) => setBasicSalary(e.target.value)}
                className="w-full mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                HRA (INR)
              </label>
              <input
                type="number"
                required
                value={hra}
                onChange={(e) => setHra(e.target.value)}
                className="w-full mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Special Allow.
              </label>
              <input
                type="number"
                required
                value={specialAllowance}
                onChange={(e) => setSpecialAllowance(e.target.value)}
                className="w-full mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Prof. Tax (PT)
              </label>
              <input
                type="number"
                required
                value={professionalTax}
                onChange={(e) => setProfessionalTax(e.target.value)}
                className="w-full mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Monthly TDS
              </label>
              <input
                type="number"
                required
                value={tdsMonthly}
                onChange={(e) => setTdsMonthly(e.target.value)}
                className="w-full mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={pfEnabled}
                onChange={(e) => setPfEnabled(e.target.checked)}
              />
              <span>EPF Enabled (12%)</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={esiEnabled}
                onChange={(e) => setEsiEnabled(e.target.checked)}
              />
              <span>ESIC Enabled (&le; ₹21,000)</span>
            </label>
          </div>
          <button
            type="submit"
            disabled={upsertMutation.isPending}
            className="px-4 py-2 text-sm font-semibold bg-brand-500 text-white rounded-lg hover:bg-brand-600"
          >
            {upsertMutation.isPending ? 'Saving...' : 'Save Salary Structure'}
          </button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!employeeId) return;
            generateMutation.mutate({ id: employeeId, month: payMonth });
          }}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <h2 className="font-bold text-slate-900">
            2. Generate Monthly Payroll Run
          </h2>
          <p className="text-sm text-slate-500">
            Select an employee above and target month (`YYYY-MM`) to calculate
            statutory deductions and net pay.
          </p>
          <input
            type="text"
            required
            pattern="^\d{4}-(0[1-9]|1[0-2])$"
            value={payMonth}
            onChange={(e) => setPayMonth(e.target.value)}
            placeholder="YYYY-MM"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={!employeeId || generateMutation.isPending}
            className="px-4 py-2 text-sm font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
          >
            {generateMutation.isPending
              ? 'Calculating...'
              : 'Run Monthly Payroll'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Monthly Payroll Runs</h2>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'sprout_payroll_runs.csv',
                ['Employee', 'Month', 'Gross', 'PF', 'ESI', 'PT', 'TDS', 'Net', 'Status'],
                (runsQuery.data ?? []).map((r) => [
                  empNameById.get(r.employee_id) || r.employee_id,
                  r.pay_month,
                  r.gross_salary,
                  r.pf_deduction,
                  r.esi_deduction,
                  r.pt_deduction,
                  r.tds_deduction,
                  r.net_salary,
                  r.status,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">Employee</th>
                <th className="px-6 py-3">Month</th>
                <th className="px-6 py-3">Gross</th>
                <th className="px-6 py-3">PF / ESI / PT / TDS</th>
                <th className="px-6 py-3">Net Pay</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(runsQuery.data ?? []).map((run) => (
                <tr key={run.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3.5 font-semibold text-slate-900">
                    {empNameById.get(run.employee_id) || run.employee_id}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                    {run.pay_month}
                  </td>
                  <td className="px-6 py-3.5 font-semibold">
                    ₹{run.gross_salary.toLocaleString('en-IN')}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">
                    PF ₹{run.pf_deduction} &bull; ESI ₹{run.esi_deduction}{' '}
                    &bull; PT ₹{run.pt_deduction} &bull; TDS ₹{run.tds_deduction}
                  </td>
                  <td className="px-6 py-3.5 font-bold text-emerald-700">
                    ₹{run.net_salary.toLocaleString('en-IN')}
                  </td>
                  <td className="px-6 py-3.5">
                    <select
                      value={run.status}
                      onChange={(e) =>
                        statusMutation.mutate({
                          id: run.id,
                          status: e.target.value as PayrollStatus,
                        })
                      }
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                    >
                      {PAYROLL_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-3.5">
                    <button
                      type="button"
                      onClick={() => setSelectedRun(run)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Slip</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRun && (
        <PayslipModal
          run={selectedRun}
          employeeLabel={
            empNameById.get(selectedRun.employee_id) || selectedRun.employee_id
          }
          onClose={() => setSelectedRun(null)}
        />
      )}
    </div>
  );
};
