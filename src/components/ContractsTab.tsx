/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Plus, 
  Check, 
  X, 
  Calendar, 
  TrendingUp, 
  Users, 
  Loader, 
  AlertCircle,
  Clock,
  Briefcase
} from 'lucide-react';
import * as api from '../lib/api';
import { Contract, SalaryRevision, Employee } from '../types';

interface ContractsTabProps {
  employees: Employee[];
  currentUserRole: 'owner' | 'hr' | 'employee';
}

export default function ContractsTab({ employees, currentUserRole }: ContractsTabProps) {
  const isEmployee = currentUserRole === 'employee';

  const [contracts, setContracts] = useState<Contract[]>([]);
  const [revisions, setRevisions] = useState<SalaryRevision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeSubTab, setActiveSubTab] = useState<'contracts' | 'revisions'>('contracts');

  // Modal controls
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);

  // Contract Form States
  const [formEmpId, setFormEmpId] = useState('');
  const [formStart, setFormStart] = useState('');
  const [formEnd, setFormEnd] = useState('');
  const [formProbationEnd, setFormProbationEnd] = useState('');
  const [formBasic, setFormBasic] = useState(0);
  const [formAllowances, setFormAllowances] = useState(0);

  // Revision Form States
  const [revContractId, setRevContractId] = useState('');
  const [revBasic, setRevBasic] = useState(0);
  const [revAllowances, setRevAllowances] = useState(0);
  const [revReason, setRevReason] = useState('الترقية السنوية أو مكافأة كفاءة');

  useEffect(() => {
    loadContractData();
  }, []);

  const loadContractData = async () => {
    setLoading(true);
    setError('');
    try {
      const contrs = await api.getContracts();
      setContracts(contrs);
      if (!isEmployee) {
        const revs = await api.getSalaryRevisions();
        setRevisions(revs);
      }
    } catch (err: any) {
      console.error(err);
      setError('فشل في تحميل العقود ومراجعات المرتبات: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmpId || !formStart || !formBasic) {
      setError('يرجى تعبئة كافة حقول العقد الإلزامية.');
      return;
    }
    try {
      await api.createContract({
        employee_id: formEmpId,
        start_date: formStart,
        end_date: formEnd || undefined,
        probation_end_date: formProbationEnd || undefined,
        basic_salary: formBasic,
        allowances: formAllowances,
        contract_type: 'limited',
        status: 'active',
        is_probation: !!formProbationEnd
      });
      setIsContractModalOpen(false);
      resetContractForm();
      loadContractData();
    } catch (err: any) {
      setError('فشل في إبرام العقد الجديد: ' + err.message);
    }
  };

  const resetContractForm = () => {
    setFormEmpId('');
    setFormStart('');
    setFormEnd('');
    setFormProbationEnd('');
    setFormBasic(0);
    setFormAllowances(0);
  };

  const handleCreateRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revContractId || !revBasic) {
      setError('يرجى اختيار العقد وتحديد الراتب الجديد.');
      return;
    }
    try {
      const selectedContract = contracts.find(c => c.id === revContractId);
      const oldSal = selectedContract ? selectedContract.basic_salary : 0;

      await api.logContractHistory({
        contract_id: revContractId,
        change_type: 'salary_increase',
        old_salary: oldSal,
        new_salary: revBasic,
        change_reason: revReason,
        effective_date: new Date().toISOString().split('T')[0]
      });

      await api.updateContract(revContractId, {
        basic_salary: revBasic,
        allowances: revAllowances
      });

      setIsRevisionModalOpen(false);
      setRevContractId('');
      setRevBasic(0);
      setRevAllowances(0);
      setRevReason('الترقية السنوية أو مكافأة كفاءة');
      loadContractData();
    } catch (err: any) {
      setError('فشل في حفظ التعديل المالي: ' + err.message);
    }
  };

  const handleEvaluateProbation = async (contractId: string, result: 'passed' | 'failed') => {
    try {
      await api.updateContract(contractId, {
        is_probation: false,
        status: result === 'passed' ? 'active' : 'terminated'
      });
      loadContractData();
    } catch (err: any) {
      setError('فشل في اعتماد نتيجة فترة الاختبار: ' + err.message);
    }
  };

  return (
    <div className="space-y-6" id="contracts-tab-root">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">إدارة العقود والأجور القانونية (Contracts & Wages)</h2>
          <p className="text-sm text-gray-500">إبرام وتوثيق عقود العمل القانونية، تقييم فترات الاختبار، وتوثيق سجل التعديلات المالية.</p>
        </div>
        {!isEmployee && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (employees.length > 0) setFormEmpId(employees[0].id);
                setIsContractModalOpen(true);
              }}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              صياغة وإبرام عقد عمل جديد
            </button>
            <button
              onClick={() => {
                if (contracts.length > 0) {
                  const activeCon = contracts.find(c => c.status === 'active') || contracts[0];
                  setRevContractId(activeCon.id);
                  setRevBasic(activeCon.basic_salary);
                  setRevAllowances(activeCon.allowances);
                }
                setIsRevisionModalOpen(true);
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
              disabled={contracts.length === 0}
            >
              <TrendingUp className="w-4 h-4" />
              تعديل مالي / زيادة مرتب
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

      {/* Subtabs */}
      <div className="flex bg-gray-100 p-1 rounded-lg w-max">
        <button
          onClick={() => setActiveSubTab('contracts')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
            activeSubTab === 'contracts' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          عقود العمل القائمة والنشطة ({contracts.length})
        </button>
        {!isEmployee && (
          <button
            onClick={() => setActiveSubTab('revisions')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              activeSubTab === 'revisions' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            سجل الترقيات والزيادات المالية ({revisions.length})
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400">
          <Loader className="w-8 h-8 animate-spin" />
          <p className="text-sm">جاري جلب عقود الموظفين من المستندات القانونية...</p>
        </div>
      ) : activeSubTab === 'contracts' ? (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">اسم الموظف</th>
                  <th className="px-6 py-4">تاريخ المباشرة</th>
                  <th className="px-6 py-4">موعد نهاية العقد</th>
                  <th className="px-6 py-4">انتهاء فترة الاختبار</th>
                  <th className="px-6 py-4">الراتب الأساسي</th>
                  <th className="px-6 py-4">البدلات والحوافز</th>
                  <th className="px-6 py-4">حالة العقد</th>
                  {!isEmployee && <th className="px-6 py-4 text-left">تقييم فترة الاختبار</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {contracts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-gray-400">
                      لا توجد عقود مدرجة حالياً.
                    </td>
                  </tr>
                ) : (
                  contracts.map(contract => {
                    const daysLeftProb = contract.probation_end_date 
                      ? Math.ceil((new Date(contract.probation_end_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                      : null;
                    const isProbOverdue = daysLeftProb !== null && daysLeftProb <= 0;
                    const probation_result = contract.is_probation 
                      ? 'pending' 
                      : (contract.status === 'terminated' ? 'failed' : 'passed');

                    return (
                      <tr key={contract.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-bold">{contract.employee_name}</p>
                            <p className="text-xs text-gray-400 font-mono">كود: {contract.employee_code}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-semibold">
                          {new Date(contract.start_date).toLocaleDateString('ar')}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          {contract.end_date ? (
                            new Date(contract.end_date).toLocaleDateString('ar')
                          ) : (
                            <span className="text-emerald-600 font-bold">مفتوح / غير محدد</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          {contract.probation_end_date ? (
                            <div>
                              <p className="font-bold">{new Date(contract.probation_end_date).toLocaleDateString('ar')}</p>
                              {probation_result === 'pending' ? (
                                <span className={`text-xxs font-bold inline-block px-1.5 py-0.5 rounded ${
                                  isProbOverdue ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'
                                }`}>
                                  {isProbOverdue ? 'انتهت فترة الاختبار' : `متبقي ${daysLeftProb} يوم`}
                                </span>
                              ) : (
                                <span className={`text-xxs font-bold inline-block px-1.5 py-0.5 rounded ${
                                  probation_result === 'passed' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                                }`}>
                                  {probation_result === 'passed' ? 'اجتاز بنجاح' : 'لم ينجح'}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400">لا يوجد</span>
                          )}
                        </td>
                        <td className="px-6 py-4 font-bold text-gray-800">{contract.basic_salary} ج.م</td>
                        <td className="px-6 py-4 font-bold text-emerald-700">{contract.allowances} ج.م</td>
                        <td className="px-6 py-4">
                          <span className={`inline-block text-xxs font-extrabold px-2.5 py-1 rounded-full ${
                            contract.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                          }`}>
                            {contract.status === 'active' ? 'ساري العمل به' : 'منتهي الصلاحية'}
                          </span>
                        </td>
                        {!isEmployee && (
                          <td className="px-6 py-4 text-left">
                            {contract.status === 'active' && probation_result === 'pending' && contract.probation_end_date && (
                              <div className="flex items-center justify-end gap-1.5 text-xs">
                                <button
                                  onClick={() => handleEvaluateProbation(contract.id, 'passed')}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2 py-1 rounded"
                                  title="تأكيد التعيين النهائي"
                                >
                                  اجتياز
                                </button>
                                <button
                                  onClick={() => handleEvaluateProbation(contract.id, 'failed')}
                                  className="bg-red-600 hover:bg-red-700 text-white font-bold px-2 py-1 rounded"
                                  title="إنهاء الخدمة لعدم ملاءمة الشاغر"
                                >
                                  إخفاق
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">اسم الموظف</th>
                  <th className="px-6 py-4">تاريخ التعديل المالي</th>
                  <th className="px-6 py-4">الراتب الأساسي الجديد</th>
                  <th className="px-6 py-4">البدلات الجديدة</th>
                  <th className="px-6 py-4">سبب الترقية / التعديل</th>
                  <th className="px-6 py-4">القائم بالاعتماد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {revisions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-400">
                      لا توجد ترقيات مالية مسجلة بعد.
                    </td>
                  </tr>
                ) : (
                  revisions.map(rev => (
                    <tr key={rev.id}>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-bold">{rev.employee_name}</p>
                          <p className="text-xs text-gray-400 font-mono">كود: {rev.employee_code}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold">
                        {new Date(rev.change_date).toLocaleDateString('ar')}
                      </td>
                      <td className="px-6 py-4 font-black text-gray-800">{rev.new_basic_salary} ج.م</td>
                      <td className="px-6 py-4 font-black text-emerald-700">{rev.new_allowances} ج.م</td>
                      <td className="px-6 py-4 text-xs max-w-xs">{rev.reason}</td>
                      <td className="px-6 py-4 text-xs text-gray-400">{rev.approved_by || 'إدارة الشؤون القانونية'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal 1: Create Contract */}
      {isContractModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">صياغة وإبرام عقد عمل قانوني جديد</h3>
              <button onClick={() => setIsContractModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateContract} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">اختر الموظف *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none"
                  value={formEmpId}
                  onChange={(e) => setFormEmpId(e.target.value)}
                >
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employee_code})</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">تاريخ المباشرة المعتمد *</label>
                  <input
                    type="date"
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={formStart}
                    onChange={(e) => setFormStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">نهاية العقد (اختياري)</label>
                  <input
                    type="date"
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={formEnd}
                    onChange={(e) => setFormEnd(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">تاريخ انتهاء الاختبار</label>
                  <input
                    type="date"
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                    value={formProbationEnd}
                    onChange={(e) => setFormProbationEnd(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">الراتب الأساسي ج.م *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-black"
                    value={formBasic}
                    onChange={(e) => setFormBasic(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">البدلات والحوافز الثابتة ج.م</label>
                <input
                  type="number"
                  min={0}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm font-black"
                  value={formAllowances}
                  onChange={(e) => setFormAllowances(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsContractModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  توقيع واعتماد العقد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Create Revision */}
      {isRevisionModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">إجراء تعديل مالي وزيادة الراتب</h3>
              <button onClick={() => setIsRevisionModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateRevision} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">اختر عقد الموظف *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none font-bold text-gray-800"
                  value={revContractId}
                  onChange={(e) => {
                    const cId = e.target.value;
                    setRevContractId(cId);
                    const sel = contracts.find(c => c.id === cId);
                    if (sel) {
                      setRevBasic(sel.basic_salary);
                      setRevAllowances(sel.allowances);
                    }
                  }}
                >
                  {contracts.map(c => (
                    <option key={c.id} value={c.id}>{c.employee_name} ({c.employee_code}) - راتبه الحالي: {c.basic_salary} ج.م</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">الراتب الأساسي الجديد *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-black text-gray-800"
                    value={revBasic}
                    onChange={(e) => setRevBasic(parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">البدلات الجديدة الإجمالية</label>
                  <input
                    type="number"
                    min={0}
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm font-black text-emerald-700"
                    value={revAllowances}
                    onChange={(e) => setRevAllowances(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">مبرر الترقية والزيادة المالية *</label>
                <textarea
                  required
                  rows={3}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={revReason}
                  onChange={(e) => setRevReason(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsRevisionModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  اعتماد الزيادة وصرف الأثر المالي
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
