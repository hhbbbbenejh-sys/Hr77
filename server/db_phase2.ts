/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getPool } from './db';

// ==========================================
// 1. ORGANIZATIONAL STRUCTURE
// ==========================================

export async function getCompanies() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM companies ORDER BY name ASC');
  return res.rows;
}

export async function createCompany(data: { name: string; logo?: string; tax_number?: string; address?: string; phone?: string; email?: string; website?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO companies (name, logo, tax_number, address, phone, email, website)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [data.name, data.logo, data.tax_number, data.address, data.phone, data.email, data.website]
  );
  return res.rows[0];
}

export async function getBranches() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT b.*, c.name as company_name 
    FROM branches b
    LEFT JOIN companies c ON b.company_id = c.id
    ORDER BY b.name ASC
  `);
  return res.rows;
}

export async function createBranch(data: { company_id: string; name: string; city: string; address?: string; phone?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO branches (company_id, name, city, address, phone)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.company_id, data.name, data.city, data.address, data.phone]
  );
  return res.rows[0];
}

export async function getOrgDepartments() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT d.*, b.name as branch_name, e.name as manager_name
    FROM org_departments d
    LEFT JOIN branches b ON d.branch_id = b.id
    LEFT JOIN employees e ON d.manager_id = e.id
    ORDER BY d.name ASC
  `);
  return res.rows;
}

export async function createOrgDepartment(data: { branch_id?: string; name: string; code?: string; manager_id?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO org_departments (branch_id, name, code, manager_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [data.branch_id, data.name, data.code, data.manager_id]
  );
  return res.rows[0];
}

export async function getSections() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT s.*, d.name as department_name 
    FROM sections s
    LEFT JOIN org_departments d ON s.department_id = d.id
    ORDER BY s.name ASC
  `);
  return res.rows;
}

export async function createSection(data: { department_id: string; name: string; code?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO sections (department_id, name, code)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [data.department_id, data.name, data.code]
  );
  return res.rows[0];
}

export async function getJobTitles() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM job_titles ORDER BY title ASC');
  return res.rows;
}

export async function createJobTitle(data: { title: string; code?: string; description?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO job_titles (title, code, description)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [data.title, data.code, data.description]
  );
  return res.rows[0];
}

export async function getGrades() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM grades ORDER BY name ASC');
  return res.rows;
}

export async function createGrade(data: { name: string; code?: string; min_salary?: number; max_salary?: number; description?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO grades (name, code, min_salary, max_salary, description)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.name, data.code, data.min_salary, data.max_salary, data.description]
  );
  return res.rows[0];
}

export async function getCostCenters() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM cost_centers ORDER BY name ASC');
  return res.rows;
}

export async function createCostCenter(data: { name: string; code?: string; description?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO cost_centers (name, code, description)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [data.name, data.code, data.description]
  );
  return res.rows[0];
}

export async function getShifts() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM shifts ORDER BY name ASC');
  return res.rows;
}

export async function createShift(data: { name: string; start_time: string; end_time: string; late_grace_minutes?: number; early_leave_allowed?: boolean }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO shifts (name, start_time, end_time, late_grace_minutes, early_leave_allowed)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.name, data.start_time, data.end_time, data.late_grace_minutes || 15, data.early_leave_allowed || false]
  );
  return res.rows[0];
}

export async function getHolidays() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM holidays ORDER BY date ASC');
  return res.rows;
}

export async function createHoliday(data: { name: string; date: string; type?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO holidays (name, date, type)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [data.name, data.date, data.type || 'public']
  );
  return res.rows[0];
}


// ==========================================
// 2. RECRUITMENT (التوظيف)
// ==========================================

export async function getJobOpenings() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM job_openings ORDER BY created_at DESC');
  return res.rows;
}

export async function createJobOpening(data: { department: string; title: string; description: string; requirements?: string; vacancy_count?: number; employment_type?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO job_openings (department, title, description, requirements, vacancy_count, employment_type)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [data.department, data.title, data.description, data.requirements, data.vacancy_count || 1, data.employment_type || 'full-time']
  );
  return res.rows[0];
}

export async function updateJobOpeningStatus(id: string, status: string) {
  const pool = getPool();
  const res = await pool.query(
    'UPDATE job_openings SET status = $1 WHERE id = $2 RETURNING *',
    [status, id]
  );
  return res.rows[0];
}

export async function getApplicants(filters: { job_opening_id?: string; status?: string } = {}) {
  const pool = getPool();
  let query = `
    SELECT a.*, j.title as job_title, j.department as job_department 
    FROM applicants a
    LEFT JOIN job_openings j ON a.job_opening_id = j.id
  `;
  const params: any[] = [];
  const whereClauses: string[] = [];

  if (filters.job_opening_id) {
    params.push(filters.job_opening_id);
    whereClauses.push(`a.job_opening_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    whereClauses.push(`a.status = $${params.length}`);
  }

  if (whereClauses.length > 0) {
    query += ' WHERE ' + whereClauses.join(' AND ');
  }
  query += ' ORDER BY a.created_at DESC';

  const res = await pool.query(query, params);
  return res.rows;
}

export async function createApplicant(data: { job_opening_id: string; name: string; email: string; phone: string; resume_url?: string; cover_letter?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO applicants (job_opening_id, name, email, phone, resume_url, cover_letter)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [data.job_opening_id, data.name, data.email, data.phone, data.resume_url, data.cover_letter]
  );
  return res.rows[0];
}

export async function updateApplicantStatus(id: string, status: string) {
  const pool = getPool();
  const res = await pool.query(
    'UPDATE applicants SET status = $1 WHERE id = $2 RETURNING *',
    [status, id]
  );
  return res.rows[0];
}

export async function scheduleApplicantInterview(id: string, date: string) {
  const pool = getPool();
  const res = await pool.query(
    `UPDATE applicants 
     SET interview_date = $1, status = 'interview' 
     WHERE id = $2 RETURNING *`,
    [date, id]
  );
  return res.rows[0];
}

export async function evaluateApplicant(id: string, score: number, notes: string, status: string) {
  const pool = getPool();
  const res = await pool.query(
    `UPDATE applicants 
     SET evaluation_score = $1, evaluation_notes = $2, status = $3 
     WHERE id = $4 RETURNING *`,
    [score, notes, status, id]
  );
  return res.rows[0];
}


// ==========================================
// 3. ONBOARDING (التهيئة)
// ==========================================

export async function getOnboardingChecklist(employeeId: string) {
  const pool = getPool();
  const res = await pool.query(
    'SELECT * FROM onboarding_checklists WHERE employee_id = $1 ORDER BY due_date ASC',
    [employeeId]
  );
  return res.rows;
}

export async function createOnboardingTask(data: { employee_id: string; task_name: string; category: string; assigned_to?: string; due_date?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO onboarding_checklists (employee_id, task_name, category, assigned_to, due_date)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.employee_id, data.task_name, data.category, data.assigned_to, data.due_date]
  );
  return res.rows[0];
}

export async function updateOnboardingTaskStatus(id: string, status: 'pending' | 'completed', approvedBy?: string) {
  const pool = getPool();
  const completedAt = status === 'completed' ? new Date() : null;
  const res = await pool.query(
    `UPDATE onboarding_checklists 
     SET status = $1, completed_at = $2, approved_by = $3 
     WHERE id = $4 
     RETURNING *`,
    [status, completedAt, approvedBy, id]
  );
  return res.rows[0];
}


// ==========================================
// 4. TRAINING (التدريب)
// ==========================================

export async function getTrainingCourses() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM training_courses ORDER BY start_date DESC');
  return res.rows;
}

export async function createTrainingCourse(data: { title: string; trainer_name?: string; description?: string; start_date?: string; end_date?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO training_courses (title, trainer_name, description, start_date, end_date)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.title, data.trainer_name, data.description, data.start_date, data.end_date]
  );
  return res.rows[0];
}

export async function getTrainingAttendance(courseId: string) {
  const pool = getPool();
  const res = await pool.query(`
    SELECT ta.*, e.name as employee_name, e.employee_code
    FROM training_attendance ta
    JOIN employees e ON ta.employee_id = e.id
    WHERE ta.course_id = $1
    ORDER BY e.name ASC
  `, [courseId]);
  return res.rows;
}

export async function registerTrainingAttendance(data: { course_id: string; employee_id: string; score?: number; status?: string; certificate_issued?: boolean }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO training_attendance (course_id, employee_id, score, status, certificate_issued)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (course_id, employee_id) 
     DO UPDATE SET score = EXCLUDED.score, status = EXCLUDED.status, certificate_issued = EXCLUDED.certificate_issued
     RETURNING *`,
    [data.course_id, data.employee_id, data.score, data.status || 'registered', data.certificate_issued || false]
  );
  return res.rows[0];
}


// ==========================================
// 5. ASSETS (العهد والعهد الفرعية)
// ==========================================

export async function getAssets() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM assets ORDER BY name ASC');
  return res.rows;
}

export async function createAsset(data: { name: string; type: string; serial_number?: string; barcode?: string; qr_code?: string; details?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO assets (name, type, serial_number, barcode, qr_code, details, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'available')
     RETURNING *`,
    [data.name, data.type, data.serial_number, data.barcode, data.qr_code, data.details]
  );
  return res.rows[0];
}

export async function getAssetAssignments() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT aa.*, a.name as asset_name, a.type as asset_type, a.serial_number, e.name as employee_name, e.employee_code
    FROM asset_assignments aa
    JOIN assets a ON aa.asset_id = a.id
    JOIN employees e ON aa.employee_id = e.id
    ORDER BY aa.assigned_date DESC
  `);
  return res.rows;
}

export async function assignAsset(data: { asset_id: string; employee_id: string; assigned_date: string; return_due_date?: string }) {
  const pool = getPool();
  
  // Transaction
  await pool.query('BEGIN');
  try {
    const res = await pool.query(
      `INSERT INTO asset_assignments (asset_id, employee_id, assigned_date, return_due_date, status)
       VALUES ($1, $2, $3, $4, 'active')
       RETURNING *`,
      [data.asset_id, data.employee_id, data.assigned_date, data.return_due_date]
    );
    
    await pool.query(
      "UPDATE assets SET status = 'assigned' WHERE id = $1",
      [data.asset_id]
    );

    await pool.query('COMMIT');
    return res.rows[0];
  } catch (err) {
    await pool.query('ROLLBACK');
    throw err;
  }
}

export async function returnAsset(assignmentId: string, returnedDate: string, condition?: string) {
  const pool = getPool();
  
  await pool.query('BEGIN');
  try {
    const assignRes = await pool.query(
      `UPDATE asset_assignments 
       SET returned_date = $1, return_condition = $2, status = 'returned' 
       WHERE id = $3 
       RETURNING *`,
      [returnedDate, condition, assignmentId]
    );
    
    if (assignRes.rows.length > 0) {
      await pool.query(
        "UPDATE assets SET status = 'available' WHERE id = $1",
        [assignRes.rows[0].asset_id]
      );
    }

    await pool.query('COMMIT');
    return assignRes.rows[0];
  } catch (err) {
    await pool.query('ROLLBACK');
    throw err;
  }
}

export async function getAssetMaintenance(assetId?: string) {
  const pool = getPool();
  let query = 'SELECT am.*, a.name as asset_name, a.type as asset_type FROM asset_maintenance am JOIN assets a ON am.asset_id = a.id';
  const params: any[] = [];
  if (assetId) {
    params.push(assetId);
    query += ' WHERE am.asset_id = $1';
  }
  query += ' ORDER BY am.maintenance_date DESC';
  const res = await pool.query(query, params);
  return res.rows;
}

export async function logAssetMaintenance(data: { asset_id: string; maintenance_date: string; description: string; cost?: number; status?: string }) {
  const pool = getPool();
  
  await pool.query('BEGIN');
  try {
    const res = await pool.query(
      `INSERT INTO asset_maintenance (asset_id, maintenance_date, description, cost, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [data.asset_id, data.maintenance_date, data.description, data.cost || 0, data.status || 'completed']
    );

    if (data.status === 'pending') {
      await pool.query("UPDATE assets SET status = 'maintenance' WHERE id = $1", [data.asset_id]);
    } else {
      await pool.query("UPDATE assets SET status = 'available' WHERE id = $1", [data.asset_id]);
    }

    await pool.query('COMMIT');
    return res.rows[0];
  } catch (err) {
    await pool.query('ROLLBACK');
    throw err;
  }
}


// ==========================================
// 6. MEDICAL INSURANCE (التأمين الطبي)
// ==========================================

export async function getMedicalInsurances() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT mi.*, e.name as employee_name, e.employee_code 
    FROM medical_insurances mi
    JOIN employees e ON mi.employee_id = e.id
    ORDER BY mi.expiry_date ASC
  `);
  return res.rows;
}

export async function createMedicalInsurance(data: { employee_id: string; company_name: string; card_number: string; policy_number?: string; start_date: string; expiry_date: string; type?: string; dependents_covered?: number }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO medical_insurances (employee_id, company_name, card_number, policy_number, start_date, expiry_date, type, dependents_covered)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [data.employee_id, data.company_name, data.card_number, data.policy_number, data.start_date, data.expiry_date, data.type || 'Standard', data.dependents_covered || 0]
  );
  return res.rows[0];
}

export async function getMedicalClaims() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT mc.*, e.name as employee_name, e.employee_code 
    FROM medical_claims mc
    JOIN employees e ON mc.employee_id = e.id
    ORDER BY mc.claim_date DESC
  `);
  return res.rows;
}

export async function createMedicalClaim(data: { employee_id: string; claim_date: string; description: string; amount: number }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO medical_claims (employee_id, claim_date, description, amount, status)
     VALUES ($1, $2, $3, $4, 'pending')
     RETURNING *`,
    [data.employee_id, data.claim_date, data.description, data.amount]
  );
  return res.rows[0];
}

export async function updateMedicalClaimStatus(id: string, status: 'approved' | 'rejected', approvedAmount?: number) {
  const pool = getPool();
  const res = await pool.query(
    `UPDATE medical_claims 
     SET status = $1, approved_amount = $2 
     WHERE id = $3 
     RETURNING *`,
    [status, approvedAmount, id]
  );
  return res.rows[0];
}


// ==========================================
// 7. CONTRACTS & SALARY MODIFICATION HISTORY
// ==========================================

export async function getContracts() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT c.*, e.name as employee_name, e.employee_code 
    FROM contracts c
    JOIN employees e ON c.employee_id = e.id
    ORDER BY c.start_date DESC
  `);
  return res.rows;
}

export async function createContract(data: { employee_id: string; start_date: string; end_date?: string; probation_end_date?: string; contract_type?: string; basic_salary: number; allowances?: number; status?: string; is_probation?: boolean }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO contracts (employee_id, start_date, end_date, probation_end_date, contract_type, basic_salary, allowances, status, is_probation)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [data.employee_id, data.start_date, data.end_date, data.probation_end_date, data.contract_type || 'limited', data.basic_salary, data.allowances || 0, data.status || 'active', data.is_probation || false]
  );
  return res.rows[0];
}

export async function updateContract(id: string, data: Partial<{ end_date: string; probation_end_date: string; contract_type: string; basic_salary: number; allowances: number; status: string; is_probation: boolean }>) {
  const pool = getPool();
  const fields: string[] = [];
  const values: any[] = [];
  
  Object.entries(data).forEach(([key, val], idx) => {
    fields.push(`${key} = $${idx + 1}`);
    values.push(val);
  });
  
  if (fields.length === 0) return null;
  
  values.push(id);
  const query = `UPDATE contracts SET ${fields.join(', ')} WHERE id = $${values.length} RETURNING *`;
  const res = await pool.query(query, values);
  return res.rows[0];
}

export async function logContractHistory(data: { contract_id: string; change_type: string; old_salary?: number; new_salary?: number; change_reason?: string; effective_date: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO contract_history (contract_id, change_type, old_salary, new_salary, change_reason, effective_date)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [data.contract_id, data.change_type, data.old_salary, data.new_salary, data.change_reason, data.effective_date]
  );
  return res.rows[0];
}

export async function getContractHistory(contractId: string) {
  const pool = getPool();
  const res = await pool.query(
    'SELECT * FROM contract_history WHERE contract_id = $1 ORDER BY effective_date DESC',
    [contractId]
  );
  return res.rows;
}

export async function getSalaryRevisions() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT 
      ch.id,
      e.name as employee_name,
      e.employee_code,
      ch.effective_date as change_date,
      ch.new_salary as new_basic_salary,
      c.allowances as new_allowances,
      ch.change_reason as reason,
      'إدارة الشؤون القانونية' as approved_by
    FROM contract_history ch
    JOIN contracts c ON ch.contract_id = c.id
    JOIN employees e ON c.employee_id = e.id
    ORDER BY ch.effective_date DESC
  `);
  return res.rows;
}


// ==========================================
// 8. SUBSIDIARY EMPLOYEE PROFILE INFORMATION (DEPENDENTS, HISTORY, DOCUMENTS, VIOLATIONS, REWARDS)
// ==========================================

export async function getEmployeeDependents(employeeId: string) {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM employee_dependents WHERE employee_id = $1 ORDER BY name ASC', [employeeId]);
  return res.rows;
}

export async function createEmployeeDependent(data: { employee_id: string; name: string; relationship: string; birth_date?: string; national_id?: string; has_medical_coverage?: boolean }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO employee_dependents (employee_id, name, relationship, birth_date, national_id, has_medical_coverage)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [data.employee_id, data.name, data.relationship, data.birth_date, data.national_id, data.has_medical_coverage || false]
  );
  return res.rows[0];
}

export async function getEmployeeCareerHistory(employeeId: string) {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM employee_career_history WHERE employee_id = $1 ORDER BY change_date DESC', [employeeId]);
  return res.rows;
}

export async function createEmployeeCareerHistory(data: { employee_id: string; change_type: string; change_date: string; from_details?: string; to_details?: string; approved_by?: string; notes?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO employee_career_history (employee_id, change_type, change_date, from_details, to_details, approved_by, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [data.employee_id, data.change_type, data.change_date, data.from_details, data.to_details, data.approved_by, data.notes]
  );
  return res.rows[0];
}

export async function getEmployeePenalties(employeeId: string) {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM employee_penalties WHERE employee_id = $1 ORDER BY penalty_date DESC', [employeeId]);
  return res.rows;
}

export async function createEmployeePenalty(data: { employee_id: string; penalty_type: string; penalty_date: string; amount?: number; reason: string; approved_by?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO employee_penalties (employee_id, penalty_type, penalty_date, amount, reason, approved_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [data.employee_id, data.penalty_type, data.penalty_date, data.amount || 0, data.reason, data.approved_by]
  );
  return res.rows[0];
}

export async function getEmployeeRewards(employeeId: string) {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM employee_rewards WHERE employee_id = $1 ORDER BY reward_date DESC', [employeeId]);
  return res.rows;
}

export async function createEmployeeReward(data: { employee_id: string; reward_type: string; reward_date: string; amount?: number; reason: string; approved_by?: string }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO employee_rewards (employee_id, reward_type, reward_date, amount, reason, approved_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [data.employee_id, data.reward_type, data.reward_date, data.amount || 0, data.reason, data.approved_by]
  );
  return res.rows[0];
}

export async function getEmployeeDocuments(employeeId: string) {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM employee_documents WHERE employee_id = $1 ORDER BY expiry_date ASC', [employeeId]);
  return res.rows;
}

export async function createEmployeeDocument(data: { employee_id: string; doc_type: string; doc_number?: string; expiry_date: string; file_url?: string; alarm_days_before?: number }) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO employee_documents (employee_id, doc_type, doc_number, expiry_date, file_url, alarm_days_before)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [data.employee_id, data.doc_type, data.doc_number, data.expiry_date, data.file_url, data.alarm_days_before || 30]
  );
  return res.rows[0];
}


// ==========================================
// 9. WORKFLOW APPROVAL ENGINE (محرك الموافقات متعدد المستويات)
// ==========================================

export async function getWorkflows(filters: { requester_id?: string; status?: string } = {}) {
  const pool = getPool();
  let query = `
    SELECT w.*, e.name as requester_name, e.employee_code as requester_code
    FROM workflows w
    JOIN employees e ON w.requester_id = e.id
  `;
  const params: any[] = [];
  const where: string[] = [];
  
  if (filters.requester_id) {
    params.push(filters.requester_id);
    where.push(`w.requester_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    where.push(`w.status = $${params.length}`);
  }
  
  if (where.length > 0) {
    query += ' WHERE ' + where.join(' AND ');
  }
  
  query += ' ORDER BY w.created_at DESC';
  const res = await pool.query(query, params);
  
  // For each workflow, load steps
  const list = res.rows;
  for (const wf of list) {
    const stepsRes = await pool.query(
      'SELECT ws.*, u.name as approver_name FROM workflow_steps ws LEFT JOIN users u ON ws.approver_id = u.id WHERE ws.workflow_id = $1 ORDER BY ws.step_number ASC',
      [wf.id]
    );
    wf.steps = stepsRes.rows;
  }
  
  return list;
}

export async function createWorkflow(data: { request_type: string; requester_id: string; details: any; steps: Array<{ step_number: number; approver_role: string }> }) {
  const pool = getPool();
  
  await pool.query('BEGIN');
  try {
    const wfRes = await pool.query(
      `INSERT INTO workflows (request_type, requester_id, details, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING *`,
      [data.request_type, data.requester_id, JSON.stringify(data.details)]
    );
    const workflow = wfRes.rows[0];
    
    // Create Steps
    for (const step of data.steps) {
      await pool.query(
        `INSERT INTO workflow_steps (workflow_id, step_number, approver_role, status)
         VALUES ($1, $2, $3, $4)`,
        [workflow.id, step.step_number, step.approver_role, step.step_number === 1 ? 'pending' : 'pending']
      );
    }
    
    await pool.query('COMMIT');
    return workflow;
  } catch (err) {
    await pool.query('ROLLBACK');
    throw err;
  }
}

export async function approveWorkflowStep(stepId: string, approverId: string, comments?: string, isApproved: boolean = true) {
  const pool = getPool();
  
  await pool.query('BEGIN');
  try {
    const stepStatus = isApproved ? 'approved' : 'rejected';
    const stepRes = await pool.query(
      `UPDATE workflow_steps 
       SET status = $1, approver_id = $2, comments = $3, updated_at = NOW() 
       WHERE id = $4 
       RETURNING *`,
      [stepStatus, approverId, comments || null, stepId]
    );
    
    const step = stepRes.rows[0];
    const wfId = step.workflow_id;
    
    if (!isApproved) {
      // Rejection rejects the entire workflow
      await pool.query(
        "UPDATE workflows SET status = 'rejected' WHERE id = $1",
        [wfId]
      );
    } else {
      // Check if there are further steps
      const nextStepsRes = await pool.query(
        'SELECT * FROM workflow_steps WHERE workflow_id = $1 AND step_number > $2 ORDER BY step_number ASC',
        [wfId, step.step_number]
      );
      
      if (nextStepsRes.rows.length === 0) {
        // No more steps! Approve the full workflow
        await pool.query(
          "UPDATE workflows SET status = 'approved' WHERE id = $1",
          [wfId]
        );
        
        // Execute side effects based on request_type (e.g., actual database inserts/updates)
        const wfRes = await pool.query('SELECT * FROM workflows WHERE id = $1', [wfId]);
        const wf = wfRes.rows[0];
        const details = typeof wf.details === 'string' ? JSON.parse(wf.details) : wf.details;
        
        if (wf.request_type === 'Leave') {
          await pool.query(
            `INSERT INTO leaves (employee_id, leave_type, start_date, end_date, duration, status, reason, approved_by)
             VALUES ($1, $2, $3, $4, $5, 'approved', $6, $7)`,
            [wf.requester_id, details.leave_type, details.start_date, details.end_date, details.duration, details.reason, 'Workflow Engine Approved']
          );
        } else if (wf.request_type === 'Reward') {
          await pool.query(
            `INSERT INTO employee_rewards (employee_id, reward_type, reward_date, amount, reason, approved_by, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'applied')`,
            [wf.requester_id, details.reward_type, details.reward_date, details.amount, details.reason, 'Workflow Engine Approved']
          );
        } else if (wf.request_type === 'Penalty') {
          await pool.query(
            `INSERT INTO employee_penalties (employee_id, penalty_type, penalty_date, amount, reason, approved_by, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'applied')`,
            [wf.requester_id, details.penalty_type, details.penalty_date, details.amount, details.reason, 'Workflow Engine Approved']
          );
        } else if (wf.request_type === 'Transfer') {
          await pool.query(
            `UPDATE employees SET department = $1, position = $2 WHERE id = $3`,
            [details.to_department, details.to_position, wf.requester_id]
          );
          await pool.query(
            `INSERT INTO employee_career_history (employee_id, change_type, change_date, from_details, to_details, approved_by, notes)
             VALUES ($1, 'Transfer', NOW(), $2, $3, $4, $5)`,
            [wf.requester_id, details.from_department, details.to_department, 'Workflow Engine Approved', details.reason]
          );
        } else if (wf.request_type === 'Resignation') {
          await pool.query(
            `UPDATE employees SET status = 'suspended' WHERE id = $3`,
            [wf.requester_id]
          );
          await pool.query(
            `INSERT INTO employee_career_history (employee_id, change_type, change_date, from_details, to_details, approved_by, notes)
             VALUES ($1, 'Resignation', NOW(), 'Active', 'Resigned', 'Workflow Engine Approved', details.reason)`,
            [wf.requester_id, details.reason]
          );
        }
      } else {
        // Set the next step's status to pending (already is by default)
        await pool.query(
          'UPDATE workflows SET current_step = $1 WHERE id = $2',
          [step.step_number + 1, wfId]
        );
      }
    }
    
    await pool.query('COMMIT');
    return step;
  } catch (err) {
    await pool.query('ROLLBACK');
    throw err;
  }
}
