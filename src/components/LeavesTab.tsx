/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  FileText, 
  Plus, 
  Check, 
  X, 
  Calendar, 
  User, 
  Search, 
  Clock, 
  Info,
  AlertCircle
} from 'lucide-react';
import { Employee, LeaveRequest } from '../types';

interface LeavesTabProps {
  employees: Employee[];
  leaves: LeaveRequest[];
  onCreateLeave: (leave: Omit<LeaveRequest, 'id'>) => Promise<void>;
  onUpdateLeaveStatus: (id: string, status: 'approved' | 'rejected') => Promise<void>;
  currentUserRole: 'owner' | 'hr' | 'employee';
  currentEmployeeId?: string | null;
}

export default function LeavesTab({
  employees,
  leaves,
  onCreateLeave,
  onUpdateLeaveStatus,
  currentUserRole,
  currentEmployeeId
}: LeavesTabProps) {

  const isEmployee = currentUserRole === 'employee';

  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [isRequestOpen, setIsRequestOpen] = useState(false);

  // Form states
  const [formEmployeeId, setFormEmployeeId] = useState(isEmployee ? (currentEmployeeId || '') : '');
  const [formLeaveType, setFormLeaveType] = useState<'annual' | 'sick' | 'casual' | 'unpaid'>('annual');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formReason, setFormReason] = useState('');
  const [formError, setFormError] = useState('');

  // Search employee (only for HR/Owner)
  const [empSearch, setEmpSearch] = useState('');
  const [showEmpDropdown, setShowEmpDropdown] = useState(false);

  // Filtered employees for dropdown
  const filteredEmployeesForDropdown = employees.filter(e => 
    e.status === 'active' && 
    (e.name.toLowerCase().includes(empSearch.toLowerCase()) || e.employee_code.includes(empSearch))
  ).slice(0, 5);

  // Duration Calculator helper
  const calculateDuration = (start: string, end: string): number => {
    if (!start || !end) return 0;
    const sDate = new Date(start);
    const eDate = new Date(end);
    const diffTime = eDate.getTime() - sDate.getTime();
    if (diffTime < 0) return 0;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const formDuration = calculateDuration(formStartDate, formEndDate);

  // Filter leaves
  const filteredLeaves = leaves.filter(l => {
    // If regular employee, only show their own leaves
    if (isEmployee) {
      if (l.employee_id !== currentEmployeeId) return false;
    }

    if (activeFilter === 'all') return true;
    return l.status === activeFilter;
  });

  // Handle Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const targetEmpId = isEmployee ? currentEmployeeId : formEmployeeId;

    if (!targetEmpId) {
      setFormError('يرجى تحديد الموظف أولاً.');
      return;
    }

    if (!formStartDate || !formEndDate) {
      setFormError('يرجى اختيار تاريخ البداية وتاريخ النهاية للإجازة.');
      return;
    }

    if (formDuration <= 0) {
      setFormError('تاريخ النهاية يجب أن يكون بعد تاريخ البداية أو يطابقه.');
      return;
    }

    if (!formReason) {
      setFormError('يرجى كتابة سبب طلب الإجازة.');
      return;
    }

    try {
      await onCreateLeave({
        employee_id: targetEmpId,
        leave_type: formLeaveType,
        start_date: formStartDate,
        end_date: formEndDate,
        duration: formDuration,
        status: isEmployee ? 'pending' : 'approved', // Auto-approve if HR enters it
        reason: formReason
      });
      setIsRequestOpen(false);
      // Reset form
      if (!isEmployee) setFormEmployeeId('');
      setFormStartDate('');
      setFormEndDate('');
      setFormReason('');
      setEmpSearch('');
    } catch (err: any) {
      setFormError(err.message || 'فشلت إضافة الإجازة.');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl" id="leaves_tab_panel">
      
      {/* Header and Quick Stats */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 font-sans">طلبات وإدارة الإجازات</h2>
            <p className="text-gray-400 text-xs mt-1">تنسيق الإجازات السنوية، العارضة، والمرضية لضمان استقرار خطوط الإنتاج</p>
          </div>
          <button
            onClick={() => {
              setFormError('');
              setIsRequestOpen(true);
            }}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-xs"
            id="btn_request_leave"
          >
            <Plus size={18} />
            <span>{isEmployee ? 'تقديم طلب إجازة' : 'تسجيل إجازة لموظف'}</span>
          </button>
        </div>

        {/* Tab filters */}
        <div className="flex border-b border-slate-100 pt-2 gap-1.5 overflow-x-auto text-xs sm:text-sm">
          <button
            onClick={() => setActiveFilter('all')}
            className={`py-2 px-4 border-b-2 font-bold transition-all ${activeFilter === 'all' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            كل الإجازات ({isEmployee ? leaves.filter(l => l.employee_id === currentEmployeeId).length : leaves.length})
          </button>
          <button
            onClick={() => setActiveFilter('pending')}
            className={`py-2 px-4 border-b-2 font-bold transition-all ${activeFilter === 'pending' ? 'border-amber-500 text-amber-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            بانتظار المراجعة ({isEmployee ? leaves.filter(l => l.employee_id === currentEmployeeId && l.status === 'pending').length : leaves.filter(l => l.status === 'pending').length})
          </button>
          <button
            onClick={() => setActiveFilter('approved')}
            className={`py-2 px-4 border-b-2 font-bold transition-all ${activeFilter === 'approved' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            المقبولة ({isEmployee ? leaves.filter(l => l.employee_id === currentEmployeeId && l.status === 'approved').length : leaves.filter(l => l.status === 'approved').length})
          </button>
          <button
            onClick={() => setActiveFilter('rejected')}
            className={`py-2 px-4 border-b-2 font-bold transition-all ${activeFilter === 'rejected' ? 'border-rose-600 text-rose-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            المرفوضة ({isEmployee ? leaves.filter(l => l.employee_id === currentEmployeeId && l.status === 'rejected').length : leaves.filter(l => l.status === 'rejected').length})
          </button>
        </div>
      </div>

      {/* Leaves Roster Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLeaves.length === 0 ? (
          <div className="col-span-full bg-white p-12 text-center text-gray-400 rounded-2xl border border-gray-100 shadow-xs">
            <FileText size={36} className="mx-auto mb-2 text-gray-300" />
            <span>لا توجد طلبات إجازة تطابق هذا التصنيف حالياً.</span>
          </div>
        ) : (
          filteredLeaves.map((leave) => (
            <div 
              key={leave.id} 
              className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-indigo-100 transition-all space-y-4"
            >
              
              {/* Top Row: Employee Name and Type */}
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <h4 className="font-bold text-gray-900 font-sans">{leave.employee_name}</h4>
                  <p className="text-xs text-indigo-700 font-mono font-semibold">{leave.employee_code}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide uppercase ${
                  leave.leave_type === 'annual' 
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                    : leave.leave_type === 'sick' 
                    ? 'bg-rose-50 text-rose-700 border border-rose-100' 
                    : leave.leave_type === 'casual' 
                    ? 'bg-amber-50 text-amber-700 border border-amber-100' 
                    : 'bg-slate-100 text-slate-700'
                }`}>
                  {leave.leave_type === 'annual' ? 'سنوية' : leave.leave_type === 'sick' ? 'مرضية' : leave.leave_type === 'casual' ? 'عارضة' : 'بدون راتب'}
                </span>
              </div>

              {/* Middle Row: Date span and reason */}
              <div className="space-y-2 bg-slate-50/50 p-3 rounded-xl border border-slate-100/50 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span className="flex items-center gap-1">
                    <Calendar size={12} />
                    <span>تاريخ البدء:</span>
                  </span>
                  <span className="font-bold font-mono">{leave.start_date}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span className="flex items-center gap-1">
                    <Calendar size={12} />
                    <span>تاريخ الانتهاء:</span>
                  </span>
                  <span className="font-bold font-mono">{leave.end_date}</span>
                </div>
                <div className="flex justify-between text-gray-800 border-t border-slate-200/50 pt-1.5 font-bold">
                  <span>مدة الإجازة:</span>
                  <span className="text-indigo-900">{leave.duration} أيام</span>
                </div>
              </div>

              {/* Reason */}
              <div className="text-xs text-gray-600 leading-relaxed bg-indigo-50/20 p-2.5 rounded-lg border border-indigo-50/50">
                <p className="font-semibold text-indigo-950 mb-0.5 flex items-center gap-1">
                  <Info size={12} />
                  <span>السبب:</span>
                </p>
                <p className="line-clamp-2">{leave.reason}</p>
              </div>

              {/* Status and Action bar */}
              <div className="flex justify-between items-center pt-3 border-t border-slate-50">
                
                {/* Status indicator */}
                <div className="flex items-center gap-1 text-xs">
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    leave.status === 'pending' ? 'bg-amber-500 animate-pulse' : leave.status === 'approved' ? 'bg-emerald-600' : 'bg-rose-500'
                  }`}></span>
                  <span className="font-bold text-gray-700">
                    {leave.status === 'pending' ? 'بانتظار المراجعة' : leave.status === 'approved' ? 'مقبولة ومعتمدة' : 'مرفوضة'}
                  </span>
                </div>

                {/* Approver display */}
                {leave.approved_by && (
                  <span className="text-[10px] text-gray-400 font-medium">باعتماد: {leave.approved_by}</span>
                )}

                {/* HR Control buttons */}
                {!isEmployee && leave.status === 'pending' && (
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => onUpdateLeaveStatus(leave.id, 'approved')}
                      className="p-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded-lg border border-emerald-100 transition-all flex items-center gap-1 text-xs font-bold"
                      title="قبول واعتماد الإجازة"
                    >
                      <Check size={14} />
                      <span>قبول</span>
                    </button>
                    <button
                      onClick={() => onUpdateLeaveStatus(leave.id, 'rejected')}
                      className="p-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white rounded-lg border border-rose-100 transition-all flex items-center gap-1 text-xs font-bold"
                      title="رفض طلب الإجازة"
                    >
                      <X size={14} />
                      <span>رفض</span>
                    </button>
                  </div>
                )}
              </div>

            </div>
          ))
        )}
      </div>

      {/* REQUEST LEAVE MODAL */}
      {isRequestOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-md w-full p-6 space-y-5 text-right animate-in fade-in zoom-in-95 duration-200" dir="rtl">
            
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 font-sans flex items-center gap-2">
                <FileText className="text-indigo-600" />
                <span>{isEmployee ? 'تقديم طلب إجازة جديدة' : 'تسجيل إجازة مخصصة'}</span>
              </h3>
              <button onClick={() => setIsRequestOpen(false)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl flex items-center gap-2 text-rose-800 text-xs font-semibold">
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Employee search / Select (Only for HR/Owner) */}
              {!isEmployee ? (
                <div className="space-y-1 relative">
                  <label className="text-xs font-bold text-gray-700">البحث وتحديد الموظف المستفيد *</label>
                  <input 
                    type="text"
                    placeholder="ابحث بكود الموظف أو الاسم..."
                    value={empSearch}
                    onChange={(e) => {
                      setEmpSearch(e.target.value);
                      setShowEmpDropdown(true);
                      if (!e.target.value) setFormEmployeeId('');
                    }}
                    onFocus={() => setShowEmpDropdown(true)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2.5 px-3 rounded-xl text-sm"
                    required
                  />
                  {showEmpDropdown && empSearch && (
                    <div className="absolute z-10 w-full bg-white border border-slate-200 rounded-xl shadow-lg mt-1 overflow-hidden divide-y divide-slate-50 text-xs">
                      {filteredEmployeesForDropdown.length === 0 ? (
                        <div className="p-3 text-gray-400 text-center">لا توجد نتائج مطابقة أو الموظف غير نشط</div>
                      ) : (
                        filteredEmployeesForDropdown.map(e => (
                          <div 
                            key={e.id}
                            onClick={() => {
                              setFormEmployeeId(e.id);
                              setEmpSearch(`${e.name} (${e.employee_code})`);
                              setShowEmpDropdown(false);
                            }}
                            className="p-3 hover:bg-indigo-50 cursor-pointer flex justify-between items-center"
                          >
                            <span className="font-bold text-gray-900">{e.name}</span>
                            <span className="font-mono text-indigo-700 font-bold">{e.employee_code}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex justify-between items-center">
                  <span className="text-xs text-gray-500">مقدم الطلب:</span>
                  <span className="font-bold text-sm text-gray-800">
                    {employees.find(e => e.id === currentEmployeeId)?.name || 'أنت'}
                  </span>
                </div>
              )}

              {/* Leave Type */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">نوع الإجازة المطلوبة *</label>
                <select
                  value={formLeaveType}
                  onChange={(e) => setFormLeaveType(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm"
                >
                  <option value="annual">إجازة سنوية اعتيادية (Annual)</option>
                  <option value="sick">إجازة مرضية بتقرير (Sick)</option>
                  <option value="casual">إجازة عارضة طارئة (Casual)</option>
                  <option value="unpaid">إجازة بدون مرتب (Unpaid)</option>
                </select>
              </div>

              {/* Start and End date */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">تاريخ البداية *</label>
                  <input 
                    type="date" 
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">تاريخ النهاية *</label>
                  <input 
                    type="date" 
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                    required
                  />
                </div>
              </div>

              {/* Dynamic Duration indicator */}
              {formDuration > 0 && (
                <div className="bg-indigo-50/50 border border-indigo-100 p-3 rounded-xl text-center text-xs font-bold text-indigo-800">
                  إجمالي المدة الزمنية: {formDuration} أيام مصرحة
                </div>
              )}

              {/* Reason for leave */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">سبب وتفاصيل طلب الإجازة *</label>
                <textarea 
                  value={formReason}
                  onChange={(e) => setFormReason(e.target.value)}
                  rows={3}
                  placeholder="يرجى كتابة شرح توضيحي للطلب..."
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                  required
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-all shadow-xs"
                >
                  {isEmployee ? 'تقديم الطلب للمراجعة' : 'حفظ واعتماد فوراً'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsRequestOpen(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold py-2.5 px-4 rounded-xl text-sm transition-all"
                >
                  إلغاء التراجع
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
