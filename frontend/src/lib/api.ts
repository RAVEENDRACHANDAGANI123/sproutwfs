import type {
  ApplicationStage,
  CandidateApplication,
  Department,
  Employee,
  EmployeeCreateInput,
  EmployeeStatus,
  InquiryStatus,
  InterviewSchedule,
  JobCreateInput,
  JobRequisition,
  JobStatus,
  LeaveRequest,
  LeaveStatus,
  LeaveType,
  OfferLetter,
  OfferStatus,
  OnboardingCategory,
  OnboardingTask,
  PayrollRun,
  PayrollStatus,
  PerformanceReview,
  RecruitmentStats,
  ReviewStatus,
  SalaryStructure,
  TokenResponse,
  User,
  WebsiteInquiry,
} from '@/types/hr';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

const TOKEN_STORAGE_KEY = 'sprout_hr_token';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    setStoredToken(null);
  }

  const text = await response.text();
  let data: Record<string, unknown> | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const detail =
      (data && typeof data.detail === 'string' && data.detail) ||
      `Request failed with status ${response.status}`;
    const code =
      (data && typeof data.code === 'string' && data.code) || 'HTTP_ERROR';
    throw new ApiError(detail, response.status, code);
  }

  return (data as unknown) as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, full_name: string, password: string) =>
    request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, full_name, password }),
    }),

  me: () => request<User>('/auth/me'),
};

export const recruitmentApi = {
  getStats: () => request<RecruitmentStats>('/recruitment/stats'),

  listJobs: () => request<JobRequisition[]>('/recruitment/jobs'),

  createJob: (payload: JobCreateInput) =>
    request<JobRequisition>('/recruitment/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateJobStatus: (jobId: string, status: JobStatus) =>
    request<JobRequisition>(`/recruitment/jobs/${jobId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  listApplications: () =>
    request<CandidateApplication[]>('/recruitment/applications'),

  updateApplicationStage: (
    applicationId: string,
    stage: ApplicationStage,
    recruiter_notes?: string
  ) =>
    request<CandidateApplication>(
      `/recruitment/applications/${applicationId}/stage`,
      {
        method: 'PATCH',
        body: JSON.stringify({ stage, recruiter_notes }),
      }
    ),

  listInterviews: (applicationId: string) =>
    request<InterviewSchedule[]>(
      `/recruitment/applications/${applicationId}/interviews`
    ),

  scheduleInterview: (
    applicationId: string,
    payload: {
      round_name: string;
      interviewer_name: string;
      scheduled_at: string;
      meeting_link?: string;
    }
  ) =>
    request<InterviewSchedule>(
      `/recruitment/applications/${applicationId}/interviews`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  updateInterviewFeedback: (
    interviewId: string,
    payload: {
      status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
      feedback_score?: number;
      feedback_notes?: string;
    }
  ) =>
    request<InterviewSchedule>(`/recruitment/interviews/${interviewId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listInquiries: () => request<WebsiteInquiry[]>('/recruitment/inquiries'),

  updateInquiryStatus: (inquiryId: string, status: InquiryStatus) =>
    request<WebsiteInquiry>(`/recruitment/inquiries/${inquiryId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  listOffers: () => request<OfferLetter[]>('/recruitment/offers'),

  upsertOffer: (
    applicationId: string,
    payload: {
      offered_ctc_annual: number;
      joining_date: string;
      terms_notes?: string;
      status: OfferStatus;
    }
  ) =>
    request<OfferLetter>(`/recruitment/applications/${applicationId}/offer`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOfferStatus: (offerId: string, status: OfferStatus) =>
    request<OfferLetter>(`/recruitment/offers/${offerId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

export const employeesApi = {
  me: () => request<Employee>('/employees/me'),

  listDepartments: () => request<Department[]>('/employees/departments'),

  createDepartment: (payload: {
    code: string;
    name: string;
    description?: string;
  }) =>
    request<Department>('/employees/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listEmployees: () => request<Employee[]>('/employees/'),

  createEmployee: (payload: EmployeeCreateInput) =>
    request<Employee>('/employees/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEmployeeStatus: (employeeId: string, status: EmployeeStatus) =>
    request<Employee>(`/employees/${employeeId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

export const leaveApi = {
  listRequests: () => request<LeaveRequest[]>('/leave/'),

  createRequest: (payload: {
    employee_id: string;
    leave_type: LeaveType;
    start_date: string;
    end_date: string;
    reason: string;
  }) =>
    request<LeaveRequest>('/leave/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewRequest: (
    leaveId: string,
    status: LeaveStatus,
    review_comment?: string
  ) =>
    request<LeaveRequest>(`/leave/${leaveId}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ status, review_comment }),
    }),
};

export const payrollApi = {
  listStructures: () => request<SalaryStructure[]>('/payroll/structures'),

  upsertStructure: (payload: {
    employee_id: string;
    basic_salary: number;
    hra: number;
    special_allowance: number;
    pf_enabled: boolean;
    esi_enabled: boolean;
    professional_tax: number;
    tds_monthly: number;
  }) =>
    request<SalaryStructure>('/payroll/structures', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  listRuns: () => request<PayrollRun[]>('/payroll/runs'),

  myRuns: () => request<PayrollRun[]>('/payroll/my-runs'),

  generateRun: (employee_id: string, pay_month: string) =>
    request<PayrollRun>('/payroll/runs', {
      method: 'POST',
      body: JSON.stringify({ employee_id, pay_month }),
    }),

  updateRunStatus: (runId: string, status: PayrollStatus) =>
    request<PayrollRun>(`/payroll/runs/${runId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

export const onboardingApi = {
  listTasks: (employeeId?: string) =>
    request<OnboardingTask[]>(
      employeeId ? `/onboarding/?employee_id=${employeeId}` : '/onboarding/'
    ),

  createTask: (payload: {
    employee_id: string;
    title: string;
    category: OnboardingCategory;
    due_date: string;
    notes?: string;
  }) =>
    request<OnboardingTask>('/onboarding/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateDefaultChecklist: (employeeId: string) =>
    request<OnboardingTask[]>(
      `/onboarding/employees/${employeeId}/default-checklist`,
      { method: 'POST' }
    ),

  updateTask: (taskId: string, is_completed: boolean, notes?: string) =>
    request<OnboardingTask>(`/onboarding/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_completed, notes }),
    }),
};

export const performanceApi = {
  listReviews: () => request<PerformanceReview[]>('/performance/'),

  createReview: (payload: {
    employee_id: string;
    review_cycle: string;
    reviewer_name: string;
    rating: number;
    goals_summary: string;
    strengths?: string;
    areas_for_growth?: string;
    status: ReviewStatus;
  }) =>
    request<PerformanceReview>('/performance/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  acknowledgeReview: (reviewId: string) =>
    request<PerformanceReview>(`/performance/${reviewId}/acknowledge`, {
      method: 'PATCH',
    }),
};
