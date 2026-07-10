/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  Calendar, 
  User, 
  Plus, 
  Award, 
  BookOpen, 
  Check, 
  X, 
  Loader, 
  AlertCircle 
} from 'lucide-react';
import * as api from '../lib/api';
import { TrainingCourse, TrainingAttendance, Employee } from '../types';

interface TrainingTabProps {
  employees: Employee[];
  currentUserRole: 'owner' | 'hr' | 'employee';
}

export default function TrainingTab({ employees, currentUserRole }: TrainingTabProps) {
  const isEmployee = currentUserRole === 'employee';
  
  const [courses, setCourses] = useState<TrainingCourse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [attendance, setAttendance] = useState<TrainingAttendance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Creation forms
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  
  // New Course inputs
  const [courseTitle, setCourseTitle] = useState('');
  const [courseTrainer, setCourseTrainer] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseStart, setCourseStart] = useState('');
  const [courseEnd, setCourseEnd] = useState('');

  // Registration inputs
  const [registerEmpId, setRegisterEmpId] = useState('');
  const [registerScore, setRegisterScore] = useState<number>(0);
  const [registerStatus, setRegisterStatus] = useState<'registered' | 'attended' | 'passed' | 'failed'>('registered');
  const [registerCert, setRegisterCert] = useState(false);

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      loadAttendance();
    }
  }, [selectedCourseId]);

  const loadCourses = async () => {
    setLoading(true);
    setError('');
    try {
      const fetched = await api.getTrainingCourses();
      setCourses(fetched);
      if (fetched.length > 0) {
        setSelectedCourseId(fetched[0].id);
      }
    } catch (err: any) {
      console.error(err);
      setError('فشل في تحميل الدورات التدريبية: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadAttendance = async () => {
    setError('');
    try {
      const fetched = await api.getTrainingAttendance(selectedCourseId);
      setAttendance(fetched);
    } catch (err: any) {
      console.error(err);
      setError('فشل في تحميل سجل الحضور والتدريب: ' + err.message);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle) {
      setError('يرجى ملء اسم الدورة التدريبية.');
      return;
    }
    try {
      await api.createTrainingCourse({
        title: courseTitle,
        trainer_name: courseTrainer || undefined,
        description: courseDesc || undefined,
        start_date: courseStart || undefined,
        end_date: courseEnd || undefined
      });
      setIsCourseModalOpen(false);
      resetCourseForm();
      loadCourses();
    } catch (err: any) {
      setError('فشل في حفظ الدورة التدريبية: ' + err.message);
    }
  };

  const resetCourseForm = () => {
    setCourseTitle('');
    setCourseTrainer('');
    setCourseDesc('');
    setCourseStart('');
    setCourseEnd('');
  };

  const handleRegisterAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerEmpId || !selectedCourseId) {
      setError('يرجى تحديد الموظف أولاً.');
      return;
    }
    try {
      await api.registerTrainingAttendance({
        course_id: selectedCourseId,
        employee_id: registerEmpId,
        score: registerScore || undefined,
        status: registerStatus,
        certificate_issued: registerCert
      });
      setIsRegisterModalOpen(false);
      resetRegistrationForm();
      loadAttendance();
    } catch (err: any) {
      setError('فشل في تسجيل وتعديل حالة التدريب: ' + err.message);
    }
  };

  const resetRegistrationForm = () => {
    setRegisterEmpId('');
    setRegisterScore(0);
    setRegisterStatus('registered');
    setRegisterCert(false);
  };

  const activeCourse = courses.find(c => c.id === selectedCourseId);

  return (
    <div className="space-y-6" id="training-tab-root">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">برامج التدريب والتأهيل المهني (Training)</h2>
          <p className="text-sm text-gray-500">إدارة الخطط التدريبية للسلامة المهنية، تشغيل المكابس البلاستيكية، وتوزيع شهادات الكفاءة.</p>
        </div>
        {!isEmployee && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCourseModalOpen(true)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              إضافة خطة تدريبية جديدة
            </button>
            <button
              onClick={() => {
                setIsRegisterModalOpen(true);
                if (employees.length > 0) setRegisterEmpId(employees[0].id);
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
              disabled={courses.length === 0}
            >
              <GraduationCap className="w-4 h-4" />
              تسجيل حضور وتقييم لموظف
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border-r-4 border-red-500 text-red-800 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400">
          <Loader className="w-8 h-8 animate-spin" />
          <p className="text-sm">جاري جلب الخطط التدريبية الحالية من Supabase...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar selector for Courses */}
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4 space-y-3">
            <h3 className="text-sm font-bold text-gray-500 border-b border-gray-50 pb-2 mb-2">الدورات التدريبية المعتمدة</h3>
            {courses.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">لا توجد دورات تدريبية حالية.</p>
            ) : (
              courses.map(course => (
                <button
                  key={course.id}
                  onClick={() => setSelectedCourseId(course.id)}
                  className={`w-full text-right p-3.5 rounded-xl border transition-all flex flex-col gap-1 cursor-pointer ${
                    selectedCourseId === course.id
                      ? 'bg-blue-50 border-blue-200 text-blue-800 shadow-sm'
                      : 'bg-white border-gray-100 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <span className="font-bold text-sm">{course.title}</span>
                  {course.trainer_name && (
                    <span className="text-xs text-gray-400">المدرب: {course.trainer_name}</span>
                  )}
                  {course.start_date && (
                    <span className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      البداية: {new Date(course.start_date).toLocaleDateString('ar')}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>

          {/* Core attendance panel */}
          <div className="lg:col-span-2 space-y-4">
            {activeCourse ? (
              <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-5">
                <div className="border-b border-gray-50 pb-4">
                  <h3 className="text-lg font-black text-gray-800">{activeCourse.title}</h3>
                  {activeCourse.description && (
                    <p className="text-sm text-gray-500 mt-1">{activeCourse.description}</p>
                  )}
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-gray-700">الموظفين المسجلين في الدورة ونتائجهم الفنية:</h4>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                        <tr>
                          <th className="px-4 py-3">كود الموظف</th>
                          <th className="px-4 py-3">الاسم بالكامل</th>
                          <th className="px-4 py-3">النتيجة والدرجة (100)</th>
                          <th className="px-4 py-3">الحالة التدريبية</th>
                          <th className="px-4 py-3">إصدار الشهادة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-gray-700">
                        {attendance.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center py-8 text-gray-400">
                              لا يوجد متدربين مسجلين في هذه الدورة بعد.
                            </td>
                          </tr>
                        ) : (
                          attendance.map((att) => (
                            <tr key={att.id}>
                              <td className="px-4 py-3 font-mono">{att.employee_code}</td>
                              <td className="px-4 py-3 font-bold">{att.employee_name}</td>
                              <td className="px-4 py-3 font-black text-blue-700">
                                {att.score !== null && att.score !== undefined ? `${att.score} / 100` : 'معلق'}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`inline-block px-2.5 py-0.5 rounded text-xxs font-extrabold uppercase ${
                                  att.status === 'passed' ? 'bg-emerald-50 text-emerald-700' :
                                  att.status === 'failed' ? 'bg-red-50 text-red-700' :
                                  att.status === 'attended' ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'
                                }`}>
                                  {att.status === 'passed' ? 'اجتاز بنجاح' :
                                   att.status === 'failed' ? 'لم يجتز' :
                                   att.status === 'attended' ? 'حاضر' : 'مسجل فقط'}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                {att.certificate_issued ? (
                                  <span className="flex items-center gap-1 text-emerald-600 font-bold">
                                    <Award className="w-3.5 h-3.5" />
                                    مُصدرة
                                  </span>
                                ) : (
                                  <span className="text-gray-400">لا يوجد</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-gray-100 rounded-2xl shadow-sm py-12 text-center text-gray-400">
                <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                يرجى اختيار دورة تدريبية لمراجعة الحاضرين والشهادات.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 1: Create Course */}
      {isCourseModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">إضافة خطة تدريبية جديدة</h3>
              <button onClick={() => setIsCourseModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">اسم الدورة التدريبية *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: التدريب على اللوائح والسلامة الصناعية"
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">اسم المدرب / المعهد المعتمد</label>
                <input
                  type="text"
                  placeholder="مثال: م. أحمد صالح"
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={courseTrainer}
                  onChange={(e) => setCourseTrainer(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">تاريخ البدء</label>
                  <input
                    type="date"
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={courseStart}
                    onChange={(e) => setCourseStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">تاريخ الانتهاء</label>
                  <input
                    type="date"
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={courseEnd}
                    onChange={(e) => setCourseEnd(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">وصف المنهج أو أهداف التدريب</label>
                <textarea
                  rows={3}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCourseModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  نشر وإضافة الدورة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Register & Score Attendance */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">تسجيل وتقييم مشارك في التدريب</h3>
              <button onClick={() => setIsRegisterModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRegisterAttendance} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">الموظف *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none"
                  value={registerEmpId}
                  onChange={(e) => setRegisterEmpId(e.target.value)}
                >
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employee_code})</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">الدرجة المكتسبة (0-100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-bold"
                    value={registerScore}
                    onChange={(e) => setRegisterScore(parseInt(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">حالة الدورة والمشاركة</label>
                  <select
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={registerStatus}
                    onChange={(e: any) => setRegisterStatus(e.target.value)}
                  >
                    <option value="registered">مسجل بالدورة (Registered)</option>
                    <option value="attended">حاضر بالكامل (Attended)</option>
                    <option value="passed">اجتاز بنجاح (Passed)</option>
                    <option value="failed">لم يجتز (Failed)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-gray-50 p-3 rounded-lg border border-gray-100">
                <input
                  type="checkbox"
                  id="registerCert"
                  className="w-4 h-4 text-blue-600 rounded"
                  checked={registerCert}
                  onChange={(e) => setRegisterCert(e.target.checked)}
                />
                <label htmlFor="registerCert" className="text-xs font-bold text-gray-700 select-none cursor-pointer">
                  تأكيد طباعة وإصدار شهادة كفاءة رسمية ومختومة (Certificate issued)
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  حفظ وتأكيد التقييم
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
