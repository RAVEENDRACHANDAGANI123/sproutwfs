import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { employeesApi, leaveApi } from '@/lib/api';
import type { LeaveStatus, LeaveType } from '@/types/hr';

export const LeavePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [employeeId, setEmployeeId] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveType>('CASUAL');
  const [startDate, setStartDate] = useState('2026-12-28');
  const [endDate, setEndDate] = useState('2026-12-29');
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const employeesQuery = useQuery({
    queryKey: ['employees'],
    queryFn: employeesApi.listEmployees,
  });

  const leaveQuery = useQuery({
    queryKey: ['leave-requests'],
    queryFn: leaveApi.listRequests,
  });

  const createMutation = useMutation({
    mutationFn: leaveApi.createRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
      setReason('');
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: LeaveStatus }) =>
      leaveApi.reviewRequest(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
    },
  });

  const empNameById = new Map(
    (employeesQuery.data ?? []).map((e) => [
      e.id,
      `${e.first_name} ${e.last_name} (${e.employee_code})`,
    ])
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) return;
    setErrorMsg(null);
    createMutation.mutate({
      employee_id: employeeId,
      leave_type: leaveType,
      start_date: startDate,
      end_date: endDate,
      reason,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Leave &amp; Attendance
        </h1>
        <p className="text-sm text-slate-500">
          Submit employee leave requests and review pending approvals.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="font-bold text-slate-900">Apply Leave</h2>
        {errorMsg && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
            {errorMsg}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <select
            required
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Select Employee</option>
            {(employeesQuery.data ?? []).map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.first_name} {emp.last_name} ({emp.employee_code})
              </option>
            ))}
          </select>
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
            placeholder="Leave reason"
            className="flex-1 min-w-[240px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="px-4 py-2 text-sm font-semibold bg-brand-500 text-white rounded-lg hover:bg-brand-600"
          >
            {createMutation.isPending ? 'Submitting...' : 'Submit Leave Request'}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">Employee</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Dates (Days)</th>
                <th className="px-6 py-3">Reason</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(leaveQuery.data ?? []).map((req) => (
                <tr key={req.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3.5 font-semibold text-slate-900">
                    {empNameById.get(req.employee_id) || req.employee_id}
                  </td>
                  <td className="px-6 py-3.5 text-slate-600">
                    {req.leave_type}
                  </td>
                  <td className="px-6 py-3.5 text-slate-600">
                    {req.start_date} → {req.end_date} ({req.days_count}d)
                  </td>
                  <td className="px-6 py-3.5 text-slate-600">{req.reason}</td>
                  <td className="px-6 py-3.5 font-semibold text-xs">
                    <span
                      className={`px-2.5 py-1 rounded-full ${
                        req.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : req.status === 'REJECTED'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="px-6 py-3.5">
                    {req.status === 'PENDING' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            reviewMutation.mutate({
                              id: req.id,
                              status: 'APPROVED',
                            })
                          }
                          className="p-1.5 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          title="Approve"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            reviewMutation.mutate({
                              id: req.id,
                              status: 'REJECTED',
                            })
                          }
                          className="p-1.5 rounded-md bg-red-50 text-red-700 hover:bg-red-100"
                          title="Reject"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
