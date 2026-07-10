/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import pg from 'pg';
import bcrypt from 'bcryptjs';
import { generateEmployees, getInitialUsers, getInitialUsersPasswords } from './initialData';

export interface Migration {
  id: string;
  name: string;
  up: (client: pg.PoolClient) => Promise<void>;
}

export const migrations: Migration[] = [
  {
    id: '001_initial_schema',
    name: 'إنشاء الجداول والتركيبة الأساسية للنظام',
    up: async (client) => {
      // 1. Enable UUID Extension
      await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');
      
      // 2. Employees table
      await client.query(`
        CREATE TABLE IF NOT EXISTS employees (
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
      `);

      // 3. Users table
      await client.query(`
        CREATE TABLE IF NOT EXISTS users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email VARCHAR(255) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          name VARCHAR(255) NOT NULL,
          role VARCHAR(50) NOT NULL CHECK (role IN ('owner', 'hr', 'employee')),
          employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // 4. Attendance table
      await client.query(`
        CREATE TABLE IF NOT EXISTS attendance (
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
      `);

      // 5. Leaves table
      await client.query(`
        CREATE TABLE IF NOT EXISTS leaves (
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
      `);

      // 6. Salaries table
      await client.query(`
        CREATE TABLE IF NOT EXISTS salaries (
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
      `);

      // 7. Creating Indexes
      await client.query('CREATE INDEX IF NOT EXISTS idx_employees_code ON employees(employee_code);');
      await client.query('CREATE INDEX IF NOT EXISTS idx_employees_name ON employees(name);');
      await client.query('CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);');
      await client.query('CREATE INDEX IF NOT EXISTS idx_leaves_employee ON leaves(employee_id);');
      await client.query('CREATE INDEX IF NOT EXISTS idx_salaries_period ON salaries(month, year);');
    }
  },
  {
    id: '002_seed_initial_data',
    name: 'تهيئة وحقن البيانات الأساسية للمستخدمين والموظفين',
    up: async (client) => {
      // Check if users table is empty before seeding
      const checkUsers = await client.query('SELECT COUNT(*) FROM users');
      const userCount = parseInt(checkUsers.rows[0].count);
      
      if (userCount === 0) {
        console.log('[MIGRATION] Seeding initial users and employee batch into Supabase...');
        
        const seedEmployees = generateEmployees().slice(0, 50); // Seed first 50 to avoid massive seed payload
        for (const emp of seedEmployees) {
          await client.query(
            `INSERT INTO employees (id, employee_code, name, national_id, position, department, phone, email, hire_date, salary, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
             ON CONFLICT (employee_code) DO NOTHING`,
            [emp.id, emp.employee_code, emp.name, emp.national_id, emp.position, emp.department, emp.phone, emp.email, emp.hire_date, emp.salary, emp.status]
          );
        }
        
        const seedUsers = getInitialUsers();
        const passwords = getInitialUsersPasswords();
        for (const usr of seedUsers) {
          // Link to matching employee if applicable
          const empCode = usr.role === 'employee' ? 'EMP-1001' : null;
          let empId: string | null = null;
          if (empCode) {
            const empRes = await client.query('SELECT id FROM employees WHERE employee_code = $1', [empCode]);
            if (empRes.rows.length > 0) empId = empRes.rows[0].id;
          }

          const passHash = passwords[usr.email] || bcrypt.hashSync('AlQuds2026', 10);
          await client.query(
            `INSERT INTO users (id, email, password_hash, name, role, employee_id)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (email) DO NOTHING`,
            [usr.id, usr.email, passHash, usr.name, usr.role, empId]
          );
        }
        console.log('[MIGRATION] Initial data seeded successfully.');
      }
    }
  },
  {
    id: '003_hr_enterprise_phase2',
    name: 'توسعة النظام إلى ERP HR متكامل (المرحلة الثانية)',
    up: async (client) => {
      // 1. Structural Tables
      await client.query(`
        CREATE TABLE IF NOT EXISTS companies (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          logo TEXT,
          tax_number VARCHAR(100),
          address TEXT,
          phone VARCHAR(50),
          email VARCHAR(255),
          website VARCHAR(255),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS branches (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
          name VARCHAR(255) NOT NULL,
          city VARCHAR(100) NOT NULL,
          address TEXT,
          phone VARCHAR(50),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS org_departments (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
          name VARCHAR(255) NOT NULL,
          code VARCHAR(50) UNIQUE,
          manager_id UUID,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS sections (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          department_id UUID REFERENCES org_departments(id) ON DELETE CASCADE,
          name VARCHAR(255) NOT NULL,
          code VARCHAR(50),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS job_titles (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          title VARCHAR(255) NOT NULL,
          code VARCHAR(50) UNIQUE,
          description TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS grades (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          code VARCHAR(50) UNIQUE,
          min_salary DECIMAL(12, 2),
          max_salary DECIMAL(12, 2),
          description TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS cost_centers (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          code VARCHAR(50) UNIQUE,
          description TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS shifts (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          start_time TIME NOT NULL,
          end_time TIME NOT NULL,
          late_grace_minutes INT DEFAULT 15,
          early_leave_allowed BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // 2. Safely add columns to employees
      await client.query(`
        ALTER TABLE employees 
        ADD COLUMN IF NOT EXISTS birth_date DATE,
        ADD COLUMN IF NOT EXISTS gender VARCHAR(20),
        ADD COLUMN IF NOT EXISTS marital_status VARCHAR(50),
        ADD COLUMN IF NOT EXISTS religion VARCHAR(50),
        ADD COLUMN IF NOT EXISTS address TEXT,
        ADD COLUMN IF NOT EXISTS qualification VARCHAR(255),
        ADD COLUMN IF NOT EXISTS graduation_year INT,
        ADD COLUMN IF NOT EXISTS university VARCHAR(255),
        ADD COLUMN IF NOT EXISTS grade VARCHAR(100),
        ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS section_id UUID REFERENCES sections(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS job_title_id UUID REFERENCES job_titles(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS grade_id UUID REFERENCES grades(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS cost_center_id UUID REFERENCES cost_centers(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS manager_id UUID REFERENCES employees(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS shift_id UUID REFERENCES shifts(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS archive_reason TEXT;
      `);

      // 3. Subsidiary Employee Tables
      await client.query(`
        CREATE TABLE IF NOT EXISTS employee_dependents (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          name VARCHAR(255) NOT NULL,
          relationship VARCHAR(100) NOT NULL,
          birth_date DATE,
          national_id VARCHAR(14),
          has_medical_coverage BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS employee_career_history (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          change_type VARCHAR(100) NOT NULL, -- e.g., 'Promotion', 'Transfer', 'Salary', 'Resignation'
          change_date DATE NOT NULL,
          from_details TEXT,
          to_details TEXT,
          approved_by VARCHAR(255),
          notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS employee_penalties (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          penalty_type VARCHAR(100) NOT NULL, -- e.g., 'Warning', 'Salary Deduction', 'Suspension'
          penalty_date DATE NOT NULL,
          amount DECIMAL(12, 2) DEFAULT 0,
          reason TEXT NOT NULL,
          approved_by VARCHAR(255),
          status VARCHAR(50) DEFAULT 'applied',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS employee_rewards (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          reward_type VARCHAR(100) NOT NULL, -- e.g., 'Bonus', 'Allowance', 'Certificate'
          reward_date DATE NOT NULL,
          amount DECIMAL(12, 2) DEFAULT 0,
          reason TEXT NOT NULL,
          approved_by VARCHAR(255),
          status VARCHAR(50) DEFAULT 'applied',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS employee_documents (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          doc_type VARCHAR(100) NOT NULL, -- 'National ID', 'Passport', 'Driving License', etc.
          doc_number VARCHAR(100),
          expiry_date DATE NOT NULL,
          file_url TEXT,
          status VARCHAR(50) DEFAULT 'valid',
          alarm_days_before INT DEFAULT 30,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS contracts (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          start_date DATE NOT NULL,
          end_date DATE,
          probation_end_date DATE,
          contract_type VARCHAR(100) DEFAULT 'limited', -- 'limited', 'unlimited', 'temporary'
          basic_salary DECIMAL(12, 2) NOT NULL,
          allowances DECIMAL(12, 2) DEFAULT 0,
          status VARCHAR(50) DEFAULT 'active', -- 'active', 'expired', 'terminated', 'probation'
          is_probation BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS contract_history (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          contract_id UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
          change_type VARCHAR(100) NOT NULL, -- 'probation_pass', 'salary_increase', 'renewal', 'termination'
          old_salary DECIMAL(12, 2),
          new_salary DECIMAL(12, 2),
          change_reason TEXT,
          effective_date DATE NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // 4. Attendance Enhancements (Alter columns if they don't exist)
      await client.query(`
        ALTER TABLE attendance
        ADD COLUMN IF NOT EXISTS late_minutes INT DEFAULT 0,
        ADD COLUMN IF NOT EXISTS early_minutes INT DEFAULT 0,
        ADD COLUMN IF NOT EXISTS is_missing BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS device_log_id VARCHAR(100);
      `);

      // 5. Holidays
      await client.query(`
        CREATE TABLE IF NOT EXISTS holidays (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          date DATE NOT NULL UNIQUE,
          type VARCHAR(50) DEFAULT 'public',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // 6. Recruitment Tables
      await client.query(`
        CREATE TABLE IF NOT EXISTS job_openings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          department VARCHAR(255) NOT NULL,
          title VARCHAR(255) NOT NULL,
          description TEXT NOT NULL,
          requirements TEXT,
          vacancy_count INT DEFAULT 1,
          employment_type VARCHAR(100) DEFAULT 'full-time',
          status VARCHAR(50) DEFAULT 'open', -- 'open', 'closed', 'paused'
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS applicants (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          job_opening_id UUID REFERENCES job_openings(id) ON DELETE SET NULL,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) NOT NULL,
          phone VARCHAR(50) NOT NULL,
          resume_url TEXT,
          cover_letter TEXT,
          status VARCHAR(50) DEFAULT 'applied', -- 'applied', 'screening', 'interview', 'offered', 'hired', 'rejected'
          interview_date TIMESTAMP WITH TIME ZONE,
          evaluation_score INT,
          evaluation_notes TEXT,
          offer_letter_sent BOOLEAN DEFAULT FALSE,
          offer_accepted BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // Onboarding Checklist
      await client.query(`
        CREATE TABLE IF NOT EXISTS onboarding_checklists (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          task_name VARCHAR(255) NOT NULL,
          category VARCHAR(100) NOT NULL, -- 'Devices', 'Email', 'ID Card', 'Orientation', 'Contracts', 'Documents'
          assigned_to VARCHAR(255),
          status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed'
          due_date DATE,
          completed_at TIMESTAMP WITH TIME ZONE,
          approved_by VARCHAR(255),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // 7. Training Tables
      await client.query(`
        CREATE TABLE IF NOT EXISTS training_courses (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          title VARCHAR(255) NOT NULL,
          trainer_name VARCHAR(255),
          description TEXT,
          start_date DATE,
          end_date DATE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS training_attendance (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          course_id UUID NOT NULL REFERENCES training_courses(id) ON DELETE CASCADE,
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          score INT,
          status VARCHAR(50) DEFAULT 'registered', -- 'registered', 'completed', 'failed'
          certificate_issued BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
          UNIQUE (course_id, employee_id)
        );
      `);

      // 8. Asset Management
      await client.query(`
        CREATE TABLE IF NOT EXISTS assets (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          type VARCHAR(100) NOT NULL, -- 'Laptop', 'Desktop', 'Phone', 'Vehicle', 'Keys', 'Uniform', 'SIM'
          serial_number VARCHAR(150) UNIQUE,
          barcode VARCHAR(100),
          qr_code VARCHAR(100),
          status VARCHAR(50) DEFAULT 'available', -- 'available', 'assigned', 'maintenance', 'retired'
          details TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS asset_assignments (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          assigned_date DATE NOT NULL,
          return_due_date DATE,
          returned_date DATE,
          return_condition TEXT,
          status VARCHAR(50) DEFAULT 'active', -- 'active', 'returned'
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS asset_maintenance (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
          maintenance_date DATE NOT NULL,
          description TEXT NOT NULL,
          cost DECIMAL(12, 2) DEFAULT 0,
          status VARCHAR(50) DEFAULT 'completed', -- 'pending', 'completed'
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // 9. Medical Insurance
      await client.query(`
        CREATE TABLE IF NOT EXISTS medical_insurances (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          company_name VARCHAR(255) NOT NULL,
          card_number VARCHAR(100) UNIQUE NOT NULL,
          policy_number VARCHAR(100),
          start_date DATE NOT NULL,
          expiry_date DATE NOT NULL,
          type VARCHAR(100) DEFAULT 'Standard', -- 'Standard', 'Premium', etc.
          dependents_covered INT DEFAULT 0,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS medical_claims (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          claim_date DATE NOT NULL,
          description TEXT NOT NULL,
          amount DECIMAL(12, 2) NOT NULL,
          status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
          approved_amount DECIMAL(12, 2),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // 10. Multi-level Workflow System
      await client.query(`
        CREATE TABLE IF NOT EXISTS workflows (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          request_type VARCHAR(100) NOT NULL, -- 'Leave', 'Advance', 'Loan', 'Penalty', 'Reward', 'AssetPurchase', 'Promotion', 'Resignation', 'Transfer'
          requester_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          details JSONB NOT NULL,
          current_step INT DEFAULT 1,
          status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS workflow_steps (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
          step_number INT NOT NULL,
          approver_role VARCHAR(50) NOT NULL, -- 'hr', 'owner', 'manager'
          approver_id UUID REFERENCES users(id) ON DELETE SET NULL,
          status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
          comments TEXT,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
          UNIQUE (workflow_id, step_number)
        );
      `);

      // Insert seed companies & branches & cost centers if empty
      const countComp = await client.query('SELECT COUNT(*) FROM companies');
      if (parseInt(countComp.rows[0].count) === 0) {
        const compIdRes = await client.query(`
          INSERT INTO companies (name, tax_number, address, phone, email, website)
          VALUES ('القدس للمنتجات البلاستيكية', '123-456-789', 'المنطقة الصناعية الثانية، مدينة السادات، المنوفية، مصر', '+20 48 2600000', 'info@alquds.com', 'www.alquds.com')
          RETURNING id;
        `);
        const companyId = compIdRes.rows[0].id;

        const branchIdRes = await client.query(`
          INSERT INTO branches (company_id, name, city, address, phone)
          VALUES ($1, 'الفرع الرئيسي والمصنع', 'مدينة السادات', 'المنطقة الصناعية الثانية، مدينة السادات', '+20 48 2600001')
          RETURNING id;
        `, [companyId]);
        const branchId = branchIdRes.rows[0].id;

        // Seed some core structural records
        await client.query(`
          INSERT INTO cost_centers (name, code, description) VALUES
          ('مركز إدارة العمليات', 'CC-OPS', 'تكاليف صيانة وتشغيل ماكينات الحقن والنفخ وتصنيع قوالب البلاستيك'),
          ('مركز الخدمات اللوجستية والمخازن', 'CC-LOG', 'تكاليف النقل وشحن المواد الخام والمنتجات النهائية'),
          ('مركز الإدارة العامة والبيع', 'CC-HQ', 'المصاريف العمومية والإدارية ومبيعات المصنع')
          ON CONFLICT (code) DO NOTHING;
        `);

        // Seed initial shifts
        await client.query(`
          INSERT INTO shifts (name, start_time, end_time, late_grace_minutes) VALUES
          ('الوردية الصباحية المعتادة', '08:00:00', '16:00:00', 15),
          ('الوردية المسائية (صيانة وعمال)', '16:00:00', '00:00:00', 15),
          ('الوردية الليلية', '00:00:00', '08:00:00', 15)
          ON CONFLICT DO NOTHING;
        `);

        // Seed some mock assets for direct checkout testing
        await client.query(`
          INSERT INTO assets (name, type, serial_number, barcode, qr_code, status, details) VALUES
          ('Dell Latitude 5420 Laptop', 'Laptop', 'LPT-DELL-9988', 'BAR-LPT-001', 'QR-LPT-001', 'available', 'Intel i7, 16GB RAM, 512GB SSD'),
          ('Samsung Galaxy A53 Phone', 'Phone', 'PHN-SAMS-1122', 'BAR-PHN-001', 'QR-PHN-001', 'available', '128GB, SIM Card Included'),
          ('سيارة توزيع ربع نقل شيفروليه', 'Vehicle', 'VEH-CHEV-2026', 'BAR-VEH-001', 'QR-VEH-001', 'available', 'سعة حمولة 1.5 طن - لوحات م ي ر 453')
          ON CONFLICT (serial_number) DO NOTHING;
        `);

        // Seed mock training courses
        await client.query(`
          INSERT INTO training_courses (title, trainer_name, description, start_date, end_date) VALUES
          ('الأمن والسلامة المهنية في مصانع البلاستيك', 'م. سامح الشامي', 'دورة شاملة في معايير السلامة المهنية ومكافحة الحرائق وحوادث الماكينات', '2026-07-15', '2026-07-18'),
          ('صيانة وإعداد ماكينات حقن البلاستيك الحديثة', 'المهندس الإيطالي جوزيبي', 'كورس تدريبي على إعداد وضبط البارامترات الهيدروليكية لماكينات Injection Molding', '2026-08-01', '2026-08-05')
          ON CONFLICT DO NOTHING;
        `);
      }
    }
  },
  {
    id: '004_employee_management_phase3',
    name: 'توسعة بيانات الموظفين والملفات والمستندات والرواتب (المرحلة الثالثة)',
    up: async (client) => {
      // 1. Add columns to employees table
      await client.query(`
        ALTER TABLE employees 
        ADD COLUMN IF NOT EXISTS photo_url TEXT,
        ADD COLUMN IF NOT EXISTS name_ar VARCHAR(255),
        ADD COLUMN IF NOT EXISTS name_en VARCHAR(255),
        ADD COLUMN IF NOT EXISTS passport VARCHAR(100),
        ADD COLUMN IF NOT EXISTS nationality VARCHAR(100),
        ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(255),
        ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(100),
        ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES org_departments(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS employment_type VARCHAR(100) DEFAULT 'full-time',
        ADD COLUMN IF NOT EXISTS join_date DATE,
        ADD COLUMN IF NOT EXISTS leaving_reason TEXT,
        ADD COLUMN IF NOT EXISTS termination_date DATE,
        ADD COLUMN IF NOT EXISTS basic_salary DECIMAL(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS housing_allowance DECIMAL(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS transport_allowance DECIMAL(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS food_allowance DECIMAL(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS mobile_allowance DECIMAL(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS bonus_allowance DECIMAL(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS overtime_allowance DECIMAL(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS deductions DECIMAL(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS net_salary DECIMAL(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS bank_name VARCHAR(255),
        ADD COLUMN IF NOT EXISTS bank_iban VARCHAR(100),
        ADD COLUMN IF NOT EXISTS bank_account_no VARCHAR(100),
        ADD COLUMN IF NOT EXISTS bank_swift VARCHAR(50);
      `);

      // 2. Synchronize existing employees: set basic_salary to salary and name_ar to name if empty, calculate net salary
      await client.query(`
        UPDATE employees 
        SET 
          basic_salary = COALESCE(basic_salary, salary, 0),
          name_ar = COALESCE(name_ar, name),
          name_en = COALESCE(name_en, 'Employee ' || employee_code),
          join_date = COALESCE(join_date, hire_date),
          net_salary = COALESCE(basic_salary, salary, 0) + COALESCE(housing_allowance, 0) + COALESCE(transport_allowance, 0) + COALESCE(food_allowance, 0) + COALESCE(mobile_allowance, 0) + COALESCE(bonus_allowance, 0) + COALESCE(overtime_allowance, 0) - COALESCE(deductions, 0)
        WHERE name_ar IS NULL OR basic_salary = 0;
      `);
    }
  },
  {
    id: '005_user_account_status_and_self_service',
    name: 'إضافة حقل تفعيل الحساب وحالة المستخدمين',
    up: async (client) => {
      await client.query(`
        ALTER TABLE users 
        ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
      `);
    }
  },
  {
    id: '006_biometric_attendance_system',
    name: 'تأسيس بنية نظام أجهزة البصمة المتعددة والربط التلقائي',
    up: async (client) => {
      // 1. Create biometric_devices table
      await client.query(`
        CREATE TABLE IF NOT EXISTS biometric_devices (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          manufacturer VARCHAR(100) NOT NULL, -- ZKTeco, Anviz, FingerTec, Suprema, Hikvision, eSSL, Matrix, Nitgen, BioStar
          model VARCHAR(100),
          device_code VARCHAR(100) UNIQUE NOT NULL, -- Device ID
          ip_address VARCHAR(50),
          port INT,
          branch VARCHAR(255),
          department VARCHAR(255),
          timezone VARCHAR(100) DEFAULT 'Africa/Cairo',
          status VARCHAR(50) DEFAULT 'offline', -- online, offline
          last_sync TIMESTAMP WITH TIME ZONE,
          sync_interval INT DEFAULT 30, -- In minutes
          is_active BOOLEAN DEFAULT TRUE,
          connection_type VARCHAR(100) DEFAULT 'TCP/IP', -- TCP/IP, REST API, SDK, SQL Database, Excel Import, CSV Import, DAT Import
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // 2. Create biometric_sync_logs table
      await client.query(`
        CREATE TABLE IF NOT EXISTS biometric_sync_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          device_id UUID REFERENCES biometric_devices(id) ON DELETE CASCADE,
          sync_time TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
          sync_type VARCHAR(100) NOT NULL, -- Manual, Auto, Incremental, Full
          status VARCHAR(50) NOT NULL, -- success, failed, partial
          records_count INT DEFAULT 0,
          errors_count INT DEFAULT 0,
          error_details TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
      `);

      // 3. Create biometric_raw_logs table
      await client.query(`
        CREATE TABLE IF NOT EXISTS biometric_raw_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          device_id UUID REFERENCES biometric_devices(id) ON DELETE SET NULL,
          employee_code VARCHAR(100) NOT NULL,
          timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
          log_type VARCHAR(100) DEFAULT 'Check In', -- Check In, Check Out, Break In, Break Out
          is_processed BOOLEAN DEFAULT FALSE,
          processed_at TIMESTAMP WITH TIME ZONE,
          sync_log_id UUID REFERENCES biometric_sync_logs(id) ON DELETE SET NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
          UNIQUE (employee_code, timestamp)
        );
      `);

      // 4. Create Indexes
      await client.query('CREATE INDEX IF NOT EXISTS idx_biometric_devices_code ON biometric_devices(device_code);');
      await client.query('CREATE INDEX IF NOT EXISTS idx_biometric_sync_logs_device ON biometric_sync_logs(device_id);');
      await client.query('CREATE INDEX IF NOT EXISTS idx_biometric_raw_logs_employee ON biometric_raw_logs(employee_code);');
      await client.query('CREATE INDEX IF NOT EXISTS idx_biometric_raw_logs_timestamp ON biometric_raw_logs(timestamp);');

      // 5. Create SQL View for Biometric Device Stats
      await client.query(`
        CREATE OR REPLACE VIEW view_biometric_device_stats AS
        SELECT 
          d.id,
          d.name,
          d.manufacturer,
          d.model,
          d.device_code,
          d.ip_address,
          d.branch,
          d.status,
          d.last_sync,
          d.is_active,
          COALESCE(COUNT(s.id), 0) as total_syncs,
          COALESCE(SUM(s.records_count), 0) as total_records_imported,
          COALESCE(SUM(s.errors_count), 0) as total_sync_errors
        FROM biometric_devices d
        LEFT JOIN biometric_sync_logs s ON d.id = s.device_id
        GROUP BY d.id;
      `);

      // 6. Seed mock biometric devices
      const countDevs = await client.query('SELECT COUNT(*) FROM biometric_devices');
      if (parseInt(countDevs.rows[0].count) === 0) {
        await client.query(`
          INSERT INTO biometric_devices (name, manufacturer, model, device_code, ip_address, port, branch, department, status, sync_interval, connection_type)
          VALUES 
          ('جهاز بوابة الإنتاج الرئيسي ZK', 'ZKTeco', 'uFace800 Plus', 'ZK-PROD-01', '192.168.1.201', 4370, 'الفرع الرئيسي والمصنع', 'قسم الإنتاج', 'online', 15, 'TCP/IP'),
          ('جهاز الإدارة العامة Anviz', 'Anviz', 'FacePass 7 Pro', 'AN-HQ-02', '192.168.1.202', 5005, 'الفرع الرئيسي والمصنع', 'الإدارة العامة والبيع', 'online', 30, 'REST API'),
          ('بوابة صيانة وعمال Suprema', 'Suprema', 'BioStation 3', 'SUP-MAINT-03', '192.168.1.203', 8000, 'الفرع الرئيسي والمصنع', 'قسم الصيانة', 'offline', 60, 'SDK'),
          ('بوابة الشحن واللوجستيات Hikvision', 'Hikvision', 'DS-K1T671MX', 'HIK-LOG-04', '192.168.1.204', 8000, 'الفرع الرئيسي والمصنع', 'قسم الشحن واللوجستيات', 'online', 30, 'TCP/IP')
          ON CONFLICT (device_code) DO NOTHING;
        `);

        // Seed some initial sync logs to populate the history nicely
        const devs = await client.query('SELECT id FROM biometric_devices');
        for (const dev of devs.rows) {
          await client.query(`
            INSERT INTO biometric_sync_logs (device_id, sync_time, sync_type, status, records_count, errors_count, error_details)
            VALUES 
            ($1, NOW() - INTERVAL '2 hours', 'Auto', 'success', 24, 0, NULL),
            ($1, NOW() - INTERVAL '1 hour', 'Incremental', 'success', 12, 1, 'سجل مكرر للموظف EMP-1015 تم تجاهله لمنع التكرار')
          `, [dev.id]);
        }
      }
    }
  }
];

export const runMigrations = async (pool: pg.Pool) => {
  const client = await pool.connect();
  try {
    // 1. Create migrations_log table if not exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations_log (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        applied_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
      );
    `);

    // 2. Fetch applied migrations
    const res = await client.query('SELECT id FROM migrations_log');
    const appliedIds = new Set(res.rows.map(row => row.id));

    console.log(`[MIGRATION SYSTEM] Found ${appliedIds.size} already applied migrations.`);

    // 3. Apply unapplied migrations in sequence
    for (const migration of migrations) {
      if (!appliedIds.has(migration.id)) {
        console.log(`[MIGRATION SYSTEM] Running migration: ${migration.id} - ${migration.name}...`);
        
        // Use a transaction for each migration to guarantee atomicity
        await client.query('BEGIN');
        try {
          await migration.up(client);
          await client.query(
            'INSERT INTO migrations_log (id, name) VALUES ($1, $2)',
            [migration.id, migration.name]
          );
          await client.query('COMMIT');
          console.log(`[MIGRATION SYSTEM] Migration ${migration.id} applied successfully.`);
        } catch (migrationErr) {
          await client.query('ROLLBACK');
          console.error(`[MIGRATION SYSTEM] Failed to apply migration ${migration.id}. Rolled back.`, migrationErr);
          throw migrationErr;
        }
      }
    }
    console.log('[MIGRATION SYSTEM] All migrations up to date.');
  } finally {
    client.release();
  }
};
