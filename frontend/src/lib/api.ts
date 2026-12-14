import type {
  ApplicationStage,
  CandidateApplication,
  JobCreateInput,
  JobRequisition,
  JobStatus,
  RecruitmentStats,
  TokenResponse,
  User,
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
};
