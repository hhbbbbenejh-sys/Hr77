/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  FileText, 
  Plus, 
  Check, 
  X, 
  Calendar, 
  CreditCard, 
  ShieldAlert, 
  Loader, 
  AlertCircle 
} from 'lucide-react';
import * as api from '../lib/api';
import { MedicalInsurance, MedicalClaim, Employee } from '../types';

interface MedicalTabProps {
  employees: Employee[];
  currentUserRole: 'owner' | 'hr' | 'employee';
}

export default function MedicalTab({ employees, currentUserRole }: MedicalTabProps) {
  const isEmployee = currentUserRole === 'employee';

  const [insurances, setInsurances] = useState<MedicalInsurance[]>([]);
  const [claims, setClaims] = useState<MedicalClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeSubTab, setActiveSubTab] = useState<'insurances' | 'claims'>('insurances');

  // Modal control
  const [isInsuranceModalOpen, setIsInsuranceModalOpen] = useState(false);
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);

  // New Insurance States
  const [insEmpId, setInsEmpId] = useState('');
  const [insCompany, setInsCompany] = useState('Bupa Egypt');
  const [insCardNum, setInsCardNum] = useState('');
  const [insPolicyNum, setInsPolicyNum] = useState('');
  const [insStart, setInsStart] = useState('');
  const [insExpiry, setInsExpiry] = useState('');
  const [insType, setInsType] = useState('A - Gold');
  const [insDepsCovered, setInsDepsCovered] = useState(0);

  // New Claim States
  const [claimEmpId, setClaimEmpId] = useState('');
  const [claimDesc, setClaimDesc] = useState('');
  const [claimAmount, setClaimAmount] = useState(0);

  useEffect(() => {
    loadMedicalData();
  }, []);

  const loadMedicalData = async () => {
    setLoading(true);
    setError('');
    try {
      if (!isEmployee) {
        const ins = await api.getMedicalInsurances();
        setInsurances(ins);
      }
      const cl = await api.getMedicalClaims();
      setClaims(cl);
    } catch (err: any) {
      console.error(err);
      setError('فشل في تحميل البيانات الطبية ومطالبات التأمين: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInsurance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!insEmpId || !insCardNum || !insStart || !insExpiry) {
      setError('يرجى ملء كافة حقول بطاقة التأمين الإلزامية.');
      return;
    }
    try {
      await api.createMedicalInsurance({
        employee_id: insEmpId,
        company_name: insCompany,
        card_number: insCardNum,
        policy_number: insPolicyNum || undefined,
        start_date: insStart,
        expiry_date: insExpiry,
        type: insType,
        dependents_covered: insDepsCovered
      });
      setIsInsuranceModalOpen(false);
      resetInsuranceForm();
      loadMedicalData();
    } catch (err: any) {
      setError('فشل في تسجيل بطاقة التأمين الطبي: ' + err.message);
    }
  };

  const resetInsuranceForm = () => {
    setInsEmpId('');
    setInsCompany('Bupa Egypt');
    setInsCardNum('');
    setInsPolicyNum('');
    setInsStart('');
    setInsExpiry('');
    setInsType('A - Gold');
    setInsDepsCovered(0);
  };

  const handleCreateClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimEmpId || !claimDesc || !claimAmount) {
      setError('يرجى كتابة التفاصيل وقيمة الفاتورة الطبية.');
      return;
    }
    try {
      await api.createMedicalClaim({
        employee_id: claimEmpId,
        claim_date: new Date().toISOString().split('T')[0],
        description: claimDesc,
        amount: claimAmount
      });
      setIsClaimModalOpen(false);
      setClaimEmpId('');
      setClaimDesc('');
      setClaimAmount(0);
      loadMedicalData();
    } catch (err: any) {
      setError('فشل في تقديم طلب استرداد المصاريف: ' + err.message);
    }
  };

  const handleClaimDecision = async (id: string, status: 'approved' | 'rejected') => {
    let approvedAmt: number | undefined = undefined;
    if (status === 'approved') {
      const input = prompt('أدخل المبلغ المعتمد للاسترداد ج.م:');
      if (input === null) return; // cancelled
      approvedAmt = parseFloat(input) || 0;
    }
    try {
      await api.updateMedicalClaimStatus(id, status, approvedAmt);
      loadMedicalData();
    } catch (err: any) {
      setError('فشل في اتخاذ القرار بشأن المطالبة: ' + err.message);
    }
  };

  return (
    <div className="space-y-6" id="medical-tab-root">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">الرعاية الصحية والتأمين الطبي (Medical Care)</h2>
          <p className="text-sm text-gray-500">إدارة بوالص الرعاية والتأمين، ومتابعة مطالبات استرداد فواتير العلاج والأدوية المدعومة.</p>
        </div>
        <div className="flex items-center gap-2">
          {!isEmployee && (
            <button
              onClick={() => {
                if (employees.length > 0) setInsEmpId(employees[0].id);
                setIsInsuranceModalOpen(true);
              }}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              ربط بطاقة تأمين طبي لموظف
            </button>
          )}
          <button
            onClick={() => {
              if (employees.length > 0) setClaimEmpId(employees[0].id);
              setIsClaimModalOpen(true);
            }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
          >
            <Heart className="w-4 h-4" />
            تقديم فاتورة علاج للاسترداد
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border-r-4 border-red-500 text-red-800 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Subtab Switcher */}
      <div className="flex bg-gray-100 p-1 rounded-lg w-max">
        {!isEmployee && (
          <button
            onClick={() => setActiveSubTab('insurances')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              activeSubTab === 'insurances' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            بطاقات التأمين الطبي الموزعة ({insurances.length})
          </button>
        )}
        <button
          onClick={() => setActiveSubTab('claims')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
            activeSubTab === 'claims' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          فواتير ومطالبات الاسترداد الطبي ({claims.length})
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400">
          <Loader className="w-8 h-8 animate-spin" />
          <p className="text-sm">جاري تحديث البيانات الصحية الفعلية من Supabase...</p>
        </div>
      ) : activeSubTab === 'insurances' && !isEmployee ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {insurances.length === 0 ? (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
              <Heart className="w-12 h-12 mx-auto mb-2 opacity-50" />
              لا توجد بطاقات تأمين طبي مخصصة بعد.
            </div>
          ) : (
            insurances.map(ins => {
              const daysLeft = Math.ceil((new Date(ins.expiry_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              const isExpired = daysLeft <= 0;
              return (
                <div key={ins.id} className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-5 shadow-lg space-y-4 relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-32 h-32 bg-white/5 rounded-full" />
                  
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="inline-block bg-blue-500/20 text-blue-300 text-xxs font-bold px-2.5 py-1 rounded-full uppercase mb-1.5">
                        فئة التأمين: {ins.type}
                      </span>
                      <h4 className="font-extrabold text-md">{ins.employee_name}</h4>
                      <p className="text-xxs text-slate-400 font-mono">كود: {ins.employee_code}</p>
                    </div>
                    <CreditCard className="w-8 h-8 text-blue-400 shrink-0" />
                  </div>

                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <p className="text-xs text-slate-300 flex justify-between">
                      <span>شركة التأمين:</span>
                      <span className="font-bold text-white">{ins.company_name}</span>
                    </p>
                    <p className="text-xs text-slate-300 flex justify-between">
                      <span>رقم بطاقة العضوية:</span>
                      <span className="font-mono text-white">{ins.card_number}</span>
                    </p>
                    {ins.policy_number && (
                      <p className="text-xs text-slate-300 flex justify-between">
                        <span>رقم البوليصة الموحد:</span>
                        <span className="font-mono text-white">{ins.policy_number}</span>
                      </p>
                    )}
                    <p className="text-xs text-slate-300 flex justify-between">
                      <span>أفراد الأسرة المشمولين:</span>
                      <span className="font-bold text-emerald-400">{ins.dependents_covered} أفراد</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xxs">
                    <span className="flex items-center gap-1 text-slate-400">
                      <Calendar className="w-3.5 h-3.5" />
                      تاريخ الصلاحية: {new Date(ins.expiry_date).toLocaleDateString('ar')}
                    </span>
                    {isExpired ? (
                      <span className="bg-red-500 text-white px-2 py-0.5 rounded font-bold flex items-center gap-0.5">
                        <ShieldAlert className="w-3 h-3" />
                        منتهية الصلاحية
                      </span>
                    ) : daysLeft < 30 ? (
                      <span className="bg-amber-500 text-slate-900 px-2 py-0.5 rounded font-black">
                        قاربت الانتهاء ({daysLeft} يوم)
                      </span>
                    ) : (
                      <span className="text-emerald-400 font-bold">نشطة</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">اسم ومستلم الخدمة</th>
                  <th className="px-6 py-4">تاريخ الفاتورة</th>
                  <th className="px-6 py-4">بيان العلاج أو الدواء</th>
                  <th className="px-6 py-4">قيمة الفاتورة المقدمة</th>
                  <th className="px-6 py-4">المبلغ الطبي المعتمد</th>
                  <th className="px-6 py-4">حالة المطالبة</th>
                  {!isEmployee && <th className="px-6 py-4 text-left">التحكم والقرار</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {claims.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-gray-400">
                      لا توجد فواتير طبية مقدمة للاسترداد حالياً.
                    </td>
                  </tr>
                ) : (
                  claims.map(claim => (
                    <tr key={claim.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-bold">{claim.employee_name}</p>
                          <p className="text-xs text-gray-400 font-mono">كود: {claim.employee_code}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs">{new Date(claim.claim_date).toLocaleDateString('ar')}</td>
                      <td className="px-6 py-4 text-xs max-w-xs">{claim.description}</td>
                      <td className="px-6 py-4 font-semibold text-gray-700">{claim.amount} ج.م</td>
                      <td className="px-6 py-4 font-extrabold text-blue-700">
                        {claim.approved_amount !== null && claim.approved_amount !== undefined ? `${claim.approved_amount} ج.م` : 'لم يتم الصرف'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-block text-xxs font-extrabold px-2.5 py-1 rounded-full uppercase ${
                          claim.status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                          claim.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {claim.status === 'approved' ? 'تم الصرف بنجاح' :
                           claim.status === 'rejected' ? 'مرفوضة الصرف' : 'تحت المراجعة الطبية'}
                        </span>
                      </td>
                      {!isEmployee && (
                        <td className="px-6 py-4 text-left">
                          {claim.status === 'pending' && (
                            <div className="flex items-center justify-end gap-2 text-xs">
                              <button
                                onClick={() => handleClaimDecision(claim.id, 'approved')}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded px-2.5 py-1.5 cursor-pointer"
                              >
                                قبول وصرف المبلغ
                              </button>
                              <button
                                onClick={() => handleClaimDecision(claim.id, 'rejected')}
                                className="bg-red-600 hover:bg-red-700 text-white font-bold rounded px-2.5 py-1.5 cursor-pointer"
                              >
                                رفض الصرف
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal 1: Register Insurance Card */}
      {isInsuranceModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">ربط وتخصيص بطاقة التأمين الطبي</h3>
              <button onClick={() => setIsInsuranceModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateInsurance} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">الموظف المعني *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none"
                  value={insEmpId}
                  onChange={(e) => setInsEmpId(e.target.value)}
                >
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employee_code})</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">اسم شركة الرعاية *</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={insCompany}
                    onChange={(e) => setInsCompany(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">فئة التغطية الطبية *</label>
                  <input
                    type="text"
                    required
                    placeholder="A - Gold, B - Silver..."
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-bold"
                    value={insType}
                    onChange={(e) => setInsType(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">رقم بطاقة التأمين *</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-mono"
                    value={insCardNum}
                    onChange={(e) => setInsCardNum(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">رقم بوليصة التأمين</label>
                  <input
                    type="text"
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-mono"
                    value={insPolicyNum}
                    onChange={(e) => setInsPolicyNum(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">تاريخ بداية الصلاحية *</label>
                  <input
                    type="date"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={insStart}
                    onChange={(e) => setInsStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">تاريخ انتهاء الصلاحية *</label>
                  <input
                    type="date"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={insExpiry}
                    onChange={(e) => setInsExpiry(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">عدد أفراد الأسرة المستفيدين بالتغطية</label>
                <input
                  type="number"
                  min={0}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={insDepsCovered}
                  onChange={(e) => setInsDepsCovered(parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsInsuranceModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  حفظ وتأكيد التخصيص
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Submit Medical Claim */}
      {isClaimModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">تقديم مطالبة استرداد فاتورة طبية</h3>
              <button onClick={() => setIsClaimModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateClaim} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">اختر الموظف صاحب المطالبة *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none"
                  value={claimEmpId}
                  onChange={(e) => setClaimEmpId(e.target.value)}
                >
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employee_code})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">قيمة الفاتورة المالية الإجمالية ج.م *</label>
                <input
                  type="number"
                  required
                  min={1}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm font-black"
                  value={claimAmount}
                  onChange={(e) => setClaimAmount(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">بيان تفاصيل الأدوية، التحاليل أو الفحص الطبي *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="اكتب الأدوية المشتراة أو الفحوصات بالتفصيل لتسريع التدقيق والموافقة..."
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={claimDesc}
                  onChange={(e) => setClaimDesc(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsClaimModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  تقديم المطالبة الآن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
