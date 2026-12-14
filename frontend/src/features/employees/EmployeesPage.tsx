import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Plus } from 'lucide-react';
import { employeesApi } from '@/lib/api';
import { downloadCsv } from '@/lib/csv';
import type { EmployeeStatus, EmploymentType } from '@/types/hr';

const EMPLOYEE_STATUSES: EmployeeStatus[] = ['ACTIVE', 'ON_LEAVE', 'EXITED'];

export const EmployeesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [location, setLocation] = useState('Pune, Maharashtra');
  const [joiningDate, setJoiningDate] = useState('2026-12-01');
  const [employmentType, setEmploymentType] =
    useState<EmploymentType>('FULL_TIME');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: employeesApi.listDepartments,
  });

  const employeesQuery = useQuery({
    queryKey: ['employees'],
    queryFn: employeesApi.listEmployees,
  });

  const createMutation = useMutation({
    mutationFn: employeesApi.createEmployee,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      setShowAdd(false);
      setFirstName('');
      setLastName('');
      setWorkEmail('');
      setDesignation('');
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: EmployeeStatus }) =>
      employeesApi.updateEmployeeStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] }),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    createMutation.mutate({
      first_name: firstName,
      last_name: lastName,
      work_email: workEmail,
      designation,
      department_id: departmentId || null,
      employment_type: employmentType,
      work_mode: 'Hybrid',
      location,
      joining_date: joiningDate,
    });
  };

  const deptNameById = new Map(
    (departmentsQuery.data ?? []).map((d) => [d.id, d.name])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Employee Directory
          </h1>
          <p className="text-sm text-slate-500">
            Manage core HR employee records, departments, and lifecycle status.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'sprout_employees.csv',
                ['Code', 'Name', 'Email', 'Designation', 'Location', 'Status'],
                (employeesQuery.data ?? []).map((emp) => [
                  emp.employee_code,
                  `${emp.first_name} ${emp.last_name}`,
                  emp.work_email,
                  emp.designation,
                  emp.location,
                  emp.status,
                ])
              )
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((p) => !p)}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <h2 className="font-bold text-slate-900">New Employee Record</h2>
          {errorMsg && (
            <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
              {errorMsg}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              value={workEmail}
              onChange={(e) => setWorkEmail(e.target.value)}
              placeholder="Work email"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="Designation"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">— Select Department —</option>
              {(departmentsQuery.data ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              value={employmentType}
              onChange={(e) =>
                setEmploymentType(e.target.value as EmploymentType)
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="FULL_TIME">FULL_TIME</option>
              <option value="CONTRACT">CONTRACT</option>
              <option value="INTERN">INTERN</option>
            </select>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City / Location"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="date"
              required
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-600 rounded-lg hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-2 text-sm font-semibold bg-brand-500 text-white rounded-lg hover:bg-brand-600"
            >
              {createMutation.isPending ? 'Saving...' : 'Create Employee'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">Code</th>
                <th className="px-6 py-3">Name &amp; Email</th>
                <th className="px-6 py-3">Designation</th>
                <th className="px-6 py-3">Department</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(employeesQuery.data ?? []).map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-500">
                    {emp.employee_code}
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="font-semibold text-slate-900">
                      {emp.first_name} {emp.last_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {emp.work_email}
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-slate-600">
                    {emp.designation}
                  </td>
                  <td className="px-6 py-3.5 text-slate-600">
                    {(emp.department_id &&
                      deptNameById.get(emp.department_id)) ||
                      '—'}
                  </td>
                  <td className="px-6 py-3.5">
                    <select
                      value={emp.status}
                      onChange={(e) =>
                        statusMutation.mutate({
                          id: emp.id,
                          status: e.target.value as EmployeeStatus,
                        })
                      }
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                    >
                      {EMPLOYEE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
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
