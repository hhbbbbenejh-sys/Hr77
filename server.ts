/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import {
  initDb,
  getDbStatus,
  getDbSchemaSql,
  getUserByEmail,
  verifyUserPassword,
  registerUser,
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getAttendanceByDate,
  getAttendanceForEmployee,
  upsertAttendance,
  getLeaves,
  createLeaveRequest,
  updateLeaveStatus,
  getSalarySlips,
  upsertSalarySlip,
  updateSalarySlipStatus,
  getPool,
  getAllUsers,
  updateUserPassword,
  updateUserStatus,
  updateUserUsername
} from './server/db';
import { DEPARTMENTS } from './server/initialData';
import * as db2 from './server/db_phase2';
import * as dbBio from './server/db_biometric';

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'alquds-plastic-factory-sadat-city-secret-2026';

app.use(express.json());

// Initialize DB immediately
initDb().catch(err => {
  console.error('Initial DB connection failed but continuing in Sandbox mode:', err);
});

// Interface for extended Express Request
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
    role: 'owner' | 'hr' | 'employee';
    employee_id?: string | null;
  };
}

// Authentication Middleware
const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'عذراً، يجب تسجيل الدخول للوصول إلى هذا الجزء.' });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      res.status(403).json({ error: 'جلسة العمل منتهية أو غير صالحة. يرجى إعادة تسجيل الدخول.' });
      return;
    }
    req.user = user;
    next();
  });
};

// Admin/HR check middleware
const requireHR = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'owner')) {
    res.status(403).json({ error: 'عذراً، صلاحيتك لا تسمح بالوصول إلى هذه الصفحة (مخصصة لإدارة الموارد البشرية والمالك فقط).' });
    return;
  }
  next();
};

// ==========================================
// API ROUTES
// ==========================================

// 1. Database and System Info
app.get('/api/db-status', (req: Request, res: Response) => {
  const status = getDbStatus();
  res.json({
    ...status,
    schemaSql: getDbSchemaSql(),
    departments: DEPARTMENTS
  });
});

app.post('/api/db-test', async (req: Request, res: Response) => {
  const result = await initDb();
  res.json({
    success: result.isConnected,
    error: result.error
  });
});

// 2. Authentication
app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
    return;
  }

  try {
    const user = await getUserByEmail(email);
    if (!user) {
      res.status(400).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
      return;
    }

    if (user.is_active === false) {
      res.status(400).json({ error: 'تم تعطيل هذا الحساب حالياً من قبل إدارة الموارد البشرية.' });
      return;
    }

    const isValid = await verifyUserPassword(email, password);
    if (!isValid) {
      res.status(400).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
      return;
    }

    // Sign Token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        employee_id: user.employee_id
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user
    });
  } catch (err: any) {
    res.status(500).json({ error: 'حدث خطأ أثناء تسجيل الدخول: ' + err.message });
  }
});

app.get('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user });
});

// Employee Account Activation (Path 2)
app.post('/api/auth/register-employee', async (req: Request, res: Response) => {
  const { employee_code, national_id, email } = req.body;

  if (!employee_code || !national_id || !email) {
    res.status(400).json({ error: 'يرجى إدخال رقم الموظف، الرقم القومي، والبريد الإلكتروني.' });
    return;
  }

  try {
    const pool = getPool();
    // 1. Find employee by employee_code and national_id
    const empRes = await pool.query(
      'SELECT id, name, email FROM employees WHERE LOWER(employee_code) = LOWER($1) AND national_id = $2',
      [employee_code, national_id]
    );

    if (empRes.rows.length === 0) {
      res.status(400).json({ error: 'لم يتم العثور على موظف مطابق لهذه البيانات (رقم الموظف أو الرقم القومي غير صحيح).' });
      return;
    }

    const emp = empRes.rows[0];

    // 2. Check if this employee already has an account in users table
    const userCheck = await pool.query('SELECT id FROM users WHERE employee_id = $1', [emp.id]);
    if (userCheck.rows.length > 0) {
      res.status(400).json({ error: 'تم إنشاء وتفعيل حساب لهذا الموظف بالفعل. يرجى تسجيل الدخول مباشرة.' });
      return;
    }

    // 3. Check if entered email/username is already taken
    const emailCheck = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (emailCheck.rows.length > 0) {
      res.status(400).json({ error: 'البريد الإلكتروني المدخل مستخدم بالفعل من قبل حساب آخر.' });
      return;
    }

    // 4. Create User login account with default password 'AlQuds@2026'
    const defaultPassword = 'AlQuds@2026';
    const registeredUser = await registerUser({
      email: email,
      name: emp.name,
      role: 'employee',
      employee_id: emp.id
    }, defaultPassword);

    // 5. Update email of the employee in employees table
    await pool.query(
      'UPDATE employees SET email = $1 WHERE id = $2',
      [email, emp.id]
    );

    res.json({
      success: true,
      message: `تم إنشاء وتفعيل حسابك بنجاح! كلمة المرور المؤقتة الخاصة بك هي: ${defaultPassword} . يمكنك الآن استخدامها لتسجيل الدخول، وتغييرها فوراً من ملفك الشخصي.`,
      user: registeredUser
    });

  } catch (err: any) {
    res.status(500).json({ error: 'حدث خطأ غير متوقع أثناء تفعيل الحساب: ' + err.message });
  }
});

// Admin/HR: Get all user logins
app.get('/api/users', authenticateToken, requireHR, async (req: Request, res: Response) => {
  try {
    const users = await getAllUsers();
    res.json(users);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin/HR: Reset user password
app.put('/api/users/:id/password', authenticateToken, requireHR, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { password } = req.body;
  if (!password || password.length < 6) {
    res.status(400).json({ error: 'يجب أن تتكون كلمة المرور الجديدة من 6 خانات على الأقل.' });
    return;
  }
  try {
    await updateUserPassword(id, password);
    res.json({ success: true, message: 'تم إعادة تعيين كلمة المرور بنجاح.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin/HR: Update user status (Enable/Disable)
app.put('/api/users/:id/status', authenticateToken, requireHR, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { is_active } = req.body;
  if (typeof is_active !== 'boolean') {
    res.status(400).json({ error: 'الحقل المطلوب غير صالح.' });
    return;
  }
  try {
    await updateUserStatus(id, is_active);
    res.json({ success: true, message: `تم ${is_active ? 'تفعيل' : 'تعطيل'} الحساب بنجاح.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin/HR: Change user username/email
app.put('/api/users/:id/username', authenticateToken, requireHR, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { username } = req.body;
  if (!username) {
    res.status(400).json({ error: 'يرجى تحديد اسم المستخدم الجديد.' });
    return;
  }
  try {
    // Check if username/email is taken
    const pool = getPool();
    const checkRes = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1) AND id <> $2', [username, id]);
    if (checkRes.rows.length > 0) {
      res.status(400).json({ error: 'اسم المستخدم هذا مستخدم بالفعل من قبل حساب آخر.' });
      return;
    }

    await updateUserUsername(id, username);
    res.json({ success: true, message: 'تم تغيير اسم المستخدم بنجاح.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Employees (HR & Owner only)
app.get('/api/employees', authenticateToken, requireHR, async (req: Request, res: Response) => {
  const { search, department, status } = req.query;
  try {
    const employees = await getEmployees({
      search: search as string,
      department: department as string,
      status: status as string
    });
    res.json(employees);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/employees/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  
  // Employees can only view their own profile unless they are HR/Owner
  if (req.user?.role === 'employee' && req.user.employee_id !== id) {
    res.status(403).json({ error: 'غير مصرح لك باستعراض ملف موظف آخر.' });
    return;
  }

  try {
    const emp = await getEmployeeById(id);
    if (!emp) {
      res.status(404).json({ error: 'الموظف غير موجود.' });
      return;
    }
    res.json(emp);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/employees', authenticateToken, requireHR, async (req: Request, res: Response) => {
  try {
    const newEmp = await createEmployee(req.body);
    res.status(201).json(newEmp);
  } catch (err: any) {
    res.status(500).json({ error: 'حدث خطأ أثناء إضافة الموظف. تأكد من عدم تكرار الكود أو الرقم القومي: ' + err.message });
  }
});

app.put('/api/employees/:id', authenticateToken, requireHR, async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const updated = await updateEmployee(id, req.body);
    if (!updated) {
      res.status(404).json({ error: 'الموظف غير موجود للتحديث.' });
      return;
    }
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/employees/:id', authenticateToken, requireHR, async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const deleted = await deleteEmployee(id);
    if (!deleted) {
      res.status(404).json({ error: 'الموظف غير موجود للحذف.' });
      return;
    }
    res.json({ success: true, message: 'تم حذف الموظف بنجاح من قاعدة البيانات.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Attendance
app.get('/api/attendance', authenticateToken, requireHR, async (req: Request, res: Response) => {
  const { date } = req.query;
  const targetDate = (date as string) || new Date().toISOString().split('T')[0];
  try {
    const list = await getAttendanceByDate(targetDate);
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/attendance/employee/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  if (req.user?.role === 'employee' && req.user.employee_id !== id) {
    res.status(403).json({ error: 'غير مصرح لك باستعراض حضور موظف آخر.' });
    return;
  }

  try {
    const list = await getAttendanceForEmployee(id);
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/attendance/upsert', authenticateToken, requireHR, async (req: Request, res: Response) => {
  try {
    const record = await upsertAttendance(req.body);
    res.json(record);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Leaves
app.get('/api/leaves', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { employee_id, status } = req.query;
  
  // If employee, force filtering by their own employee_id
  const filterEmployeeId = req.user?.role === 'employee' ? req.user.employee_id : (employee_id as string);

  try {
    const list = await getLeaves({
      employee_id: filterEmployeeId,
      status: status as string
    });
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/leaves', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const leaveData = req.body;

  // Employees can only request leaves for themselves
  if (req.user?.role === 'employee') {
    leaveData.employee_id = req.user.employee_id;
    leaveData.status = 'pending'; // Force pending status
  }

  try {
    const created = await createLeaveRequest(leaveData);
    res.status(201).json(created);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/leaves/:id/status', authenticateToken, requireHR, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body; // 'approved' or 'rejected'
  const approvedBy = req.user?.name || 'مسؤول الموارد البشرية';

  if (!status || (status !== 'approved' && status !== 'rejected')) {
    res.status(400).json({ error: 'الحالة المرسلة غير صالحة.' });
    return;
  }

  try {
    const updated = await updateLeaveStatus(id, status, approvedBy);
    if (!updated) {
      res.status(404).json({ error: 'طلب الإجازة غير موجود.' });
      return;
    }
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Salary slips
app.get('/api/salaries', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { month, year, employee_id } = req.query;
  const m = parseInt(month as string) || new Date().getMonth() + 1;
  const y = parseInt(year as string) || new Date().getFullYear();

  try {
    const list = await getSalarySlips(m, y);

    // If regular employee, filter only their own slip
    if (req.user?.role === 'employee') {
      const mySlip = list.filter(s => s.employee_id === req.user?.employee_id);
      res.json(mySlip);
      return;
    }

    if (employee_id) {
      const filtered = list.filter(s => s.employee_id === employee_id);
      res.json(filtered);
      return;
    }

    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/salaries/upsert', authenticateToken, requireHR, async (req: Request, res: Response) => {
  try {
    const record = await upsertSalarySlip(req.body);
    res.json(record);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/salaries/:id/status', authenticateToken, requireHR, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body; // 'approved' or 'paid'

  try {
    const success = await updateSalarySlipStatus(id, status);
    if (!success) {
      res.status(404).json({ error: 'مسير الراتب غير موجود للتعديل.' });
      return;
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// PHASE 2 ERP ROUTES
// ==========================================

// 1. Structural Org Hierarchy
app.get('/api/companies', authenticateToken, async (req, res) => {
  try { res.json(await db2.getCompanies()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/companies', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createCompany(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/branches', authenticateToken, async (req, res) => {
  try { res.json(await db2.getBranches()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/branches', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createBranch(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/org-departments', authenticateToken, async (req, res) => {
  try { res.json(await db2.getOrgDepartments()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/org-departments', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createOrgDepartment(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/sections', authenticateToken, async (req, res) => {
  try { res.json(await db2.getSections()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/sections', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createSection(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/job-titles', authenticateToken, async (req, res) => {
  try { res.json(await db2.getJobTitles()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/job-titles', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createJobTitle(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/grades', authenticateToken, async (req, res) => {
  try { res.json(await db2.getGrades()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/grades', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createGrade(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/cost-centers', authenticateToken, async (req, res) => {
  try { res.json(await db2.getCostCenters()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/cost-centers', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createCostCenter(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/shifts', authenticateToken, async (req, res) => {
  try { res.json(await db2.getShifts()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/shifts', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createShift(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/holidays', authenticateToken, async (req, res) => {
  try { res.json(await db2.getHolidays()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/holidays', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createHoliday(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// 2. Recruitment
app.get('/api/recruitment/jobs', authenticateToken, async (req, res) => {
  try { res.json(await db2.getJobOpenings()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/recruitment/jobs', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createJobOpening(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.put('/api/recruitment/jobs/:id/status', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.updateJobOpeningStatus(req.params.id, req.body.status)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/recruitment/applicants', authenticateToken, requireHR, async (req, res) => {
  const { job_opening_id, status } = req.query;
  try { res.json(await db2.getApplicants({ job_opening_id: job_opening_id as string, status: status as string })); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/recruitment/applicants', authenticateToken, async (req, res) => {
  try { res.status(201).json(await db2.createApplicant(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.put('/api/recruitment/applicants/:id/status', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.updateApplicantStatus(req.params.id, req.body.status)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.put('/api/recruitment/applicants/:id/interview', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.scheduleApplicantInterview(req.params.id, req.body.date)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.put('/api/recruitment/applicants/:id/evaluate', authenticateToken, requireHR, async (req, res) => {
  const { score, notes, status } = req.body;
  try { res.json(await db2.evaluateApplicant(req.params.id, score, notes, status)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// 3. Onboarding
app.get('/api/onboarding/:employeeId', authenticateToken, async (req, res) => {
  try { res.json(await db2.getOnboardingChecklist(req.params.employeeId)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/onboarding', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createOnboardingTask(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.put('/api/onboarding/:id/status', authenticateToken, async (req, res) => {
  const { status } = req.body;
  const approvedBy = (req as AuthenticatedRequest).user?.name || 'مسؤول';
  try { res.json(await db2.updateOnboardingTaskStatus(req.params.id, status, approvedBy)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// 4. Training
app.get('/api/training/courses', authenticateToken, async (req, res) => {
  try { res.json(await db2.getTrainingCourses()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/training/courses', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createTrainingCourse(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.get('/api/training/courses/:id/attendance', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.getTrainingAttendance(req.params.id)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/training/attendance', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.registerTrainingAttendance(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// 5. Assets
app.get('/api/assets', authenticateToken, async (req, res) => {
  try { res.json(await db2.getAssets()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/assets', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createAsset(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.get('/api/assets/assignments', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.getAssetAssignments()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/assets/assignments', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.assignAsset(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.put('/api/assets/assignments/:id/return', authenticateToken, requireHR, async (req, res) => {
  const { returned_date, condition } = req.body;
  try { res.json(await db2.returnAsset(req.params.id, returned_date, condition)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.get('/api/assets/maintenance', authenticateToken, requireHR, async (req, res) => {
  const { asset_id } = req.query;
  try { res.json(await db2.getAssetMaintenance(asset_id as string)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/assets/maintenance', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.logAssetMaintenance(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// 6. Medical Insurance
app.get('/api/medical/insurances', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.getMedicalInsurances()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/medical/insurances', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createMedicalInsurance(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.get('/api/medical/claims', authenticateToken, async (req, res) => {
  try { res.json(await db2.getMedicalClaims()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/medical/claims', authenticateToken, async (req, res) => {
  try { res.status(201).json(await db2.createMedicalClaim(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.put('/api/medical/claims/:id/status', authenticateToken, requireHR, async (req, res) => {
  const { status, approved_amount } = req.body;
  try { res.json(await db2.updateMedicalClaimStatus(req.params.id, status, approved_amount)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// 7. Contracts
app.get('/api/contracts', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.getContracts()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.get('/api/contracts/revisions', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.getSalaryRevisions()); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/contracts', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.createContract(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.put('/api/contracts/:id', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.updateContract(req.params.id, req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/contracts/history', authenticateToken, requireHR, async (req, res) => {
  try { res.status(201).json(await db2.logContractHistory(req.body)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.get('/api/contracts/:id/history', authenticateToken, requireHR, async (req, res) => {
  try { res.json(await db2.getContractHistory(req.params.id)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// 8. Detailed Employee Sub-Profiles
app.get('/api/employees/:id/dependents', authenticateToken, async (req, res) => {
  try { res.json(await db2.getEmployeeDependents(req.params.id)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/employees/:id/dependents', authenticateToken, requireHR, async (req, res) => {
  const data = { ...req.body, employee_id: req.params.id };
  try { res.status(201).json(await db2.createEmployeeDependent(data)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/employees/:id/career-history', authenticateToken, async (req, res) => {
  try { res.json(await db2.getEmployeeCareerHistory(req.params.id)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/employees/:id/career-history', authenticateToken, requireHR, async (req, res) => {
  const data = { ...req.body, employee_id: req.params.id };
  try { res.status(201).json(await db2.createEmployeeCareerHistory(data)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/employees/:id/penalties', authenticateToken, async (req, res) => {
  try { res.json(await db2.getEmployeePenalties(req.params.id)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/employees/:id/penalties', authenticateToken, requireHR, async (req, res) => {
  const data = { ...req.body, employee_id: req.params.id };
  try { res.status(201).json(await db2.createEmployeePenalty(data)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/employees/:id/rewards', authenticateToken, async (req, res) => {
  try { res.json(await db2.getEmployeeRewards(req.params.id)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/employees/:id/rewards', authenticateToken, requireHR, async (req, res) => {
  const data = { ...req.body, employee_id: req.params.id };
  try { res.status(201).json(await db2.createEmployeeReward(data)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/employees/:id/documents', authenticateToken, async (req, res) => {
  try { res.json(await db2.getEmployeeDocuments(req.params.id)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});
app.post('/api/employees/:id/documents', authenticateToken, requireHR, async (req, res) => {
  const data = { ...req.body, employee_id: req.params.id };
  try { res.status(201).json(await db2.createEmployeeDocument(data)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// 9. Workflow Approvals Engine
app.get('/api/workflows', authenticateToken, async (req: AuthenticatedRequest, res) => {
  const requester_id = req.user?.role === 'employee' ? req.user.employee_id : (req.query.requester_id as string);
  const { status } = req.query;
  try {
    const wfs = await db2.getWorkflows({ requester_id: requester_id as string, status: status as string });
    const mapped = wfs.map(wf => {
      const details = typeof wf.details === 'string' ? JSON.parse(wf.details) : wf.details;
      return {
        ...wf,
        employee_name: wf.requester_name,
        employee_code: wf.requester_code,
        description: details?.reason || details?.description || 'طلب موافقة'
      };
    });
    res.json(mapped);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/workflows/pending', authenticateToken, async (req: AuthenticatedRequest, res) => {
  const role = req.user?.role || 'employee';
  if (role === 'employee') {
    res.json([]);
    return;
  }
  try {
    const pool = getPool();
    const stepsRes = await pool.query(`
      SELECT 
        ws.id as step_id,
        ws.step_number,
        ws.approver_role,
        w.id as id,
        w.request_type,
        w.status,
        w.created_at,
        w.details,
        e.name as employee_name,
        e.employee_code
      FROM workflow_steps ws
      JOIN workflows w ON ws.workflow_id = w.id
      JOIN employees e ON w.requester_id = e.id
      WHERE ws.status = 'pending' 
        AND ws.approver_role = $1
        AND w.status = 'pending'
      ORDER BY w.created_at ASC
    `, [role]);
    
    const list = stepsRes.rows.map(row => {
      const details = typeof row.details === 'string' ? JSON.parse(row.details) : row.details;
      return {
        id: row.id,
        step_id: row.step_id,
        request_type: row.request_type,
        employee_name: row.employee_name,
        employee_code: row.employee_code,
        description: details?.reason || details?.description || 'طلب موافقة',
        status: row.status,
        created_at: row.created_at,
        step_number: row.step_number
      };
    });
    
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/workflows', authenticateToken, async (req: AuthenticatedRequest, res) => {
  const requester_id = req.body.employee_id || req.user?.employee_id;
  if (!requester_id) {
    res.status(400).json({ error: 'عذراً، يجب أن تكون مرتبطاً بملف موظف لتتمكن من تقديم طلبات.' });
    return;
  }
  
  const details = req.body.details || { reason: req.body.description || '' };
  const steps = req.body.steps || [
    { step_number: 1, approver_role: 'hr' },
    { step_number: 2, approver_role: 'manager' }
  ];
  
  const data = {
    request_type: req.body.request_type,
    requester_id,
    details,
    steps
  };
  
  try { 
    res.status(201).json(await db2.createWorkflow(data)); 
  } catch (err: any) { 
    res.status(500).json({ error: err.message }); 
  }
});

app.put('/api/workflows/steps/:id/approve', authenticateToken, async (req: AuthenticatedRequest, res) => {
  const approver_id = req.user?.id || '';
  const { comments } = req.body;
  try { res.json(await db2.approveWorkflowStep(req.params.id, approver_id, comments, true)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.put('/api/workflows/steps/:id/reject', authenticateToken, async (req: AuthenticatedRequest, res) => {
  const approver_id = req.user?.id || '';
  const { comments } = req.body;
  try { res.json(await db2.approveWorkflowStep(req.params.id, approver_id, comments, false)); } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// ==========================================
// BIOMETRIC ATTENDANCE SYSTEM ROUTES
// ==========================================

// Get all devices
app.get('/api/biometric/devices', authenticateToken, async (req, res) => {
  try {
    const list = await dbBio.getBiometricDevices();
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Create a device
app.post('/api/biometric/devices', authenticateToken, requireHR, async (req, res) => {
  try {
    const dev = await dbBio.createBiometricDevice(req.body);
    res.status(201).json(dev);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update a device
app.put('/api/biometric/devices/:id', authenticateToken, requireHR, async (req, res) => {
  try {
    const dev = await dbBio.updateBiometricDevice(req.params.id, req.body);
    res.json(dev);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a device
app.delete('/api/biometric/devices/:id', authenticateToken, requireHR, async (req, res) => {
  try {
    await dbBio.deleteBiometricDevice(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get Sync Logs
app.get('/api/biometric/sync-logs', authenticateToken, async (req, res) => {
  try {
    const list = await dbBio.getBiometricSyncLogs();
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get Raw Logs
app.get('/api/biometric/raw-logs', authenticateToken, async (req, res) => {
  try {
    const list = await dbBio.getBiometricRawLogs();
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Trigger Instant Device Sync Simulation
app.post('/api/biometric/sync-now', authenticateToken, requireHR, async (req, res) => {
  const { deviceId, syncType } = req.body;
  if (!deviceId) {
    res.status(400).json({ error: 'يرجى تحديد المعرّف الفريد لجهاز البصمة.' });
    return;
  }
  try {
    const result = await dbBio.syncDeviceNow(deviceId, syncType || 'Incremental');
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// File upload / Excel/CSV Import
app.post('/api/biometric/import', authenticateToken, requireHR, async (req, res) => {
  const { deviceId, logs } = req.body;
  if (!Array.isArray(logs) || logs.length === 0) {
    res.status(400).json({ error: 'صيغة البيانات المرفوعة غير صالحة أو مصفوفة البصمات فارغة.' });
    return;
  }
  try {
    const result = await dbBio.importBiometricLogs(deviceId || null, logs);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Dashboard aggregates KPI
app.get('/api/biometric/stats', authenticateToken, async (req, res) => {
  try {
    const stats = await dbBio.getBiometricStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Change Password Endpoint
app.post('/api/auth/change-password', authenticateToken, async (req: AuthenticatedRequest, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: 'يرجى إدخال كلمة المرور الحالية والجديدة.' });
    return;
  }
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'غير مصرح.' });
      return;
    }
    const isValid = await verifyUserPassword(user.email, currentPassword);
    if (!isValid) {
      res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
      return;
    }
    
    const poolInstance = getPool();
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(newPassword, salt);
    await poolInstance.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, user.id]);
    
    res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// VITE OR STATIC ASSETS ROUTING
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Al-Quds HR full-stack server running on http://localhost:${PORT}`);
  });
}

if (process.env.VERCEL !== '1' && !process.env.VERCEL) {
  startServer();
}

export default app;
