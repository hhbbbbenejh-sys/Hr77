/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Network, 
  Building2, 
  MapPin, 
  GitBranch, 
  Tags, 
  Award, 
  DollarSign, 
  Calendar, 
  Clock, 
  Plus, 
  X, 
  Loader, 
  AlertCircle 
} from 'lucide-react';
import * as api from '../lib/api';
import { 
  Company, 
  Branch, 
  Department, 
  Section, 
  JobTitle, 
  Grade, 
  CostCenter, 
  Shift, 
  PublicHoliday 
} from '../types';

export default function OrgStructureTab() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Data states
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [jobTitles, setJobTitles] = useState<JobTitle[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [holidays, setHolidays] = useState<PublicHoliday[]>([]);

  // Selection/Filtering State for Visual Hierarchy Tree
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState('');

  // Creation modal states
  const [modalType, setModalType] = useState<'' | 'company' | 'branch' | 'department' | 'section' | 'job_title' | 'grade' | 'cost_center' | 'shift' | 'holiday'>('');

  // Creation fields
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [code, setCode] = useState('');
  const [extraVal1, setExtraVal1] = useState(''); // can store parent ids, address, basic salary, amount etc.
  const [extraVal2, setExtraVal2] = useState(''); 
  const [extraVal3, setExtraVal3] = useState('');

  useEffect(() => {
    loadAllOrgStructures();
  }, []);

  const loadAllOrgStructures = async () => {
    setLoading(true);
    setError('');
    try {
      const [comps, brs, depts, secs, titles, grds, centers, shfs, hols] = await Promise.all([
        api.getCompanies(),
        api.getBranches(),
        api.getDepartments(),
        api.getSections(),
        api.getJobTitles(),
        api.getGrades(),
        api.getCostCenters(),
        api.getShifts(),
        api.getPublicHolidays()
      ]);

      setCompanies(comps);
      setBranches(brs);
      setDepartments(depts);
      setSections(secs);
      setJobTitles(titles);
      setGrades(grds);
      setCostCenters(centers);
      setShifts(shfs);
      setHolidays(hols);

      if (comps.length > 0) setSelectedCompanyId(comps[0].id);
      if (brs.length > 0) setSelectedBranchId(brs[0].id);

    } catch (err: any) {
      console.error(err);
      setError('فشل في تحميل الهيكل التنظيمي والإداري للمصنع: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr || !code) {
      setError('يرجى ملء الحقول الإلزامية الاسم العربي والكود.');
      return;
    }
    try {
      if (modalType === 'company') {
        await api.createCompany({ name: nameAr, name_ar: nameAr, name_en: nameEn || undefined, code });
      } else if (modalType === 'branch') {
        await api.createBranch({ company_id: selectedCompanyId, name: nameAr, name_ar: nameAr, name_en: nameEn || undefined, code, city: 'Default', address: extraVal1 || undefined });
      } else if (modalType === 'department') {
        await api.createDepartment({ branch_id: selectedBranchId, name: nameAr, name_ar: nameAr, name_en: nameEn || undefined, code });
      } else if (modalType === 'section') {
        await api.createSection({ department_id: extraVal1, name: nameAr, name_ar: nameAr, name_en: nameEn || undefined, code });
      } else if (modalType === 'job_title') {
        await api.createJobTitle({ title: nameAr, name_ar: nameAr, name_en: nameEn || undefined, code, description: extraVal1 || undefined });
      } else if (modalType === 'grade') {
        await api.createGrade({ name: nameAr, code, basic_salary: parseFloat(extraVal1) || 0, housing_allowance: parseFloat(extraVal2) || 0, transport_allowance: parseFloat(extraVal3) || 0 });
      } else if (modalType === 'cost_center') {
        await api.createCostCenter({ name: nameAr, name_ar: nameAr, name_en: nameEn || undefined, code });
      } else if (modalType === 'shift') {
        await api.createShift({ name: nameAr, start_time: extraVal1, end_time: extraVal2 });
      } else if (modalType === 'holiday') {
        await api.createPublicHoliday({ name: nameAr, holiday_date: extraVal1, date: extraVal1, type: 'public' });
      }

      setModalType('');
      resetForm();
      loadAllOrgStructures();
    } catch (err: any) {
      setError('فشل في حفظ العقدة التنظيمية الجديدة: ' + err.message);
    }
  };

  const resetForm = () => {
    setNameAr('');
    setNameEn('');
    setCode('');
    setExtraVal1('');
    setExtraVal2('');
    setExtraVal3('');
  };

  return (
    <div className="space-y-6" id="org-structure-tab-root">
      {/* Tab Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">إدارة الهيكل الإداري والمؤسسي (Org Structure)</h2>
          <p className="text-sm text-gray-500">تكوين وتصميم فروع المصنع، الأقسام الفنية، مراكز التكلفة المحاسبية، وتحديد جداول الورديات والدرجات الوظيفية.</p>
        </div>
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
          <p className="text-sm">جاري جلب الهيكل المؤسسي لـ مصنع القدس من Supabase...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Bento Grid Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm text-center">
              <Building2 className="w-5 h-5 text-blue-600 mx-auto mb-1" />
              <p className="text-xs text-gray-400 font-bold">الشركات</p>
              <p className="text-lg font-black text-gray-800 mt-1">{companies.length}</p>
            </div>
            <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm text-center">
              <MapPin className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
              <p className="text-xs text-gray-400 font-bold">الفروع</p>
              <p className="text-lg font-black text-gray-800 mt-1">{branches.length}</p>
            </div>
            <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm text-center">
              <GitBranch className="w-5 h-5 text-indigo-600 mx-auto mb-1" />
              <p className="text-xs text-gray-400 font-bold">الأقسام</p>
              <p className="text-lg font-black text-gray-800 mt-1">{departments.length}</p>
            </div>
            <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm text-center">
              <Network className="w-5 h-5 text-purple-600 mx-auto mb-1" />
              <p className="text-xs text-gray-400 font-bold">الشُعب</p>
              <p className="text-lg font-black text-gray-800 mt-1">{sections.length}</p>
            </div>
            <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm text-center">
              <Tags className="w-5 h-5 text-amber-600 mx-auto mb-1" />
              <p className="text-xs text-gray-400 font-bold">المسميات</p>
              <p className="text-lg font-black text-gray-800 mt-1">{jobTitles.length}</p>
            </div>
            <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm text-center">
              <Award className="w-5 h-5 text-teal-600 mx-auto mb-1" />
              <p className="text-xs text-gray-400 font-bold">الدرجات</p>
              <p className="text-lg font-black text-gray-800 mt-1">{grades.length}</p>
            </div>
            <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm text-center">
              <DollarSign className="w-5 h-5 text-rose-600 mx-auto mb-1" />
              <p className="text-xs text-gray-400 font-bold">المحاسبة</p>
              <p className="text-lg font-black text-gray-800 mt-1">{costCenters.length}</p>
            </div>
            <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm text-center">
              <Clock className="w-5 h-5 text-slate-600 mx-auto mb-1" />
              <p className="text-xs text-gray-400 font-bold">الورديات</p>
              <p className="text-lg font-black text-gray-800 mt-1">{shifts.length}</p>
            </div>
          </div>

          {/* Org Tree Visual representation */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Visual tree component */}
            <div className="lg:col-span-2 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-6">
              <h3 className="text-md font-bold text-gray-800 flex items-center gap-2 border-b border-gray-50 pb-3">
                <Network className="w-5 h-5 text-blue-600" />
                المحاكاة الهيكلية وتوزيع الفروع والأقسام
              </h3>

              {companies.length === 0 ? (
                <div className="text-center py-12 text-gray-400">لا يوجد هيكل إداري مسجل.</div>
              ) : (
                <div className="space-y-4">
                  {/* Selector for current company context */}
                  <div className="flex items-center gap-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
                    <div>
                      <label className="block text-xxs font-bold text-gray-400 mb-1">اختر الشركة الأم:</label>
                      <select
                        className="border border-gray-200 rounded px-2.5 py-1 text-xs bg-white text-gray-800 font-bold focus:outline-none"
                        value={selectedCompanyId}
                        onChange={(e) => setSelectedCompanyId(e.target.value)}
                      >
                        {companies.map(c => <option key={c.id} value={c.id}>{c.name_ar} ({c.code})</option>)}
                      </select>
                    </div>
                    {selectedCompanyId && (
                      <div>
                        <label className="block text-xxs font-bold text-gray-400 mb-1">اختر الفرع التنفيذي:</label>
                        <select
                          className="border border-gray-200 rounded px-2.5 py-1 text-xs bg-white text-gray-800 font-bold focus:outline-none"
                          value={selectedBranchId}
                          onChange={(e) => setSelectedBranchId(e.target.value)}
                        >
                          {branches.filter(b => b.company_id === selectedCompanyId).map(b => (
                            <option key={b.id} value={b.id}>{b.name_ar} ({b.code})</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Render Departments & Sections under selected Branch */}
                  <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100 space-y-4">
                    <h4 className="text-xs font-bold text-gray-500">شجرة الأقسام والشعب المدرجة تحت الفرع المحدد:</h4>

                    {departments.filter(d => d.branch_id === selectedBranchId).length === 0 ? (
                      <p className="text-xs text-gray-400 italic py-3 text-center">لا يوجد أقسام مسجلة لهذا الفرع بعد.</p>
                    ) : (
                      <div className="space-y-4">
                        {departments.filter(d => d.branch_id === selectedBranchId).map(dept => (
                          <div key={dept.id} className="bg-white p-4 rounded-xl border border-gray-100 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                                قسم: {dept.name_ar} ({dept.code})
                              </span>
                              <button
                                onClick={() => {
                                  setExtraVal1(dept.id);
                                  setModalType('section');
                                }}
                                className="text-indigo-600 hover:underline text-xxs font-bold cursor-pointer"
                              >
                                + إضافة شعبة فرعية (Section)
                              </button>
                            </div>

                            {/* Render Sections under this Dept */}
                            <div className="mr-6 border-r-2 border-gray-100 pr-4 space-y-1.5">
                              {sections.filter(s => s.department_id === dept.id).length === 0 ? (
                                <p className="text-xxs text-gray-400 italic">لا يوجد شُعب مسجلة حالياً.</p>
                              ) : (
                                sections.filter(s => s.department_id === dept.id).map(sec => (
                                  <div key={sec.id} className="text-xs text-gray-600 bg-gray-50 p-2 rounded flex justify-between items-center">
                                    <span>• شعبة: <span className="font-semibold">{sec.name_ar}</span> ({sec.code})</span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Side tools / Lists */}
            <div className="space-y-6">
              {/* Controls */}
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold border-b border-white/10 pb-2 flex items-center gap-2">
                  <Network className="w-4 h-4 text-emerald-400" />
                  أدوات بناء الهيكل والدرجات
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xxs font-bold">
                  <button onClick={() => setModalType('company')} className="bg-white/10 hover:bg-white/20 p-2.5 rounded-lg text-right cursor-pointer">
                    + إضافة شركة
                  </button>
                  <button onClick={() => setModalType('branch')} className="bg-white/10 hover:bg-white/20 p-2.5 rounded-lg text-right cursor-pointer" disabled={companies.length === 0}>
                    + إضافة فرع
                  </button>
                  <button onClick={() => setModalType('department')} className="bg-white/10 hover:bg-white/20 p-2.5 rounded-lg text-right cursor-pointer" disabled={branches.length === 0}>
                    + إضافة قسم
                  </button>
                  <button onClick={() => setModalType('job_title')} className="bg-white/10 hover:bg-white/20 p-2.5 rounded-lg text-right cursor-pointer">
                    + إضافة مسمى وظيفي
                  </button>
                  <button onClick={() => setModalType('grade')} className="bg-white/10 hover:bg-white/20 p-2.5 rounded-lg text-right cursor-pointer">
                    + إضافة كادر مالي
                  </button>
                  <button onClick={() => setModalType('cost_center')} className="bg-white/10 hover:bg-white/20 p-2.5 rounded-lg text-right cursor-pointer">
                    + مركز تكلفة
                  </button>
                  <button onClick={() => setModalType('shift')} className="bg-white/10 hover:bg-white/20 p-2.5 rounded-lg text-right cursor-pointer">
                    + وردية عمل
                  </button>
                  <button onClick={() => setModalType('holiday')} className="bg-white/10 hover:bg-white/20 p-2.5 rounded-lg text-right cursor-pointer">
                    + عطلة رسمية
                  </button>
                </div>
              </div>

              {/* public holidays card list */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-3">
                <h4 className="text-xs font-bold text-gray-500 border-b border-gray-50 pb-2">جدول الإجازات والعطلات الرسمية للمصنع</h4>
                {holidays.length === 0 ? (
                  <p className="text-xxs text-gray-400 italic">لا توجد عطلات مدونة حالياً.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {holidays.map(hol => (
                      <div key={hol.id} className="flex justify-between items-center text-xs bg-gray-50 p-2.5 rounded border border-gray-50">
                        <span className="font-bold text-gray-700">{hol.name}</span>
                        <span className="font-mono text-gray-400 text-xxs flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-red-500" />
                          {new Date(hol.holiday_date).toLocaleDateString('ar')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Creation Modal */}
      {modalType !== '' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">
                إضافة عقدة: {
                  modalType === 'company' ? 'شركة جديدة' :
                  modalType === 'branch' ? 'فرع مؤسسي' :
                  modalType === 'department' ? 'قسم فني' :
                  modalType === 'section' ? 'شعبة فرعية' :
                  modalType === 'job_title' ? 'مسمى وظيفي' :
                  modalType === 'grade' ? 'كادر مالي ودرجة' :
                  modalType === 'cost_center' ? 'مركز تكلفة محاسبي' :
                  modalType === 'shift' ? 'وردية عمل' : 'عطلة رسمية'
                }
              </h3>
              <button onClick={() => setModalType('')} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateNode} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">الاسم باللغة العربية *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: مصنع القدس للمنسوجات"
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                />
              </div>

              {modalType !== 'grade' && modalType !== 'shift' && modalType !== 'holiday' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">الاسم باللغة الإنجليزية</label>
                    <input
                      type="text"
                      placeholder="English name..."
                      className="w-full border border-gray-200 rounded-lg p-2 text-sm font-mono text-left"
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">الكود التتبعي الفريد *</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: CO-01, DEPT-PROD"
                      className="w-full border border-gray-200 rounded-lg p-2 text-sm font-mono"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                  </div>
                </>
              )}

              {/* Extra conditional fields based on modalType */}
              {modalType === 'branch' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">عنوان الفرع أو المقر الرئيسي</label>
                  <input
                    type="text"
                    placeholder="العنوان بالكامل..."
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={extraVal1}
                    onChange={(e) => setExtraVal1(e.target.value)}
                  />
                </div>
              )}

              {modalType === 'job_title' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">وصف المهام والمسؤوليات الوظيفية</label>
                  <textarea
                    rows={3}
                    placeholder="وصف مبسط للدور..."
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={extraVal1}
                    onChange={(e) => setExtraVal1(e.target.value)}
                  />
                </div>
              )}

              {modalType === 'grade' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">الكود *</label>
                    <input
                      type="text"
                      required
                      className="w-full border border-gray-200 rounded-lg p-2 text-sm font-mono"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xxs font-bold text-gray-400 mb-1">أساسي ج.م *</label>
                      <input
                        type="number"
                        required
                        className="w-full border border-gray-200 rounded-lg p-2 text-xs font-bold"
                        value={extraVal1}
                        onChange={(e) => setExtraVal1(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xxs font-bold text-gray-400 mb-1">سكن ج.م</label>
                      <input
                        type="number"
                        className="w-full border border-gray-200 rounded-lg p-2 text-xs font-bold"
                        value={extraVal2}
                        onChange={(e) => setExtraVal2(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xxs font-bold text-gray-400 mb-1">انتقال ج.م</label>
                      <input
                        type="number"
                        className="w-full border border-gray-200 rounded-lg p-2 text-xs font-bold"
                        value={extraVal3}
                        onChange={(e) => setExtraVal3(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              {modalType === 'shift' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">توقيت بدء الوردية *</label>
                    <input
                      type="time"
                      required
                      className="w-full border border-gray-200 rounded-lg p-2 text-sm font-bold"
                      value={extraVal1}
                      onChange={(e) => setExtraVal1(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">توقيت انتهاء الوردية *</label>
                    <input
                      type="time"
                      required
                      className="w-full border border-gray-200 rounded-lg p-2 text-sm font-bold"
                      value={extraVal2}
                      onChange={(e) => setExtraVal2(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {modalType === 'holiday' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">تاريخ العطلة *</label>
                  <input
                    type="date"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-bold"
                    value={extraVal1}
                    onChange={(e) => setExtraVal1(e.target.value)}
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalType('')}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  حفظ العقدة واعتمادها
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
