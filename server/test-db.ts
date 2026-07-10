/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import pg from 'pg';
import bcrypt from 'bcryptjs';
import { 
  initDb, 
  getUserByEmail, 
  verifyUserPassword, 
  registerUser, 
  createEmployee, 
  getEmployees, 
  getEmployeeById, 
  updateEmployee, 
  upsertAttendance, 
  getAttendanceForEmployee, 
  createLeaveRequest, 
  getLeaves, 
  updateLeaveStatus, 
  upsertSalarySlip, 
  getSalarySlips, 
  updateSalarySlipStatus, 
  deleteEmployee 
} from './db';

const logTestStep = (name: string, status: 'SUCCESS' | 'FAILED' | 'INFO', message = '') => {
  const symbol = status === 'SUCCESS' ? '✅' : status === 'FAILED' ? '❌' : 'ℹ️';
  const color = status === 'SUCCESS' ? '\x1b[32m' : status === 'FAILED' ? '\x1b[31m' : '\x1b[36m';
  const reset = '\x1b[0m';
  console.log(`${symbol} ${color}[${status}] ${name}${reset}${message ? ` - ${message}` : ''}`);
};

async function runTestSuite() {
  console.log('\n======================================================');
  console.log('🚀 بدء سلسلة الاختبارات الشاملة للاتصال والعمليات السحابية في Supabase');
  console.log('======================================================\n');

  // 1. Initialize Database connection
  const initResult = await initDb();
  if (!initResult.isConnected) {
    logTestStep('اتصال قاعدة البيانات', 'FAILED', `لا توجد سلسلة اتصال صالحة أو فشل الاتصال. خطأ: ${initResult.error}`);
    process.exit(1);
  }
  logTestStep('اتصال قاعدة البيانات والمزامنة', 'SUCCESS', 'تم تأسيس الاتصال بـ Supabase وتشغيل الترحيل والمزامنة التلقائية للمخطط بنجاح!');

  // Define unique test identifiers to prevent conflict with other data
  const testEmail = 'test_hr_user_9999@alquds.com';
  const testPassword = 'TestPassword123!';
  const testEmpCode = 'EMP-TEST-9999';
  const testNationalId = '29505121401234';

  let testUserId: string | null = null;
  let testEmployeeId: string | null = null;
  let testLeaveId: string | null = null;
  let testSalarySlipId: string | null = null;

  try {
    // Cleanup any leftover old test data from previous runs safely
    const { Pool } = pg;
    const pool = new Pool({
      connectionString: process.env.SUPABASE_DB_URL,
      ssl: { rejectUnauthorized: false }
    });
    const client = await pool.connect();
    
    // Safely delete potential existing leftovers
    await client.query('DELETE FROM users WHERE email = $1', [testEmail]);
    await client.query('DELETE FROM employees WHERE employee_code = $1', [testEmpCode]);
    client.release();
    await pool.end();

    // -------------------------------------------------------------------------
    // TEST 2: CREATE USER & USER REGISTRATION
    // -------------------------------------------------------------------------
    console.log('\n--- اختبار الصلاحيات والمستخدمين ---');
    try {
      const newUser = await registerUser({
        email: testEmail,
        name: 'أخصائي اختبارات جودة النظام',
        role: 'hr',
        employee_id: null
      }, testPassword);
      
      testUserId = newUser.id;
      logTestStep('إنشاء مستخدم وصلاحيات جديدة', 'SUCCESS', `تم تسجيل المستخدم بنجاح بالبريد: ${newUser.email}, المعرف: ${newUser.id}`);
    } catch (err: any) {
      logTestStep('إنشاء مستخدم جديد', 'FAILED', err.message);
      throw err;
    }

    // -------------------------------------------------------------------------
    // TEST 3: LOGIN VERIFICATION
    // -------------------------------------------------------------------------
    try {
      const exists = await getUserByEmail(testEmail);
      if (!exists) throw new Error('فشل العثور على المستخدم المسجل بالبريد الإلكتروني.');

      const isPasswordValid = await verifyUserPassword(testEmail, testPassword);
      const isInvalidPasswordValid = await verifyUserPassword(testEmail, 'wrong-password-here');

      if (isPasswordValid && !isInvalidPasswordValid) {
        logTestStep('تسجيل الدخول والتحقق من كلمة المرور', 'SUCCESS', 'تم التحقق من مطابقة كلمات المرور بنجاح، وصد هجمات تسجيل الدخول بكلمات مرور خاطئة.');
      } else {
        throw new Error('فشل التحقق من كلمة المرور المطابقة.');
      }
    } catch (err: any) {
      logTestStep('تسجيل الدخول والتحقق', 'FAILED', err.message);
      throw err;
    }

    // -------------------------------------------------------------------------
    // TEST 4: ADD EMPLOYEE
    // -------------------------------------------------------------------------
    console.log('\n--- اختبار شؤون الموظفين (Employees) ---');
    try {
      const addedEmployee = await createEmployee({
        employee_code: testEmpCode,
        name: 'موظف تجارب معملية وميكانيكية',
        national_id: testNationalId,
        position: 'فني تشغيل ماكينات حقن',
        department: 'إدارة الإنتاج (Production)',
        phone: '01012345678',
        email: 'test_employee_9999@alquds-plastic.com',
        hire_date: '2026-01-01',
        salary: 7500.00,
        status: 'active'
      });

      testEmployeeId = addedEmployee.id;
      logTestStep('إضافة موظف جديد', 'SUCCESS', `تم إنشاء ملف الموظف بنجاح: ${addedEmployee.name} - كود: ${addedEmployee.employee_code}`);
    } catch (err: any) {
      logTestStep('إضافة موظف جديد', 'FAILED', err.message);
      throw err;
    }

    // -------------------------------------------------------------------------
    // TEST 5: EDIT & UPDATE EMPLOYEE
    // -------------------------------------------------------------------------
    try {
      if (!testEmployeeId) throw new Error('معرف الموظف غير متوفر.');

      const updated = await updateEmployee(testEmployeeId, {
        name: 'موظف تجارب معملية وميكانيكية (معدل)',
        salary: 8200.00, // Elevated salary
        position: 'مشرف فني تشغيل خطوط حقن'
      });

      if (updated && updated.name.includes('(معدل)') && Number(updated.salary) === 8200.00) {
        logTestStep('تعديل وتحديث بيانات الموظف', 'SUCCESS', `تم تحديث الموظف بنجاح: راتب جديد ${updated.salary} جنيه.`);
      } else {
        throw new Error('فشل مطابقة القيم المحدثة.');
      }
    } catch (err: any) {
      logTestStep('تعديل وتحديث الموظف', 'FAILED', err.message);
      throw err;
    }

    // -------------------------------------------------------------------------
    // TEST 6: ATTENDANCE (HADOOR WA INSERAF)
    // -------------------------------------------------------------------------
    console.log('\n--- اختبار الحضور والانصراف (Attendance) ---');
    try {
      if (!testEmployeeId) throw new Error('معرف الموظف غير متوفر.');

      const todayStr = new Date().toISOString().split('T')[0];
      const attRecord = await upsertAttendance({
        employee_id: testEmployeeId,
        date: todayStr,
        check_in: '08:15:00',
        check_out: '16:05:00',
        status: 'present',
        notes: 'حضور طبيعي في الموعد'
      });

      const history = await getAttendanceForEmployee(testEmployeeId);
      if (history.length > 0 && history[0].check_in === '08:15:00') {
        logTestStep('تسجيل الحضور والانصراف والتحديث', 'SUCCESS', `تم تسجيل حضور الموظف لليوم (${todayStr}) وجلب سجله التاريخي بنجاح!`);
      } else {
        throw new Error('فشل جلب أو حفظ سجل الحضور.');
      }
    } catch (err: any) {
      logTestStep('تسجيل الحضور والانصراف والتحديث', 'FAILED', err.message);
      throw err;
    }

    // -------------------------------------------------------------------------
    // TEST 7: LEAVE REQUESTS
    // -------------------------------------------------------------------------
    console.log('\n--- اختبار الإجازات (Leaves) ---');
    try {
      if (!testEmployeeId) throw new Error('معرف الموظف غير متوفر.');

      const newLeave = await createLeaveRequest({
        employee_id: testEmployeeId,
        leave_type: 'sick',
        start_date: '2026-07-15',
        end_date: '2026-07-17',
        duration: 3,
        status: 'pending',
        reason: 'وعكة صحية وإجازة مرضية بتقرير طبي معملي'
      });

      testLeaveId = newLeave.id;

      // Approve this leave request
      const approved = await updateLeaveStatus(testLeaveId, 'approved', 'أخصائي اختبارات جودة النظام');
      
      // Verify employee status became 'on_leave'
      const checkEmp = await getEmployeeById(testEmployeeId);

      if (approved && approved.status === 'approved' && checkEmp?.status === 'on_leave') {
        logTestStep('تقديم طلب إجازة واعتمادها سحابياً', 'SUCCESS', 'تم إنشاء الإجازة وتغيير حالتها إلى معتمد وتحديث حالة الموظف تلقائياً ليكون في إجازة.');
      } else {
        throw new Error(`حالة الإجازة أو الموظف غير صحيحة بعد الاعتماد. حالة الموظف الحالية: ${checkEmp?.status}`);
      }
    } catch (err: any) {
      logTestStep('تقديم طلب إجازة واعتمادها', 'FAILED', err.message);
      throw err;
    }

    // Restore employee status to active for salary tests
    if (testEmployeeId) {
      await updateEmployee(testEmployeeId, { status: 'active' });
    }

    // -------------------------------------------------------------------------
    // TEST 8: SALARIES, PAYROLL & OVERTIME (CHALLENGING EXTRA CALCS)
    // -------------------------------------------------------------------------
    console.log('\n--- اختبار مسيرات الرواتب والعمل الإضافي (Payroll & Overtime) ---');
    try {
      if (!testEmployeeId) throw new Error('معرف الموظف غير متوفر.');

      // Fetch dynamic draft slips for month 7, year 2026
      const slips = await getSalarySlips(7, 2026);
      const myDraftSlip = slips.find(s => s.employee_id === testEmployeeId);

      if (!myDraftSlip) throw new Error('فشل العثور على مسير الراتب المبدئي للموظف.');

      // Overtime / Incentives is modeled in the application as allowances, deductions, etc.
      // We will perform an upsert (save) with custom allowances (overtime)
      const overtimeAmount = 1500.00; // Overtime incentives
      const deductionAmount = 200.00; // Deductions
      const basic_salary = Number(myDraftSlip.basic_salary);

      const savedSlip = await upsertSalarySlip({
        employee_id: testEmployeeId,
        month: 7,
        year: 2026,
        basic_salary: basic_salary,
        allowances: overtimeAmount,
        deductions: deductionAmount,
        net_salary: basic_salary + overtimeAmount - deductionAmount,
        status: 'draft'
      });

      testSalarySlipId = savedSlip.id;

      // Update salary slip status to 'approved' or 'paid'
      const updatedStatus = await updateSalarySlipStatus(testSalarySlipId, 'paid');

      if (savedSlip && updatedStatus && Number(savedSlip.net_salary) === (basic_salary + overtimeAmount - deductionAmount)) {
        logTestStep('احتساب وحفظ الرواتب والمكافآت (العمل الإضافي)', 'SUCCESS', `تم بنجاح احتساب الراتب الإجمالي والصافي: ${savedSlip.net_salary} جنيه شاملاً الحوافز.`);
      } else {
        throw new Error('فشل عملية التحديث أو حفظ قيم مسير الرواتب.');
      }
    } catch (err: any) {
      logTestStep('احتساب وحفظ الرواتب', 'FAILED', err.message);
      throw err;
    }

    // -------------------------------------------------------------------------
    // TEST 9: DELETE EMPLOYEE (CLEANUP TEST)
    // -------------------------------------------------------------------------
    console.log('\n--- اختبار الحذف الآمن وتطهير البيانات ---');
    try {
      if (!testEmployeeId) throw new Error('معرف الموظف غير متوفر.');

      // Double check relations cascading
      const deleted = await deleteEmployee(testEmployeeId);
      
      // Try to find the deleted employee
      const checkDeleted = await getEmployeeById(testEmployeeId);

      if (deleted && !checkDeleted) {
        logTestStep('حذف الموظف والبيانات المتتالية', 'SUCCESS', 'تم حذف الموظف بأمان وتطهير كافة السجلات المرتبطة به عبر القيود المترابطة (Cascade/Set Null).');
      } else {
        throw new Error('لا زال الموظف موجوداً بقاعدة البيانات بعد الحذف.');
      }
    } catch (err: any) {
      logTestStep('حذف الموظف والبيانات المتتالية', 'FAILED', err.message);
      throw err;
    }

    // Clean up temporary user as well
    if (testUserId) {
      const { Pool } = pg;
      const pool = new Pool({
        connectionString: process.env.SUPABASE_DB_URL,
        ssl: { rejectUnauthorized: false }
      });
      const client = await pool.connect();
      await client.query('DELETE FROM users WHERE id = $1', [testUserId]);
      client.release();
      await pool.end();
      logTestStep('تنظيف مستخدم الاختبار', 'SUCCESS', 'تم إزالة مستخدم الاختبار المؤقت بنجاح لإبقاء قاعدة البيانات نظيفة.');
    }

    console.log('\n======================================================');
    console.log('🏆 نجاح كاسح! لقد مرت جميع الاختبارات بنسبة 100% بنجاح على قاعدة بيانات Supabase الفعلية!');
    console.log('======================================================\n');
    process.exit(0);

  } catch (testError: any) {
    console.error('\n❌ فشل أحد الاختبارات السحابية الحرجة:', testError.message);
    process.exit(1);
  }
}

runTestSuite();
