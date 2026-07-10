/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  GitPullRequest, 
  Plus, 
  Check, 
  X, 
  Clock, 
  User, 
  Layers, 
  Loader, 
  AlertCircle,
  FileCheck,
  Send
} from 'lucide-react';
import * as api from '../lib/api';
import { WorkflowRequest, WorkflowStep, Employee } from '../types';

interface WorkflowTabProps {
  employees: Employee[];
  currentUserRole: 'owner' | 'hr' | 'employee';
  currentEmployeeId?: string | null;
}

export default function WorkflowTab({ employees, currentUserRole, currentEmployeeId }: WorkflowTabProps) {
  const isEmployee = currentUserRole === 'employee';

  const [requests, setRequests] = useState<WorkflowRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeSubTab, setActiveSubTab] = useState<'my_requests' | 'pending_approvals'>('my_requests');

  // Modal control
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);

  // Form States
  const [formEmpId, setFormEmpId] = useState(isEmployee ? (currentEmployeeId || '') : '');
  const [formType, setFormType] = useState('Asset Checkout');
  const [formDesc, setFormDesc] = useState('');

  useEffect(() => {
    loadWorkflowData();
  }, [currentUserRole, currentEmployeeId]);

  const loadWorkflowData = async () => {
    setLoading(true);
    setError('');
    try {
      if (isEmployee) {
        if (currentEmployeeId) {
          const reqs = await api.getEmployeeWorkflowRequests(currentEmployeeId);
          setRequests(reqs);
        } else {
          setRequests([]);
        }
      } else {
        const reqs = await api.getPendingWorkflowSteps();
        setRequests(reqs);
      }
    } catch (err: any) {
      console.error(err);
      setError('فشل في تحميل طلبات سير العمل والموافقات: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmpId = isEmployee ? currentEmployeeId : formEmpId;
    if (!targetEmpId || !formDesc) {
      setError('يرجى اختيار الموظف ووصف الطلب بالتفصيل.');
      return;
    }
    try {
      await api.createWorkflowRequest({
        employee_id: targetEmpId,
        request_type: formType,
        description: formDesc
      });
      setIsRequestModalOpen(false);
      setFormDesc('');
      loadWorkflowData();
    } catch (err: any) {
      setError('فشل في إرسال طلب الموافقة: ' + err.message);
    }
  };

  const handleAction = async (stepId: string, action: 'approve' | 'reject', comment?: string) => {
    try {
      await api.actionWorkflowStep(stepId, action, comment || '');
      loadWorkflowData();
    } catch (err: any) {
      setError('فشل في معالجة قرار سير العمل: ' + err.message);
    }
  };

  return (
    <div className="space-y-6" id="workflow-tab-root">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">نظام الموافقات وسلاسل الاعتماد (Workflows)</h2>
          <p className="text-sm text-gray-500">سلسلة موافقات آلية متعددة المستويات للعهد، النقل الإداري، والطلبات الخاصة بمنتسبي المصنع.</p>
        </div>
        <button
          onClick={() => {
            if (!isEmployee && employees.length > 0) setFormEmpId(employees[0].id);
            setIsRequestModalOpen(true);
          }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          إرسال طلب موافقة جديد
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border-r-4 border-red-500 text-red-800 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Subtab Selectors */}
      {!isEmployee && (
        <div className="flex bg-gray-100 p-1 rounded-lg w-max">
          <button
            onClick={() => {
              setActiveSubTab('pending_approvals');
              loadWorkflowData();
            }}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              activeSubTab === 'pending_approvals' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            الطلبات التي بانتظار موافقتي المباشرة
          </button>
          <button
            onClick={() => {
              setActiveSubTab('my_requests');
              if (currentEmployeeId) {
                api.getEmployeeWorkflowRequests(currentEmployeeId).then(setRequests);
              }
            }}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              activeSubTab === 'my_requests' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
            disabled={!currentEmployeeId}
          >
            طلباتي وسجل المتابعة الشخصي
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400">
          <Loader className="w-8 h-8 animate-spin" />
          <p className="text-sm">جاري جلب سلاسل الاعتمادات الحالية من Supabase...</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">صاحب الطلب</th>
                  <th className="px-6 py-4">نوع الطلب والموضوع</th>
                  <th className="px-6 py-4">تفاصيل الطلب</th>
                  <th className="px-6 py-4">تاريخ الإرسال</th>
                  <th className="px-6 py-4">الحالة العامة</th>
                  {activeSubTab === 'pending_approvals' && !isEmployee ? (
                    <th className="px-6 py-4 text-left">التحكم وبث القرار</th>
                  ) : (
                    <th className="px-6 py-4">المرحلة الحالية</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-400">
                      <GitPullRequest className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      لا توجد طلبات معلقة بسير العمل حالياً.
                    </td>
                  </tr>
                ) : (
                  requests.map(req => (
                    <tr key={req.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-bold">{req.employee_name}</p>
                          <p className="text-xs text-gray-400 font-mono">كود: {req.employee_code}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-black text-blue-800">{req.request_type}</td>
                      <td className="px-6 py-4 text-xs max-w-xs">{req.description}</td>
                      <td className="px-6 py-4 text-xs">
                        {req.created_at ? new Date(req.created_at).toLocaleString('ar') : 'مباشرة'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-block text-xxs font-extrabold px-2.5 py-1 rounded-full uppercase ${
                          req.status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                          req.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {req.status === 'approved' ? 'معتمد ومكتمل' :
                           req.status === 'rejected' ? 'مرفوض نهائياً' : 'قيد المراجعة والاعتماد'}
                        </span>
                      </td>
                      {activeSubTab === 'pending_approvals' && !isEmployee && req.step_id ? (
                        <td className="px-6 py-4 text-left">
                          <div className="flex items-center justify-end gap-2 text-xs">
                            <button
                              onClick={() => {
                                const comment = prompt('أضف ملاحظات الموافقة (اختياري):', 'موافق ومعتمد');
                                if (comment !== null) handleAction(req.step_id!, 'approve', comment);
                              }}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded px-2.5 py-1.5 cursor-pointer flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              اعتماد وموافقة
                            </button>
                            <button
                              onClick={() => {
                                const comment = prompt('يرجى إدخال سبب الرفض (إلزامي):');
                                if (!comment) {
                                  alert('الرجاء إدخال سبب الرفض');
                                  return;
                                }
                                handleAction(req.step_id!, 'reject', comment);
                              }}
                              className="bg-red-600 hover:bg-red-700 text-white font-bold rounded px-2.5 py-1.5 cursor-pointer flex items-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" />
                              رفض الطلب
                            </button>
                          </div>
                        </td>
                      ) : (
                        <td className="px-6 py-4 text-xs text-slate-500 font-medium">
                          {req.current_step ? (
                            <span className="flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-blue-500" />
                              المستوى الحالي: {req.current_step}
                            </span>
                          ) : (
                            <span className="text-gray-400">انتهت سلسلة الاعتماد</span>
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

      {/* Modal: Request Form */}
      {isRequestModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">إرسال طلب موافقة جديد</h3>
              <button onClick={() => setIsRequestModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateRequest} className="space-y-4">
              {!isEmployee && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">اختر الموظف مقدم الطلب *</label>
                  <select
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none"
                    value={formEmpId}
                    onChange={(e) => setFormEmpId(e.target.value)}
                  >
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employee_code})</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">نوع الطلب والخدمة المطلوبة *</label>
                <select
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={formType}
                  onChange={(e) => setFormType(e.target.value)}
                >
                  <option value="Asset Checkout">استلام عهدة عينية (Asset Checkout)</option>
                  <option value="Medical Claim">طلب تعويض طبي (Medical Claim)</option>
                  <option value="Salary Advance">طلب سلفة من المرتب (Salary Advance)</option>
                  <option value="Administrative Transfer">طلب نقل إداري أو ترقية (Transfer/Promotion)</option>
                  <option value="Resignation">تقديم استقالة / تسوية (Resignation)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">موضوع الطلب والتفاصيل المبررة *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="اكتب مبررات وتفاصيل طلبك بدقة وبصورة كاملة لمساعدة متخذي القرار..."
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsRequestModalOpen(false)}
                  className="border border-gray-200 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  تأكيد وإطلاق سير العمل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
