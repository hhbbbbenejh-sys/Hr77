/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, 
  Square, 
  Plus, 
  Calendar, 
  User, 
  Check, 
  Loader, 
  AlertCircle,
  Award,
  BookOpen
} from 'lucide-react';
import * as api from '../lib/api';
import { OnboardingChecklist, Employee } from '../types';

interface OnboardingTabProps {
  employees: Employee[];
  currentUserRole: 'owner' | 'hr' | 'employee';
  currentEmployeeId?: string | null;
}

export default function OnboardingTab({ employees, currentUserRole, currentEmployeeId }: OnboardingTabProps) {
  const isEmployee = currentUserRole === 'employee';
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [tasks, setTasks] = useState<OnboardingChecklist[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Creation form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [taskCategory, setTaskCategory] = useState('IT & Systems');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskAssignedTo, setTaskAssignedTo] = useState('HR Team');

  // Trigger loading when selected employee changes
  useEffect(() => {
    if (isEmployee && currentEmployeeId) {
      setSelectedEmpId(currentEmployeeId);
    } else if (!selectedEmpId && employees.length > 0) {
      setSelectedEmpId(employees[0].id);
    }
  }, [employees, currentEmployeeId, isEmployee]);

  useEffect(() => {
    if (selectedEmpId) {
      loadOnboardingTasks();
    }
  }, [selectedEmpId]);

  const loadOnboardingTasks = async () => {
    setLoading(true);
    setError('');
    try {
      const fetched = await api.getOnboardingChecklist(selectedEmpId);
      setTasks(fetched);
    } catch (err: any) {
      console.error(err);
      setError('فشل في تحميل قائمة التهيئة والتهيئة: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (id: string, currentStatus: 'pending' | 'completed') => {
    const nextStatus = currentStatus === 'pending' ? 'completed' : 'pending';
    try {
      await api.updateOnboardingTaskStatus(id, nextStatus);
      loadOnboardingTasks();
    } catch (err: any) {
      setError('فشل في تحديث حالة مهمة التهيئة: ' + err.message);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmpId || !taskName) {
      setError('يرجى ملء الاسم وتحديد الموظف.');
      return;
    }
    try {
      await api.createOnboardingTask({
        employee_id: selectedEmpId,
        task_name: taskName,
        category: taskCategory,
        assigned_to: taskAssignedTo,
        due_date: taskDueDate || undefined
      });
      setIsFormOpen(false);
      setTaskName('');
      loadOnboardingTasks();
    } catch (err: any) {
      setError('فشل في إضافة مهمة التهيئة الجديدة: ' + err.message);
    }
  };

  // Stats calculation
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6" id="onboarding-tab-root">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">برنامج تهيئة ودمج الموظفين الجدد (Onboarding)</h2>
          <p className="text-sm text-gray-500">متابعة جاهزية البريد الإلكتروني، استلام الأجهزة المكتبية، وتوقيع اللوائح التنظيمية للموظف الجديد.</p>
        </div>
        {!isEmployee && (
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            إضافة مهمة تهيئة جديدة
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border-r-4 border-red-500 text-red-800 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Selector Section */}
      {!isEmployee && (
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <label className="text-sm font-bold text-gray-700 whitespace-nowrap">اختر الموظف لمتابعة تقدمه:</label>
          <select
            className="border border-gray-200 rounded-lg p-2 text-sm bg-gray-50 focus:bg-white focus:outline-none"
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
          >
            {employees.map(emp => (
              <option key={emp.id} value={emp.id}>{emp.name} ({emp.employee_code}) - {emp.position}</option>
            ))}
          </select>
        </div>
      )}

      {/* Progress Card */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-6 rounded-2xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <p className="text-emerald-100 text-xs font-bold tracking-wider uppercase">نسبة الجاهزية والدمج للموظف</p>
          <h3 className="text-2xl font-bold">
            {isEmployee ? 'ملف جاهزية تهيئتي الشخصية' : `مستوى دمج الموظف: ${employees.find(e => e.id === selectedEmpId)?.name || ''}`}
          </h3>
          <p className="text-sm text-emerald-50/80">
            تم إنجاز <span className="font-bold text-white">{completedTasks}</span> من أصل <span className="font-bold text-white">{totalTasks}</span> مهمة مطلوبة للتشغيل الكامل.
          </p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-1/3">
          <div className="flex-1 bg-white/20 h-3.5 rounded-full overflow-hidden">
            <div className="bg-emerald-300 h-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
          </div>
          <span className="text-2xl font-black text-emerald-300">{progressPercent}%</span>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400">
          <Loader className="w-8 h-8 animate-spin" />
          <p className="text-sm">جاري تحديث قائمة المهام من Supabase...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Tasks list */}
          <div className="lg:col-span-2 bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden p-6 space-y-4">
            <h4 className="text-md font-bold text-gray-800 border-b border-gray-50 pb-3">قائمة مهام التدقيق وجاهزية التشغيل</h4>

            {tasks.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <CheckSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                لا توجد مهام تهيئة مخصصة لهذا الموظف بعد.
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map(t => (
                  <div 
                    key={t.id} 
                    className={`flex items-start justify-between p-4 rounded-xl border transition-all ${
                      t.status === 'completed' ? 'bg-gray-50 border-gray-100 text-gray-400' : 'bg-white border-gray-100 hover:border-gray-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button 
                        onClick={() => handleToggleTask(t.id, t.status)}
                        className="mt-0.5 text-gray-400 hover:text-emerald-600 transition-colors cursor-pointer"
                      >
                        {t.status === 'completed' ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                      <div>
                        <p className={`font-bold text-sm ${t.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                          {t.task_name}
                        </p>
                        <div className="flex flex-wrap gap-2 mt-1.5 text-xs text-gray-400">
                          <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-medium">
                            {t.category}
                          </span>
                          {t.assigned_to && (
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              الجهة المسؤولة: {t.assigned_to}
                            </span>
                          )}
                          {t.due_date && (
                            <span className="flex items-center gap-1 font-semibold text-amber-600">
                              <Calendar className="w-3 h-3" />
                              تاريخ الاستحقاق: {new Date(t.due_date).toLocaleDateString('ar')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {t.status === 'completed' && (
                      <div className="text-left text-xs text-emerald-600 font-bold flex flex-col items-end">
                        <span className="flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          تم الاعتماد
                        </span>
                        {t.approved_by && (
                          <span className="text-gray-400 font-normal">بواسطة: {t.approved_by}</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Informational / Side cards */}
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 space-y-4">
              <h4 className="text-sm font-bold text-blue-800 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                أهمية مرحلة Onboarding للمصنع
              </h4>
              <p className="text-xs text-blue-700/90 leading-relaxed">
                إن عملية إدماج الموظف الجديد وتهيئة البيئة المكتبية والصلاحيات التقنية تساهم في رفع الإنتاجية الفورية للموظف من اليوم الأول، وتمنحه انطباعاً مؤسسياً احترافياً ومحفزاً.
              </p>
              <ul className="text-xs text-blue-700/90 space-y-2 list-disc list-inside">
                <li>تسليم البريد الرسمي وبطاقة الهوية.</li>
                <li>توزيع اللاب توب والعهدة المكتبية.</li>
                <li>توقيع لوائح الالتزام والأسرار الصناعية للمصنع.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Form modal for creating onboarding checklists */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">إضافة مهمة تهيئة جديدة</h3>
              <button onClick={() => setIsFormOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddTask} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">اسم المهمة المطلوبة *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: تسليم وتفعيل البريد الإلكتروني"
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">تصنيف المهمة *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                >
                  <option value="IT & Systems">أنظمة وتقنيات المعلومات (IT)</option>
                  <option value="HR & Admin">إدارة الموارد البشرية والورقيات</option>
                  <option value="Logistics & Assets">اللوجستيات والعهدة العينية</option>
                  <option value="Orientation">التوجيه والتدريب واللوائح</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">الجهة المنوط بها *</label>
                  <input
                    type="text"
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={taskAssignedTo}
                    onChange={(e) => setTaskAssignedTo(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">تاريخ الاستحقاق (اختياري)</label>
                  <input
                    type="date"
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  حفظ المهمة في قائمة الموظف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Simple placeholder X icon used inside component if X is not explicitly imported (prevent runtime crashes)
function X(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}
