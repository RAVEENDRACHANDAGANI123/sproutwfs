import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, CalendarPlus, Mail, Plus, Users } from 'lucide-react';
import type { ActiveNavTab } from '@/components/layout/AppShell';
import { recruitmentApi } from '@/lib/api';
import type {
  ApplicationStage,
  CandidateApplication,
  InquiryStatus,
  JobStatus,
  WorkMode,
} from '@/types/hr';

const STAGES: ApplicationStage[] = [
  'APPLIED',
  'SCREENED',
  'INTERVIEW',
  'OFFER',
  'HIRED',
  'REJECTED',
];

const JOB_STATUSES: JobStatus[] = ['OPEN', 'PAUSED', 'DRAFT', 'CLOSED'];
const INQUIRY_STATUSES: InquiryStatus[] = ['NEW', 'IN_PROGRESS', 'RESOLVED'];

export const RecruitmentDashboard: React.FC<{ activeTab: ActiveNavTab }> = ({
  activeTab,
}) => {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState('Software & Technology');
  const [location, setLocation] = useState('Remote');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [experienceRange, setExperienceRange] = useState('3-5 yrs');
  const [summary, setSummary] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [interviewTarget, setInterviewTarget] =
    useState<CandidateApplication | null>(null);
  const [roundName, setRoundName] = useState('Technical Round 1');
  const [interviewerName, setInterviewerName] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [meetingLink, setMeetingLink] = useState('');

  const statsQuery = useQuery({
    queryKey: ['ats-stats'],
    queryFn: recruitmentApi.getStats,
  });

  const jobsQuery = useQuery({
    queryKey: ['ats-jobs'],
    queryFn: recruitmentApi.listJobs,
  });

  const appsQuery = useQuery({
    queryKey: ['ats-applications'],
    queryFn: recruitmentApi.listApplications,
  });

  const inquiriesQuery = useQuery({
    queryKey: ['ats-inquiries'],
    queryFn: recruitmentApi.listInquiries,
  });

  const createJobMutation = useMutation({
    mutationFn: recruitmentApi.createJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ats-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['ats-stats'] });
      setShowCreate(false);
      setTitle('');
      setSummary('');
      setFormError(null);
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const updateJobStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: JobStatus }) =>
      recruitmentApi.updateJobStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ats-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['ats-stats'] });
    },
  });

  const updateStageMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: ApplicationStage }) =>
      recruitmentApi.updateApplicationStage(id, stage),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ats-applications'] });
      queryClient.invalidateQueries({ queryKey: ['ats-stats'] });
    },
  });

  const scheduleInterviewMutation = useMutation({
    mutationFn: ({
      applicationId,
    }: {
      applicationId: string;
    }) =>
      recruitmentApi.scheduleInterview(applicationId, {
        round_name: roundName,
        interviewer_name: interviewerName,
        scheduled_at: new Date(scheduledAt).toISOString(),
        meeting_link: meetingLink || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ats-applications'] });
      queryClient.invalidateQueries({ queryKey: ['ats-stats'] });
      setInterviewTarget(null);
      setInterviewerName('');
      setScheduledAt('');
      setMeetingLink('');
    },
  });

  const updateInquiryMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: InquiryStatus }) =>
      recruitmentApi.updateInquiryStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ats-inquiries'] });
    },
  });

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    createJobMutation.mutate({
      title,
      domain,
      company_type: 'Sprout Client Partner',
      location,
      work_mode: workMode,
      experience_range: experienceRange,
      summary,
      responsibilities: ['Collaborate across engineering/product deliverables'],
      requirements: [`${experienceRange} experience in ${domain}`],
      status: 'OPEN',
      openings_count: 1,
    });
  };

  if (statsQuery.isError || jobsQuery.isError || appsQuery.isError) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        Your current account role may not have ATS management permissions, or the
        backend server is offline. Sign in with a Recruiter / HR Manager / Super
        Admin account to access ATS data.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Recruitment &amp; Client Inquiries
          </h1>
          <p className="text-sm text-slate-500">
            Manage open job requisitions, interview rounds, candidate stages,
            and incoming client enquiries.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 transition"
        >
          <Plus className="w-4 h-4" />
          <span>New Requisition</span>
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Total Requisitions</span>
            <Briefcase className="w-4 h-4 text-brand-500" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {statsQuery.data?.total_jobs ?? '—'}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Open Vacancies</span>
            <Briefcase className="w-4 h-4 text-sprout-500" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-sprout-600">
            {statsQuery.data?.open_jobs ?? '—'}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Candidates</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {statsQuery.data?.total_applications ?? '—'}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Website Inquiries</span>
            <Mail className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {inquiriesQuery.data?.length ?? '—'}
          </div>
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateJob}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Create Job Requisition
          </h2>
          {formError && (
            <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Role title (e.g. Senior FastAPI Engineer)"
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Domain"
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
                <option value="Work from office">Work from office</option>
              </select>
              <input
                type="text"
                required
                value={experienceRange}
                onChange={(e) => setExperienceRange(e.target.value)}
                placeholder="Exp (e.g. 3-5 yrs)"
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <textarea
            required
            minLength={10}
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Role summary and core objective (min 10 chars)"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createJobMutation.isPending}
              className="px-4 py-2 text-sm font-semibold bg-brand-500 text-white rounded-lg hover:bg-brand-600 disabled:opacity-50"
            >
              {createJobMutation.isPending ? 'Saving...' : 'Publish Requisition'}
            </button>
          </div>
        </form>
      )}

      {(activeTab === 'overview' || activeTab === 'jobs') && (
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Job Requisitions</h2>
            <span className="text-xs text-slate-500">
              {jobsQuery.data?.length ?? 0} total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Code</th>
                  <th className="px-6 py-3">Role Title</th>
                  <th className="px-6 py-3">Location</th>
                  <th className="px-6 py-3">Work Mode</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(jobsQuery.data ?? []).map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-500">
                      {job.code}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-slate-900">
                      {job.title}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {job.location}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {job.work_mode}
                    </td>
                    <td className="px-6 py-3.5">
                      <select
                        value={job.status}
                        onChange={(e) =>
                          updateJobStatusMutation.mutate({
                            id: job.id,
                            status: e.target.value as JobStatus,
                          })
                        }
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        {JOB_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {(activeTab === 'overview' || activeTab === 'candidates') && (
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Candidate Applications</h2>
            <span className="text-xs text-slate-500">
              {appsQuery.data?.length ?? 0} total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Candidate</th>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">City</th>
                  <th className="px-6 py-3">Stage</th>
                  <th className="px-6 py-3">Interview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(appsQuery.data ?? []).map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3.5 font-semibold text-slate-900">
                      {app.full_name}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{app.email}</td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {app.current_city}
                    </td>
                    <td className="px-6 py-3.5">
                      <select
                        value={app.stage}
                        onChange={(e) =>
                          updateStageMutation.mutate({
                            id: app.id,
                            stage: e.target.value as ApplicationStage,
                          })
                        }
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        {STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-3.5">
                      <button
                        type="button"
                        onClick={() => setInterviewTarget(app)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>Schedule</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {interviewTarget && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              scheduleInterviewMutation.mutate({
                applicationId: interviewTarget.id,
              });
            }}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Schedule Interview — {interviewTarget.full_name}
            </h3>
            <input
              type="text"
              required
              value={roundName}
              onChange={(e) => setRoundName(e.target.value)}
              placeholder="Round name"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={interviewerName}
              onChange={(e) => setInterviewerName(e.target.value)}
              placeholder="Interviewer name"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="datetime-local"
              required
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="Meeting URL (optional)"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInterviewTarget(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={scheduleInterviewMutation.isPending}
                className="px-4 py-2 text-sm font-semibold bg-brand-500 text-white rounded-lg hover:bg-brand-600"
              >
                {scheduleInterviewMutation.isPending
                  ? 'Scheduling...'
                  : 'Confirm Slot'}
              </button>
            </div>
          </form>
        </div>
      )}

      {(activeTab === 'overview' || activeTab === 'inquiries') && (
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Website Inquiries</h2>
            <span className="text-xs text-slate-500">
              {inquiriesQuery.data?.length ?? 0} total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-6 py-3">Organisation / Service</th>
                  <th className="px-6 py-3">Message</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(inquiriesQuery.data ?? []).map((inq) => (
                  <tr key={inq.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {inq.first_name} {inq.last_name}
                      </div>
                      <div className="text-xs text-slate-500">{inq.email}</div>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      <div>{inq.company || 'Individual'}</div>
                      <div className="text-xs text-slate-400">
                        {inq.service || inq.enquiry_type}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 max-w-md truncate">
                      {inq.message}
                    </td>
                    <td className="px-6 py-3.5">
                      <select
                        value={inq.status}
                        onChange={(e) =>
                          updateInquiryMutation.mutate({
                            id: inq.id,
                            status: e.target.value as InquiryStatus,
                          })
                        }
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        {INQUIRY_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
