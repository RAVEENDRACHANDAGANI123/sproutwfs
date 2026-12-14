export type UserRole =
  | 'SUPER_ADMIN'
  | 'HR_MANAGER'
  | 'RECRUITER'
  | 'HIRING_MANAGER'
  | 'EMPLOYEE';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export type JobStatus = 'DRAFT' | 'OPEN' | 'PAUSED' | 'CLOSED';
export type WorkMode = 'Work from office' | 'Remote' | 'Hybrid';
export type ApplicationStage =
  | 'APPLIED'
  | 'SCREENED'
  | 'INTERVIEW'
  | 'OFFER'
  | 'HIRED'
  | 'REJECTED';

export interface JobRequisition {
  id: string;
  code: string;
  title: string;
  domain: string;
  company_type: string;
  location: string;
  work_mode: WorkMode;
  experience_range: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  status: JobStatus;
  openings_count: number;
  apply_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobCreateInput {
  code?: string;
  title: string;
  domain: string;
  company_type: string;
  location: string;
  work_mode: WorkMode;
  experience_range: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  status: JobStatus;
  openings_count: number;
}

export interface CandidateApplication {
  id: string;
  job_id: string;
  full_name: string;
  email: string;
  phone: string;
  current_city: string;
  resume_url: string | null;
  resume_filename: string | null;
  cover_note: string | null;
  stage: ApplicationStage;
  recruiter_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RecruitmentStats {
  total_jobs: number;
  open_jobs: number;
  total_applications: number;
  applications_by_stage: Record<ApplicationStage, number>;
}
