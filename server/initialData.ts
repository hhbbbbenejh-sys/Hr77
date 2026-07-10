/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee, Attendance, LeaveRequest, SalarySlip, AppUser } from '../src/types';
import bcrypt from 'bcryptjs';

// Departments at Al-Quds Plastic Technology Factory
export const DEPARTMENTS = [
  'إدارة الإنتاج (Production)',
  'صيانة المعدات وقوالب البلاستيك (Maintenance)',
  'الجودة والتفتيش (Quality & QA)',
  'المخازن والخدمات اللوجستية (Warehouses)',
  'المشتريات وسلاسل الإمداد (Procurement)',
  'المبيعات والتسويق (Sales)',
  'الحسابات والشؤون المالية (Finance)',
  'الموارد البشرية والشؤون الإدارية (HR)'
];

export const POSITIONS_BY_DEPT: Record<string, string[]> = {
  'إدارة الإنتاج (Production)': ['مدير إنتاج', 'مشرف وردية', 'فني تشغيل ماكينات حقن', 'مساعد فني حقن', 'عامل تعبئة وتغليف', 'عامل خط إنتاج'],
  'صيانة المعدات وقوالب البلاستيك (Maintenance)': ['مهندس صيانة قالب', 'فني صيانة هيدروليك', 'فني صيانة كهربائية', 'خراط معادن'],
  'الجودة والتفتيش (Quality & QA)': ['مهندس جودة', 'مفتش جودة خطوط الإنتاج', 'فني مختبر واختبارات بلاستيك'],
  'المخازن والخدمات اللوجستية (Warehouses)': ['أمين مخزن خامات', 'أمين مخزن منتج تام', 'سائق كلارك (رافع شوكية)', 'عامل شحن وتفريغ'],
  'المشتريات وسلاسل الإمداد (Procurement)': ['أخصائي مشتريات محلية', 'أخصائي مشتريات خارجية', 'مسؤول حركة سيارات'],
  'المبيعات والتسويق (Sales)': ['مدير مبيعات', 'مندوب مبيعات عملاء', 'أخصائي تسويق رقمي'],
  'الحسابات والشؤون المالية (Finance)': ['رئيس حسابات', 'محاسب تكاليف', 'محاسب خزينة وموردين'],
  'الموارد البشرية والشؤون الإدارية (HR)': ['مدير الموارد البشرية', 'أخصائي شؤون عاملين', 'مسؤول أجور ومرتبات', 'موظف استقبال', 'فرد أمن']
};

const ARABIC_FIRST_NAMES = [
  'أحمد', 'محمد', 'محمود', 'مصطفى', 'علي', 'عبد الله', 'خالد', 'عمرو', 'تامر', 'سعيد', 'ياسر', 'طارق', 'هاني', 'شريف', 'إيهاب',
  'وائل', 'سامح', 'حسام', 'عادل', 'نبيل', 'أشرف', 'أيمن', 'مدحت', 'كريم', 'هشام', 'عماد', 'حازم', 'ممدوح', 'سامي', 'أسامة',
  'جمال', 'علاء', 'رأفت', 'مجدى', 'وليد', 'ولاء', 'منال', 'سارة', 'شيماء', 'نهى', 'رشا', 'مي', 'أمنية', 'هبة', 'فاطمة', 'إيمان'
];

const ARABIC_LAST_NAMES = [
  'الشافعي', 'المصري', 'سليمان', 'رضوان', 'عثمان', 'عبد الرحمن', 'الشناوي', 'شاهين', 'غنيم', 'زهران', 'حجازي', 'عوض', 'أبو بكر',
  'الجزار', 'سالم', 'منصور', 'العربي', 'بدوي', 'الفيومي', 'السيد', 'عبد العال', 'النحاس', 'البنا', 'عيسى', 'خطاب', 'عزت',
  'القاضي', 'سرحان', 'يوسف', 'حماد', 'علام', 'جلال', 'أمين', 'موسى', 'عبد الجواد', 'سعيد', 'الرفاعي', 'جاد', 'سليم', 'هلال'
];

export function toDeterministicUUID(prefix: string, id: number | string): string {
  let group = 1;
  if (prefix === 'emp') group = 1;
  else if (prefix === 'user-owner') group = 2;
  else if (prefix === 'user-hr') group = 3;
  else if (prefix === 'attendance') group = 4;
  else if (prefix === 'leave') group = 5;
  else if (prefix === 'salary') group = 6;

  const numPart = String(id).replace(/[^0-9]/g, '') || '1';
  const paddedGroup = group.toString().padStart(4, '0');
  const paddedId = numPart.padStart(12, '0');
  return `00000000-0000-0000-${paddedGroup}-${paddedId}`;
}

// Seed basic users
export const getInitialUsers = (): AppUser[] => {
  return [
    {
      id: toDeterministicUUID('user-owner', 1),
      email: 'owner@alquds.com',
      name: 'م. أحمد الشافعي (المالك)',
      role: 'owner'
    },
    {
      id: toDeterministicUUID('user-hr', 1),
      email: 'hr1@alquds.com',
      name: 'أ. محمود رضوان (مسؤول HR)',
      role: 'hr'
    },
    {
      id: toDeterministicUUID('user-hr', 2),
      email: 'hr2@alquds.com',
      name: 'أ. فاطمة السيد (مسؤولة شؤون العاملين)',
      role: 'hr'
    },
    {
      id: toDeterministicUUID('user-hr', 3),
      email: 'hr3@alquds.com',
      name: 'أ. كريم البنا (مسؤول رواتب)',
      role: 'hr'
    }
  ];
};

export const getInitialUsersPasswords = () => {
  const salt = bcrypt.genSaltSync(10);
  return {
    'owner@alquds.com': bcrypt.hashSync('AlQudsOwner2026', salt),
    'hr1@alquds.com': bcrypt.hashSync('AlQudsHR1', salt),
    'hr2@alquds.com': bcrypt.hashSync('AlQudsHR2', salt),
    'hr3@alquds.com': bcrypt.hashSync('AlQudsHR3', salt)
  };
};

export const generateEmployees = (): Employee[] => {
  const employees: Employee[] = [];
  
  // Deterministic generator using index to avoid purely random variations on every import
  for (let i = 1; i <= 350; i++) {
    const deptIdx = i % DEPARTMENTS.length;
    const department = DEPARTMENTS[deptIdx];
    const positions = POSITIONS_BY_DEPT[department];
    const position = positions[i % positions.length];
    
    // Arabic Name Construction
    const firstName = ARABIC_FIRST_NAMES[i % ARABIC_FIRST_NAMES.length];
    const secondName = ARABIC_LAST_NAMES[(i * 3) % ARABIC_LAST_NAMES.length];
    const lastName = ARABIC_LAST_NAMES[(i * 7 + 2) % ARABIC_LAST_NAMES.length];
    const fullName = `${firstName} ${secondName} ${lastName}`;
    
    // National ID (14 digits) starting with 2 or 3 (Egypt)
    const yearSuffix = (80 + (i % 20)).toString().padStart(2, '0'); // births 1980 to 1999
    const monthSuffix = ((i % 12) + 1).toString().padStart(2, '0');
    const daySuffix = ((i % 28) + 1).toString().padStart(2, '0');
    const governorate = (10 + (i % 15)).toString(); // governorate code
    const randSuffix = (1000 + i).toString();
    const checkDigit = (i % 10).toString();
    const nationalId = `2${yearSuffix}${monthSuffix}${daySuffix}${governorate}${randSuffix}${checkDigit}`;
    
    // Employee Code (e.g. EMP-1001)
    const employee_code = `EMP-${(1000 + i)}`;
    
    // Salary range based on department and role
    let baseSalary = 5000;
    if (position.includes('مدير') || position.includes('رئيس') || position.includes('مهندس')) {
      baseSalary = 12000 + (i % 5) * 1500;
    } else if (position.includes('مشرف') || position.includes('أخصائي')) {
      baseSalary = 8000 + (i % 5) * 800;
    } else if (position.includes('فني')) {
      baseSalary = 6500 + (i % 5) * 500;
    } else {
      baseSalary = 4500 + (i % 5) * 300;
    }
    
    const hireYear = 2018 + (i % 8);
    const hireMonth = ((i % 12) + 1).toString().padStart(2, '0');
    const hireDay = ((i % 28) + 1).toString().padStart(2, '0');
    const hireDate = `${hireYear}-${hireMonth}-${hireDay}`;
    
    // Egypt phone prefix: 010, 011, 012, 015
    const phonePrefixes = ['010', '011', '012', '015'];
    const phonePrefix = phonePrefixes[i % 4];
    const phoneRest = (10000000 + i * 37).toString().substring(0, 8);
    const phone = `${phonePrefix}${phoneRest}`;
    
    const emailPrefix = `emp${i}`;
    const email = `${emailPrefix}@alquds-plastic.com`;
    
    const statuses: Array<'active' | 'suspended' | 'on_leave'> = ['active', 'active', 'active', 'active', 'on_leave', 'active'];
    const status = statuses[i % statuses.length];
    
    employees.push({
      id: toDeterministicUUID('emp', i),
      employee_code,
      name: fullName,
      national_id: nationalId,
      position,
      department,
      phone,
      email,
      hire_date: hireDate,
      salary: baseSalary,
      status
    });
  }
  
  return employees;
};

export const generateAttendance = (employees: Employee[], daysBack = 15): Attendance[] => {
  const attendanceRecords: Attendance[] = [];
  const today = new Date();
  
  // We will generate records for the last `daysBack` days, excluding Fridays (Egypt weekend)
  for (let d = daysBack; d >= 0; d--) {
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() - d);
    
    // Friday check (day 5 in JS is Friday)
    if (targetDate.getDay() === 5) continue;
    
    const dateStr = targetDate.toISOString().split('T')[0];
    
    // Seed attendance for a subset of employees (e.g., first 50 to keep dataset readable, or all)
    // To make it very fast, let's generate full attendance for 100 employees, and partial for others,
    // or generate dynamically. Let's do 60 representative employees to have perfect data density.
    const sampleSize = Math.min(employees.length, 80);
    for (let i = 0; i < sampleSize; i++) {
      const emp = employees[i];
      if (emp.status === 'suspended') continue;
      
      const seed = (i + d) % 100;
      let status: 'present' | 'absent' | 'late' | 'excused' = 'present';
      let checkIn: string | null = '08:00:00';
      let checkOut: string | null = '16:00:00';
      let notes = '';
      
      if (emp.status === 'on_leave' && seed % 2 === 0) {
        status = 'excused';
        checkIn = null;
        checkOut = null;
        notes = 'إجازة مصرحة';
      } else if (seed === 97) {
        status = 'absent';
        checkIn = null;
        checkOut = null;
        notes = 'غائب بدون عذر';
      } else if (seed > 85 && seed <= 95) {
        status = 'late';
        // check_in between 08:30 and 09:30
        const minutes = 30 + (seed % 30);
        checkIn = `08:${minutes}:00`;
        notes = `تأخير ${minutes} دقيقة`;
      } else {
        // Normal arrival around 07:45 - 08:15
        const isEarly = seed % 2 === 0;
        const minutes = isEarly ? (45 + (seed % 15)) : (seed % 15);
        const hour = isEarly ? '07' : '08';
        checkIn = `${hour}:${minutes.toString().padStart(2, '0')}:00`;
        
        // Checkout around 15:55 - 16:15
        const outMinutes = (50 + (seed % 25)) % 60;
        const outHour = outMinutes < 50 ? '16' : '15';
        checkOut = `${outHour}:${outMinutes.toString().padStart(2, '0')}:00`;
      }
      
      attendanceRecords.push({
        id: toDeterministicUUID('attendance', emp.id.replace(/[^0-9]/g, '') + dateStr.replace(/[^0-9]/g, '')),
        employee_id: emp.id,
        employee_code: emp.employee_code,
        employee_name: emp.name,
        date: dateStr,
        check_in: checkIn,
        check_out: checkOut,
        status,
        notes
      });
    }
  }
  
  return attendanceRecords;
};

export const generateLeaves = (employees: Employee[]): LeaveRequest[] => {
  const leaves: LeaveRequest[] = [];
  const leaveTypes: Array<'annual' | 'sick' | 'casual' | 'unpaid'> = ['annual', 'sick', 'casual', 'unpaid'];
  const statuses: Array<'pending' | 'approved' | 'rejected'> = ['approved', 'pending', 'rejected', 'approved'];
  const reasons = [
    'ظروف عائلية طارئة بمدينة السادات',
    'وعكة صحية وإجازة مرضية بتقرير طبي',
    'إجراء فحوصات طبية وتجديد رخصة القيادة',
    'السفر لزيارة العائلة بالمنوفية',
    'حضور مناسبة عائلية خاصة'
  ];
  
  // Generate leaves for 25 representative employees
  for (let i = 0; i < 25; i++) {
    const emp = employees[i * 4 % employees.length];
    const type = leaveTypes[i % leaveTypes.length];
    const status = statuses[i % statuses.length];
    
    const startDay = (i % 15) + 1;
    const start_date = `2026-07-${startDay.toString().padStart(2, '0')}`;
    const end_date = `2026-07-${(startDay + (i % 4) + 1).toString().padStart(2, '0')}`;
    const duration = (i % 4) + 1;
    
    leaves.push({
      id: toDeterministicUUID('leave', i),
      employee_id: emp.id,
      employee_code: emp.employee_code,
      employee_name: emp.name,
      leave_type: type,
      start_date,
      end_date,
      duration,
      status,
      reason: reasons[i % reasons.length],
      approved_by: status === 'approved' ? 'أ. محمود رضوان' : undefined,
      created_at: `2026-06-${(20 - i).toString().padStart(2, '0')}T10:30:00Z`
    });
  }
  
  return leaves;
};

export const generateSalarySlips = (employees: Employee[]): SalarySlip[] => {
  const slips: SalarySlip[] = [];
  
  // Generate salary slips for month 6 (June) 2026 for first 40 employees to demonstrate calculations
  for (let i = 0; i < 40; i++) {
    const emp = employees[i];
    
    const allowances = Math.round((emp.salary * 0.15) + (i % 5) * 100); // 15% allowances
    const deductions = Math.round((i % 7 === 0) ? (emp.salary * 0.05) : 0); // occasional 5% deduction
    const net_salary = emp.salary + allowances - deductions;
    const status: 'draft' | 'approved' | 'paid' = i % 3 === 0 ? 'paid' : (i % 3 === 1 ? 'approved' : 'draft');
    
    slips.push({
      id: toDeterministicUUID('salary', emp.id.replace(/[^0-9]/g, '') + '062026'),
      employee_id: emp.id,
      employee_code: emp.employee_code,
      employee_name: emp.name,
      employee_position: emp.position,
      employee_department: emp.department,
      month: 6,
      year: 2026,
      basic_salary: emp.salary,
      allowances,
      deductions,
      net_salary,
      status,
      created_at: '2026-06-30T17:00:00Z'
    });
  }
  
  return slips;
};
