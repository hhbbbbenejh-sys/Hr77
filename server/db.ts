/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import pg from 'pg';
import { Employee, Attendance, LeaveRequest, SalarySlip, AppUser } from '../src/types';
import bcrypt from 'bcryptjs';
import { runMigrations } from './migrations';

const { Pool } = pg;

// Connection variables
const SUPABASE_DB_URL = process.env.SUPABASE_DB_URL;

// Postgres Pool Connection
let pool: pg.Pool | null = null;
let isConnected = false;
let dbError: string | undefined = undefined;

// Export representative Schema SQL Script for frontend display
export const getDbSchemaSql = () => `
-- تفعيل ملحق UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- جدول الموظفين (employees)
CREATE TABLE employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  national_id VARCHAR(14) UNIQUE NOT NULL,
  position VARCHAR(255) NOT NULL,
  department VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(255),
  hire_date DATE NOT NULL,
  salary DECIMAL(12, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'on_leave')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- جدول المستخدمين والصلاحيات (users)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('owner', 'hr', 'employee')),
  employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- جدول الحضور والانصراف (attendance)
CREATE TABLE attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  check_in TIME,
  check_out TIME,
  status VARCHAR(50) NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  UNIQUE (employee_id, date)
);

-- جدول الإجازات (leaves)
CREATE TABLE leaves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type VARCHAR(50) NOT NULL CHECK (leave_type IN ('annual', 'sick', 'casual', 'unpaid')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  duration INT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reason TEXT NOT NULL,
  approved_by VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- جدول مسيرات الرواتب (salaries)
CREATE TABLE salaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  month INT NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INT NOT NULL,
  basic_salary DECIMAL(12, 2) NOT NULL,
  allowances DECIMAL(12, 2) NOT NULL DEFAULT 0,
  deductions DECIMAL(12, 2) NOT NULL DEFAULT 0,
  net_salary DECIMAL(12, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'paid')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  UNIQUE (employee_id, month, year)
);
`;

// Helper connection checker
const checkConnection = () => {
  if (!isConnected || !pool) {
    throw new Error('خطأ في الاتصال: لم يتم تأسيس اتصال ناجح بقاعدة بيانات Supabase. يرجى تهيئة وضبط المتغيرات عبر لوحة الإعدادات أو التحقق من صحة سلسلة الاتصال SUPABASE_DB_URL.');
  }
};

// Core Users Seeding
export const ensureCoreUsers = async (activePool: pg.Pool) => {
  const client = await activePool.connect();
  try {
    const salt = bcrypt.genSaltSync(10);
    
    // Core users with direct short usernames
    const coreUsers = [
      { email: 'admin', name: 'مدير النظام (System Admin)', role: 'owner', password: 'Admin@2026' },
      { email: 'hr1', name: 'HR Officer 1', role: 'hr', password: 'HR1@2026' },
      { email: 'hr2', name: 'HR Officer 2', role: 'hr', password: 'HR2@2026' },
      { email: 'hr3', name: 'HR Officer 3', role: 'hr', password: 'HR3@2026' }
    ];

    for (const u of coreUsers) {
      const passwordHash = bcrypt.hashSync(u.password, salt);
      await client.query(`
        INSERT INTO users (email, password_hash, name, role)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) 
        DO UPDATE SET password_hash = $2, name = $3, role = $4;
      `, [u.email, passwordHash, u.name, u.role]);
    }
    
    // Core users with enterprise domain emails
    const coreUsersWithDomain = [
      { email: 'admin@alquds.com', name: 'مدير النظام (System Admin)', role: 'owner', password: 'Admin@2026' },
      { email: 'hr1@alquds.com', name: 'HR Officer 1', role: 'hr', password: 'HR1@2026' },
      { email: 'hr2@alquds.com', name: 'HR Officer 2', role: 'hr', password: 'HR2@2026' },
      { email: 'hr3@alquds.com', name: 'HR Officer 3', role: 'hr', password: 'HR3@2026' }
    ];

    for (const u of coreUsersWithDomain) {
      const passwordHash = bcrypt.hashSync(u.password, salt);
      await client.query(`
        INSERT INTO users (email, password_hash, name, role)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) 
        DO UPDATE SET password_hash = $2, name = $3, role = $4;
      `, [u.email, passwordHash, u.name, u.role]);
    }
    console.log('[SYNC ENGINE] Seeded and verified core admin/HR accounts successfully.');
  } catch (err: any) {
    console.error('Error seeding core system users:', err.message);
  } finally {
    client.release();
  }
};

// Sync all existing employees with login accounts
export const syncEmployeeAccounts = async (activePool: pg.Pool) => {
  console.log('[SYNC ENGINE] syncEmployeeAccounts disabled in favor of Path 1 and Path 2 account creation.');
};

// Initialize Database connection
export const initDb = async (): Promise<{ isConnected: boolean; error?: string }> => {
  if (!SUPABASE_DB_URL) {
    dbError = 'متغير البيئة SUPABASE_DB_URL غير مضبوط في تكوين النظام. لم يتم تأسيس الاتصال بقاعدة البيانات السحابية.';
    isConnected = false;
    return { isConnected, error: dbError };
  }

  try {
    console.log('Attempting to connect to Supabase PostgreSQL database...');
    pool = new Pool({
      connectionString: SUPABASE_DB_URL,
      ssl: { rejectUnauthorized: false } // Required for Supabase external connections
    });

    // Test query
    const client = await pool.connect();
    const res = await client.query('SELECT NOW()');
    client.release();
    
    console.log(`Successfully connected to Supabase PostgreSQL: ${res.rows[0].now}`);
    isConnected = true;
    dbError = undefined;

    // Run Migrations/Schema Checks automatically using the migration manager
    console.log('Executing automated database migrations...');
    await runMigrations(pool);
    console.log('All migrations executed successfully.');

    // Ensure core system users are seeded and valid
    await ensureCoreUsers(pool);

    // Ensure employee user accounts are synchronized
    await syncEmployeeAccounts(pool);
    
    return { isConnected: true };
  } catch (err: any) {
    console.error('Database connection or migration failed:', err.message);
    dbError = err.message || 'Unknown database connection/migration error';
    isConnected = false;
    return { isConnected: false, error: dbError };
  }
};

// Check current connection status
export const getDbStatus = () => {
  return {
    isConnected,
    isSandboxFallback: false, // Sandbox/mock data is strictly prohibited
    error: dbError
  };
};

// Export active database pool
export const getPool = () => {
  checkConnection();
  return pool!;
};

// ==========================================
// DB OPERATIONS: SYSTEM USERS / AUTHENTICATION
// ==========================================

export const getUserByEmail = async (email: string): Promise<AppUser | null> => {
  checkConnection();
  // Enhanced query to resolve email, custom username (admin, hr1, hr2, hr3), or Employee Code
  const res = await pool!.query(
    `SELECT u.id, u.email, u.name, u.role, u.employee_id, u.is_active 
     FROM users u
     LEFT JOIN employees e ON u.employee_id = e.id
     WHERE LOWER(u.email) = LOWER($1)
        OR LOWER(u.email) = LOWER($1 || '@alquds.com')
        OR LOWER(u.email) = LOWER($1 || '@alquds-plastic.com')
        OR (e.employee_code IS NOT NULL AND LOWER(e.employee_code) = LOWER($1))`,
    [email]
  );
  return res.rows.length > 0 ? res.rows[0] : null;
};

export const verifyUserPassword = async (email: string, passwordPlain: string): Promise<boolean> => {
  checkConnection();
  // Enhanced query to support password verification of any matched alias username
  const res = await pool!.query(
    `SELECT u.password_hash 
     FROM users u
     LEFT JOIN employees e ON u.employee_id = e.id
     WHERE LOWER(u.email) = LOWER($1)
        OR LOWER(u.email) = LOWER($1 || '@alquds.com')
        OR LOWER(u.email) = LOWER($1 || '@alquds-plastic.com')
        OR (e.employee_code IS NOT NULL AND LOWER(e.employee_code) = LOWER($1))`,
    [email]
  );
  if (res.rows.length === 0) return false;
  return bcrypt.compareSync(passwordPlain, res.rows[0].password_hash);
};

export const registerUser = async (user: Omit<AppUser, 'id'>, passwordPlain: string): Promise<AppUser> => {
  checkConnection();
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(passwordPlain, salt);

  const res = await pool!.query(
    `INSERT INTO users (email, password_hash, name, role, employee_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, email, name, role, employee_id`,
    [user.email, passwordHash, user.name, user.role, user.employee_id || null]
  );
  return res.rows[0];
};

export const getAllUsers = async (): Promise<any[]> => {
  checkConnection();
  const res = await pool!.query(
    `SELECT u.id, u.email, u.name, u.role, u.employee_id, u.is_active, u.created_at,
            e.employee_code, e.department, e.position
     FROM users u
     LEFT JOIN employees e ON u.employee_id = e.id
     ORDER BY u.created_at DESC`
  );
  return res.rows;
};

export const updateUserPassword = async (userId: string, passwordPlain: string): Promise<boolean> => {
  checkConnection();
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(passwordPlain, salt);
  await pool!.query(
    'UPDATE users SET password_hash = $1 WHERE id = $2',
    [passwordHash, userId]
  );
  return true;
};

export const updateUserStatus = async (userId: string, isActive: boolean): Promise<boolean> => {
  checkConnection();
  await pool!.query(
    'UPDATE users SET is_active = $1 WHERE id = $2',
    [isActive, userId]
  );
  return true;
};

export const updateUserUsername = async (userId: string, username: string): Promise<boolean> => {
  checkConnection();
  await pool!.query(
    'UPDATE users SET email = $1 WHERE id = $2',
    [username, userId]
  );
  return true;
};

// ==========================================
// DB OPERATIONS: EMPLOYEES
// ==========================================

export const getEmployees = async (filters: { search?: string; department?: string; status?: string }): Promise<Employee[]> => {
  checkConnection();
  let query = 'SELECT * FROM employees WHERE 1=1';
  const params: any[] = [];
  let paramIndex = 1;

  if (filters.search) {
    query += ` AND (name ILIKE $${paramIndex} OR employee_code ILIKE $${paramIndex} OR national_id ILIKE $${paramIndex})`;
    params.push(`%${filters.search}%`);
    paramIndex++;
  }

  if (filters.department) {
    query += ` AND department = $${paramIndex}`;
    params.push(filters.department);
    paramIndex++;
  }

  if (filters.status) {
    query += ` AND status = $${paramIndex}`;
    params.push(filters.status);
    paramIndex++;
  }

  query += ' ORDER BY employee_code ASC';
  const res = await pool!.query(query, params);
  return res.rows;
};

export const getEmployeeById = async (id: string): Promise<Employee | null> => {
  checkConnection();
  const res = await pool!.query('SELECT * FROM employees WHERE id = $1', [id]);
  return res.rows.length > 0 ? res.rows[0] : null;
};

export const createEmployee = async (employee: Omit<Employee, 'id'> & { userUsername?: string; userPassword?: string }): Promise<Employee> => {
  checkConnection();
  
  const { userUsername, userPassword, ...employeeData } = employee;

  const keys: string[] = [];
  const values: any[] = [];
  const placeholders: string[] = [];
  let index = 1;

  Object.entries(employeeData).forEach(([key, val]) => {
    if (key === 'id' || key === 'created_at') return;
    keys.push(key);
    values.push(val);
    placeholders.push(`$${index}`);
    index++;
  });

  const query = `INSERT INTO employees (${keys.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
  const res = await pool!.query(query, values);
  const newEmp = res.rows[0];

  // Auto-create user login account for the new employee using custom Username and Password
  try {
    const salt = bcrypt.genSaltSync(10);
    const finalUsername = userUsername || newEmp.employee_code;
    const finalPassword = userPassword || 'AlQuds2026';
    const passwordHash = bcrypt.hashSync(finalPassword, salt);
    
    // Check if the username is already taken to avoid crashes
    const uCheck = await pool!.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [finalUsername]);
    if (uCheck.rows.length > 0) {
      console.warn(`[SYNC ENGINE] Username ${finalUsername} already exists. Skipping user auto-creation.`);
    } else {
      await pool!.query(`
        INSERT INTO users (email, password_hash, name, role, employee_id)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (email) DO NOTHING;
      `, [finalUsername, passwordHash, newEmp.name, 'employee', newEmp.id]);
      console.log(`[SYNC ENGINE] Auto-created user credentials for ${finalUsername}`);
    }
  } catch (err: any) {
    console.error('Error auto-creating user for new employee:', err.message);
  }

  return newEmp;
};

export const updateEmployee = async (id: string, employee: Partial<Employee>): Promise<Employee | null> => {
  checkConnection();
  const setClause: string[] = [];
  const values: any[] = [];
  let index = 1;

  Object.entries(employee).forEach(([key, val]) => {
    if (key === 'id' || key === 'created_at') return;
    setClause.push(`${key} = $${index}`);
    values.push(val);
    index++;
  });

  if (setClause.length === 0) return null;

  values.push(id);
  const query = `UPDATE employees SET ${setClause.join(', ')} WHERE id = $${index} RETURNING *`;
  const res = await pool!.query(query, values);
  const updatedEmp = res.rows[0];

  if (updatedEmp) {
    // Keep user's display name and code synchronized
    try {
      await pool!.query(
        'UPDATE users SET name = $1, email = $2 WHERE employee_id = $3',
        [updatedEmp.name, updatedEmp.employee_code, updatedEmp.id]
      );
    } catch (err: any) {
      console.error('Error updating user name/email on employee update:', err.message);
    }
  }

  return updatedEmp;
};

export const deleteEmployee = async (id: string): Promise<boolean> => {
  checkConnection();
  const res = await pool!.query('DELETE FROM employees WHERE id = $1', [id]);
  return (res.rowCount ?? 0) > 0;
};

// ==========================================
// DB OPERATIONS: ATTENDANCE
// ==========================================

export const getAttendanceByDate = async (date: string): Promise<Attendance[]> => {
  checkConnection();
  const res = await pool!.query(
    `SELECT a.*, e.employee_code, e.name as employee_name
     FROM attendance a
     JOIN employees e ON a.employee_id = e.id
     WHERE a.date = $1`,
    [date]
  );
  return res.rows;
};

export const getAttendanceForEmployee = async (employeeId: string): Promise<Attendance[]> => {
  checkConnection();
  const res = await pool!.query(
    'SELECT * FROM attendance WHERE employee_id = $1 ORDER BY date DESC',
    [employeeId]
  );
  return res.rows;
};

export const upsertAttendance = async (attendance: Omit<Attendance, 'id'>): Promise<Attendance> => {
  checkConnection();
  const res = await pool!.query(
    `INSERT INTO attendance (employee_id, date, check_in, check_out, status, notes)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (employee_id, date)
     DO UPDATE SET check_in = EXCLUDED.check_in, check_out = EXCLUDED.check_out, status = EXCLUDED.status, notes = EXCLUDED.notes
     RETURNING *`,
    [
      attendance.employee_id,
      attendance.date,
      attendance.check_in,
      attendance.check_out,
      attendance.status,
      attendance.notes || null
    ]
  );
  return res.rows[0];
};

// ==========================================
// DB OPERATIONS: LEAVES
// ==========================================

export const getLeaves = async (filters: { employee_id?: string; status?: string }): Promise<LeaveRequest[]> => {
  checkConnection();
  let query = `
    SELECT l.*, e.employee_code, e.name as employee_name
    FROM leaves l
    JOIN employees e ON l.employee_id = e.id
    WHERE 1=1
  `;
  const params: any[] = [];
  let idx = 1;

  if (filters.employee_id) {
    query += ` AND l.employee_id = $${idx}`;
    params.push(filters.employee_id);
    idx++;
  }

  if (filters.status) {
    query += ` AND l.status = $${idx}`;
    params.push(filters.status);
    idx++;
  }

  query += ' ORDER BY l.created_at DESC';
  const res = await pool!.query(query, params);
  return res.rows;
};

export const createLeaveRequest = async (leave: Omit<LeaveRequest, 'id'>): Promise<LeaveRequest> => {
  checkConnection();
  const res = await pool!.query(
    `INSERT INTO leaves (employee_id, leave_type, start_date, end_date, duration, status, reason)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      leave.employee_id,
      leave.leave_type,
      leave.start_date,
      leave.end_date,
      leave.duration,
      leave.status || 'pending',
      leave.reason
    ]
  );
  return res.rows[0];
};

export const updateLeaveStatus = async (id: string, status: 'approved' | 'rejected', approvedBy: string): Promise<LeaveRequest | null> => {
  checkConnection();
  const res = await pool!.query(
    `UPDATE leaves
     SET status = $1, approved_by = $2
     WHERE id = $3
     RETURNING *`,
    [status, approvedBy, id]
  );

  if (res.rows.length > 0 && status === 'approved') {
    // update employee status to on_leave
    await pool!.query("UPDATE employees SET status = 'on_leave' WHERE id = $1", [res.rows[0].employee_id]);
  }
  return res.rows.length > 0 ? res.rows[0] : null;
};

// ==========================================
// DB OPERATIONS: SALARIES / PAYROLL
// ==========================================

export const getSalarySlips = async (month: number, year: number): Promise<SalarySlip[]> => {
  checkConnection();
  
  // 1. Fetch saved slips from Postgres
  const res = await pool!.query(
    `SELECT s.*, e.employee_code, e.name as employee_name, e.position as employee_position, e.department as employee_department
     FROM salaries s
     JOIN employees e ON s.employee_id = e.id
     WHERE s.month = $1 AND s.year = $2`,
    [month, year]
  );

  if (res.rows.length > 0) {
    return res.rows;
  }

  // 2. If no saved slips exist for this period, fetch real active employees from Postgres to create dynamic drafts
  const empRes = await pool!.query("SELECT * FROM employees WHERE status != 'suspended' ORDER BY employee_code ASC");
  
  const slips: SalarySlip[] = empRes.rows.map(emp => {
    const allowances = Math.round(Number(emp.salary) * 0.12); // basic 12% allowances
    const deductions = 0;
    const basic_salary = Number(emp.salary);
    return {
      id: `slip-draft-${emp.id}-${month}-${year}`,
      employee_id: emp.id,
      employee_code: emp.employee_code,
      employee_name: emp.name,
      employee_position: emp.position,
      employee_department: emp.department,
      month,
      year,
      basic_salary,
      allowances,
      deductions,
      net_salary: basic_salary + allowances - deductions,
      status: 'draft'
    };
  });

  return slips;
};

export const upsertSalarySlip = async (slip: Omit<SalarySlip, 'id'>): Promise<SalarySlip> => {
  checkConnection();
  const res = await pool!.query(
    `INSERT INTO salaries (employee_id, month, year, basic_salary, allowances, deductions, net_salary, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (employee_id, month, year)
     DO UPDATE SET basic_salary = EXCLUDED.basic_salary, allowances = EXCLUDED.allowances, deductions = EXCLUDED.deductions, net_salary = EXCLUDED.net_salary, status = EXCLUDED.status
     RETURNING *`,
    [
      slip.employee_id,
      slip.month,
      slip.year,
      slip.basic_salary,
      slip.allowances,
      slip.deductions,
      slip.net_salary,
      slip.status
    ]
  );
  return res.rows[0];
};

export const updateSalarySlipStatus = async (id: string, status: 'approved' | 'paid'): Promise<boolean> => {
  checkConnection();
  const res = await pool!.query(
    'UPDATE salaries SET status = $1 WHERE id = $2',
    [status, id]
  );
  return (res.rowCount ?? 0) > 0;
};
