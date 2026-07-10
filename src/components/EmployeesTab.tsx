/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Filter, 
  Edit, 
  Trash2, 
  Phone, 
  Mail, 
  User, 
  UserPlus,
  X, 
  Check, 
  Briefcase, 
  Calendar, 
  DollarSign, 
  CreditCard,
  AlertCircle,
  Eye,
  Download,
  Printer
} from 'lucide-react';
import { Employee, Company, Branch, OrgDepartment, Section, JobTitle, Grade, CostCenter, Shift } from '../types';
import { DEPARTMENTS } from '../../server/initialData';
import EmployeeProfileModal from './EmployeeProfileModal';
import * as api from '../lib/api';

interface EmployeesTabProps {
  employees: Employee[];
  onAddEmployee: (emp: Omit<Employee, 'id'>) => Promise<void>;
  onUpdateEmployee: (id: string, emp: Partial<Employee>) => Promise<void>;
  onDeleteEmployee: (id: string) => Promise<void>;
}

export default function EmployeesTab({ 
  employees, 
  onAddEmployee, 
  onUpdateEmployee, 
  onDeleteEmployee 
}: EmployeesTabProps) {

  // State managers
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedCompany, setSelectedCompany] = useState('');
  const [selectedPosition, setSelectedPosition] = useState('');
  const [selectedHireDate, setSelectedHireDate] = useState('');
  
  // Modal states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [isDeleteConfirmId, setIsDeleteConfirmId] = useState<string | null>(null);

  // Excel (CSV) Export of filtered list
  const handleExportFilteredCSV = () => {
    const headers = ['كود الموظف', 'الاسم بالكامل', 'المسمى الوظيفي', 'القسم', 'رقم الهاتف', 'الراتب الأساسي', 'تاريخ التعيين', 'الحالة'];
    const rows = filteredEmployees.map(emp => [
      emp.employee_code,
      emp.name,
      emp.position,
      emp.department,
      emp.phone,
      emp.salary,
      emp.hire_date,
      emp.status === 'active' ? 'نشط' : emp.status === 'on_leave' ? 'في إجازة' : 'موقوف'
    ]);

    const csvContent = "\uFEFF" + [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${val ? val.toString().replace(/"/g, '""') : ''}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `filtered_employees_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print filtered list
  const handlePrintFilteredList = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html dir="rtl">
      <head>
        <title>تقرير جدول الموظفين الفعليين</title>
        <style>
          body { font-family: sans-serif; padding: 20px; direction: rtl; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: right; font-size: 12px; }
          th { background-color: #f5f5f5; }
          h2 { text-align: center; color: #1e3a8a; }
        </style>
      </head>
      <body>
        <h2>تقرير دليل الموظفين الفعليين بالمنشأة</h2>
        <table>
          <thead>
            <tr>
              <th>كود الموظف</th>
              <th>الاسم بالكامل</th>
              <th>القسم</th>
              <th>المسمى الوظيفي</th>
              <th>رقم الهاتف</th>
              <th>الراتب</th>
              <th>تاريخ التعيين</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            ${filteredEmployees.map(emp => `
              <tr>
                <td>${emp.employee_code}</td>
                <td>${emp.name}</td>
                <td>${emp.department}</td>
                <td>${emp.position}</td>
                <td>${emp.phone}</td>
                <td>${emp.salary} ج.م</td>
                <td>${emp.hire_date}</td>
                <td>${emp.status === 'active' ? 'نشط' : emp.status === 'on_leave' ? 'في إجازة' : 'موقوف'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  // Form states
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formNationalId, setFormNationalId] = useState('');
  const [formPosition, setFormPosition] = useState('');
  const [formDepartment, setFormDepartment] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formHireDate, setFormHireDate] = useState('');
  const [formSalary, setFormSalary] = useState('');
  const [formStatus, setFormStatus] = useState<'active' | 'suspended' | 'on_leave'>('active');
  const [formError, setFormError] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');

  // Pagination / Limit to keep UI super fast with 350 rows
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Extended Profile Modal & Org lists states
  const [selectedProfileEmp, setSelectedProfileEmp] = useState<Employee | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departmentsList, setDepartmentsList] = useState<OrgDepartment[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [jobTitles, setJobTitles] = useState<JobTitle[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);

  // Load organizational details for dropdown mapping on mount
  useEffect(() => {
    const loadOrgStructure = async () => {
      try {
        const [c, b, d, s, jt, g, cc, sh] = await Promise.all([
          api.getCompanies().catch(() => []),
          api.getBranches().catch(() => []),
          api.getOrgDepartments().catch(() => []),
          api.getSections().catch(() => []),
          api.getJobTitles().catch(() => []),
          api.getGrades().catch(() => []),
          api.getCostCenters().catch(() => []),
          api.getShifts().catch(() => [])
        ]);
        setCompanies(c);
        setBranches(b);
        setDepartmentsList(d);
        setSections(s);
        setJobTitles(jt);
        setGrades(g);
        setCostCenters(cc);
        setShifts(sh);
      } catch (err) {
        console.error('Error loading organization structure lists in EmployeesTab:', err);
      }
    };
    loadOrgStructure();
  }, []);

  // 1. Filtering
  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = 
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.name_en && emp.name_en.toLowerCase().includes(searchTerm.toLowerCase())) ||
      emp.employee_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.national_id.includes(searchTerm);
    
    const matchesDept = selectedDept ? emp.department === selectedDept : true;
    const matchesStatus = selectedStatus ? emp.status === selectedStatus : true;
    const matchesBranch = selectedBranch ? emp.branch_id === selectedBranch : true;
    const matchesCompany = selectedCompany ? emp.company_id === selectedCompany : true;
    const matchesPosition = selectedPosition ? emp.position === selectedPosition : true;
    const matchesHireDate = selectedHireDate ? emp.hire_date.includes(selectedHireDate) : true;

    return matchesSearch && matchesDept && matchesStatus && matchesBranch && matchesCompany && matchesPosition && matchesHireDate;
  });

  // Paginated chunk
  const totalItems = filteredEmployees.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedEmployees = filteredEmployees.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset page when filters change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleDeptChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDept(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedStatus(e.target.value);
    setCurrentPage(1);
  };

  // 2. Open Add Form
  const openAddModal = () => {
    // Generate next employee code based on highest count safely
    const nextNum = employees.length + 1001;
    const code = `EMP-${nextNum}`;
    setFormCode(code);
    setFormName('');
    setFormNationalId('');
    setFormPosition('');
    setFormDepartment(DEPARTMENTS[0]);
    setFormPhone('');
    setFormEmail('');
    setFormHireDate(new Date().toISOString().split('T')[0]);
    setFormSalary('6000');
    setFormStatus('active');
    setFormUsername(code.toLowerCase());
    setFormPassword('AlQuds@2026');
    setFormError('');
    setIsAddOpen(true);
  };

  // 3. Open Edit Form
  const openEditModal = (emp: Employee) => {
    setEditingEmp(emp);
    setFormCode(emp.employee_code);
    setFormName(emp.name);
    setFormNationalId(emp.national_id);
    setFormPosition(emp.position);
    setFormDepartment(emp.department);
    setFormPhone(emp.phone);
    setFormEmail(emp.email || '');
    setFormHireDate(emp.hire_date);
    setFormSalary(emp.salary.toString());
    setFormStatus(emp.status);
    setFormError('');
  };

  // 4. Handle Submit New
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validation
    if (!formName || !formCode || !formNationalId || !formPosition || !formDepartment || !formPhone || !formSalary || !formHireDate || !formUsername || !formPassword) {
      setFormError('يرجى ملء كافة الحقول الإلزامية التي تحمل النجمة (*).');
      return;
    }

    if (formNationalId.length !== 14 || isNaN(Number(formNationalId))) {
      setFormError('الرقم القومي المصري يجب أن يتكون من 14 رقماً بالضبط.');
      return;
    }

    if (formPassword.length < 6) {
      setFormError('يجب أن تتكون كلمة مرور حساب الموظف من 6 خانات على الأقل.');
      return;
    }

    try {
      await onAddEmployee({
        employee_code: formCode,
        name: formName,
        national_id: formNationalId,
        position: formPosition,
        department: formDepartment,
        phone: formPhone,
        email: formEmail || undefined,
        hire_date: formHireDate,
        salary: Number(formSalary),
        status: formStatus,
        userUsername: formUsername,
        userPassword: formPassword
      } as any);
      setIsAddOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'فشلت إضافة الموظف. يرجى التحقق من فرادة كود الموظف أو اسم المستخدم أو الرقم القومي.');
    }
  };

  // 5. Handle Update Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;
    setFormError('');

    if (!formName || !formPosition || !formDepartment || !formPhone || !formSalary || !formHireDate) {
      setFormError('يرجى ملء كافة الحقول الإلزامية.');
      return;
    }

    try {
      await onUpdateEmployee(editingEmp.id, {
        name: formName,
        position: formPosition,
        department: formDepartment,
        phone: formPhone,
        email: formEmail || undefined,
        hire_date: formHireDate,
        salary: Number(formSalary),
        status: formStatus
      });
      setEditingEmp(null);
    } catch (err: any) {
      setFormError(err.message || 'فشل تحديث بيانات الموظف.');
    }
  };

  // 6. Handle Delete
  const handleDeleteConfirm = async (id: string) => {
    try {
      await onDeleteEmployee(id);
      setIsDeleteConfirmId(null);
    } catch (err: any) {
      alert('عذراً، فشل حذف الموظف لوجود سجلات حضور أو أجور مرتبطة به بقاعدة البيانات.');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl" id="employees_tab_panel">
      
      {/* Search and Filters Header */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 font-sans">دليل الموظفين وقوة العمل</h2>
            <p className="text-gray-400 text-xs mt-1">البحث وإضافة وتعديل بيانات الموظفين بالمنشأة والربط التنظيمي والمالي الشامل</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button 
              onClick={handleExportFilteredCSV}
              className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-gray-700 px-3.5 py-2.5 rounded-xl border border-slate-200 font-semibold text-xs transition-all shadow-2xs cursor-pointer"
              title="تصدير جدول الموظفين الحالي المفلتر إلى إكسل"
            >
              <Download size={15} />
              <span>تصدير المفلتر</span>
            </button>
            <button 
              onClick={handlePrintFilteredList}
              className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-gray-700 px-3.5 py-2.5 rounded-xl border border-slate-200 font-semibold text-xs transition-all shadow-2xs cursor-pointer"
              title="طباعة تقرير الموظفين المفلترين"
            >
              <Printer size={15} />
              <span>طباعة التقرير</span>
            </button>
            <button 
              onClick={openAddModal}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-xs cursor-pointer"
              id="btn_add_employee"
            >
              <Plus size={18} />
              <span>إضافة موظف جديد</span>
            </button>
          </div>
        </div>

        {/* Filter Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 pt-2">
          
          {/* Search bar */}
          <div className="relative lg:col-span-2">
            <input 
              type="text" 
              placeholder="ابحث بالاسم، الكود، الرقم القومي..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 pr-10 pl-4 rounded-xl text-sm transition-all text-right"
              id="input_employee_search"
            />
            <Search className="absolute right-3.5 top-3.5 text-gray-400" size={16} />
          </div>

          {/* Company Filter */}
          <div className="relative">
            <select
              value={selectedCompany}
              onChange={(e) => { setSelectedCompany(e.target.value); setCurrentPage(1); }}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-4 rounded-xl text-sm appearance-none cursor-pointer text-right"
            >
              <option value="">جميع الشركات</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Filter className="absolute left-3.5 top-3.5 text-gray-400 pointer-events-none" size={14} />
          </div>

          {/* Branch Filter */}
          <div className="relative">
            <select
              value={selectedBranch}
              onChange={(e) => { setSelectedBranch(e.target.value); setCurrentPage(1); }}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-4 rounded-xl text-sm appearance-none cursor-pointer text-right"
            >
              <option value="">جميع الفروع</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <Filter className="absolute left-3.5 top-3.5 text-gray-400 pointer-events-none" size={14} />
          </div>

          {/* Department Filter */}
          <div className="relative">
            <select
              value={selectedDept}
              onChange={handleDeptChange}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-4 rounded-xl text-sm appearance-none cursor-pointer text-right"
              id="select_dept_filter"
            >
              <option value="">جميع الأقسام</option>
              {DEPARTMENTS.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
            <Filter className="absolute left-3.5 top-3.5 text-gray-400 pointer-events-none" size={14} />
          </div>

          {/* Position Filter */}
          <div className="relative">
            <select
              value={selectedPosition}
              onChange={(e) => { setSelectedPosition(e.target.value); setCurrentPage(1); }}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-4 rounded-xl text-sm appearance-none cursor-pointer text-right"
            >
              <option value="">جميع المسميات</option>
              {jobTitles.map(t => <option key={t.id} value={t.title}>{t.title}</option>)}
            </select>
            <Filter className="absolute left-3.5 top-3.5 text-gray-400 pointer-events-none" size={14} />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <select
              value={selectedStatus}
              onChange={handleStatusChange}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-4 rounded-xl text-sm appearance-none cursor-pointer text-right"
              id="select_status_filter"
            >
              <option value="">جميع الحالات</option>
              <option value="active">نشط (Active)</option>
              <option value="on_leave">في إجازة (On Leave)</option>
              <option value="suspended">موقوف (Suspended)</option>
            </select>
            <Filter className="absolute left-3.5 top-3.5 text-gray-400 pointer-events-none" size={14} />
          </div>

        </div>
      </div>

      {/* Employees Table List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-gray-500 font-medium">
                <th className="py-4 px-6">كود الموظف</th>
                <th className="py-4 px-6">الاسم بالكامل</th>
                <th className="py-4 px-6">القسم والتخصص</th>
                <th className="py-4 px-6">المسمى الوظيفي</th>
                <th className="py-4 px-6">رقم الهاتف</th>
                <th className="py-4 px-6">الراتب الأساسي</th>
                <th className="py-4 px-6 text-center">الحالة</th>
                <th className="py-4 px-6 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {paginatedEmployees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    <User size={36} className="mx-auto mb-2 text-gray-300" />
                    <span>لا يوجد موظفون يطابقون خيارات البحث والتصفية المحددة.</span>
                  </td>
                </tr>
              ) : (
                paginatedEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6 font-mono font-bold text-indigo-700">{emp.employee_code}</td>
                    <td className="py-4 px-6 cursor-pointer group" onClick={() => setSelectedProfileEmp(emp)}>
                      <div className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">{emp.name}</div>
                      <div className="text-xs text-gray-400">الرقم القومي: {emp.national_id}</div>
                    </td>
                    <td className="py-4 px-6 text-gray-600">{emp.department.split(' (')[0]}</td>
                    <td className="py-4 px-6 text-gray-600">{emp.position}</td>
                    <td className="py-4 px-6">
                      <a href={`tel:${emp.phone}`} className="flex items-center gap-1 hover:text-indigo-600 transition-colors text-gray-600 font-mono">
                        <Phone size={14} className="text-gray-400" />
                        <span>{emp.phone}</span>
                      </a>
                    </td>
                    <td className="py-4 px-6 font-semibold text-gray-900">
                      {emp.salary.toLocaleString('ar-EG')} ج.م
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                        emp.status === 'active' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : emp.status === 'on_leave' 
                          ? 'bg-amber-50 text-amber-700 border border-amber-100' 
                          : 'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>
                        {emp.status === 'active' ? 'نشط' : emp.status === 'on_leave' ? 'في إجازة' : 'موقوف'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex justify-center items-center gap-2">
                        
                        <button 
                          onClick={() => setSelectedProfileEmp(emp)}
                          className="p-1.5 hover:bg-slate-50 text-indigo-600 hover:text-indigo-800 rounded-lg transition-colors cursor-pointer"
                          title="لوحة تحكم وملف الموظف الشامل"
                        >
                          <Eye size={16} />
                        </button>

                        <button 
                          onClick={() => openEditModal(emp)}
                          className="p-1.5 hover:bg-indigo-50 text-indigo-600 hover:text-indigo-800 rounded-lg transition-colors cursor-pointer"
                          title="تعديل بيانات الموظف"
                        >
                          <Edit size={16} />
                        </button>
                        
                        <button 
                          onClick={() => setIsDeleteConfirmId(emp.id)}
                          className="p-1.5 hover:bg-rose-50 text-rose-600 hover:text-rose-800 rounded-lg transition-colors cursor-pointer"
                          title="حذف الموظف نهائياً"
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center px-6 py-4 bg-slate-50 border-t border-slate-100 text-xs">
            <span className="text-gray-500 font-semibold">
              عرض {(currentPage - 1) * itemsPerPage + 1} إلى {Math.min(currentPage * itemsPerPage, totalItems)} من إجمالي {totalItems} موظفاً
            </span>
            <div className="flex gap-1.5" dir="ltr">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-gray-700 hover:bg-slate-50 disabled:opacity-50 font-semibold transition-all"
              >
                السابق
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1.5 rounded-lg border font-semibold transition-all ${
                    currentPage === page 
                      ? 'bg-indigo-600 text-white border-indigo-600' 
                      : 'border-slate-200 bg-white text-gray-700 hover:bg-slate-50'
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-gray-700 hover:bg-slate-50 disabled:opacity-50 font-semibold transition-all"
              >
                التالي
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: ADD EMPLOYEE */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 text-right" dir="rtl">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 font-sans flex items-center gap-2">
                <User className="text-indigo-600" />
                <span>إضافة موظف جديد للهيكل</span>
              </h3>
              <button onClick={() => setIsAddOpen(false)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl flex items-center gap-2 text-rose-800 text-xs font-semibold">
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">كود الموظف *</label>
                <input 
                  type="text" 
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right font-mono font-bold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الاسم بالكامل (رباعي) *</label>
                <input 
                  type="text" 
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                  placeholder="مثال: أحمد محمد سليمان المصري"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الرقم القومي (14 رقماً) *</label>
                <input 
                  type="text" 
                  maxLength={14}
                  value={formNationalId}
                  onChange={(e) => setFormNationalId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right font-mono"
                  placeholder="29001221101234"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">المسمى الوظيفي دقيق *</label>
                <input 
                  type="text" 
                  value={formPosition}
                  onChange={(e) => setFormPosition(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                  placeholder="مثال: فني حقن ماكينات"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">القسم / الإدارة *</label>
                <select
                  value={formDepartment}
                  onChange={(e) => setFormDepartment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right cursor-pointer"
                  required
                >
                  {DEPARTMENTS.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">رقم الموبايل للتواصل *</label>
                <input 
                  type="text" 
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right font-mono"
                  placeholder="01012345678"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">البريد الإلكتروني (اختياري)</label>
                <input 
                  type="email" 
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                  placeholder="emp@alquds.com"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">تاريخ التعيين والالتحاق *</label>
                <input 
                  type="date" 
                  value={formHireDate}
                  onChange={(e) => setFormHireDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الراتب الأساسي (ج.م) *</label>
                <input 
                  type="number" 
                  value={formSalary}
                  onChange={(e) => setFormSalary(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right font-semibold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الحالة الوظيفية</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                >
                  <option value="active">نشط (Active)</option>
                  <option value="on_leave">في إجازة مصرحة (On Leave)</option>
                  <option value="suspended">موقوف مؤقتاً (Suspended)</option>
                </select>
              </div>

              {/* Login Credentials block */}
              <div className="md:col-span-2 border-t border-slate-100 pt-4 mt-2 space-y-4">
                <div className="bg-indigo-50/70 border border-indigo-100 p-3.5 rounded-xl">
                  <h4 className="text-xs font-bold text-indigo-900 mb-1 flex items-center gap-1.5">
                    <UserPlus size={14} />
                    حساب تسجيل الدخول للموظف (ينشأ تلقائياً)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    سيقوم النظام بإنشاء هذا الحساب تلقائياً لتمكين الموظف من تسجيل الدخول والاطلاع على الملف الشخصي والرواتب.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700">اسم المستخدم (Username) *</label>
                    <input 
                      type="text" 
                      value={formUsername}
                      onChange={(e) => setFormUsername(e.target.value)}
                      className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right font-mono"
                      placeholder="اسم الدخول للموظف"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700">كلمة المرور المؤقتة *</label>
                    <input 
                      type="text" 
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      className="w-full bg-white border border-slate-300 focus:border-indigo-600 focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right font-mono"
                      placeholder="كلمة المرور المؤقتة"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="md:col-span-2 pt-4 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-all shadow-xs cursor-pointer"
                >
                  حفظ وتسجيل الموظف
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold py-2.5 px-4 rounded-xl text-sm transition-all"
                >
                  إلغاء التراجع
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT EMPLOYEE */}
      {editingEmp && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 text-right" dir="rtl">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 font-sans flex items-center gap-2">
                <Edit className="text-indigo-600" />
                <span>تعديل بيانات الموظف: {editingEmp.name}</span>
              </h3>
              <button onClick={() => setEditingEmp(null)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl flex items-center gap-2 text-rose-800 text-xs font-semibold">
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">كود الموظف (غير قابل للتعديل)</label>
                <input 
                  type="text" 
                  value={formCode}
                  disabled
                  className="w-full bg-slate-100 border border-slate-200 py-2 px-3 rounded-xl text-sm text-right font-mono font-bold text-gray-500 cursor-not-allowed"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الاسم بالكامل (رباعي) *</label>
                <input 
                  type="text" 
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الرقم القومي (غير قابل للتعديل)</label>
                <input 
                  type="text" 
                  value={formNationalId}
                  disabled
                  className="w-full bg-slate-100 border border-slate-200 py-2 px-3 rounded-xl text-sm text-right font-mono text-gray-500 cursor-not-allowed"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">المسمى الوظيفي دقيق *</label>
                <input 
                  type="text" 
                  value={formPosition}
                  onChange={(e) => setFormPosition(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">القسم / الإدارة *</label>
                <select
                  value={formDepartment}
                  onChange={(e) => setFormDepartment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right cursor-pointer"
                  required
                >
                  {DEPARTMENTS.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">رقم الموبايل للتواصل *</label>
                <input 
                  type="text" 
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">البريد الإلكتروني</label>
                <input 
                  type="email" 
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">تاريخ التعيين والالتحاق *</label>
                <input 
                  type="date" 
                  value={formHireDate}
                  onChange={(e) => setFormHireDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الراتب الأساسي (ج.م) *</label>
                <input 
                  type="number" 
                  value={formSalary}
                  onChange={(e) => setFormSalary(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right font-semibold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الحالة الوظيفية</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                >
                  <option value="active">نشط (Active)</option>
                  <option value="on_leave">في إجازة مصرحة (On Leave)</option>
                  <option value="suspended">موقوف مؤقتاً (Suspended)</option>
                </select>
              </div>

              <div className="md:col-span-2 pt-4 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-all shadow-xs"
                >
                  تحديث البيانات
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEmp(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold py-2.5 px-4 rounded-xl text-sm transition-all"
                >
                  تراجع وإلغاء
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM DIALOG */}
      {isDeleteConfirmId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xl max-w-sm w-full text-right" dir="rtl">
            <h4 className="text-lg font-bold text-gray-900 font-sans">تأكيد حذف الموظف</h4>
            <p className="text-gray-500 text-sm mt-2">
              هل أنت متأكد تماماً من رغبتك في حذف هذا الموظف نهائياً من المصنع؟ هذا الإجراء لا يمكن التراجع عنه وسيحذف كافة السجلات المرتبطة به.
            </p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => handleDeleteConfirm(isDeleteConfirmId)}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 px-4 rounded-xl text-sm transition-colors"
              >
                تأكيد الحذف النهائي
              </button>
              <button
                onClick={() => setIsDeleteConfirmId(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold py-2 px-4 rounded-xl text-sm transition-colors"
              >
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedProfileEmp && (
        <EmployeeProfileModal
          employee={selectedProfileEmp}
          isOpen={!!selectedProfileEmp}
          onClose={() => setSelectedProfileEmp(null)}
          onUpdate={async (id, data) => {
            await onUpdateEmployee(id, data);
            setSelectedProfileEmp(prev => prev && prev.id === id ? { ...prev, ...data } : prev);
          }}
          companies={companies}
          branches={branches}
          departments={departmentsList}
          sections={sections}
          jobTitles={jobTitles}
          grades={grades}
          costCenters={costCenters}
          shifts={shifts}
          employees={employees}
        />
      )}

    </div>
  );
}
