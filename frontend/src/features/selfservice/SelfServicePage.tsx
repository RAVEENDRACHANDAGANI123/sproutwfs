import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, UserCheck } from 'lucide-react';
import { PayslipModal } from '@/features/payroll/PayslipModal';
import { employeesApi, leaveApi, payrollApi } from '@/lib/api';
import type { LeaveType, PayrollRun } from '@/types/hr';

export const SelfServicePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [leaveType, setLeaveType] = useState<LeaveType>('CASUAL');
  const [startDate, setStartDate] = useState('2026-12-28');
  const [endDate, setEndDate] = useState('2026-12-29');
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);

  const profileQuery = useQuery({
    queryKey: ['my-employee-profile'],
    queryFn: employeesApi.me,
    retry: false,
  });

  const leaveQuery = useQuery({
    queryKey: ['my-leave-requests'],
    queryFn: leaveApi.listRequests,
    enabled: Boolean(profileQuery.data),
  });

  const payslipsQuery = useQuery({
    queryKey: ['my-payroll-runs'],
    queryFn: payrollApi.myRuns,
    enabled: Boolean(profileQuery.data),
  });

  const applyLeaveMutation = useMutation({
    mutationFn: leaveApi.createRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-leave-requests'] });
      setReason('');
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  if (profileQuery.isLoading) {
    return (
      <div className="text-sm text-slate-500">Loading your HR profile...</div>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        No employee directory record is linked to your account yet. Ask an HR
        Manager to link your email in Employee Directory.
      </div>
    );
  }

  const emp = profileQuery.data;
  const empLabel = `${emp.first_name} ${emp.last_name} (${emp.employee_code})`;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              {emp.first_name} {emp.last_name}
            </h1>
            <p className="text-sm text-slate-500">
              {emp.employee_code} &bull; {emp.designation} &bull; {emp.location}{' '}
              ({emp.work_mode})
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          {emp.status}
        </span>
      </div>

      {/* Submit Self-Service Leave */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setErrorMsg(null);
          applyLeaveMutation.mutate({
            employee_id: emp.id,
            leave_type: leaveType,
            start_date: startDate,
            end_date: endDate,
            reason,
          });
        }}
        className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="font-bold text-slate-900">Request Time Off</h2>
        {errorMsg && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
            {errorMsg}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value as LeaveType)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="CASUAL">CASUAL</option>
            <option value="SICK">SICK</option>
            <option value="EARNED">EARNED</option>
            <option value="UNPAID">UNPAID</option>
          </select>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            required
            minLength={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for leave"
            className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={applyLeaveMutation.isPending}
            className="px-4 py-2 text-sm font-semibold bg-brand-500 text-white rounded-lg hover:bg-brand-600"
          >
            {applyLeaveMutation.isPending ? 'Submitting...' : 'Apply Leave'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 font-bold text-slate-900">
            My Leave History
          </div>
          <div className="divide-y divide-slate-100">
            {(leaveQuery.data ?? []).map((item) => (
              <div
                key={item.id}
                className="px-6 py-3.5 flex items-center justify-between text-sm"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {item.leave_type} ({item.days_count}d)
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.start_date} → {item.end_date} &bull; {item.reason}
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 font-bold text-slate-900">
            My Monthly Payslips
          </div>
          <div className="divide-y divide-slate-100">
            {(payslipsQuery.data ?? []).map((run) => (
              <div
                key={run.id}
                className="px-6 py-3.5 flex items-center justify-between text-sm"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {run.pay_month} — Net ₹
                    {run.net_salary.toLocaleString('en-IN')}
                  </div>
                  <div className="text-xs text-slate-500">
                    Gross ₹{run.gross_salary.toLocaleString('en-IN')} &bull;{' '}
                    {run.status}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRun(run)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>View Payslip</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {selectedRun && (
        <PayslipModal
          run={selectedRun}
          employeeLabel={empLabel}
          onClose={() => setSelectedRun(null)}
        />
      )}
    </div>
  );
};
