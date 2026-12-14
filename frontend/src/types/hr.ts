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
export type InterviewStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
export type InquiryStatus = 'NEW' | 'IN_PROGRESS' | 'RESOLVED';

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

export interface InterviewSchedule {
  id: string;
  application_id: string;
  round_name: string;
  interviewer_name: string;
  scheduled_at: string;
  meeting_link: string | null;
  status: InterviewStatus;
  feedback_score: number | null;
  feedback_notes: string | null;
  created_at: string;
}

export interface WebsiteInquiry {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  company: string | null;
  enquiry_type: string;
  service: string | null;
  positions_count: string | null;
  message: string;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;
}

export interface RecruitmentStats {
  total_jobs: number;
  open_jobs: number;
  total_applications: number;
  applications_by_stage: Record<ApplicationStage, number>;
}

export type EmploymentType = 'FULL_TIME' | 'CONTRACT' | 'INTERN';
export type EmployeeStatus = 'ACTIVE' | 'ON_LEAVE' | 'EXITED';

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface Employee {
  id: string;
  employee_code: string;
  user_id: string | null;
  department_id: string | null;
  manager_id: string | null;
  first_name: string;
  last_name: string;
  work_email: string;
  phone: string | null;
  designation: string;
  employment_type: EmploymentType;
  work_mode: string;
  location: string;
  joining_date: string;
  status: EmployeeStatus;
  created_at: string;
  updated_at: string;
}

export interface EmployeeCreateInput {
  employee_code?: string;
  department_id?: string | null;
  first_name: string;
  last_name: string;
  work_email: string;
  phone?: string;
  designation: string;
  employment_type: EmploymentType;
  work_mode: string;
  location: string;
  joining_date: string;
}

export type LeaveType = 'CASUAL' | 'SICK' | 'EARNED' | 'UNPAID';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface LeaveRequest {
  id: string;
  employee_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  days_count: number;
  reason: string;
  status: LeaveStatus;
  reviewed_by_id: string | null;
  review_comment: string | null;
  created_at: string;
  updated_at: string;
}

export type PayrollStatus = 'DRAFT' | 'PROCESSED' | 'PAID';
export type OfferStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'DECLINED';
export type OnboardingCategory =
  | 'DOCUMENTATION'
  | 'IT_ACCESS'
  | 'POLICY'
  | 'ORIENTATION';
export type ReviewStatus = 'DRAFT' | 'SHARED' | 'ACKNOWLEDGED';

export interface OfferLetter {
  id: string;
  application_id: string;
  job_title: string;
  candidate_name: string;
  candidate_email: string;
  offered_ctc_annual: number;
  joining_date: string;
  work_mode: string;
  location: string;
  terms_notes: string | null;
  status: OfferStatus;
  created_at: string;
  updated_at: string;
}

export interface OnboardingTask {
  id: string;
  employee_id: string;
  title: string;
  category: OnboardingCategory;
  due_date: string;
  is_completed: boolean;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PerformanceReview {
  id: string;
  employee_id: string;
  review_cycle: string;
  reviewer_name: string;
  rating: number;
  goals_summary: string;
  strengths: string | null;
  areas_for_growth: string | null;
  status: ReviewStatus;
  created_at: string;
  updated_at: string;
}

export interface SalaryStructure {
  id: string;
  employee_id: string;
  basic_salary: number;
  hra: number;
  special_allowance: number;
  pf_enabled: boolean;
  esi_enabled: boolean;
  professional_tax: number;
  tds_monthly: number;
  created_at: string;
  updated_at: string;
}

export interface PayrollRun {
  id: string;
  employee_id: string;
  pay_month: string;
  gross_salary: number;
  pf_deduction: number;
  esi_deduction: number;
  pt_deduction: number;
  tds_deduction: number;
  total_deductions: number;
  net_salary: number;
  status: PayrollStatus;
  created_at: string;
  updated_at: string;
}
