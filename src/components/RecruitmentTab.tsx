/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Users, 
  Plus, 
  Search, 
  MapPin, 
  Calendar, 
  Award, 
  FileText, 
  Check, 
  X, 
  Clock, 
  Send,
  Loader,
  AlertCircle
} from 'lucide-react';
import * as api from '../lib/api';
import { JobOpening, Applicant, Employee } from '../types';

interface RecruitmentTabProps {
  currentUserRole: 'owner' | 'hr' | 'employee';
}

export default function RecruitmentTab({ currentUserRole }: RecruitmentTabProps) {
  const isEmployee = currentUserRole === 'employee';
  
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [activeTab, setActiveTab] = useState<'jobs' | 'applicants'>('jobs');
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [isApplicantModalOpen, setIsApplicantModalOpen] = useState(false);
  const [isEvaluateModalOpen, setIsEvaluateModalOpen] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);

  // Form states for New Job Opening
  const [jobTitle, setJobTitle] = useState('');
  const [jobDepartment, setJobDepartment] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobRequirements, setJobRequirements] = useState('');
  const [jobVacancyCount, setJobVacancyCount] = useState(1);
  const [jobType, setJobType] = useState<'full-time' | 'part-time' | 'contract' | 'internship'>('full-time');

  // Form states for New Applicant
  const [appOpeningId, setAppOpeningId] = useState('');
  const [appName, setAppName] = useState('');
  const [appEmail, setAppEmail] = useState('');
  const [appPhone, setAppPhone] = useState('');
  const [appResumeUrl, setAppResumeUrl] = useState('');
  const [appCoverLetter, setAppCoverLetter] = useState('');

  // Evaluation states
  const [evalScore, setEvalScore] = useState(80);
  const [evalNotes, setEvalNotes] = useState('');
  const [evalStatus, setEvalStatus] = useState<'offered' | 'hired' | 'rejected'>('offered');

  // Interview Date state
  const [interviewDate, setInterviewDate] = useState('');

  useEffect(() => {
    loadRecruitmentData();
  }, []);

  const loadRecruitmentData = async () => {
    setLoading(true);
    setError('');
    try {
      const fetchedJobs = await api.getJobOpenings();
      setJobs(fetchedJobs);
      if (!isEmployee) {
        const fetchedApplicants = await api.getApplicants();
        setApplicants(fetchedApplicants);
      }
    } catch (err: any) {
      console.error(err);
      setError('فشل في تحميل بيانات التوظيف: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle || !jobDepartment || !jobDescription) {
      setError('يرجى ملء جميع الحقول الإلزامية للوظيفة.');
      return;
    }
    try {
      await api.createJobOpening({
        title: jobTitle,
        department: jobDepartment,
        description: jobDescription,
        requirements: jobRequirements,
        vacancy_count: jobVacancyCount,
        employment_type: jobType
      });
      setIsJobModalOpen(false);
      resetJobForm();
      loadRecruitmentData();
    } catch (err: any) {
      setError('فشل في حفظ الوظيفة الشاغرة: ' + err.message);
    }
  };

  const resetJobForm = () => {
    setJobTitle('');
    setJobDepartment('');
    setJobDescription('');
    setJobRequirements('');
    setJobVacancyCount(1);
    setJobType('full-time');
  };

  const handleCreateApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appOpeningId || !appName || !appEmail || !appPhone) {
      setError('يرجى ملء جميع الحقول الإلزامية للطلب.');
      return;
    }
    try {
      await api.createApplicant({
        job_opening_id: appOpeningId,
        name: appName,
        email: appEmail,
        phone: appPhone,
        resume_url: appResumeUrl,
        cover_letter: appCoverLetter
      });
      setIsApplicantModalOpen(false);
      resetApplicantForm();
      loadRecruitmentData();
    } catch (err: any) {
      setError('فشل في تقديم طلب التوظيف: ' + err.message);
    }
  };

  const resetApplicantForm = () => {
    setAppOpeningId('');
    setAppName('');
    setAppEmail('');
    setAppPhone('');
    setAppResumeUrl('');
    setAppCoverLetter('');
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await api.updateApplicantStatus(id, status);
      loadRecruitmentData();
    } catch (err: any) {
      setError('فشل في تحديث حالة المتقدم: ' + err.message);
    }
  };

  const handleScheduleInterview = async (id: string) => {
    if (!interviewDate) {
      alert('يرجى اختيار تاريخ المقابلة أولاً');
      return;
    }
    try {
      await api.scheduleApplicantInterview(id, interviewDate);
      setInterviewDate('');
      loadRecruitmentData();
    } catch (err: any) {
      setError('فشل في جدولة المقابلة: ' + err.message);
    }
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplicant) return;
    try {
      await api.evaluateApplicant(selectedApplicant.id, evalScore, evalNotes, evalStatus);
      setIsEvaluateModalOpen(false);
      setSelectedApplicant(null);
      setEvalNotes('');
      loadRecruitmentData();
    } catch (err: any) {
      setError('فشل في حفظ تقييم المتقدم: ' + err.message);
    }
  };

  return (
    <div className="space-y-6" id="recruitment-tab-root">
      {/* Tab Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">بوابة إدارة التوظيف والفرص</h2>
          <p className="text-sm text-gray-500">إدارة الوظائف الشاغرة، متابعة المتقدمين، وجدولة وتوثيق المقابلات الشخصية.</p>
        </div>
        <div className="flex items-center gap-2">
          {!isEmployee && (
            <button
              onClick={() => setIsJobModalOpen(true)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              إضافة وظيفة شاغرة
            </button>
          )}
          <button
            onClick={() => {
              setIsApplicantModalOpen(true);
              if (jobs.length > 0) setAppOpeningId(jobs[0].id);
            }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
            تقديم طلب توظيف جديد
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border-r-4 border-red-500 text-red-800 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Mode Selector */}
      <div className="flex bg-gray-100 p-1 rounded-lg w-max">
        <button
          onClick={() => setActiveTab('jobs')}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
            activeTab === 'jobs' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          الوظائف الشاغرة ({jobs.length})
        </button>
        {!isEmployee && (
          <button
            onClick={() => setActiveTab('applicants')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'applicants' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Users className="w-4 h-4" />
            المتقدمين للوظائف ({applicants.length})
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400">
          <Loader className="w-8 h-8 animate-spin" />
          <p className="text-sm">جاري جلب البيانات الفعلية من Supabase...</p>
        </div>
      ) : activeTab === 'jobs' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.length === 0 ? (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
              <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-60" />
              <p className="text-sm font-medium">لا توجد وظائف شاغرة معلنة حالياً.</p>
            </div>
          ) : (
            jobs.map((job) => (
              <div key={job.id} className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="inline-block bg-blue-50 text-blue-700 text-xs px-2.5 py-1 rounded-full font-medium mb-2">
                      {job.department}
                    </span>
                    <h3 className="text-lg font-bold text-gray-800">{job.title}</h3>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                    job.status === 'open' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {job.status === 'open' ? 'نشطة' : 'مغلقة'}
                  </span>
                </div>

                <div className="text-sm text-gray-600 line-clamp-3">
                  {job.description}
                </div>

                {job.requirements && (
                  <div className="text-xs text-gray-500 bg-gray-50 p-2.5 rounded-lg">
                    <p className="font-bold text-gray-700 mb-1">المتطلبات الأساسية:</p>
                    <p className="line-clamp-2">{job.requirements}</p>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-gray-400 pt-3 border-t border-gray-50">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    الشواغر: {job.vacancy_count}
                  </span>
                  <span className="flex items-center gap-1 uppercase">
                    <Clock className="w-3.5 h-3.5" />
                    {job.employment_type === 'full-time' ? 'دوام كامل' : job.employment_type === 'part-time' ? 'دوام جزئي' : 'عقد'}
                  </span>
                </div>

                {!isEmployee && job.status === 'open' && (
                  <button
                    onClick={() => handleUpdateStatus(job.id, 'closed')}
                    className="w-full text-center border border-red-100 hover:bg-red-50 text-red-600 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer"
                  >
                    إغلاق فرصة التوظيف
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">اسم المتقدم</th>
                  <th className="px-6 py-4">الوظيفة المستهدفة</th>
                  <th className="px-6 py-4">بيانات الاتصال</th>
                  <th className="px-6 py-4">حالة الطلب</th>
                  <th className="px-6 py-4">المقابلة</th>
                  <th className="px-6 py-4">التقييم</th>
                  <th className="px-6 py-4 text-left">التحكم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {applicants.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-gray-400">
                      <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      لا يوجد متقدمين مسجلين بعد.
                    </td>
                  </tr>
                ) : (
                  applicants.map((app) => (
                    <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-gray-800">{app.name}</td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-800">{app.job_title}</p>
                          <p className="text-xs text-gray-400">{app.job_department}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <p>{app.email}</p>
                        <p>{app.phone}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full ${
                          app.status === 'applied' ? 'bg-blue-50 text-blue-700' :
                          app.status === 'interview' ? 'bg-amber-50 text-amber-700' :
                          app.status === 'offered' ? 'bg-purple-50 text-purple-700' :
                          app.status === 'hired' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}>
                          {app.status === 'applied' ? 'طلب مقدم' :
                           app.status === 'interview' ? 'جدولة مقابلة' :
                           app.status === 'offered' ? 'عرض عمل' :
                           app.status === 'hired' ? 'تم التعيين' : 'مرفوض'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs">
                        {app.interview_date ? (
                          <span className="flex items-center gap-1 font-semibold text-gray-600">
                            <Calendar className="w-3.5 h-3.5 text-amber-500" />
                            {new Date(app.interview_date).toLocaleString('ar')}
                          </span>
                        ) : (
                          <span className="text-gray-400">لم يجدول بعد</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        {app.evaluation_score !== undefined && app.evaluation_score !== null ? (
                          <span className="flex items-center gap-1 font-bold text-emerald-600">
                            <Award className="w-3.5 h-3.5" />
                            {app.evaluation_score}/100
                          </span>
                        ) : (
                          <span className="text-gray-400">بدون تقييم</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="flex items-center justify-end gap-2 text-xs">
                          {app.status === 'applied' && (
                            <div className="flex items-center gap-1.5 border border-gray-100 p-1.5 rounded-lg bg-white shadow-sm">
                              <input
                                type="datetime-local"
                                className="border border-gray-200 rounded px-1.5 py-0.5"
                                value={interviewDate}
                                onChange={(e) => setInterviewDate(e.target.value)}
                              />
                              <button
                                onClick={() => handleScheduleInterview(app.id)}
                                className="bg-amber-600 text-white rounded px-2.5 py-1 font-medium hover:bg-amber-700 cursor-pointer"
                              >
                                جدولة مقابلة
                              </button>
                            </div>
                          )}

                          {app.status === 'interview' && (
                            <button
                              onClick={() => {
                                setSelectedApplicant(app);
                                setIsEvaluateModalOpen(true);
                              }}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded px-3 py-1.5 cursor-pointer"
                            >
                              إجراء تقييم وتدقيق
                            </button>
                          )}

                          {app.status === 'offered' && (
                            <button
                              onClick={() => handleUpdateStatus(app.id, 'hired')}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-medium rounded px-3 py-1.5 cursor-pointer"
                            >
                              تأكيد توقيع العقد والتعيين
                            </button>
                          )}

                          {app.status !== 'hired' && app.status !== 'rejected' && (
                            <button
                              onClick={() => handleUpdateStatus(app.id, 'rejected')}
                              className="text-red-500 hover:bg-red-50 p-1.5 rounded"
                              title="رفض الطلب"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal 1: Job Opening Creator */}
      {isJobModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-xl shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">إضافة وظيفة شاغرة جديدة</h3>
              <button onClick={() => setIsJobModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">المسمى الوظيفي *</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">القسم المستهدف *</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={jobDepartment}
                    onChange={(e) => setJobDepartment(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">نوع الدوام *</label>
                  <select
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={jobType}
                    onChange={(e: any) => setJobType(e.target.value)}
                  >
                    <option value="full-time">دوام كامل (Full-Time)</option>
                    <option value="part-time">دوام جزئي (Part-Time)</option>
                    <option value="contract">عقد مستقل (Contract)</option>
                    <option value="internship">تدريب مهني (Internship)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">عدد الشواغر المطلوبة *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={jobVacancyCount}
                    onChange={(e) => setJobVacancyCount(parseInt(e.target.value) || 1)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">وصف الدور الوظيفي والمسؤوليات *</label>
                <textarea
                  required
                  rows={3}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">الشروط المؤهلة والمهارات (اختياري)</label>
                <textarea
                  rows={2}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={jobRequirements}
                  onChange={(e) => setJobRequirements(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsJobModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  نشر الشاغر فوراً
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Applicant Form Creator */}
      {isApplicantModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-xl shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">طلب توظيف جديد / تسجيل السيرة الذاتية</h3>
              <button onClick={() => setIsApplicantModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateApplicant} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">اختر الشاغر الوظيفي المستهدف *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={appOpeningId}
                  onChange={(e) => setAppOpeningId(e.target.value)}
                >
                  {jobs.length === 0 ? (
                    <option value="">لا يوجد شواغر معلنة</option>
                  ) : (
                    jobs.map(j => <option key={j.id} value={j.id}>{j.title} ({j.department})</option>)
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">اسم المتقدم بالكامل *</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">رقم الهاتف الجوال *</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={appPhone}
                    onChange={(e) => setAppPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">البريد الإلكتروني *</label>
                  <input
                    type="email"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={appEmail}
                    onChange={(e) => setAppEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">رابط السيرة الذاتية (Google Drive / PDF)</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={appResumeUrl}
                    onChange={(e) => setAppResumeUrl(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">رسالة غلافية / نبذة عن الخبرات</label>
                <textarea
                  rows={3}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={appCoverLetter}
                  onChange={(e) => setAppCoverLetter(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsApplicantModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={jobs.length === 0}
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 cursor-pointer"
                >
                  إرسال طلب التوظيف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Evaluation Screen */}
      {isEvaluateModalOpen && selectedApplicant && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-xl shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">تقييم المتقدم: {selectedApplicant.name}</h3>
              <button onClick={() => {
                setIsEvaluateModalOpen(false);
                setSelectedApplicant(null);
              }} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEvaluate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">درجة التقييم الفني والإداري (من 100) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={100}
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-bold"
                    value={evalScore}
                    onChange={(e) => setEvalScore(parseInt(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">القرار / خطوة التدفق القادمة *</label>
                  <select
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-semibold"
                    value={evalStatus}
                    onChange={(e: any) => setEvalStatus(e.target.value)}
                  >
                    <option value="offered">إصدار عرض عمل (Job Offer)</option>
                    <option value="hired">قبول وتعيين مباشر (Hired)</option>
                    <option value="rejected">رفض طلب التوظيف (Rejected)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">ملاحظات التقييم والتوصية الفنية</label>
                <textarea
                  rows={4}
                  required
                  placeholder="اكتب خلاصة المقابلة الشخصية وجوانب القوة والضعف والراتب المتوقع..."
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={evalNotes}
                  onChange={(e) => setEvalNotes(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsEvaluateModalOpen(false);
                    setSelectedApplicant(null);
                  }}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  حفظ واعتماد النتيجة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
