/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Employee {
  id: string;
  employee_code: string; // كود الموظف
  name: string; // الاسم بالكامل
  national_id: string; // الرقم القومي
  position: string; // المسمى الوظيفي
  department: string; // القسم
  phone: string; // رقم الهاتف
  email: string; // البريد الإلكتروني
  hire_date: string; // تاريخ التعيين
  salary: number; // الراتب الأساسي
  status: 'active' | 'suspended' | 'on_leave'; // حالة الموظف
  created_at?: string;

  // Phase 3 Extended fields
  photo_url?: string;
  name_ar?: string;
  name_en?: string;
  passport?: string;
  nationality?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  company_id?: string;
  branch_id?: string;
  department_id?: string;
  section_id?: string;
  job_title_id?: string;
  grade_id?: string;
  cost_center_id?: string;
  manager_id?: string;
  shift_id?: string;
  employment_type?: string;
  join_date?: string;
  leaving_reason?: string;
  termination_date?: string;

  // Salary information
  basic_salary?: number;
  housing_allowance?: number;
  transport_allowance?: number;
  food_allowance?: number;
  mobile_allowance?: number;
  bonus_allowance?: number;
  overtime_allowance?: number;
  deductions?: number;
  net_salary?: number;

  // Bank details
  bank_name?: string;
  bank_iban?: string;
  bank_account_no?: string;
  bank_swift?: string;

  // Other metadata
  birth_date?: string;
  gender?: string;
  marital_status?: string;
  religion?: string;
  address?: string;
  qualification?: string;
  graduation_year?: number;
  university?: string;
}

export interface Attendance {
  id: string;
  employee_id: string;
  employee_code?: string;
  employee_name?: string;
  date: string; // YYYY-MM-DD
  check_in: string | null; // HH:MM:SS
  check_out: string | null; // HH:MM:SS
  status: 'present' | 'absent' | 'late' | 'excused'; // حضور، غياب، متأخر، عذر
  notes?: string;
  created_at?: string;
}

export interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_code?: string;
  employee_name?: string;
  leave_type: 'annual' | 'sick' | 'casual' | 'unpaid'; // سنوية، مرضية، عارضة، بدون راتب
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  duration: number; // عدد الأيام
  status: 'pending' | 'approved' | 'rejected'; // معلقة، مقبولة، مرفوضة
  reason: string; // سبب الإجازة
  approved_by?: string; // المعتمد
  created_at?: string;
}

export interface SalarySlip {
  id: string;
  employee_id: string;
  employee_code?: string;
  employee_name?: string;
  employee_position?: string;
  employee_department?: string;
  month: number; // 1-12
  year: number;
  basic_salary: number;
  allowances: number; // الحوافز والبدلات
  deductions: number; // الخصومات والاستقطاعات
  net_salary: number; // صافي الراتب
  status: 'draft' | 'approved' | 'paid'; // مسودة، معتمد، مدفوع
  created_at?: string;
}

export interface AppUser {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'hr' | 'employee'; // مالك النظام، مسؤول HR، موظف
  employee_id?: string | null; // ربط مع جدول الموظفين إن وجد
  is_active?: boolean;
  created_at?: string;
}

export interface DBConfig {
  isConnected: boolean;
  isSandboxFallback: boolean;
  error?: string;
}

// ==========================================
// PHASE 2 ERP INTERFACES
// ==========================================

export interface Company {
  id: string;
  name: string;
  name_ar?: string;
  name_en?: string;
  code?: string;
  logo?: string;
  tax_number?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  created_at?: string;
}

export interface Branch {
  id: string;
  company_id: string;
  company_name?: string;
  name: string;
  name_ar?: string;
  name_en?: string;
  city: string;
  code?: string;
  address?: string;
  phone?: string;
  created_at?: string;
}

export interface OrgDepartment {
  id: string;
  branch_id?: string;
  branch_name?: string;
  name: string;
  name_ar?: string;
  name_en?: string;
  code?: string;
  manager_id?: string;
  manager_name?: string;
  created_at?: string;
}

export interface Section {
  id: string;
  department_id: string;
  department_name?: string;
  name: string;
  name_ar?: string;
  name_en?: string;
  code?: string;
  created_at?: string;
}

export interface JobTitle {
  id: string;
  title: string;
  name_ar?: string;
  name_en?: string;
  code?: string;
  description?: string;
  created_at?: string;
}

export interface Grade {
  id: string;
  name: string;
  code?: string;
  basic_salary?: number;
  housing_allowance?: number;
  transport_allowance?: number;
  min_salary?: number;
  max_salary?: number;
  description?: string;
  created_at?: string;
}

export interface CostCenter {
  id: string;
  name: string;
  name_ar?: string;
  name_en?: string;
  code?: string;
  description?: string;
  created_at?: string;
}

export interface Shift {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  late_grace_minutes?: number;
  early_leave_allowed?: boolean;
  created_at?: string;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  holiday_date?: string;
  type: 'public' | 'corporate';
  created_at?: string;
}

// Recruitment Types
export interface JobOpening {
  id: string;
  department: string;
  title: string;
  description: string;
  requirements?: string;
  vacancy_count: number;
  employment_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  status: 'open' | 'closed' | 'draft';
  created_at?: string;
}

export interface Applicant {
  id: string;
  job_opening_id: string;
  job_title?: string;
  job_department?: string;
  name: string;
  email: string;
  phone: string;
  resume_url?: string;
  cover_letter?: string;
  status: 'applied' | 'interview' | 'offered' | 'hired' | 'rejected';
  interview_date?: string;
  evaluation_score?: number;
  evaluation_notes?: string;
  created_at?: string;
}

// Onboarding Types
export interface OnboardingChecklist {
  id: string;
  employee_id: string;
  task_name: string;
  category: string;
  status: 'pending' | 'completed';
  assigned_to?: string;
  due_date?: string;
  completed_at?: string;
  approved_by?: string;
  created_at?: string;
}

// Training Types
export interface TrainingCourse {
  id: string;
  title: string;
  trainer_name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  created_at?: string;
}

export interface TrainingAttendance {
  id: string;
  course_id: string;
  employee_id: string;
  employee_name?: string;
  employee_code?: string;
  score?: number;
  status: 'registered' | 'attended' | 'failed' | 'passed';
  certificate_issued: boolean;
  created_at?: string;
}

// Asset Types
export interface Asset {
  id: string;
  name: string;
  type: string;
  serial_number?: string;
  barcode?: string;
  qr_code?: string;
  details?: string;
  status: 'available' | 'assigned' | 'maintenance' | 'retired';
  created_at?: string;
}

export interface AssetAssignment {
  id: string;
  asset_id: string;
  asset_name?: string;
  asset_type?: string;
  serial_number?: string;
  employee_id: string;
  employee_name?: string;
  employee_code?: string;
  assigned_date: string;
  return_due_date?: string;
  returned_date?: string;
  return_condition?: string;
  status: 'active' | 'returned';
  created_at?: string;
}

export interface AssetMaintenance {
  id: string;
  asset_id: string;
  asset_name?: string;
  maintenance_date: string;
  description: string;
  cost: number;
  status: 'pending' | 'completed';
  created_at?: string;
}

// Medical Insurance Types
export interface MedicalInsurance {
  id: string;
  employee_id: string;
  employee_name?: string;
  employee_code?: string;
  company_name: string;
  card_number: string;
  policy_number?: string;
  start_date: string;
  expiry_date: string;
  type: string;
  dependents_covered: number;
  created_at?: string;
}

export interface MedicalClaim {
  id: string;
  employee_id: string;
  employee_name?: string;
  employee_code?: string;
  claim_date: string;
  description: string;
  amount: number;
  approved_amount?: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at?: string;
}

// Contract Types
export interface Contract {
  id: string;
  employee_id: string;
  employee_name?: string;
  employee_code?: string;
  start_date: string;
  end_date?: string;
  probation_end_date?: string;
  contract_type: 'limited' | 'unlimited';
  basic_salary: number;
  allowances: number;
  status: 'active' | 'expired' | 'terminated';
  is_probation: boolean;
  probation_result?: 'pending' | 'passed' | 'failed';
  created_at?: string;
}

export interface SalaryRevision {
  id: string;
  employee_name: string;
  employee_code: string;
  change_date: string;
  new_basic_salary: number;
  new_allowances: number;
  reason: string;
  approved_by?: string;
}

export interface ContractHistory {
  id: string;
  contract_id: string;
  change_type: string;
  old_salary?: number;
  new_salary?: number;
  change_reason?: string;
  effective_date: string;
  created_at?: string;
}

// Employee Extensions
export interface EmployeeDependent {
  id: string;
  employee_id: string;
  name: string;
  relationship: string;
  birth_date?: string;
  national_id?: string;
  has_medical_coverage: boolean;
  created_at?: string;
}

export interface CareerHistory {
  id: string;
  employee_id: string;
  change_type: string;
  change_date: string;
  from_details?: string;
  to_details?: string;
  approved_by?: string;
  notes?: string;
  created_at?: string;
}

export interface EmployeePenalty {
  id: string;
  employee_id: string;
  penalty_type: string;
  penalty_date: string;
  amount: number;
  reason: string;
  approved_by?: string;
  status: 'pending' | 'applied' | 'cancelled';
  created_at?: string;
}

export interface EmployeeReward {
  id: string;
  employee_id: string;
  reward_type: string;
  reward_date: string;
  amount: number;
  reason: string;
  approved_by?: string;
  status: 'pending' | 'applied' | 'cancelled';
  created_at?: string;
}

export interface EmployeeDocument {
  id: string;
  employee_id: string;
  doc_type: string; // ID, Passport, DriverLicense, MilitaryStatus
  doc_number?: string;
  expiry_date: string;
  file_url?: string;
  alarm_days_before: number;
  created_at?: string;
}

// Workflow Engine Types
export interface Workflow {
  id: string;
  request_type: 'Leave' | 'Advance' | 'Loan' | 'Penalty' | 'Reward' | 'Asset' | 'Promotion' | 'Resignation' | 'Transfer';
  requester_id: string;
  requester_name?: string;
  requester_code?: string;
  details: any;
  status: 'pending' | 'approved' | 'rejected';
  current_step: number;
  created_at?: string;
  steps?: WorkflowStep[];
  employee_name?: string;
  employee_code?: string;
  description?: string;
  step_id?: string;
}

export interface WorkflowStep {
  id: string;
  workflow_id: string;
  step_number: number;
  approver_role: string;
  status: 'pending' | 'approved' | 'rejected';
  approver_id?: string;
  approver_name?: string;
  comments?: string;
  updated_at?: string;
  created_at?: string;
}

export type WorkflowRequest = Workflow;
export type Department = OrgDepartment;
export type PublicHoliday = Holiday;

