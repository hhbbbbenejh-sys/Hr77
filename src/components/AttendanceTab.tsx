/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Calendar, 
  Search, 
  Clock, 
  Check, 
  X, 
  UserX, 
  Edit, 
  FileText, 
  Plus,
  AlertCircle
} from 'lucide-react';
import { Employee, Attendance } from '../types';

interface AttendanceTabProps {
  employees: Employee[];
  attendance: Attendance[];
  onSaveAttendance: (att: Omit<Attendance, 'id'>) => Promise<void>;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
}

export default function AttendanceTab({
  employees,
  attendance,
  onSaveAttendance,
  selectedDate,
  setSelectedDate
}: AttendanceTabProps) {

  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal editor states
  const [editingRecord, setEditingRecord] = useState<{
    employee_id: string;
    employee_code: string;
    employee_name: string;
    status: 'present' | 'absent' | 'late' | 'excused';
    check_in: string;
    check_out: string;
    notes: string;
  } | null>(null);

  const [errorMessage, setErrorMessage] = useState('');

  // 1. Build the full roster list for the selected date
  // Since attendance is a subset of records, any active/on_leave employee who doesn't have an attendance record
  // is considered "Pending" (لم يسجل بعد) or "Absent" (غير مسجل). We will dynamically list everyone and show
  // their record or allow rapid recording!
  const activeAndOnLeave = employees.filter(e => e.status !== 'suspended');

  // Match existing logs
  const dayLogs = attendance.filter(a => a.date === selectedDate);

  const roster = activeAndOnLeave.map(emp => {
    const log = dayLogs.find(l => l.employee_id === emp.id);
    return {
      employee_id: emp.id,
      employee_code: emp.employee_code,
      name: emp.name,
      department: emp.department,
      position: emp.position,
      status: log ? log.status : 'absent', // default absent if not logged yet (production standard)
      check_in: log ? log.check_in : null,
      check_out: log ? log.check_out : null,
      notes: log ? log.notes : '',
      isLogged: !!log,
      logId: log?.id
    };
  });

  // Filter roster by search term
  const filteredRoster = roster.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.employee_code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Statistics
  const totalRoster = roster.length;
  const presentCount = roster.filter(r => r.status === 'present').length;
  const lateCount = roster.filter(r => r.status === 'late').length;
  const absentCount = roster.filter(r => r.status === 'absent').length;
  const excusedCount = roster.filter(r => r.status === 'excused').length;

  // 2. Fast toggle status
  const handleFastStatusToggle = async (empId: string, status: 'present' | 'absent' | 'late' | 'excused') => {
    const existing = dayLogs.find(l => l.employee_id === empId);
    
    let defaultIn = '08:00:00';
    let defaultOut = '16:00:00';
    let defaultNotes = '';

    if (status === 'absent' || status === 'excused') {
      defaultIn = '';
      defaultOut = '';
      if (status === 'excused') defaultNotes = 'إجازة مصرحة أو إذن رسمي';
    } else if (status === 'late') {
      defaultIn = '08:45:00';
      defaultNotes = 'حضور متأخر';
    }

    try {
      await onSaveAttendance({
        employee_id: empId,
        date: selectedDate,
        check_in: defaultIn || null,
        check_out: defaultOut || null,
        status,
        notes: defaultNotes
      });
    } catch (err: any) {
      alert('خطأ أثناء تسجيل الحضور: ' + err.message);
    }
  };

  // 3. Open Custom Log Modal
  const openCustomLogModal = (item: typeof roster[0]) => {
    setEditingRecord({
      employee_id: item.employee_id,
      employee_code: item.employee_code,
      employee_name: item.name,
      status: item.status,
      check_in: item.check_in || '08:00:00',
      check_out: item.check_out || '16:00:00',
      notes: item.notes || ''
    });
    setErrorMessage('');
  };

  // 4. Submit Custom Log
  const handleCustomLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;

    const { employee_id, status, check_in, check_out, notes } = editingRecord;

    try {
      await onSaveAttendance({
        employee_id,
        date: selectedDate,
        check_in: (status === 'present' || status === 'late') ? check_in : null,
        check_out: (status === 'present' || status === 'late') ? check_out : null,
        status,
        notes
      });
      setEditingRecord(null);
    } catch (err: any) {
      setErrorMessage(err.message || 'فشلت عملية حفظ التعديلات.');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl" id="attendance_tab_panel">
      
      {/* Date selector and summaries */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 font-sans">دفتر تسجيل الحضور والانصراف</h2>
            <p className="text-gray-400 text-xs mt-1">تسجيل ورصد الحضور اليومي للموظفين والعمال بالوردية الصباحية</p>
          </div>
          
          {/* Date Picker Input */}
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl">
            <span className="text-sm font-semibold text-gray-700">تاريخ الكشف:</span>
            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent border-0 font-bold focus:outline-hidden text-sm cursor-pointer text-indigo-800 font-mono"
              id="input_attendance_date"
            />
            <Calendar size={16} className="text-indigo-600" />
          </div>
        </div>

        {/* Quick statistics for selected date */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-indigo-50/40 border border-indigo-100/50 p-4 rounded-xl text-center">
            <p className="text-gray-400 text-xs font-semibold">إجمالي المستهدف</p>
            <p className="text-2xl font-bold text-indigo-950 mt-1">{totalRoster}</p>
          </div>
          <div className="bg-emerald-50/40 border border-emerald-100/50 p-4 rounded-xl text-center">
            <p className="text-emerald-600 text-xs font-semibold">حضور رسمي</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{presentCount}</p>
          </div>
          <div className="bg-amber-50/40 border border-amber-100/50 p-4 rounded-xl text-center">
            <p className="text-amber-600 text-xs font-semibold">تأخيرات مسجلة</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{lateCount}</p>
          </div>
          <div className="bg-indigo-50/40 border border-indigo-100/50 p-4 rounded-xl text-center">
            <p className="text-indigo-600 text-xs font-semibold">أعاذير وإجازات</p>
            <p className="text-2xl font-bold text-indigo-700 mt-1">{excusedCount}</p>
          </div>
          <div className="bg-rose-50/40 border border-rose-100/50 p-4 rounded-xl text-center col-span-2 md:col-span-1">
            <p className="text-rose-600 text-xs font-semibold">غياب بدون عذر</p>
            <p className="text-2xl font-bold text-rose-700 mt-1">{absentCount}</p>
          </div>
        </div>
      </div>

      {/* Roster Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        
        {/* Roster Header and Search */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3">
          <span className="text-sm font-bold text-gray-700 font-sans">قائمة التحضير اليومية</span>
          
          <div className="relative w-full sm:w-80">
            <input 
              type="text" 
              placeholder="ابحث باسم الموظف أو الكود..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 focus:border-indigo-500 focus:outline-hidden py-2 pr-9 pl-3 rounded-xl text-xs transition-all text-right"
              id="input_attendance_search"
            />
            <Search className="absolute right-3 top-2.5 text-gray-400" size={14} />
          </div>
        </div>

        {/* Roster Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-gray-500 font-medium text-xs">
                <th className="py-3 px-6">كود</th>
                <th className="py-3 px-6">اسم الموظف</th>
                <th className="py-3 px-6">القسم</th>
                <th className="py-3 px-6 text-center">ساعة الحضور</th>
                <th className="py-3 px-6 text-center">ساعة الانصراف</th>
                <th className="py-3 px-6">الملاحظات</th>
                <th className="py-3 px-6 text-center">الحالة الحالية</th>
                <th className="py-3 px-6 text-center">تغيير سريع للحالة</th>
                <th className="py-3 px-6 text-center">تخصيص</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredRoster.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-400">
                    <UserX size={36} className="mx-auto mb-2 text-gray-300" />
                    <span>لا توجد نتائج بحث مطابقة اليوم.</span>
                  </td>
                </tr>
              ) : (
                filteredRoster.map((item) => (
                  <tr key={item.employee_id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-6 font-mono font-bold text-indigo-800">{item.employee_code}</td>
                    <td className="py-3.5 px-6 font-semibold text-gray-900">{item.name}</td>
                    <td className="py-3.5 px-6 text-gray-600 text-xs">{item.department.split(' (')[0]}</td>
                    <td className="py-3.5 px-6 text-center font-mono font-semibold text-gray-700">
                      {item.check_in || '—'}
                    </td>
                    <td className="py-3.5 px-6 text-center font-mono font-semibold text-gray-700">
                      {item.check_out || '—'}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-gray-500 truncate max-w-[150px]" title={item.notes}>
                      {item.notes || <span className="text-slate-300 italic">بدون ملاحظات</span>}
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.status === 'present' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : item.status === 'late' 
                          ? 'bg-amber-50 text-amber-700 border border-amber-100' 
                          : item.status === 'excused' 
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                          : 'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>
                        {item.status === 'present' ? 'حضور' : item.status === 'late' ? 'تأخير' : item.status === 'excused' ? 'إجازة/إذن' : 'غياب'}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <div className="flex justify-center items-center gap-1.5">
                        
                        <button 
                          onClick={() => handleFastStatusToggle(item.employee_id, 'present')}
                          className={`p-1.5 rounded-lg border text-xs font-bold transition-all ${item.status === 'present' ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                          title="تسجيل حضور طبيعي"
                        >
                          <Check size={14} />
                        </button>
                        
                        <button 
                          onClick={() => handleFastStatusToggle(item.employee_id, 'late')}
                          className={`p-1.5 rounded-lg border text-xs font-bold transition-all ${item.status === 'late' ? 'bg-amber-500 text-white border-amber-500 shadow-xs' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                          title="تسجيل حضور متأخر"
                        >
                          <Clock size={14} />
                        </button>
                        
                        <button 
                          onClick={() => handleFastStatusToggle(item.employee_id, 'absent')}
                          className={`p-1.5 rounded-lg border text-xs font-bold transition-all ${item.status === 'absent' ? 'bg-rose-600 text-white border-rose-600 shadow-xs' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                          title="تسجيل غياب بدون عذر"
                        >
                          <X size={14} />
                        </button>

                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-center">
                      <button 
                        onClick={() => openCustomLogModal(item)}
                        className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-900 rounded-lg transition-colors"
                        title="تعديل يدوي دقيق للمواعيد والملاحظات"
                      >
                        <Edit size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CUSTOM ATTENDANCE EDITOR MODAL */}
      {editingRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-md w-full p-6 space-y-6 text-right" dir="rtl">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 font-sans flex items-center gap-2">
                <Clock className="text-indigo-600" />
                <span>رصد مخصص: {editingRecord.employee_name}</span>
              </h3>
              <button onClick={() => setEditingRecord(null)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={20} />
              </button>
            </div>

            {errorMessage && (
              <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl flex items-center gap-2 text-rose-800 text-xs font-semibold">
                <AlertCircle size={16} />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleCustomLogSubmit} className="space-y-4">
              
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">الحالة اليومية</label>
                <select
                  value={editingRecord.status}
                  onChange={(e) => setEditingRecord({ ...editingRecord, status: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm"
                >
                  <option value="present">حاضر (Present)</option>
                  <option value="late">تأخير (Late)</option>
                  <option value="absent">غياب بدون عذر (Absent)</option>
                  <option value="excused">عذر رسمي أو إجازة (Excused)</option>
                </select>
              </div>

              {(editingRecord.status === 'present' || editingRecord.status === 'late') && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700">توقيت الحضور (ساعة:دقيقة:ثانية)</label>
                    <input 
                      type="text" 
                      value={editingRecord.check_in}
                      onChange={(e) => setEditingRecord({ ...editingRecord, check_in: e.target.value })}
                      placeholder="08:00:00"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm font-mono text-center"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700">توقيت الانصراف</label>
                    <input 
                      type="text" 
                      value={editingRecord.check_out}
                      onChange={(e) => setEditingRecord({ ...editingRecord, check_out: e.target.value })}
                      placeholder="16:00:00"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm font-mono text-center"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">ملاحظات التحضير الإدارية</label>
                <textarea 
                  value={editingRecord.notes}
                  onChange={(e) => setEditingRecord({ ...editingRecord, notes: e.target.value })}
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden py-2 px-3 rounded-xl text-sm text-right"
                  placeholder="مثال: تأخير بسبب زحام مواصلات مدينة السادات، أو إذن انصراف مبكر طبي."
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-xl text-sm transition-all shadow-xs"
                >
                  حفظ وتسجيل الآن
                </button>
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold py-2 px-4 rounded-xl text-sm transition-all"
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
