import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Plus, Sparkles, Square } from 'lucide-react';
import { employeesApi, onboardingApi } from '@/lib/api';
import type { OnboardingCategory } from '@/types/hr';

export const OnboardingPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<OnboardingCategory>('DOCUMENTATION');
  const [dueDate, setDueDate] = useState('2027-01-20');

  const employeesQuery = useQuery({
    queryKey: ['employees'],
    queryFn: employeesApi.listEmployees,
  });

  const tasksQuery = useQuery({
    queryKey: ['onboarding-tasks', selectedEmpId],
    queryFn: () => onboardingApi.listTasks(selectedEmpId || undefined),
  });

  const generateKitMutation = useMutation({
    mutationFn: (employeeId: string) =>
      onboardingApi.generateDefaultChecklist(employeeId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['onboarding-tasks'] }),
  });

  const createTaskMutation = useMutation({
    mutationFn: onboardingApi.createTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboarding-tasks'] });
      setTitle('');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      onboardingApi.updateTask(id, completed),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['onboarding-tasks'] }),
  });

  const empNameById = new Map(
    (employeesQuery.data ?? []).map((e) => [
      e.id,
      `${e.first_name} ${e.last_name} (${e.employee_code})`,
    ])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            New-Hire Onboarding Checklists
          </h1>
          <p className="text-sm text-slate-500">
            Track documentation, IT access, policy sign-offs, and orientation
            milestones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Employees</option>
            {(employeesQuery.data ?? []).map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.first_name} {emp.last_name} ({emp.employee_code})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!selectedEmpId || generateKitMutation.isPending}
            onClick={() => generateKitMutation.mutate(selectedEmpId)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Standard Kit</span>
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!selectedEmpId) return;
          createTaskMutation.mutate({
            employee_id: selectedEmpId,
            title,
            category,
            due_date: dueDate,
          });
        }}
        className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap gap-3 items-center"
      >
        <input
          type="text"
          required
          minLength={3}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            selectedEmpId
              ? 'Custom onboarding task title...'
              : 'Select an employee above to add a task...'
          }
          className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as OnboardingCategory)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="DOCUMENTATION">DOCUMENTATION</option>
          <option value="IT_ACCESS">IT_ACCESS</option>
          <option value="POLICY">POLICY</option>
          <option value="ORIENTATION">ORIENTATION</option>
        </select>
        <input
          type="date"
          required
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={!selectedEmpId || createTaskMutation.isPending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Add Task</span>
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {(tasksQuery.data ?? []).map((task) => (
          <div
            key={task.id}
            className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50"
          >
            <button
              type="button"
              onClick={() =>
                toggleMutation.mutate({
                  id: task.id,
                  completed: !task.is_completed,
                })
              }
              className="flex items-start gap-3 text-left flex-1"
            >
              {task.is_completed ? (
                <CheckSquare className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              ) : (
                <Square className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
              )}
              <div>
                <div
                  className={`font-semibold text-sm ${
                    task.is_completed
                      ? 'line-through text-slate-400'
                      : 'text-slate-900'
                  }`}
                >
                  {task.title}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {empNameById.get(task.employee_id) || task.employee_id} &bull;{' '}
                  {task.category} &bull; Due {task.due_date}
                </div>
              </div>
            </button>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                task.is_completed
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {task.is_completed ? 'COMPLETED' : 'PENDING'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
