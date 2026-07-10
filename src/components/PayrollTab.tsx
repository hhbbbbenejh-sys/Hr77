/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  DollarSign, 
  Search, 
  Printer, 
  Edit, 
  FileText, 
  CheckCircle, 
  CreditCard, 
  ArrowUpRight, 
  ArrowDownRight,
  TrendingUp,
  X,
  AlertCircle
} from 'lucide-react';
import { Employee, SalarySlip } from '../types';

interface PayrollTabProps {
  employees: Employee[];
  salarySlips: SalarySlip[];
  onSaveSalarySlip: (slip: Omit<SalarySlip, 'id'>) => Promise<void>;
  onUpdateSalaryStatus: (id: string, status: 'approved' | 'paid') => Promise<void>;
  selectedMonth: number;
  setSelectedMonth: (month: number) => void;
  selectedYear: number;
  setSelectedYear: (year: number) => void;
  currentUserRole: 'owner' | 'hr' | 'employee';
}

export default function PayrollTab({
  employees,
  salarySlips,
  onSaveSalarySlip,
  onUpdateSalaryStatus,
  selectedMonth,
  setSelectedMonth,
  selectedYear,
  setSelectedYear,
  currentUserRole
}: PayrollTabProps) {

  const isEmployee = currentUserRole === 'employee';

  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals / Detail views
  const [editingSlip, setEditingSlip] = useState<SalarySlip | null>(null);
  const [activePrintSlip, setActivePrintSlip] = useState<SalarySlip | null>(null);

  // Form states
  const [formAllowances, setFormAllowances] = useState('');
  const [formDeductions, setFormDeductions] = useState('');
  const [formStatus, setFormStatus] = useState<'draft' | 'approved' | 'paid'>('draft');
  const [errorMessage, setErrorMessage] = useState('');

  // 1. Compile salary list
  // If no salary slip exists in backend for an employee for selected period, we display a default calculated draft
  const activeEmployees = employees.filter(e => e.status !== 'suspended');

  const compiledSlips = activeEmployees.map(emp => {
    const existing = salarySlips.find(s => s.employee_id === emp.id && s.month === selectedMonth && s.year === selectedYear);
    if (existing) {
      return {
        ...existing,
        employee_code: emp.employee_code,
        employee_name: emp.name,
        employee_position: emp.position,
        employee_department: emp.department,
        isDraft: existing.status === 'draft'
      };
    }

    // Default draft
    const basic = emp.salary;
    const allowances = Math.round(basic * 0.12); // standard 12% allowances
    const deductions = 0;
    return {
      id: `slip-draft-${emp.id}`,
      employee_id: emp.id,
      employee_code: emp.employee_code,
      employee_name: emp.name,
      employee_position: emp.position,
      employee_department: emp.department,
      month: selectedMonth,
      year: selectedYear,
      basic_salary: basic,
      allowances,
      deductions,
      net_salary: basic + allowances - deductions,
      status: 'draft' as const,
      isDraft: true
    };
  });

  // Filters
  const filteredSlips = compiledSlips.filter(slip => {
    // If employee, force filtering only their own pay slip
    if (isEmployee) {
      const myEmp = employees.find(e => e.id === compiledSlips[0]?.employee_id); // we'll lock to their user profile later
    }
    return slip.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
           slip.employee_code?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Overall Statistics
  const totalBasic = compiledSlips.reduce((sum, s) => sum + s.basic_salary, 0);
  const totalAllowances = compiledSlips.reduce((sum, s) => sum + s.allowances, 0);
  const totalDeductions = compiledSlips.reduce((sum, s) => sum + s.deductions, 0);
  const totalNet = compiledSlips.reduce((sum, s) => sum + s.net_salary, 0);

  const months = [
    { value: 1, label: 'يناير (01)' },
    { value: 2, label: 'فبراير (02)' },
    { value: 3, label: 'مارس (03)' },
    { value: 4, label: 'أبريل (04)' },
    { value: 5, label: 'مايو (05)' },
    { value: 6, label: 'يونيو (06)' },
    { value: 7, label: 'يوليو (07)' },
    { value: 8, label: 'أغسطس (08)' },
    { value: 9, label: 'سبتمبر (09)' },
    { value: 10, label: 'أكتوبر (10)' },
    { value: 11, label: 'نوفمبر (11)' },
    { value: 12, label: 'ديسمبر (12)' }
  ];

  const years = [2026, 2027];

  // 2. Save Slip adjustments
  const handleEditOpen = (slip: typeof compiledSlips[0]) => {
    setEditingSlip(slip as any);
    setFormAllowances(slip.allowances.toString());
    setFormDeductions(slip.deductions.toString());
    setFormStatus(slip.status);
    setErrorMessage('');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlip) return;

    const allowancesVal = Number(formAllowances) || 0;
    const deductionsVal = Number(formDeductions) || 0;
    const net_salary = editingSlip.basic_salary + allowancesVal - deductionsVal;

    if (net_salary < 0) {
      setErrorMessage('لا يمكن أن يكون صافي المرتب أقل من صفر بعد الاستقطاعات.');
      return;
    }

    try {
      await onSaveSalarySlip({
        employee_id: editingSlip.employee_id,
        month: selectedMonth,
        year: selectedYear,
        basic_salary: editingSlip.basic_salary,
        allowances: allowancesVal,
        deductions: deductionsVal,
        net_salary,
        status: formStatus
      });
      setEditingSlip(null);
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل حفظ التعديلات.');
    }
  };

  const handleFastStatusUpdate = async (slip: typeof compiledSlips[0], newStatus: 'approved' | 'paid') => {
    // If it's still a local draft, we must upsert it first to save to DB, then update status
    try {
      await onSaveSalarySlip({
        employee_id: slip.employee_id,
        month: selectedMonth,
        year: selectedYear,
        basic_salary: slip.basic_salary,
        allowances: slip.allowances,
        deductions: slip.deductions,
        net_salary: slip.net_salary,
        status: newStatus
      });
    } catch (err: any) {
      alert('فشل تحديث حالة المرتب: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl" id="payroll_tab_panel">
      
      {/* Header and Selectors */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 font-sans">كشوف ومسيرات الرواتب والشؤون المالية</h2>
            <p className="text-gray-400 text-xs mt-1">تعديل وصرف مسيرات المرتبات الشهرية لجميع العاملين بالمصنع بمدينة السادات</p>
          </div>

          {/* Date Picker Grid */}
          <div className="flex flex-wrap gap-3 items-center">
            
            {/* Month Select */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl">
              <span className="text-xs font-bold text-gray-500">الشهر:</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-transparent border-0 font-bold focus:outline-hidden text-sm cursor-pointer text-indigo-800"
                id="select_payroll_month"
              >
                {months.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            {/* Year Select */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl">
              <span className="text-xs font-bold text-gray-500">العام:</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-transparent border-0 font-bold focus:outline-hidden text-sm cursor-pointer text-indigo-800 font-mono"
                id="select_payroll_year"
              >
                {years.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

          </div>
        </div>

        {/* Aggregations */}
        {!isEmployee && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-slate-50/50 border border-slate-100 p-4 rounded-xl">
              <div className="flex justify-between items-center text-gray-400 text-xs font-bold">
                <span>الرواتب الأساسية</span>
                <DollarSign size={14} />
              </div>
              <p className="text-xl font-bold text-gray-900 mt-1">{totalBasic.toLocaleString('ar-EG')} ج.م</p>
            </div>

            <div className="bg-emerald-50/30 border border-emerald-100 p-4 rounded-xl">
              <div className="flex justify-between items-center text-emerald-600 text-xs font-bold">
                <span>الحوافز والبدلات</span>
                <ArrowUpRight size={14} />
              </div>
              <p className="text-xl font-bold text-emerald-700 mt-1">+{totalAllowances.toLocaleString('ar-EG')} ج.م</p>
            </div>

            <div className="bg-rose-50/30 border border-rose-100 p-4 rounded-xl">
              <div className="flex justify-between items-center text-rose-600 text-xs font-bold">
                <span>الخصومات والاستقطاعات</span>
                <ArrowDownRight size={14} />
              </div>
              <p className="text-xl font-bold text-rose-700 mt-1">-{totalDeductions.toLocaleString('ar-EG')} ج.m</p>
            </div>

            <div className="bg-indigo-50/40 border border-indigo-100 p-4 rounded-xl">
              <div className="flex justify-between items-center text-indigo-700 text-xs font-bold">
                <span>صافي الأجور الإجمالي</span>
                <TrendingUp size={14} />
              </div>
              <p className="text-xl font-bold text-indigo-950 mt-1">{totalNet.toLocaleString('ar-EG')} ج.م</p>
            </div>

          </div>
        )}
      </div>

      {/* Salaries Sheet Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        
        {/* Header search */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3">
          <span className="text-sm font-bold text-gray-700 font-sans">كشف تفصيلي بمسيرات الصرف</span>
          
          <div className="relative w-full sm:w-80">
            <input 
              type="text" 
              placeholder="ابحث باسم الموظف أو الكود..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 focus:border-indigo-500 focus:outline-hidden py-2 pr-9 pl-3 rounded-xl text-xs transition-all text-right"
              id="input_payroll_search"
            />
            <Search className="absolute right-3 top-2.5 text-gray-400" size={14} />
          </div>
        </div>

        {/* Table representation */}
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-gray-500 font-medium text-xs">
                <th className="py-3 px-6">كود</th>
                <th className="py-3 px-6">اسم الموظف</th>
                <th className="py-3 px-6">القسم والتخصص</th>
                <th className="py-3 px-6 text-center">الراتب الأساسي</th>
                <th className="py-3 px-6 text-center">حوافز وبدلات</th>
                <th className="py-3 px-6 text-center">خصومات واستقطاع</th>
                <th className="py-3 px-6 text-center">صافي المرتب</th>
                <th className="py-3 px-6 text-center">الحالة</th>
                <th className="py-3 px-6 text-center">الإجراءات والمسير</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredSlips.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-400">
                    <DollarSign size={36} className="mx-auto mb-2 text-gray-300" />
                    <span>لا توجد مرتبات مسجلة مطابقة للبحث حالياً.</span>
                  </td>
                </tr>
              ) : (
                filteredSlips.map((slip) => (
                  <tr key={slip.employee_id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-6 font-mono font-bold text-indigo-800">{slip.employee_code}</td>
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-gray-900">{slip.employee_name}</div>
                      <div className="text-[10px] text-gray-400">{slip.employee_position}</div>
                    </td>
                    <td className="py-3.5 px-6 text-gray-600 text-xs">{slip.employee_department?.split(' (')[0]}</td>
                    <td className="py-3.5 px-6 text-center font-mono font-semibold text-gray-700">
                      {slip.basic_salary?.toLocaleString('ar-EG')} ج.م
                    </td>
                    <td className="py-3.5 px-6 text-center font-mono text-emerald-600 font-bold">
                      +{slip.allowances?.toLocaleString('ar-EG')} ج.م
                    </td>
                    <td className="py-3.5 px-6 text-center font-mono text-rose-600 font-bold">
                      -{slip.deductions?.toLocaleString('ar-EG')} ج.م
                    </td>
                    <td className="py-3.5 px-6 text-center font-mono text-indigo-950 font-extrabold text-sm">
                      {slip.net_salary?.toLocaleString('ar-EG')} ج.م
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                        slip.status === 'paid' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : slip.status === 'approved' 
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                          : 'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {slip.status === 'paid' ? 'مدفوع' : slip.status === 'approved' ? 'معتمد' : 'مسودة'}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <div className="flex justify-center items-center gap-1.5">
                        
                        {!isEmployee && (
                          <>
                            <button 
                              onClick={() => handleEditOpen(slip)}
                              className="p-1.5 hover:bg-indigo-50 text-indigo-600 hover:text-indigo-800 rounded-lg transition-colors"
                              title="تعديل الحوافز والاستقطاعات"
                            >
                              <Edit size={14} />
                            </button>

                            {slip.status === 'draft' && (
                              <button 
                                onClick={() => handleFastStatusUpdate(slip, 'approved')}
                                className="px-2 py-1 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-lg border border-indigo-100 text-xs font-bold transition-all"
                                title="اعتماد كشف المرتب"
                              >
                                اعتماد
                              </button>
                            )}

                            {slip.status === 'approved' && (
                              <button 
                                onClick={() => handleFastStatusUpdate(slip, 'paid')}
                                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all"
                                title="تأكيد تحويل وصرف الراتب"
                              >
                                صرف
                              </button>
                            )}
                          </>
                        )}

                        <button 
                          onClick={() => setActivePrintSlip(slip)}
                          className="p-1.5 hover:bg-slate-100 text-gray-600 hover:text-gray-900 rounded-lg transition-colors flex items-center gap-1 text-xs font-bold"
                          title="عرض وطباعة مفردات المرتب"
                        >
                          <Printer size={14} />
                          <span>قسيمة</span>
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAYROLL SLIP EDITOR MODAL */}
      {editingSlip && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-sm w-full p-6 space-y-6 text-right" dir="rtl">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 font-sans flex items-center gap-2">
                <DollarSign className="text-indigo-600" />
                <span>مرتب: {editingSlip.employee_name}</span>
              </h3>
              <button onClick={() => setEditingSlip(null)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={20} />
              </button>
            </div>

            {errorMessage && (
              <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl flex items-center gap-2 text-rose-800 text-xs font-semibold">
                <AlertCircle size={16} />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100/50 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">الراتب الأساسي الثابت:</span>
                <span className="font-bold text-gray-900 font-mono">{editingSlip.basic_salary?.toLocaleString('ar-EG')} ج.م</span>
              </div>
              <div className="flex justify-between text-indigo-800 font-bold border-t border-slate-200/50 pt-1.5">
                <span>الصافي التقديري:</span>
                <span className="font-mono">
                  {(editingSlip.basic_salary + (Number(formAllowances) || 0) - (Number(formDeductions) || 0)).toLocaleString('ar-EG')} ج.م
                </span>
              </div>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الحوافز والبدلات الإضافية (ج.م)</label>
                <input 
                   type="number" 
                   value={formAllowances}
                   onChange={(e) => setFormAllowances(e.target.value)}
                   className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm font-mono text-center text-emerald-700 font-bold"
                   placeholder="0"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الخصومات والاستقطاعات (ج.م)</label>
                <input 
                   type="number" 
                   value={formDeductions}
                   onChange={(e) => setFormDeductions(e.target.value)}
                   className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm font-mono text-center text-rose-700 font-bold"
                   placeholder="0"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الحالة المالية للمسير</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm"
                >
                  <option value="draft">مسودة (Draft)</option>
                  <option value="approved">معتمد (Approved)</option>
                  <option value="paid">مدفوع ومسلم للموظف (Paid)</option>
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-all shadow-xs"
                >
                  حفظ وتطبيق التعديل
                </button>
                <button
                  type="button"
                  onClick={() => setEditingSlip(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold py-2.5 px-4 rounded-xl text-sm transition-all"
                >
                  إلغاء التراجع
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE SLIP VIEW MODAL */}
      {activePrintSlip && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-lg w-full p-6 space-y-6 text-right" dir="rtl">
            
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-bold">نموذج طباعة رسمي</span>
              <div className="flex gap-2">
                <button 
                  onClick={() => window.print()}
                  className="p-1.5 hover:bg-indigo-50 text-indigo-600 rounded-lg flex items-center gap-1 text-xs font-bold transition-all border border-indigo-100"
                >
                  <Printer size={14} />
                  <span>طباعة (Print)</span>
                </button>
                <button onClick={() => setActivePrintSlip(null)} className="text-gray-400 hover:text-gray-600 p-1">
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Document Printable Slip Body */}
            <div className="border-4 border-slate-900 p-6 rounded-lg bg-white space-y-6 relative overflow-hidden" id="printable_salary_slip_box">
              
              {/* Al-Quds Plastic Technology Factory Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-slate-900 font-sans">مصنع القدس للتقنيات البلاستيكية</h3>
                  <p className="text-xs text-slate-600">المنطقة الصناعية الثالثة - مدينة السادات - مصر</p>
                  <p className="text-[10px] text-slate-500 font-mono">س.ت: 403215 / ب.ض: 541-120-300</p>
                </div>
                <div className="text-left space-y-1 text-xs text-slate-700">
                  <p className="font-bold">مفردات راتب شهر:</p>
                  <p className="font-extrabold font-mono text-indigo-900 text-sm">{activePrintSlip.month} / {activePrintSlip.year}</p>
                </div>
              </div>

              {/* Employee Bio details */}
              <div className="grid grid-cols-2 gap-4 text-xs border-b border-dashed border-slate-400 pb-4">
                <div>
                  <span className="text-slate-500">اسم الموظف:</span>
                  <span className="font-extrabold text-slate-900 mr-1.5">{activePrintSlip.employee_name}</span>
                </div>
                <div>
                  <span className="text-slate-500">كود الموظف:</span>
                  <span className="font-bold text-slate-900 mr-1.5 font-mono">{activePrintSlip.employee_code}</span>
                </div>
                <div>
                  <span className="text-slate-500">القسم:</span>
                  <span className="font-semibold text-slate-800 mr-1.5">{activePrintSlip.employee_department?.split(' (')[0]}</span>
                </div>
                <div>
                  <span className="text-slate-500">المسمى الوظيفي:</span>
                  <span className="font-semibold text-slate-800 mr-1.5">{activePrintSlip.employee_position}</span>
                </div>
              </div>

              {/* Financial calculations sheet */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs py-1">
                  <span className="text-slate-600 font-bold">الراتب الأساسي للوظيفة:</span>
                  <span className="font-bold font-mono text-slate-900">{activePrintSlip.basic_salary?.toLocaleString('ar-EG')} ج.م</span>
                </div>
                <div className="flex justify-between text-xs text-emerald-600 py-1">
                  <span className="font-bold">المستحقات (حوافز وبدلات كفاءة):</span>
                  <span className="font-bold font-mono">+{activePrintSlip.allowances?.toLocaleString('ar-EG')} ج.م</span>
                </div>
                <div className="flex justify-between text-xs text-rose-600 py-1 border-b border-slate-200 pb-2">
                  <span className="font-bold">الاستقطاعات والجزاءات والغياب:</span>
                  <span className="font-bold font-mono">-{activePrintSlip.deductions?.toLocaleString('ar-EG')} ج.م</span>
                </div>
                
                {/* Net payout row */}
                <div className="flex justify-between text-base font-extrabold bg-slate-950 text-white p-3 rounded-md mt-4">
                  <span>صافي الراتب المستحق للصرف:</span>
                  <span className="font-mono">{activePrintSlip.net_salary?.toLocaleString('ar-EG')} ج.م</span>
                </div>
              </div>

              {/* Signature, Stamp, Verification QR */}
              <div className="flex justify-between items-center pt-6 border-t border-slate-900 text-[10px] text-slate-600">
                <div className="text-center space-y-4">
                  <p className="font-bold text-slate-800">إمضاء مستلم الراتب</p>
                  <div className="w-24 border-b border-slate-400 h-4"></div>
                </div>
                
                {/* Verification Stamp placeholder */}
                <div className="w-16 h-16 rounded-full border-2 border-indigo-800/40 flex items-center justify-center text-center text-indigo-800/40 border-double rotate-12 text-[8px] font-extrabold leading-tight">
                  مصنع القدس<br />إدارة الرواتب<br />معتمد مالي
                </div>

                <div className="text-center space-y-4">
                  <p className="font-bold text-slate-800">اعتماد إدارة شؤون العاملين</p>
                  <div className="w-28 border-b border-slate-400 h-4"></div>
                </div>
              </div>

            </div>
            
            <div className="text-xs text-gray-400 text-center">
              تم تصدير قسيمة الراتب إلكترونياً من نظام شؤون الموظفين المالي الخاص بمصنع القدس للتقنيات البلاستيكية بمدينة السادات.
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
