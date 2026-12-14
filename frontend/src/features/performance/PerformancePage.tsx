import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { employeesApi, performanceApi } from '@/lib/api';

export const PerformancePage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [employeeId, setEmployeeId] = useState('');
  const [reviewCycle, setReviewCycle] = useState('2026-Q4');
  const [rating, setRating] = useState('4');
  const [goalsSummary, setGoalsSummary] = useState('');
  const [strengths, setStrengths] = useState('');
  const [areasForGrowth, setAreasForGrowth] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const employeesQuery = useQuery({
    queryKey: ['employees'],
    queryFn: employeesApi.listEmployees,
  });

  const reviewsQuery = useQuery({
    queryKey: ['performance-reviews'],
    queryFn: performanceApi.listReviews,
  });

  const createMutation = useMutation({
    mutationFn: performanceApi.createReview,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['performance-reviews'] });
      setGoalsSummary('');
      setStrengths('');
      setAreasForGrowth('');
      setErrorMsg(null);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const acknowledgeMutation = useMutation({
    mutationFn: performanceApi.acknowledgeReview,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['performance-reviews'] }),
  });

  const empNameById = new Map(
    (employeesQuery.data ?? []).map((e) => [
      e.id,
      `${e.first_name} ${e.last_name} (${e.employee_code})`,
    ])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Performance &amp; Goal Reviews
        </h1>
        <p className="text-sm text-slate-500">
          Conduct quarterly evaluations, share goal feedback, and track
          employee acknowledgements.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!employeeId) return;
          setErrorMsg(null);
          createMutation.mutate({
            employee_id: employeeId,
            review_cycle: reviewCycle,
            reviewer_name: user?.full_name || 'HR Manager',
            rating: Number(rating),
            goals_summary: goalsSummary,
            strengths: strengths || undefined,
            areas_for_growth: areasForGrowth || undefined,
            status: 'SHARED',
          });
        }}
        className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="font-bold text-slate-900">Record Evaluation</h2>
        {errorMsg && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
            {errorMsg}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            required
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Select Employee</option>
            {(employeesQuery.data ?? []).map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.first_name} {emp.last_name} ({emp.employee_code})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={reviewCycle}
            onChange={(e) => setReviewCycle(e.target.value)}
            placeholder="Cycle (e.g. 2026-Q4)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="5">5 / 5 — Exceptional</option>
            <option value="4">4 / 5 — Exceeds Expectations</option>
            <option value="3">3 / 5 — Meets Expectations</option>
            <option value="2">2 / 5 — Needs Focus</option>
            <option value="1">1 / 5 — Unsatisfactory</option>
          </select>
        </div>

        <textarea
          required
          minLength={5}
          rows={2}
          value={goalsSummary}
          onChange={(e) => setGoalsSummary(e.target.value)}
          placeholder="Key goals achieved & impact summary"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            value={strengths}
            onChange={(e) => setStrengths(e.target.value)}
            placeholder="Key strengths (optional)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={areasForGrowth}
            onChange={(e) => setAreasForGrowth(e.target.value)}
            placeholder="Growth areas (optional)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={createMutation.isPending}
          className="px-4 py-2 text-sm font-semibold bg-brand-500 text-white rounded-lg hover:bg-brand-600"
        >
          {createMutation.isPending ? 'Sharing...' : 'Share Performance Review'}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4">
        {(reviewsQuery.data ?? []).map((rev) => (
          <div
            key={rev.id}
            className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-start justify-between gap-4"
          >
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-brand-500" />
                <span className="font-bold text-slate-900">
                  {empNameById.get(rev.employee_id) || rev.employee_id}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {rev.review_cycle} &bull; Rating {rev.rating}/5
                </span>
              </div>
              <p className="text-sm text-slate-700">{rev.goals_summary}</p>
              {rev.strengths && (
                <p className="text-xs text-slate-500">
                  <strong>Strengths:</strong> {rev.strengths}
                </p>
              )}
              {rev.areas_for_growth && (
                <p className="text-xs text-slate-500">
                  <strong>Growth:</strong> {rev.areas_for_growth}
                </p>
              )}
              <p className="text-xs text-slate-400">
                Reviewed by {rev.reviewer_name}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  rev.status === 'ACKNOWLEDGED'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-blue-50 text-blue-700'
                }`}
              >
                {rev.status}
              </span>
              {rev.status === 'SHARED' && (
                <button
                  type="button"
                  onClick={() => acknowledgeMutation.mutate(rev.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Acknowledge</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
