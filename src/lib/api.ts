/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Employee, Attendance, LeaveRequest, SalarySlip, AppUser, DBConfig,
  Company, Branch, OrgDepartment, Section, JobTitle, Grade, CostCenter, Shift, Holiday,
  JobOpening, Applicant, OnboardingChecklist, TrainingCourse, TrainingAttendance,
  Asset, AssetAssignment, AssetMaintenance, MedicalInsurance, MedicalClaim,
  Contract, ContractHistory, EmployeeDependent, CareerHistory, EmployeePenalty,
  EmployeeReward, EmployeeDocument, Workflow, WorkflowStep, SalaryRevision
} from '../types';

let authToken: string | null = sessionStorage.getItem('alquds_hr_token');

export const getAuthToken = () => authToken;

export const setAuthToken = (token: string | null) => {
  authToken = token;
  if (token) {
    sessionStorage.setItem('alquds_hr_token', token);
  } else {
    sessionStorage.removeItem('alquds_hr_token');
  }
};

const fetchAPI = async <T>(endpoint: string, options: RequestInit = {}): Promise<T> => {
  const headers = new Headers(options.headers || {});
  
  // Set JSON headers
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Set Auth Token
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const response = await fetch(endpoint, {
    ...options,
    headers
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `خطأ في الخادم (رمز الخطأ: ${response.status})`);
  }

  return response.json() as Promise<T>;
};

// 1. Authentication
export const login = async (email: string, password: string): Promise<{ token: string; user: AppUser }> => {
  const res = await fetchAPI<{ token: string; user: AppUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  setAuthToken(res.token);
  return res;
};

export const logout = () => {
  setAuthToken(null);
  sessionStorage.removeItem('alquds_hr_user');
};

export const getMe = async (): Promise<{ user: AppUser }> => {
  return fetchAPI<{ user: AppUser }>('/api/auth/me');
};

// 2. Database Status
export const getDbStatus = async (): Promise<DBConfig & { schemaSql: string; departments: string[] }> => {
  return fetchAPI<DBConfig & { schemaSql: string; departments: string[] }>('/api/db-status');
};

export const testDbConnection = async (): Promise<{ success: boolean; error?: string }> => {
  return fetchAPI<{ success: boolean; error?: string }>('/api/db-test', {
    method: 'POST'
  });
};

// 3. Employees
export const getEmployees = async (filters: { search?: string; department?: string; status?: string } = {}): Promise<Employee[]> => {
  const params = new URLSearchParams();
  if (filters.search) params.append('search', filters.search);
  if (filters.department) params.append('department', filters.department);
  if (filters.status) params.append('status', filters.status);

  return fetchAPI<Employee[]>(`/api/employees?${params.toString()}`);
};

export const getEmployeeById = async (id: string): Promise<Employee> => {
  return fetchAPI<Employee>(`/api/employees/${id}`);
};

export const createEmployee = async (employee: Omit<Employee, 'id'>): Promise<Employee> => {
  return fetchAPI<Employee>('/api/employees', {
    method: 'POST',
    body: JSON.stringify(employee)
  });
};

export const updateEmployee = async (id: string, employee: Partial<Employee>): Promise<Employee> => {
  return fetchAPI<Employee>(`/api/employees/${id}`, {
    method: 'PUT',
    body: JSON.stringify(employee)
  });
};

export const deleteEmployee = async (id: string): Promise<{ success: boolean; message: string }> => {
  return fetchAPI<{ success: boolean; message: string }>(`/api/employees/${id}`, {
    method: 'DELETE'
  });
};

// 4. Attendance
export const getAttendance = async (date?: string): Promise<Attendance[]> => {
  const url = date ? `/api/attendance?date=${date}` : '/api/attendance';
  return fetchAPI<Attendance[]>(url);
};

export const getEmployeeAttendance = async (employeeId: string): Promise<Attendance[]> => {
  return fetchAPI<Attendance[]>(`/api/attendance/employee/${employeeId}`);
};

export const saveAttendance = async (attendance: Omit<Attendance, 'id'>): Promise<Attendance> => {
  return fetchAPI<Attendance>('/api/attendance/upsert', {
    method: 'POST',
    body: JSON.stringify(attendance)
  });
};

// 5. Leaves
export const getLeaves = async (filters: { employee_id?: string; status?: string } = {}): Promise<LeaveRequest[]> => {
  const params = new URLSearchParams();
  if (filters.employee_id) params.append('employee_id', filters.employee_id);
  if (filters.status) params.append('status', filters.status);

  return fetchAPI<LeaveRequest[]>(`/api/leaves?${params.toString()}`);
};

export const createLeave = async (leave: Omit<LeaveRequest, 'id'>): Promise<LeaveRequest> => {
  return fetchAPI<LeaveRequest>('/api/leaves', {
    method: 'POST',
    body: JSON.stringify(leave)
  });
};

export const updateLeaveStatus = async (id: string, status: 'approved' | 'rejected'): Promise<LeaveRequest> => {
  return fetchAPI<LeaveRequest>(`/api/leaves/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  });
};

// 6. Salary Slips
export const getSalarySlips = async (month: number, year: number, employeeId?: string): Promise<SalarySlip[]> => {
  const params = new URLSearchParams({ month: month.toString(), year: year.toString() });
  if (employeeId) params.append('employee_id', employeeId);

  return fetchAPI<SalarySlip[]>(`/api/salaries?${params.toString()}`);
};

export const saveSalarySlip = async (slip: Omit<SalarySlip, 'id'>): Promise<SalarySlip> => {
  return fetchAPI<SalarySlip>('/api/salaries/upsert', {
    method: 'POST',
    body: JSON.stringify(slip)
  });
};

export const updateSalaryStatus = async (id: string, status: 'approved' | 'paid'): Promise<{ success: boolean }> => {
  return fetchAPI<{ success: boolean }>(`/api/salaries/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  });
};

// ==========================================
// PHASE 2 ERP CLIENT API METHODS
// ==========================================

// 1. Organizational Structure
export const getCompanies = async (): Promise<Company[]> => fetchAPI<Company[]>('/api/companies');
export const createCompany = async (data: Omit<Company, 'id'>): Promise<Company> => fetchAPI<Company>('/api/companies', { method: 'POST', body: JSON.stringify(data) });

export const getBranches = async (): Promise<Branch[]> => fetchAPI<Branch[]>('/api/branches');
export const createBranch = async (data: Omit<Branch, 'id'>): Promise<Branch> => fetchAPI<Branch>('/api/branches', { method: 'POST', body: JSON.stringify(data) });

export const getOrgDepartments = async (): Promise<OrgDepartment[]> => fetchAPI<OrgDepartment[]>('/api/org-departments');
export const createOrgDepartment = async (data: Omit<OrgDepartment, 'id'>): Promise<OrgDepartment> => fetchAPI<OrgDepartment>('/api/org-departments', { method: 'POST', body: JSON.stringify(data) });

export const getDepartments = getOrgDepartments;
export const createDepartment = createOrgDepartment;

export const getSections = async (): Promise<Section[]> => fetchAPI<Section[]>('/api/sections');
export const createSection = async (data: Omit<Section, 'id'>): Promise<Section> => fetchAPI<Section>('/api/sections', { method: 'POST', body: JSON.stringify(data) });

export const getJobTitles = async (): Promise<JobTitle[]> => fetchAPI<JobTitle[]>('/api/job-titles');
export const createJobTitle = async (data: Omit<JobTitle, 'id'>): Promise<JobTitle> => fetchAPI<JobTitle>('/api/job-titles', { method: 'POST', body: JSON.stringify(data) });

export const getGrades = async (): Promise<Grade[]> => fetchAPI<Grade[]>('/api/grades');
export const createGrade = async (data: Omit<Grade, 'id'>): Promise<Grade> => fetchAPI<Grade>('/api/grades', { method: 'POST', body: JSON.stringify(data) });

export const getCostCenters = async (): Promise<CostCenter[]> => fetchAPI<CostCenter[]>('/api/cost-centers');
export const createCostCenter = async (data: Omit<CostCenter, 'id'>): Promise<CostCenter> => fetchAPI<CostCenter>('/api/cost-centers', { method: 'POST', body: JSON.stringify(data) });

export const getShifts = async (): Promise<Shift[]> => fetchAPI<Shift[]>('/api/shifts');
export const createShift = async (data: Omit<Shift, 'id'>): Promise<Shift> => fetchAPI<Shift>('/api/shifts', { method: 'POST', body: JSON.stringify(data) });

export const getHolidays = async (): Promise<Holiday[]> => fetchAPI<Holiday[]>('/api/holidays');
export const createHoliday = async (data: Omit<Holiday, 'id'>): Promise<Holiday> => fetchAPI<Holiday>('/api/holidays', { method: 'POST', body: JSON.stringify(data) });

export const getPublicHolidays = getHolidays;
export const createPublicHoliday = createHoliday;

// 2. Recruitment Pipeline
export const getJobOpenings = async (): Promise<JobOpening[]> => fetchAPI<JobOpening[]>('/api/recruitment/jobs');
export const createJobOpening = async (data: Omit<JobOpening, 'id' | 'status'>): Promise<JobOpening> => fetchAPI<JobOpening>('/api/recruitment/jobs', { method: 'POST', body: JSON.stringify(data) });
export const updateJobOpeningStatus = async (id: string, status: string): Promise<JobOpening> => fetchAPI<JobOpening>(`/api/recruitment/jobs/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });

export const getApplicants = async (filters: { job_opening_id?: string; status?: string } = {}): Promise<Applicant[]> => {
  const params = new URLSearchParams();
  if (filters.job_opening_id) params.append('job_opening_id', filters.job_opening_id);
  if (filters.status) params.append('status', filters.status);
  return fetchAPI<Applicant[]>(`/api/recruitment/applicants?${params.toString()}`);
};
export const createApplicant = async (data: Omit<Applicant, 'id' | 'status'>): Promise<Applicant> => fetchAPI<Applicant>('/api/recruitment/applicants', { method: 'POST', body: JSON.stringify(data) });
export const updateApplicantStatus = async (id: string, status: string): Promise<Applicant> => fetchAPI<Applicant>(`/api/recruitment/applicants/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
export const scheduleApplicantInterview = async (id: string, date: string): Promise<Applicant> => fetchAPI<Applicant>(`/api/recruitment/applicants/${id}/interview`, { method: 'PUT', body: JSON.stringify({ date }) });
export const evaluateApplicant = async (id: string, score: number, notes: string, status: string): Promise<Applicant> => fetchAPI<Applicant>(`/api/recruitment/applicants/${id}/evaluate`, { method: 'PUT', body: JSON.stringify({ score, notes, status }) });

// 3. Onboarding Tasks
export const getOnboardingChecklist = async (employeeId: string): Promise<OnboardingChecklist[]> => fetchAPI<OnboardingChecklist[]>(`/api/onboarding/${employeeId}`);
export const createOnboardingTask = async (data: Omit<OnboardingChecklist, 'id' | 'status' | 'completed_at'>): Promise<OnboardingChecklist> => fetchAPI<OnboardingChecklist>('/api/onboarding', { method: 'POST', body: JSON.stringify(data) });
export const updateOnboardingTaskStatus = async (id: string, status: 'pending' | 'completed'): Promise<OnboardingChecklist> => fetchAPI<OnboardingChecklist>(`/api/onboarding/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });

// 4. Training
export const getTrainingCourses = async (): Promise<TrainingCourse[]> => fetchAPI<TrainingCourse[]>('/api/training/courses');
export const createTrainingCourse = async (data: Omit<TrainingCourse, 'id'>): Promise<TrainingCourse> => fetchAPI<TrainingCourse>('/api/training/courses', { method: 'POST', body: JSON.stringify(data) });
export const getTrainingAttendance = async (courseId: string): Promise<TrainingAttendance[]> => fetchAPI<TrainingAttendance[]>(`/api/training/courses/${courseId}/attendance`);
export const registerTrainingAttendance = async (data: Omit<TrainingAttendance, 'id'>): Promise<TrainingAttendance> => fetchAPI<TrainingAttendance>('/api/training/attendance', { method: 'POST', body: JSON.stringify(data) });

// 5. Assets
export const getAssets = async (): Promise<Asset[]> => fetchAPI<Asset[]>('/api/assets');
export const createAsset = async (data: Omit<Asset, 'id' | 'status'>): Promise<Asset> => fetchAPI<Asset>('/api/assets', { method: 'POST', body: JSON.stringify(data) });
export const getAssetAssignments = async (): Promise<AssetAssignment[]> => fetchAPI<AssetAssignment[]>('/api/assets/assignments');
export const assignAsset = async (data: { asset_id: string; employee_id: string; assigned_date: string; return_due_date?: string }): Promise<AssetAssignment> => fetchAPI<AssetAssignment>('/api/assets/assignments', { method: 'POST', body: JSON.stringify(data) });
export const returnAsset = async (assignmentId: string, returnedDate: string, condition?: string): Promise<AssetAssignment> => fetchAPI<AssetAssignment>(`/api/assets/assignments/${assignmentId}/return`, { method: 'PUT', body: JSON.stringify({ returned_date: returnedDate, condition }) });
export const getAssetMaintenance = async (assetId?: string): Promise<AssetMaintenance[]> => {
  const url = assetId ? `/api/assets/maintenance?asset_id=${assetId}` : '/api/assets/maintenance';
  return fetchAPI<AssetMaintenance[]>(url);
};
export const logAssetMaintenance = async (data: { asset_id: string; maintenance_date: string; description: string; cost?: number; status?: string }): Promise<AssetMaintenance> => fetchAPI<AssetMaintenance>('/api/assets/maintenance', { method: 'POST', body: JSON.stringify(data) });

// 6. Medical Insurance
export const getMedicalInsurances = async (): Promise<MedicalInsurance[]> => fetchAPI<MedicalInsurance[]>('/api/medical/insurances');
export const createMedicalInsurance = async (data: Omit<MedicalInsurance, 'id'>): Promise<MedicalInsurance> => fetchAPI<MedicalInsurance>('/api/medical/insurances', { method: 'POST', body: JSON.stringify(data) });
export const getMedicalClaims = async (): Promise<MedicalClaim[]> => fetchAPI<MedicalClaim[]>('/api/medical/claims');
export const createMedicalClaim = async (data: Omit<MedicalClaim, 'id' | 'status'>): Promise<MedicalClaim> => fetchAPI<MedicalClaim>('/api/medical/claims', { method: 'POST', body: JSON.stringify(data) });
export const updateMedicalClaimStatus = async (id: string, status: 'approved' | 'rejected', approvedAmount?: number): Promise<MedicalClaim> => fetchAPI<MedicalClaim>(`/api/medical/claims/${id}/status`, { method: 'PUT', body: JSON.stringify({ status, approved_amount: approvedAmount }) });

// 7. Contracts
export const getContracts = async (): Promise<Contract[]> => fetchAPI<Contract[]>('/api/contracts');
export const getSalaryRevisions = async (): Promise<SalaryRevision[]> => fetchAPI<SalaryRevision[]>('/api/contracts/revisions');
export const createContract = async (data: Omit<Contract, 'id'>): Promise<Contract> => fetchAPI<Contract>('/api/contracts', { method: 'POST', body: JSON.stringify(data) });
export const updateContract = async (id: string, data: Partial<Contract>): Promise<Contract> => fetchAPI<Contract>(`/api/contracts/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const logContractHistory = async (data: Omit<ContractHistory, 'id'>): Promise<ContractHistory> => fetchAPI<ContractHistory>('/api/contracts/history', { method: 'POST', body: JSON.stringify(data) });
export const getContractHistory = async (contractId: string): Promise<ContractHistory[]> => fetchAPI<ContractHistory[]>(`/api/contracts/${contractId}/history`);

// 8. Employee Detailed Extensions
export const getEmployeeDependents = async (employeeId: string): Promise<EmployeeDependent[]> => fetchAPI<EmployeeDependent[]>(`/api/employees/${employeeId}/dependents`);
export const createEmployeeDependent = async (employeeId: string, data: Omit<EmployeeDependent, 'id' | 'employee_id'>): Promise<EmployeeDependent> => fetchAPI<EmployeeDependent>(`/api/employees/${employeeId}/dependents`, { method: 'POST', body: JSON.stringify(data) });

export const getEmployeeCareerHistory = async (employeeId: string): Promise<CareerHistory[]> => fetchAPI<CareerHistory[]>(`/api/employees/${employeeId}/career-history`);
export const createEmployeeCareerHistory = async (employeeId: string, data: Omit<CareerHistory, 'id' | 'employee_id'>): Promise<CareerHistory> => fetchAPI<CareerHistory>(`/api/employees/${employeeId}/career-history`, { method: 'POST', body: JSON.stringify(data) });

export const getEmployeePenalties = async (employeeId: string): Promise<EmployeePenalty[]> => fetchAPI<EmployeePenalty[]>(`/api/employees/${employeeId}/penalties`);
export const createEmployeePenalty = async (employeeId: string, data: Omit<EmployeePenalty, 'id' | 'employee_id' | 'status'>): Promise<EmployeePenalty> => fetchAPI<EmployeePenalty>(`/api/employees/${employeeId}/penalties`, { method: 'POST', body: JSON.stringify(data) });

export const getEmployeeRewards = async (employeeId: string): Promise<EmployeeReward[]> => fetchAPI<EmployeeReward[]>(`/api/employees/${employeeId}/rewards`);
export const createEmployeeReward = async (employeeId: string, data: Omit<EmployeeReward, 'id' | 'employee_id' | 'status'>): Promise<EmployeeReward> => fetchAPI<EmployeeReward>(`/api/employees/${employeeId}/rewards`, { method: 'POST', body: JSON.stringify(data) });

export const getEmployeeDocuments = async (employeeId: string): Promise<EmployeeDocument[]> => fetchAPI<EmployeeDocument[]>(`/api/employees/${employeeId}/documents`);
export const createEmployeeDocument = async (employeeId: string, data: Omit<EmployeeDocument, 'id' | 'employee_id'>): Promise<EmployeeDocument> => fetchAPI<EmployeeDocument>(`/api/employees/${employeeId}/documents`, { method: 'POST', body: JSON.stringify(data) });

// 9. Workflows Approval Engine
export const getWorkflows = async (filters: { status?: string } = {}): Promise<Workflow[]> => {
  const params = new URLSearchParams();
  if (filters.status) params.append('status', filters.status);
  return fetchAPI<Workflow[]>(`/api/workflows?${params.toString()}`);
};
export const getEmployeeWorkflowRequests = async (employeeId: string): Promise<any[]> => {
  return fetchAPI<any[]>(`/api/workflows?requester_id=${employeeId}`);
};
export const getPendingWorkflowSteps = async (): Promise<any[]> => {
  return fetchAPI<any[]>('/api/workflows/pending');
};
export const createWorkflowRequest = async (data: { employee_id: string; request_type: string; description: string }): Promise<any> => {
  return fetchAPI<any>('/api/workflows', {
    method: 'POST',
    body: JSON.stringify(data)
  });
};
export const actionWorkflowStep = async (stepId: string, action: 'approve' | 'reject', comment?: string): Promise<any> => {
  return fetchAPI<any>(`/api/workflows/steps/${stepId}/${action}`, {
    method: 'PUT',
    body: JSON.stringify({ comments: comment })
  });
};
export const createWorkflow = async (data: { request_type: string; details: any; steps: Array<{ step_number: number; approver_role: string }> }): Promise<Workflow> => fetchAPI<Workflow>('/api/workflows', { method: 'POST', body: JSON.stringify(data) });
export const approveWorkflowStep = async (stepId: string, comments?: string): Promise<WorkflowStep> => fetchAPI<WorkflowStep>(`/api/workflows/steps/${stepId}/approve`, { method: 'PUT', body: JSON.stringify({ comments }) });
export const rejectWorkflowStep = async (stepId: string, comments?: string): Promise<WorkflowStep> => fetchAPI<WorkflowStep>(`/api/workflows/steps/${stepId}/reject`, { method: 'PUT', body: JSON.stringify({ comments }) });

export const changePassword = async (currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> => {
  return fetchAPI<{ success: boolean; message: string }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword })
  });
};

export const registerEmployeeAccount = async (data: any): Promise<{ success: boolean; message: string; user?: any }> => {
  return fetchAPI<{ success: boolean; message: string; user?: any }>('/api/auth/register-employee', {
    method: 'POST',
    body: JSON.stringify(data)
  });
};

export const getAllUsers = async (): Promise<any[]> => {
  return fetchAPI<any[]>('/api/users');
};

export const updateUserPassword = async (id: string, password: string): Promise<{ success: boolean; message: string }> => {
  return fetchAPI<{ success: boolean; message: string }>(`/api/users/${id}/password`, {
    method: 'PUT',
    body: JSON.stringify({ password })
  });
};

export const updateUserStatus = async (id: string, is_active: boolean): Promise<{ success: boolean; message: string }> => {
  return fetchAPI<{ success: boolean; message: string }>(`/api/users/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ is_active })
  });
};

export const updateUserUsername = async (id: string, username: string): Promise<{ success: boolean; message: string }> => {
  return fetchAPI<{ success: boolean; message: string }>(`/api/users/${id}/username`, {
    method: 'PUT',
    body: JSON.stringify({ username })
  });
};

// ==========================================
// BIOMETRIC ATTENDANCE CLIENT ENDPOINTS
// ==========================================

export interface BiometricDeviceData {
  id?: string;
  name: string;
  manufacturer: string;
  model: string;
  device_code: string;
  ip_address: string;
  port: number;
  branch: string;
  department: string;
  timezone: string;
  status?: string;
  last_sync?: string | null;
  sync_interval: number;
  is_active: boolean;
  connection_type: string;
}

export const getBiometricDevices = async (): Promise<any[]> => {
  return fetchAPI<any[]>('/api/biometric/devices');
};

export const createBiometricDevice = async (data: BiometricDeviceData): Promise<any> => {
  return fetchAPI<any>('/api/biometric/devices', {
    method: 'POST',
    body: JSON.stringify(data)
  });
};

export const updateBiometricDevice = async (id: string, data: BiometricDeviceData): Promise<any> => {
  return fetchAPI<any>(`/api/biometric/devices/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
};

export const deleteBiometricDevice = async (id: string): Promise<any> => {
  return fetchAPI<any>(`/api/biometric/devices/${id}`, {
    method: 'DELETE'
  });
};

export const getBiometricSyncLogs = async (): Promise<any[]> => {
  return fetchAPI<any[]>('/api/biometric/sync-logs');
};

export const getBiometricRawLogs = async (): Promise<any[]> => {
  return fetchAPI<any[]>('/api/biometric/raw-logs');
};

export const syncBiometricDevice = async (deviceId: string, syncType: 'Incremental' | 'Full'): Promise<{ success: boolean; recordsCount: number; errorsCount: number; processedCount: number; msg: string }> => {
  return fetchAPI<{ success: boolean; recordsCount: number; errorsCount: number; processedCount: number; msg: string }>('/api/biometric/sync-now', {
    method: 'POST',
    body: JSON.stringify({ deviceId, syncType })
  });
};

export const importBiometricLogs = async (deviceId: string | null, logs: Array<{ employee_code: string; timestamp: string; log_type?: string }>): Promise<{ success: boolean; total: number; imported: number; processed: number; skipped: number }> => {
  return fetchAPI<{ success: boolean; total: number; imported: number; processed: number; skipped: number }>('/api/biometric/import', {
    method: 'POST',
    body: JSON.stringify({ deviceId, logs })
  });
};

export const getBiometricStats = async (): Promise<{ onlineDevices: number; offlineDevices: number; lastSync: string | null; todayLogs: number; syncErrors: number }> => {
  return fetchAPI<{ onlineDevices: number; offlineDevices: number; lastSync: string | null; todayLogs: number; syncErrors: number }>('/api/biometric/stats');
};

